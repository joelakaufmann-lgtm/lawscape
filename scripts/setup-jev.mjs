// Keep credentials out of arguments, browser storage, history and output.
import { readFile, writeFile, chmod } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
const path=new URL('../.dev.vars',import.meta.url);
if(!process.stdin.isTTY)throw new Error('Run npm run jev:setup from an interactive terminal.');
const current=await readFile(path,'utf8').catch(error=>{
  if(error.code!=='ENOENT')throw error;
  return readFile(new URL('../.dev.vars.example',import.meta.url),'utf8');
});
const rl=createInterface({input:process.stdin,output:new Writable({write(_chunk,_encoding,done){done();}}),terminal:true});
process.stdout.write('TypeSafe API key for local LawScape (hidden, Enter cancels)  ');
rl.question('',async answer=>{
  rl.close();
  console.log('');
  const key=answer.trim();
  if(!key)return;
  if(!/^[A-Za-z0-9._=+\/-]+$/.test(key))throw new Error('Invalid key characters. No changes saved.');
  const updated=current.replace(/^\s*#?\s*TYPESAFE_API_KEY\s*=.*$/gm,'').trimEnd()+'\nTYPESAFE_API_KEY='+key+'\n';
  await writeFile(path,updated,{mode:0o600});
  await chmod(path,0o600);
  console.log('Saved in .dev.vars. Restart the local Worker with npm run online:dev.');
});
