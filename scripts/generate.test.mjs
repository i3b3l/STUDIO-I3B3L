import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {generate} from './generate.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-gen-'));
const registry=JSON.parse(readFileSync('catalog/registry.json','utf8'));
try{
 for(const f of ['index.html','sitemap.xml','templates/home.html','templates/detail.html',...registry.projects.filter(p=>p.enabled).flatMap(p=>[p.detail,p.catalog])]){mkdirSync(dirname(join(base,f)),{recursive:true});cpSync(f,join(base,f))}
 const original=generate(registry,base);
 for(const [p,s] of original)assert.equal(s,readFileSync(join(base,p),'utf8'),p);
 console.log('PASS original site byte-for-byte');
 if(registry.projects.some(p=>p.enabled&&p.id==='acerte')){assert.ok(original.get('index.html').includes('class="project acerte-project"'));assert.ok(original.get('projetos/acerte/index.html').includes('<h3>:✓</h3>'));assert.ok(original.get('projetos/acerte/index.html').includes('class="detail-hero acerte-detail"'));assert.ok(original.get('index.html').includes(String(registry.projects.filter(p=>p.enabled).length).padStart(2,'0')+' — 2026'));console.log('PASS acerte identity and dynamic catalog count');}
 const p={id:'alpha',name:'alpha. <test>',enabled:true,url:'https://alpha.example.com/',manifest:'https://alpha.example.com/project.json',catalog:'catalog/alpha.json',detail:'projetos/alpha/index.html'};
 const m={schema:1,id:p.id,url:p.url,status:'published',approved:true,version:1,summary:'Synthetic <script> only',features:[{title:'A & B',description:'Example'}]};
 writeFileSync(join(base,p.catalog),JSON.stringify(m));
 const multi={schema:1,projects:[...registry.projects,p,{...p,id:'hidden',name:'hidden.',enabled:false,url:'https://hidden.example.com/',manifest:'https://hidden.example.com/project.json',catalog:'catalog/hidden.json',detail:'projetos/hidden/index.html'}]};
 const out=generate(multi,base);
 assert.equal(out.size,original.size+1);assert.ok(out.get('index.html').includes('alpha. &lt;test&gt;'));assert.ok(!out.get('index.html').includes('hidden.'));console.log('PASS card and disabled exclusion');
 const page=out.get(p.detail);assert.ok(page.includes('<title>alpha. &lt;test&gt; | i3b3l studio.</title>'));assert.ok(page.includes('https://i3b3l.vercel.app/projetos/alpha/'));assert.ok(page.includes('Synthetic &lt;script&gt; only'));assert.ok(!page.includes('og-previe.png'));assert.ok(page.includes('A &amp; B'));console.log('PASS page, SEO and escaping');
 assert.ok(out.get('sitemap.xml').includes('/projetos/alpha/'));assert.ok(!out.get('sitemap.xml').includes('/projetos/hidden/'));console.log('PASS sitemap');
 for(const [f,s] of out){mkdirSync(dirname(join(base,f)),{recursive:true});writeFileSync(join(base,f),s)}
 assert.deepEqual(generate(multi,base),out);console.log('PASS deterministic regeneration');
 writeFileSync(join(base,p.catalog),JSON.stringify({...m,approved:false}));assert.throws(()=>generate(multi,base),/Invalid or unapproved/);console.log('PASS unapproved rejection');
}finally{rmSync(base,{recursive:true,force:true})}
