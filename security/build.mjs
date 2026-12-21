import fs from 'node:fs/promises';import {build} from 'esbuild';
const dest='../app/src/main/assets/core.js',marker='\n/* RELAY GENERATED TEXT CRYPTO BUNDLE */\n';
const core=(await fs.readFile(dest,'utf8')).split(marker)[0];
const result=await build({entryPoints:['text-crypto.mjs'],bundle:true,platform:'browser',format:'iife',globalName:'RelayTextCrypto',legalComments:'inline',write:false});
await fs.writeFile(dest,core+marker+result.outputFiles[0].text);
