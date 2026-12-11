import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {release} from './release.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-release-test-'));
const registry=JSON.parse(readFileSync('catalog/registry.json','utf8'));
const target=registry.projects.find(p=>p.id==='previe'&&p.enabled);
assert.ok(target,'previe baseline required');
const others=registry.projects.filter(p=>p.enabled&&p.id!==target.id);
const files=['index.html',target.detail,'sitemap.xml',target.catalog,...others.flatMap(p=>[p.detail,p.catalog])];
const snapshot=()=>files.map(f=>readFileSync(join(base,f),'utf8'));
try{
 for(const f of [...files, 'templates/home.html', 'templates/detail.html']){mkdirSync(dirname(join(base,f)),{recursive:true});cpSync(f,join(base,f))}
 const before=snapshot(),m=JSON.parse(before[3]);
 const next={...m,version:m.version+1,summary:'Synthetic release only'};
 const sources=new Map(others.map(p=>[p.manifest,JSON.parse(readFileSync(join(base,p.catalog),'utf8'))]));
 const fetcher=async url=>new Response(JSON.stringify(url===target.manifest?next:sources.get(url)),{headers:{'content-type':'application/json'}});
 let r=await release(registry,{base,fetcher});assert.equal(r.status,'planned');assert.ok(r.changes.includes('index.html'));assert.deepEqual(snapshot(),before);console.log('PASS dry run');
 r=await release(registry,{base,fetcher:async()=>new Response('',{status:503}),apply:true});assert.equal(r.status,'blocked');assert.deepEqual(snapshot(),before);console.log('PASS unavailable source blocks release');
 let count=0;await assert.rejects(release(registry,{base,fetcher,apply:true,writer:(p,b)=>{if(++count===2)throw Error('synthetic write failure');writeFileSync(p,b)}}),/Release reverted/);assert.deepEqual(snapshot(),before);console.log('PASS rollback after partial write');
 r=await release(registry,{base,fetcher,apply:true});assert.equal(r.status,'applied');assert.ok(snapshot()[0].includes(next.summary));assert.equal(JSON.parse(snapshot()[3]).version,next.version);console.log('PASS integrated update');
 r=await release(registry,{base,fetcher,apply:true});assert.deepEqual(r.changes,[]);console.log('PASS no duplicate changes');
 const p={id:'hidden',name:'hidden.',enabled:false,url:'https://hidden.example.com/',manifest:'https://hidden.example.com/project.json',catalog:'catalog/hidden.json',detail:'projetos/hidden/index.html'};
 mkdirSync(dirname(join(base,p.detail)),{recursive:true});writeFileSync(join(base,p.detail),'old page');
 r=await release({schema:1,projects:[...registry.projects,p]},{base,fetcher,apply:true});assert.ok(!existsSync(join(base,p.detail)));console.log('PASS disabled page removal');
}finally{rmSync(base,{recursive:true,force:true})}
