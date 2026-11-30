import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,cpSync,existsSync,renameSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {validateRegistry} from './registry.mjs';
import {synchronize} from './engine.mjs';
import {generate} from './generate.mjs';
import {pending,begin,finish,recover} from './recovery.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
function safe(base,p){
 let current=base;
 for(const part of p.split('/')){current=join(current,part);if(existsSync(current)&&lstatSync(current).isSymbolicLink())throw Error('Symbolic link rejected: '+p)}
 return current;
}
function atomic(path,bytes){mkdirSync(dirname(path),{recursive:true});const t=path+'.'+randomUUID()+'.tmp';try{writeFileSync(t,bytes,{flag:'wx'});renameSync(t,path)}finally{rmSync(t,{force:true})}}
export async function release(registry,{base=root,fetcher=fetch,apply=false,writer=atomic}={}){
 if(pending(base))throw Error('Pending recovery; explicit recovery required');
 const active=validateRegistry(registry);
 // Keep the existing previe design as a required template for this version.

 const stage=mkdtempSync(join(tmpdir(),'studio-release-'));
 try{
 const inputs=['templates/home.html','templates/detail.html',...active.map(p=>p.catalog)];
 for(const p of new Set(inputs)){const dest=join(stage,p);mkdirSync(dirname(dest),{recursive:true});cpSync(safe(base,p),dest)}
 const results=await synchronize(registry,{base:stage,fetcher});
 if(results.some(r=>r.status==='rejected'))return {status:'blocked',results,changes:[]};
 const outputs=generate(registry,stage);
 for(const p of active)outputs.set(p.catalog,readFileSync(join(stage,p.catalog),'utf8'));
 // Remove only explicitly registered, disabled project pages, never unknown files.
 for(const p of registry.projects.filter(p=>!p.enabled))if(existsSync(safe(base,p.detail)))outputs.set(p.detail,null);
 const changes=[];
 for(const [p,s] of outputs){const path=safe(base,p),before=existsSync(path)?readFileSync(path):null;const after=s===null?null:Buffer.from(s);if(before===null&&after===null||before&&after&&before.equals(after))continue;changes.push({p,path,before,after})}
 if(!apply)return {status:'planned',results,changes:changes.map(c=>c.p)};
 if(changes.length){
 begin(base,changes);
 try{for(const c of changes){if(c.after===null)rmSync(c.path);else writer(c.path,c.after)};finish(base)}
 catch(e){recover(base,{owner:true});throw Error('Release reverted: '+e.message)}
 }
 return {status:'applied',results,changes:changes.map(c=>c.p)};
 }finally{rmSync(stage,{recursive:true,force:true})}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const registry=JSON.parse(readFileSync(resolve(root,'catalog/registry.json'),'utf8'));
 if(process.argv.includes('--apply'))throw Error('Apply disabled in V9.4 CLI; isolated tests only');
 const result=await release(registry);console.log(JSON.stringify(result,null,2));if(result.status==='blocked')process.exitCode=1;
}
