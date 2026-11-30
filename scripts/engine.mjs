import {readFileSync,writeFileSync,renameSync,unlinkSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {loadRegistry,validateRegistry} from './registry.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const str=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
export function validateManifest(m,p){
 if(!m||m.schema!==1||m.id!==p.id||m.url!==p.url||m.status!=='published'||m.approved!==true||!Number.isSafeInteger(m.version)||m.version<1||!str(m.summary,240)||!Array.isArray(m.features)||m.features.length<1||m.features.length>8||!m.features.every(f=>f&&str(f.title,48)&&str(f.description,220)))throw Error('Invalid or unapproved manifest');
 return {schema:1,id:p.id,status:'published',approved:true,version:m.version,url:p.url,summary:m.summary,features:m.features.map(f=>({title:f.title,description:f.description}))};
}
export async function fetchManifest(p,fetcher=fetch){
 const r=await fetcher(p.manifest,{redirect:'error',signal:AbortSignal.timeout(10000),cache:'no-store'});
 if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Source unavailable or invalid content type');
 const reader=r.body.getReader();let length=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>20000)throw Error('Manifest too large');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});}
 return validateManifest(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))),p);
}
export async function synchronize(registry,{base=root,fetcher=fetch,check=false}={}){
 const projects=validateRegistry(registry);const results=[];
 const canonical=realpathSync(base);
 for(const p of projects){
 try{
 const path=resolve(base,p.catalog);const rel=relative(canonical,realpathSync(path));if(rel.startsWith('..')||isAbsolute(rel))throw Error('Catalog outside workspace');
 const old=validateManifest(JSON.parse(readFileSync(path,'utf8')),p);
 const next=await fetchManifest(p,fetcher);
 if(next.version<old.version)throw Error('Older version rejected');
 const changed=JSON.stringify(next)!==JSON.stringify(old);
 if(next.version===old.version&&changed)throw Error('Version conflict');
 if(changed&&!check){const temp=resolve(dirname(path),'.studio-'+randomUUID()+'.tmp');try{writeFileSync(temp,JSON.stringify(next,null,2)+'\n',{encoding:'utf8',flag:'wx'});renameSync(temp,path)}finally{try{unlinkSync(temp)}catch{}}}
 results.push({id:p.id,status:changed?(check?'pending':'updated'):'unchanged',version:next.version});
 }catch(e){results.push({id:p.id,status:'rejected',reason:e.message});}
 }
 return results;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const registry={schema:1,projects:loadRegistry()};
 // V9.2 is deliberately read-only by default; publishing stays with V8.
 const results=await synchronize(registry,{check:!process.argv.includes('--apply')});
 console.log(JSON.stringify(results,null,2));if(results.some(r=>r.status==='rejected'))process.exitCode=1;
}
