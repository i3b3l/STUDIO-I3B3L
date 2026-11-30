import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {generate} from './generate.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-browser-')), sleep=ms=>new Promise(r=>setTimeout(r,ms));
let browser,ws,server;
try{
 for(const f of ['templates','catalog','assets'])cpSync(f,join(base,f),{recursive:true});
 const registry=JSON.parse(readFileSync('catalog/registry.json','utf8'));
 const p={id:'alpha',name:'alpha. produto independente',enabled:true,url:'https://alpha.example.com/',manifest:'https://alpha.example.com/project.json',catalog:'catalog/alpha.json',detail:'projetos/alpha/index.html'};
 writeFileSync(join(base,p.catalog),JSON.stringify({schema:1,id:p.id,url:p.url,status:'published',approved:true,version:1,summary:'Synthetic product for browser tests',features:[{title:'Example',description:'Test only'}]}));
 for(const [f,s] of generate({schema:1,projects:[...registry.projects,p]},base)){mkdirSync(dirname(join(base,f)),{recursive:true});writeFileSync(join(base,f),s)}
 server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const f=join(base,path==='/'?'index.html':path.slice(1));if(!existsSync(f)||!['/','/index.html','/projetos/previe/index.html','/projetos/alpha/index.html','/assets/studio.js','/assets/studio.css','/assets/icon.svg'].includes(path)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8');res.end(readFileSync(f))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const profile=join(base,'profile');
 const exe=process.env.CHROME_PATH||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
 browser=spawn(exe,['--headless','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const portFile=join(profile,'DevToolsActivePort');for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100);
 const port=readFileSync(portFile,'utf8').split(/\r?\n/)[0];
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
 const c=(method,params={})=>new Promise((r,j)=>{const i=++id;pending.set(i,m=>m.error?j(Error(m.error.message)):r(m.result));ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expression=>{const v=await c('Runtime.evaluate',{expression,returnByValue:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.text);return v.result.value};
 await c('Runtime.enable');await c('Page.enable');
 const origin='http://127.0.0.1:'+server.address().port;
 let n=0,fail=0;
 for(const [w,h] of [[320,568],[390,844],[768,1024],[1366,768]])for(const route of ['/','/projetos/previe/index.html','/projetos/alpha/index.html']){
 await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<768});
 await c('Page.navigate',{url:origin+route});for(let i=0;i<60;i++){if(await ev("document.readyState==='complete' && !!document.querySelector('#theme[aria-pressed]') && location.pathname=== "+JSON.stringify(route)))break;await sleep(50)}
 for(const dark of [false,true]){
 await ev("if(document.body.classList.contains('dark')!=="+dark+")document.querySelector('#theme').click()");
 const result=await ev("({width:innerWidth,doc:document.documentElement.scrollWidth,dark:document.body.classList.contains('dark'),pressed:document.querySelector('#theme').getAttribute('aria-pressed'),cards:[...document.querySelectorAll('.project')].map(e=>({w:e.clientWidth,scroll:e.scrollWidth})),tiles:[...document.querySelectorAll('.tile')].map(e=>({w:e.clientWidth,scroll:e.scrollWidth})),headings:[...document.querySelectorAll('.info h3,.detail-hero h1')].map(e=>({w:e.clientWidth,scroll:e.scrollWidth}))})");
 const ok=result.doc<=w+1&&result.dark===dark&&result.pressed===String(dark)&&[...result.cards,...result.tiles,...result.headings].every(e=>e.scroll<=e.w+1);
 n++;if(!ok)fail++;console.log((ok?'PASS':'FAIL')+' '+w+' '+route+' '+(dark?'dark':'light')+' '+JSON.stringify(result));
 }
 }
 assert.equal(errors.length,0,errors.join(';'));assert.equal(fail,0,fail+' of '+n+' browser checks failed');console.log('PASS '+n+' browser checks');
}finally{ws?.close();browser?.kill();server?.close();await sleep(400);try{rmSync(base,{recursive:true,force:true})}catch{}}
