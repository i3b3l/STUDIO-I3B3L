import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {performance} from 'node:perf_hooks';
import {release} from './release.mjs';
import {validateRegistry} from './registry.mjs';
import {fetchManifest} from './engine.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-scale-'));
try{
 for(const f of ['templates/home.html','templates/detail.html']){mkdirSync(dirname(join(base,f)),{recursive:true});cpSync(f,join(base,f))}
 mkdirSync(join(base,'catalog'));
 const projects=Array.from({length:50},(_,i)=>{const id='test-'+i,url='https://'+id+'.example.com/';return {id,name:id,enabled:true,url,manifest:url+'project.json',catalog:'catalog/'+id+'.json',detail:'projetos/'+id+'/index.html'}});
 const manifest=(p,v)=>({schema:1,id:p.id,url:p.url,status:'published',approved:true,version:v,summary:'Synthetic only',features:[{title:'Test',description:'Example'}]});
 const registry={schema:1,projects};
 for(const p of projects)writeFileSync(join(base,p.catalog),JSON.stringify(manifest(p,1)));
 const map=new Map(projects.map(p=>[p.manifest,p]));
 const response=m=>new Response(JSON.stringify(m),{headers:{'content-type':'application/json'}});
 const fetcher=async u=>response(manifest(map.get(u),2));
 const t=performance.now(),rss=process.memoryUsage().rss;
 const r=await release(registry,{base,fetcher,apply:true});
 assert.equal(r.status,'applied');assert.equal(r.results.length,50);assert.equal(r.changes.length,102);
 assert.equal((readFileSync(join(base,'index.html'),'utf8').match(/<article class="project generic-project">/g)||[]).length,50);
 console.log('PASS 50 products, 102 outputs; elapsed_ms='+Math.round(performance.now()-t)+'; rss_before_mib='+Math.round(rss/1048576)+'; rss_after_mib='+Math.round(process.memoryUsage().rss/1048576));
 const r2=await release(registry,{base,fetcher,apply:true});assert.deepEqual(r2.changes,[]);console.log('PASS 50-product idempotency');
 const prior=readFileSync(join(base,'index.html'),'utf8');
 const blocked=await release(registry,{base,apply:true,fetcher:async u=>u===projects[25].manifest?new Response('',{status:503}):response(manifest(map.get(u),3))});
 assert.equal(blocked.status,'blocked');assert.equal(readFileSync(join(base,'index.html'),'utf8'),prior);for(const p of projects)assert.equal(JSON.parse(readFileSync(join(base,p.catalog),'utf8')).version,2);console.log('PASS source failure preserves all 50 catalogs');
 assert.throws(()=>validateRegistry({schema:1,projects:[...projects,{...projects[0],id:'extra'}]}),/Invalid registry/);console.log('PASS registry capacity limit');
 const p=projects[0];
 assert.throws(()=>validateRegistry({schema:1,projects:[{...p,manifest:'https://other.example.com/project.json'}]}),/Invalid origin/);console.log('PASS mismatched manifest origin');
 await assert.rejects(fetchManifest(p,async()=>new Response('x'.repeat(20001),{headers:{'content-type':'application/json'}})),/too large/);console.log('PASS oversized response');
 await assert.rejects(fetchManifest(p,async()=>new Response('invalid',{headers:{'content-type':'application/json'}})));console.log('PASS malformed JSON');
 await assert.rejects(fetchManifest(p,async()=>new Response('{}',{headers:{'content-type':'text/html'}})),/invalid content type/);console.log('PASS wrong content type');
 await assert.rejects(fetchManifest(p,async()=>response({...manifest(p,3),features:[null]})),/Invalid or unapproved/);console.log('PASS malformed feature');
}finally{rmSync(base,{recursive:true,force:true})}
