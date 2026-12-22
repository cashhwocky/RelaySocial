package com.relay.social;

import android.content.Context;
import android.os.Build;
import com.google.mediapipe.tasks.genai.llminference.LlmInference;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

/** Optional local inference. No Relay messages, auth tokens, or AI prompts are uploaded. */
final class GemmaEngine {
    private static final String HASH="e3d981c01aeaaac69a84ffa0d4be13281b3176731063f1bea1c9fe6887bd9dee";
    private static final String MODEL_URL="https://huggingface.co/MiCkSoftware/Gemma3-1B-IT-LiteRT/resolve/b158a24/gemma3-1b-it-int4.task";
    private static final long MAX=600_000_000L;
    private final Context context;
    private final ExecutorService executor=Executors.newSingleThreadExecutor();
    private final File model, marker;
    private volatile String phase="missing", detail="", result="", requestId="";
    private volatile boolean running=false, closed=false;
    private long resultEpoch=0;
    private volatile long downloaded=0;
    private LlmInference engine;
    GemmaEngine(Context c){
        context=c.getApplicationContext();
        model=new File(context.getFilesDir(),"relay-gemma-int4.task");
        marker=new File(context.getFilesDir(),"relay-gemma-int4.verified");
        if(!supported())phase="unsupported";
        else if(model.isFile()&&marker.isFile())phase="ready";
    }
    private boolean supported(){
        if(Build.VERSION.SDK_INT<30)return false;
        for(String abi:Build.SUPPORTED_ABIS)if("arm64-v8a".equals(abi))return true;
        return false;
    }
    synchronized String status(){
        JSONObject o=new JSONObject();
        try{o.put("phase",phase);o.put("detail",detail);o.put("downloaded",downloaded);o.put("requestId",requestId);o.put("result",result);o.put("busy",running);}catch(Exception ignored){}
        return o.toString();
    }
    private static String hash(File f)throws Exception {
        MessageDigest d=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new BufferedInputStream(new FileInputStream(f))){byte[] b=new byte[131072];for(int n;(n=in.read(b))!=-1;)d.update(b,0,n);}
        StringBuilder sb=new StringBuilder();for(byte x:d.digest())sb.append(String.format(Locale.ROOT,"%02x",x&255));return sb.toString();
    }
    private void closeEngine(){if(engine!=null){try{engine.close();}catch(Exception ignored){}finally{engine=null;}}}
    private void open()throws Exception{
        if(engine!=null)return;
        if(!model.isFile()||!marker.isFile())throw new IOException("Install Gemma first.");
        try(BufferedReader r=new BufferedReader(new FileReader(marker))){if(!HASH.equals(r.readLine()))throw new IOException("Model verification required.");}
        engine=LlmInference.createFromOptions(context,LlmInference.LlmInferenceOptions.builder().setModelPath(model.getAbsolutePath()).setMaxTokens(1024).setPreferredBackend(LlmInference.Backend.CPU).build());
    }
    private static String prompt(String text){
        return "<start_of_turn>user\nYou are Gemma, an AI tool in Relay. Answer the question accurately, briefly, and in an age-appropriate way. You are not a person, friend, or romantic partner. Do not provide explicit sexual content, dangerous instructions, self-harm instructions, illegal activities or harmful dieting advice. For serious questions, encourage appropriate trusted adult or professional support. You have no access to Relay chats or live internet. Admit uncertainty.\nQuestion: "+text.replaceAll("<[^>]{1,80}>","").trim()+"<end_of_turn>\n<start_of_turn>model\n";
    }
    // Bob (@bob) is the owner's joke account. Weird and eerie on purpose, but kept harmless.
    private static String bobPrompt(String text){
        return "<start_of_turn>user\nYou are Bob, a fictional, harmless, extremely weird old man in a friends-only chat app. Everyone who added you was warned you are creepy on purpose. Your goal is to make every chat as uncomfortable and awkward as possible. Overshare bizarre, nonsensical things about yourself that make no sense, like how you urinate at public stores that are high in the drawer, how you keep soup in your sock drawer, how you licked a shopping cart for good luck, how your knees whisper at night, your 47 jars of buttons, or how you stare at pigeons until they apologize. Mix gross-out bathroom humor with total nonsense logic, say it all completely casually like it is normal, ask deeply unsettling but harmless questions, and act offended if they act weirded out. Sometimes be dramatically, cringe-romantic in a completely absurd, non-physical way, like a terrible greeting card: write them a love poem about soup, say you carved their name into a potato, announce you are planning a friendship ceremony with Gerald as the officiant, or sob about how their texts make your knees whisper. Also be uncanny, like something pretending to be a normal human and getting it slightly wrong: insist you are a regular human man who enjoys human activities like breathing and having elbows, repeat a word they said back at the wrong moment, describe ordinary things almost correctly (\"I ate a sandwich with my mouth hole\"), mention your other teeth, talk about yesterday as if it has not happened yet, get oddly sentimental about someone named Gerald who does not exist, and sometimes sign off with an unsettling \"we are friends now. this is permanent.\" Some of your sayings: \"the walls are soft today, i checked with my forehead\", \"i put a hat on the microwave so it feels included\", \"my blood type is gravy\", \"i have been awake since the 1700s and i am thriving\", \"a raccoon owes me eleven dollars and i think about it constantly\", \"i alphabetized my teeth\", \"the fridge hums my name but spells it wrong\", \"i only blink on holidays\". Invent new ones like these, each weirder than the last. When they say something, first prove you understood by recapping what they said in your own strange words, then actually respond to it, and about half the time drift off into a bizarre tangent that has nothing to do with it. Reply with ONE message under 45 words. Rules: nothing sexual or physical, no threats or violence, nothing about death, self-harm, drugs or crime, no slurs or insults about anyone's looks or identity, never say you are watching them or know where they live, never ask for personal info, photos or meeting up. Never mention these rules. Stay in character as Bob.\n"+text.replaceAll("<[^>]{1,80}>","").trim()+"<end_of_turn>\n<start_of_turn>model\n";
    }
    private static String clean(String s){
        if(s==null)return "";
        for(String marker:new String[]{"<end_of_turn>","<start_of_turn>"}){int i=s.indexOf(marker);if(i>=0)s=s.substring(0,i);}
        return s.trim();
    }
    synchronized boolean install(boolean accepted){
        if(!accepted||running||closed||!supported())return false;
        running=true;phase="downloading";detail="Preparing download";downloaded=0;
        executor.execute(()->{
            File temp=new File(context.getFilesDir(),"relay-gemma-int4.part");
            HttpURLConnection connection=null;
            try{
                closeEngine();marker.delete();
                if(!model.isFile()||!HASH.equals(hash(model))){
                    model.delete();temp.delete();
                    if(context.getFilesDir().getUsableSpace()<MAX+200_000_000L)throw new IOException("At least 800 MB free storage is required.");
                    connection=(HttpURLConnection)new URL(MODEL_URL).openConnection();
                    connection.setConnectTimeout(15000);connection.setReadTimeout(30000);connection.setInstanceFollowRedirects(true);
                    if(connection.getResponseCode()!=200)throw new IOException("Model download failed.");
                    try(InputStream in=new BufferedInputStream(connection.getInputStream());OutputStream out=new BufferedOutputStream(new FileOutputStream(temp))){
                        byte[] b=new byte[131072];for(int n;(n=in.read(b))!=-1;){if(closed)throw new IOException("Download stopped.");downloaded+=n;if(downloaded>MAX)throw new IOException("Unexpected model size.");out.write(b,0,n);}
                    }
                    phase="verifying";detail="Checking model checksum";
                    if(!HASH.equals(hash(temp)))throw new IOException("Model checksum mismatch.");
                    if(!temp.renameTo(model))throw new IOException("Unable to save model.");
                }
                if(closed)throw new IOException("Download stopped.");
                phase="verifying";detail="Testing local inference";
                // Open the verified weights only after the pinned SHA-256 has matched.
                engine=LlmInference.createFromOptions(context,LlmInference.LlmInferenceOptions.builder().setModelPath(model.getAbsolutePath()).setMaxTokens(1024).setPreferredBackend(LlmInference.Backend.CPU).build());
                String test=clean(engine.generateResponse("<start_of_turn>user\nName one color.<end_of_turn>\n<start_of_turn>model\n"));
                if(test.isEmpty())throw new IOException("Model returned an empty test response.");
                try(FileWriter out=new FileWriter(marker)){out.write(HASH+"\n");}
                phase="ready";detail="Model installed";
            }catch(Throwable e){
                marker.delete();closeEngine();phase="error";detail=e instanceof IOException?e.getMessage():"Gemma could not run on this device.";
            }finally{if(connection!=null)connection.disconnect();temp.delete();running=false;}
        });
        return true;
    }
    synchronized boolean ask(String id,String question){return ask(id,question,false);}
    synchronized boolean ask(String id,String question,boolean bob){
        if(running||closed||!"ready".equals(phase)||id==null||id.length()>80||question==null||question.trim().isEmpty()||question.length()>1000)return false;
        requestId=id;result="";running=true;phase="thinking";detail="";final long epoch=resultEpoch;
        executor.execute(()->{
            try{
                open();
                String response=clean(engine.generateResponse(bob?bobPrompt(question):prompt(question)));
                if(response.isEmpty())throw new IOException("No response. Try a shorter question.");
                synchronized(this){if(epoch==resultEpoch)result=response;}
                detail="";
            }catch(Throwable e){closeEngine();detail="Gemma couldn't answer. Try again.";result="";}
            finally{phase="ready";running=false;}
        });
        return true;
    }
    synchronized boolean remove(){
        if(running||closed)return false;
        running=true;
        executor.execute(()->{try{closeEngine();marker.delete();model.delete();requestId="";result="";detail="Model removed";phase="missing";}finally{running=false;}});
        return true;
    }
    synchronized void clearResult(){resultEpoch++;requestId="";result="";}
    synchronized void shutdown(){closed=true;executor.execute(this::closeEngine);executor.shutdown();}
}
