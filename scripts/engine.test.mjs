import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {synchronize} from './engine.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-v9-'));
const project=id=>({id,name:id+'.',enabled:true,url:'https://'+id+'.example.com/',manifest:'https://'+id+'.example.com/project.json',catalog:'catalog/'+id+'.json',detail:'projetos/'+id+'/index.html'});
const a=project('alpha'),b=project('beta'),c={...project('gamma'),enabled:false};
const registry={schema:1,projects:[a,b,c]};
const manifest=(p,version=1)=>({schema:1,id:p.id,status:'published',approved:true,version,url:p.url,summary:'Synthetic test',features:[{title:'Test',description:'Test only'}]});
const write=(p,m)=>writeFileSync(join(base,p.catalog),JSON.stringify(m));
const read=p=>JSON.parse(readFileSync(join(base,p.catalog),'utf8'));
const response=m=>new Response(JSON.stringify(m),{headers:{'content-type':'application/json'}});
let calls=[];
try{
 mkdirSync(join(base,'catalog'));write(a,manifest(a));write(b,manifest(b));
 const run=(ma,mb,check=false)=>synchronize(registry,{base,check,fetcher:async url=>{calls.push(url);if(url===a.manifest)return response(ma);if(url===b.manifest)return mb instanceof Error?Promise.reject(mb):response(mb);throw Error('Disabled project fetched')}});
 let r=await run(manifest(a,2),manifest(b,2),true);assert.deepEqual(r.map(x=>x.status),['pending','pending']);assert.equal(read(a).version,1);console.log('PASS read-only mode');
 r=await run(manifest(a,2),new Error('offline'));assert.deepEqual(r.map(x=>x.status),['updated','rejected']);assert.equal(read(a).version,2);assert.equal(read(b).version,1);console.log('PASS failure isolation and last valid catalog');
 r=await run(manifest(a,1),{...manifest(b,2),approved:false});assert.deepEqual(r.map(x=>x.status),['rejected','rejected']);assert.equal(read(a).version,2);assert.equal(read(b).version,1);console.log('PASS downgrade and unapproved rejection');
 r=await run({...manifest(a,2),summary:'conflict'},manifest(b,2));assert.deepEqual(r.map(x=>x.status),['rejected','updated']);console.log('PASS version conflict and independent update');
 r=await run(manifest(a,2),manifest(b,2));assert.deepEqual(r.map(x=>x.status),['unchanged','unchanged']);console.log('PASS idempotency');
 assert.ok(!calls.includes(c.manifest));console.log('PASS disabled project not fetched');
 await assert.rejects(synchronize({schema:1,projects:[a,a]},{base}),/Invalid project/);console.log('PASS duplicate project rejection');
 await assert.rejects(synchronize({schema:1,projects:[{...a,catalog:'../escape.json'}]},{base}),/Invalid project paths/);console.log('PASS path traversal rejection');
 r=await run({...manifest(a,3),id:'beta'},manifest(b,2));assert.equal(r[0].status,'rejected');console.log('PASS cross-project identity rejection');
 console.log('9/9 scenarios passed');
}finally{rmSync(base,{recursive:true,force:true})}
