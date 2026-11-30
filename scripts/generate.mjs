import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateRegistry} from './registry.mjs';
import {validateManifest} from './engine.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const origin='https://i3b3l.vercel.app';
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function replace(s,re,value){if(!re.test(s))throw Error('Missing template region: '+re);return s.replace(re,()=>value)}
export function generate(registry,base=root){
 const projects=validateRegistry(registry);
 const read=p=>readFileSync(resolve(base,p),'utf8');
 const home=read('templates/home.html'), template=read('templates/detail.html');
 const entries=projects.map(p=>({p,m:validateManifest(JSON.parse(read(p.catalog)),p)}));
 const card=home.match(/<article class="project">[\s\S]*?<\/article>/)?.[0];if(!card)throw Error('Missing card template');
 const features=m=>'<section class="features" aria-label="Funcionalidades">'+m.features.map(f=>'<div class="feature"><h2>'+esc(f.title)+'</h2><p>'+esc(f.description)+'</p></div>').join('')+'</section>';
 const cards=entries.map(({p,m},i)=>{
 if(p.id==='previe')return replace(card,/<h3>previe\.<\/h3><p>[^<]*<\/p>/,'<h3>previe.</h3><p>'+esc(m.summary)+'</p>');
 return '<article class="project generic-project"><div class="info"><span class="index">'+String(i+1).padStart(2,'0')+' &middot; Web app</span><h3>'+esc(p.name)+'</h3><p>'+esc(m.summary)+'</p><div class="links"><a class="cta" href="'+esc(p.url)+'">Abrir '+esc(p.name)+'</a><a class="details" href="'+esc(p.detail)+'">Conhecer projeto</a></div></div><div class="visual" aria-hidden="true"><div class="tile">'+esc(p.name)+'</div></div></article>';
 });
 const outputs=new Map();
 const section=/<article class="project">[\s\S]*?<\/article>(?:<article class="project">[\s\S]*?<\/article>)*/;
 outputs.set('index.html',replace(home,section,cards.join('')));
 for(const {p,m} of entries){
 if(p.id==='previe'){outputs.set(p.detail,replace(template,/<section class="features" aria-label="Funcionalidades">[\s\S]*?<\/section>/,features(m)));continue;}
 let page=template;
 const title=esc(p.name+' | i3b3l studio.'), summary=esc(m.summary), url=origin+'/projetos/'+p.id+'/';
 page=replace(page,/<title>[^<]*<\/title>/,'<title>'+title+'</title>');
 for(const [attr,key,val] of [['name','description',summary],['property','og:title',title],['property','og:description',summary],['property','og:url',url],['property','og:image',origin+'/assets/og-studio.png']]){
 const re=new RegExp('<meta '+attr+'="'+key+'" content="[^"]*">');page=replace(page,re,'<meta '+attr+'="'+key+'" content="'+val+'">');
 }
 page=replace(page,/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+url+'">');
 page=replace(page,/<h1>previe\.<\/h1><p>[^<]*<\/p><a class="cta" href="[^"]*">[^<]*<\/a>/,'<h1>'+esc(p.name)+'</h1><p>'+summary+'</p><a class="cta" href="'+esc(p.url)+'">Abrir aplicativo</a>');
 page=replace(page,/<article class="project">[\s\S]*?<\/article>/,'<article class="project generic-project"><div class="info"><h3>'+esc(p.name)+'</h3><p>'+summary+'</p></div><div class="visual" aria-hidden="true"><div class="tile">'+esc(p.name)+'</div></div></article>');
 page=replace(page,/<section class="features" aria-label="Funcionalidades">[\s\S]*?<\/section>/,features(m));
 outputs.set(p.detail,page);
 }
 outputs.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url>'+entries.map(({p})=>'<url><loc>'+origin+'/projetos/'+p.id+'/</loc></url>').join('')+'</urlset>\n');
 return outputs;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const registry=JSON.parse(readFileSync(resolve(root,'catalog/registry.json'),'utf8'));
 const outputs=generate(registry);let changed=0;
 for(const [p,s] of outputs){const path=resolve(root,p);if(!existsSync(path)||readFileSync(path,'utf8')!==s){changed++;console.log('Pending: '+p);if(process.argv.includes('--apply')){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,s,'utf8')}}}
 console.log('Generated plan: '+outputs.size+' files, '+changed+' changes');
}
