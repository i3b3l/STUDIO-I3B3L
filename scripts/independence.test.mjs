import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {release} from './release.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-independent-'));
try{
 for(const f of ['templates/home.html','templates/detail.html','index.html','sitemap.xml','projetos/previe/index.html']){mkdirSync(dirname(join(base,f)),{recursive:true});cpSync(f,join(base,f))}
 const previe={...JSON.parse(readFileSync('catalog/registry.json','utf8')).projects[0],enabled:false};
 const p={id:'alpha',name:'alpha.',enabled:true,url:'https://alpha.example.com/',manifest:'https://alpha.example.com/project.json',catalog:'catalog/alpha.json',detail:'projetos/alpha/index.html'};
 const m={schema:1,id:p.id,url:p.url,status:'published',approved:true,version:1,summary:'Synthetic product',features:[{title:'Example',description:'Test only'}]};
 mkdirSync(join(base,'catalog'));writeFileSync(join(base,p.catalog),JSON.stringify(m));
 const registry={schema:1,projects:[previe,p]};
 const fetcher=async url=>{assert.equal(url,p.manifest);return new Response(JSON.stringify(m),{headers:{'content-type':'application/json'}})};
 let r=await release(registry,{base,fetcher,apply:true});assert.equal(r.status,'applied');assert.ok(!existsSync(join(base,previe.detail)));assert.ok(existsSync(join(base,p.detail)));assert.ok(!readFileSync(join(base,'index.html'),'utf8').includes('<h3>previe.</h3>'));console.log('PASS disable previe and publish independent synthetic product');
 r=await release(registry,{base,fetcher,apply:true});assert.deepEqual(r.changes,[]);console.log('PASS regeneration without previe page');
 const empty={schema:1,projects:[previe,{...p,enabled:false}]};
 r=await release(empty,{base,fetcher:async()=>{throw Error('Unexpected fetch')},apply:true});assert.equal(r.status,'applied');assert.ok(!existsSync(join(base,p.detail)));assert.ok(!readFileSync(join(base,'index.html'),'utf8').includes('<article class="project">'));console.log('PASS empty active catalog');
}finally{rmSync(base,{recursive:true,force:true})}
