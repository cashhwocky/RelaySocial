package com.relay.next.crypto;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.*;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Relay's end-to-end text encryption, byte-compatible with security/text-crypto.mjs:
 * RFC 9180 HPKE, mode_auth, DHKEM(P-256, HKDF-SHA256), HKDF-SHA256, AES-128-GCM.
 */
public final class RelayCrypto {
    private RelayCrypto() {}

    public static final byte[] INFO = "Relay text message HPKE RFC9180 v1".getBytes(StandardCharsets.UTF_8);
    private static final byte[] KEM_SUITE = concat("KEM".getBytes(StandardCharsets.US_ASCII), new byte[]{0x00, 0x10});
    private static final byte[] HPKE_SUITE = concat("HPKE".getBytes(StandardCharsets.US_ASCII), new byte[]{0x00, 0x10, 0x00, 0x01, 0x00, 0x01});
    private static final byte[] V1 = "HPKE-v1".getBytes(StandardCharsets.US_ASCII);
    private static final byte MODE_AUTH = 0x02;

    private static ECParameterSpec p256;

    public static synchronized ECParameterSpec curve() throws GeneralSecurityException {
        if (p256 == null) {
            AlgorithmParameters ap = AlgorithmParameters.getInstance("EC");
            ap.init(new ECGenParameterSpec("secp256r1"));
            p256 = ap.getParameterSpec(ECParameterSpec.class);
        }
        return p256;
    }

    public static KeyPair generate() throws GeneralSecurityException {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"));
        return g.generateKeyPair();
    }

    /** 65-byte uncompressed point 04||X||Y. */
    public static byte[] rawPublic(PublicKey key) {
        ECPoint w = ((ECPublicKey) key).getW();
        byte[] out = new byte[65];
        out[0] = 4;
        put32(w.getAffineX(), out, 1);
        put32(w.getAffineY(), out, 33);
        return out;
    }

    public static PublicKey publicFromRaw(byte[] raw) throws GeneralSecurityException {
        if (raw.length != 65 || raw[0] != 4) throw new GeneralSecurityException("Invalid device public key");
        ECPoint w = new ECPoint(new BigInteger(1, Arrays.copyOfRange(raw, 1, 33)), new BigInteger(1, Arrays.copyOfRange(raw, 33, 65)));
        return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(w, curve()));
    }

    public static PrivateKey privateFromPkcs8(byte[] der) throws GeneralSecurityException {
        return KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(der));
    }

    /** Result of one HPKE seal: enc (65 bytes) and ct (ciphertext with GCM tag). */
    public static final class Box {
        public final byte[] enc, ct;
        Box(byte[] enc, byte[] ct) { this.enc = enc; this.ct = ct; }
    }

    public static Box seal(PublicKey recipient, KeyPair sender, byte[] info, byte[] pt, byte[] aad) throws GeneralSecurityException {
        KeyPair eph = generate();
        byte[] enc = rawPublic(eph.getPublic());
        byte[] pkR = rawPublic(recipient), pkS = rawPublic(sender.getPublic());
        byte[] dh = concat(dh(eph.getPrivate(), recipient), dh(sender.getPrivate(), recipient));
        byte[] shared = kemShared(dh, concat(enc, pkR, pkS));
        byte[][] kn = keySchedule(shared, info);
        return new Box(enc, aes(Cipher.ENCRYPT_MODE, kn[0], kn[1], aad, pt));
    }

    public static byte[] open(KeyPair recipient, PublicKey sender, byte[] info, byte[] enc, byte[] ct, byte[] aad) throws GeneralSecurityException {
        PublicKey pkE = publicFromRaw(enc);
        byte[] pkR = rawPublic(recipient.getPublic()), pkS = rawPublic(sender);
        byte[] dh = concat(dh(recipient.getPrivate(), pkE), dh(recipient.getPrivate(), sender));
        byte[] shared = kemShared(dh, concat(enc, pkR, pkS));
        byte[][] kn = keySchedule(shared, info);
        return aes(Cipher.DECRYPT_MODE, kn[0], kn[1], aad, ct);
    }

    /** AAD for a message box, identical to fields() in text-crypto.mjs. */
    public static byte[] fields(String id, String conversation, String sender, String senderDevice, String device) {
        String[] v = {id, conversation, sender, senderDevice, device};
        StringBuilder sb = new StringBuilder("[\"relay-text-v1\"");
        for (String x : v) {
            if (x == null || !x.matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")) throw new IllegalArgumentException("Invalid message metadata");
            sb.append(",\"").append(x).append('"');
        }
        return sb.append(']').toString().getBytes(StandardCharsets.UTF_8);
    }

    // --- internals ---
    private static byte[] dh(PrivateKey sk, PublicKey pk) throws GeneralSecurityException {
        KeyAgreement ka = KeyAgreement.getInstance("ECDH");
        ka.init(sk);
        ka.doPhase(pk, true);
        byte[] s = ka.generateSecret();
        if (s.length == 32) return s;
        byte[] out = new byte[32];
        System.arraycopy(s, Math.max(0, s.length - 32), out, Math.max(0, 32 - s.length), Math.min(32, s.length));
        return out;
    }

    private static byte[] kemShared(byte[] dh, byte[] kemContext) throws GeneralSecurityException {
        byte[] prk = labeledExtract(KEM_SUITE, new byte[0], "eae_prk", dh);
        return labeledExpand(KEM_SUITE, prk, "shared_secret", kemContext, 32);
    }

    private static byte[][] keySchedule(byte[] shared, byte[] info) throws GeneralSecurityException {
        byte[] pskIdHash = labeledExtract(HPKE_SUITE, new byte[0], "psk_id_hash", new byte[0]);
        byte[] infoHash = labeledExtract(HPKE_SUITE, new byte[0], "info_hash", info);
        byte[] ctx = concat(new byte[]{MODE_AUTH}, pskIdHash, infoHash);
        byte[] secret = labeledExtract(HPKE_SUITE, shared, "secret", new byte[0]);
        return new byte[][]{labeledExpand(HPKE_SUITE, secret, "key", ctx, 16), labeledExpand(HPKE_SUITE, secret, "base_nonce", ctx, 12)};
    }

    private static byte[] labeledExtract(byte[] suite, byte[] salt, String label, byte[] ikm) throws GeneralSecurityException {
        return hkdfExtract(salt, concat(V1, suite, label.getBytes(StandardCharsets.US_ASCII), ikm));
    }

    private static byte[] labeledExpand(byte[] suite, byte[] prk, String label, byte[] info, int len) throws GeneralSecurityException {
        byte[] full = concat(new byte[]{(byte) (len >> 8), (byte) len}, V1, suite, label.getBytes(StandardCharsets.US_ASCII), info);
        return hkdfExpand(prk, full, len);
    }

    private static byte[] hkdfExtract(byte[] salt, byte[] ikm) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(salt.length == 0 ? new byte[32] : salt, "HmacSHA256"));
        return mac.doFinal(ikm);
    }

    private static byte[] hkdfExpand(byte[] prk, byte[] info, int len) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(prk, "HmacSHA256"));
        byte[] out = new byte[len], t = new byte[0];
        int pos = 0;
        for (int i = 1; pos < len; i++) {
            mac.update(t);
            mac.update(info);
            mac.update((byte) i);
            t = mac.doFinal();
            int n = Math.min(t.length, len - pos);
            System.arraycopy(t, 0, out, pos, n);
            pos += n;
        }
        return out;
    }

    private static byte[] aes(int mode, byte[] key, byte[] nonce, byte[] aad, byte[] data) throws GeneralSecurityException {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(mode, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
        c.updateAAD(aad);
        return c.doFinal(data);
    }

    private static void put32(BigInteger v, byte[] out, int off) {
        byte[] b = v.toByteArray();
        int n = Math.min(b.length, 32);
        System.arraycopy(b, b.length - n, out, off + 32 - n, n);
    }

    static byte[] concat(byte[]... parts) {
        int n = 0;
        for (byte[] p : parts) n += p.length;
        byte[] out = new byte[n];
        int o = 0;
        for (byte[] p : parts) { System.arraycopy(p, 0, out, o, p.length); o += p.length; }
        return out;
    }
}
