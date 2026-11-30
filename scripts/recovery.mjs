import {readFileSync,writeFileSync,mkdirSync,rmSync,renameSync,lstatSync,openSync,closeSync,fsyncSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
const journal='.studio-recovery.json';
const allowed=/^(?:index\.html|sitemap\.xml|catalog\/[a-z][a-z0-9-]{0,39}\.json|projetos\/[a-z][a-z0-9-]{0,39}\/index\.html)$/;
function stat(p){try{return lstatSync(p)}catch(e){if(e.code==='ENOENT')return null;throw e}}
function safe(base,p){if(!allowed.test(p))throw Error('Invalid recovery path');let x=base;for(const part of p.split('/')){x=join(x,part);if(stat(x)?.isSymbolicLink())throw Error('Recovery symlink rejected')}return x}
function durable(path,bytes){mkdirSync(dirname(path),{recursive:true});const tmp=path+'.'+randomUUID()+'.tmp';try{const fd=openSync(tmp,'wx');try{writeFileSync(fd,bytes);fsyncSync(fd)}finally{closeSync(fd)}renameSync(tmp,path)}finally{rmSync(tmp,{force:true})}}
const digest=b=>createHash('sha256').update(b).digest('hex');
const lockPath=base=>join(base,journal);
export function pending(base){return !!stat(lockPath(base))}
export function begin(base,changes){
 const entries=changes.map(c=>{safe(base,c.p);return {p:c.p,before:c.before===null?null:c.before.toString('base64'),hash:c.before===null?null:digest(c.before)}});
 const path=lockPath(base);
 // Exclusive creation prevents a second writer. No output is touched until the journal is flushed.
 const fd=openSync(path,'wx');try{writeFileSync(fd,JSON.stringify({schema:1,pid:process.pid,entries}));fsyncSync(fd)}finally{closeSync(fd)}
}
export function finish(base){rmSync(lockPath(base))}
export function recover(base,{owner=false}={}){
 const path=lockPath(base),s=stat(path);if(!s)return false;if(!s.isFile()||s.isSymbolicLink()||s.size>20_000_000)throw Error('Invalid recovery journal');
 const j=JSON.parse(readFileSync(path,'utf8'));if(j.schema!==1||!Number.isSafeInteger(j.pid)||j.pid<=0||!Array.isArray(j.entries)||j.entries.length>102)throw Error('Invalid recovery journal');
 if(!(owner&&j.pid===process.pid)){try{process.kill(j.pid,0);throw Error('Release process still active')}catch(e){if(e.code!=='ESRCH')throw e}}
 const seen=new Set();const entries=j.entries.map(e=>{const dest=safe(base,e.p);if(seen.has(e.p))throw Error('Duplicate recovery path');seen.add(e.p);const bytes=e.before===null?null:Buffer.from(e.before,'base64');if(bytes===null?e.hash!==null:digest(bytes)!==e.hash)throw Error('Recovery checksum mismatch');return {dest,bytes}});
 for(const e of entries.reverse()){if(e.bytes===null)rmSync(e.dest,{force:true});else durable(e.dest,e.bytes)}
 finish(base);return true;
}
