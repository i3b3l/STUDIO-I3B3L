import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(), files=['index.html','projetos/previe/index.html','catalog/previe.json','scripts/sync.mjs'];
const base=JSON.parse(readFileSync('catalog/previe.json','utf8'));
const cases=[
['unchanged',base,200,true],
['new approved',{...base,version:base.version+1,features:[...base.features.slice(0,7),{title:'<script>test</script>',description:'Synthetic only'}]},200,true],
['unapproved',{...base,version:base.version+1,approved:false},200,false],
['draft',{...base,version:base.version+1,status:'draft'},200,false],
['old',{...base,version:0},200,false],
['conflict',{...base,summary:'changed'},200,false],
['wrong URL',{...base,version:base.version+1,url:'https://example.com/'},200,false],
['missing',base,404,false],
['bad JSON','invalid',200,false]
];
for(const [name,data,status,ok] of cases){
 const dir=mkdtempSync(join(tmpdir(),'studio-test-'));
 try{
 for(const f of files){mkdirSync(join(dir,f,'..'),{recursive:true});cpSync(join(root,f),join(dir,f));}
 const before=files.map(f=>readFileSync(join(dir,f),'utf8'));
 const body=typeof data==='string'?data:JSON.stringify(data);
 writeFileSync(join(dir,'mock.mjs'),'globalThis.fetch=async()=>new Response('+JSON.stringify(body)+',{status:'+status+',headers:{"content-type":"application/json"}});');
 const r=spawnSync(process.execPath,['--import',pathToFileURL(join(dir,'mock.mjs')).href,join(dir,'scripts/sync.mjs'),'--remote'],{encoding:'utf8'});
 assert.equal(r.status===0,ok,name+': '+r.stderr);
 if(!ok)files.forEach((f,i)=>assert.equal(readFileSync(join(dir,f),'utf8'),before[i],name+' modified '+f));
 if(name==='new approved'){const html=readFileSync(join(dir,files[1]),'utf8');assert.ok(html.includes('&lt;script&gt;test&lt;/script&gt;'));assert.ok(!html.includes('<script>test</script>'));}
 console.log('PASS '+name);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
