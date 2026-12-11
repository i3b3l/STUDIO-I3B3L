import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateRegistry} from './registry.mjs';
import {validateManifest} from './engine.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const origin='https://i3b3l.vercel.app';
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function replace(s,re,value){if(!re.test(s))throw Error('Missing template region: '+re);return s.replace(re,()=>value)}
const acerteVisual='<div class="visual" aria-hidden="true"><div class="phone acerte-phone"><div class="phone-top"><span>acerte<span class="acerte-dot">.</span></span><span>◐</span></div><div class="screen acerte-screen"><div class="acerte-preview-caption">Seus próximos desafios</div><div class="acerte-goal"><strong>SEMED</strong><small>Secretaria escolar</small></div><div class="acerte-goal"><strong>SEMUSA</strong><small>Endemias</small></div><div class="acerte-goal"><strong>IPAM</strong><small>Informática</small></div></div><div class="phone-bottom">Concursos · datas das provas</div></div><div class="tile acerte-tile"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" focusable="false"><rect width="100" height="100" rx="25" fill="#248A3D"/><g transform="translate(11 11) scale(.78)" fill="#fff"><circle cx="26" cy="36" r="5"/><circle cx="26" cy="64" r="5"/><path d="M44 49 L56 61 L78 32" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></svg></div><small>Ilustração conceitual</small></div>';
export function generate(registry,base=root){
 const projects=validateRegistry(registry);
 const read=p=>readFileSync(resolve(base,p),'utf8');
 const home=read('templates/home.html'), template=read('templates/detail.html');
 const entries=projects.map(p=>({p,m:validateManifest(JSON.parse(read(p.catalog)),p)}));
 const card=home.match(/<article class="project">[\s\S]*?<\/article>/)?.[0];if(!card)throw Error('Missing card template');
 const features=m=>'<section class="features" aria-label="Funcionalidades">'+m.features.map(f=>'<div class="feature"><h2>'+esc(f.title)+'</h2><p>'+esc(f.description)+'</p></div>').join('')+'</section>';
 const cards=entries.map(({p,m},i)=>{
 if(p.id==='previe')return replace(replace(card,/<span class="index">[^<]*<\/span>/,'<span class="index">'+String(i+1).padStart(2,'0')+' · Web app</span>'),/<h3>previe\.<\/h3><p>[^<]*<\/p>/,'<h3>previe.</h3><p>'+esc(m.summary)+'</p>');
 if(p.id==='acerte')return '<article class="project acerte-project"><div class="info"><span class="index">'+String(i+1).padStart(2,'0')+' · Web app</span><h3>'+esc(p.name)+'</h3><p>'+esc(m.summary)+'</p><div class="links"><a class="cta" href="'+esc(p.url)+'">Abrir '+esc(p.name)+' <span aria-hidden="true">↗</span></a><a class="details" href="'+esc(p.detail)+'">Conhecer projeto</a></div></div>'+acerteVisual+'</article>';
 return '<article class="project generic-project"><div class="info"><span class="index">'+String(i+1).padStart(2,'0')+' &middot; Web app</span><h3>'+esc(p.name)+'</h3><p>'+esc(m.summary)+'</p><div class="links"><a class="cta" href="'+esc(p.url)+'">Abrir '+esc(p.name)+'</a><a class="details" href="'+esc(p.detail)+'">Conhecer projeto</a></div></div><div class="visual" aria-hidden="true"><div class="tile">'+esc(p.name)+'</div></div></article>';
 });
 const outputs=new Map();
 const section=/<article class="project">[\s\S]*?<\/article>(?:<article class="project">[\s\S]*?<\/article>)*/;
 let homePage=replace(home,section,cards.join(''));
 homePage=replace(homePage,/<span class="sub">01 — 2026<\/span>/,'<span class="sub">'+String(entries.length).padStart(2,'0')+' — 2026</span>');
 const studioDescription='Conheça o i3b3l studio., estúdio digital independente de projetos autorais.';
 for(const [attr,key] of [['name','description'],['property','og:description']])homePage=replace(homePage,new RegExp('<meta '+attr+'="'+key+'" content="[^"]*">'),'<meta '+attr+'="'+key+'" content="'+studioDescription+'">');
 outputs.set('index.html',homePage);
 for(const {p,m} of entries){
 if(p.id==='previe'){outputs.set(p.detail,replace(template,/<section class="features" aria-label="Funcionalidades">[\s\S]*?<\/section>/,features(m)));continue;}
 let page=template;
 const title=esc(p.name+' | i3b3l studio.'), summary=esc(m.summary), url=origin+'/projetos/'+p.id+'/';
 page=replace(page,/<title>[^<]*<\/title>/,'<title>'+title+'</title>');
 for(const [attr,key,val] of [['name','description',summary],['property','og:title',title],['property','og:description',summary],['property','og:url',url],['property','og:image',origin+'/assets/og-studio.png']]){
 const re=new RegExp('<meta '+attr+'="'+key+'" content="[^"]*">');page=replace(page,re,'<meta '+attr+'="'+key+'" content="'+val+'">');
 }
 page=replace(page,/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+url+'">');
 page=replace(page,/<h1>previe\.<\/h1><p>[^<]*<\/p><a class="cta" href="[^"]*">[^<]*<\/a>/,'<h1>'+esc(p.name)+'</h1><p>'+(p.id==='acerte'?'Aprenda enquanto pratica. Desenvolva seus conhecimentos resolvendo questões no seu ritmo.':summary)+'</p><a class="cta" href="'+esc(p.url)+'">Abrir aplicativo <span aria-hidden="true">↗</span></a>');
 if(p.id==='acerte')page=replace(page,/<section class="detail-hero">/,'<section class="detail-hero acerte-detail">');
 if(p.id==='acerte')page=replace(page,/<article class="project">[\s\S]*?<\/article>/,'<article class="project acerte-project"><div class="info"><span class="index">Web app · 2026</span><h3>:✓</h3><p>Transforme cada questão em uma oportunidade de aprender.</p></div>'+acerteVisual+'</article>');
 else page=replace(page,/<article class="project">[\s\S]*?<\/article>/,'<article class="project generic-project"><div class="info"><h3>'+esc(p.name)+'</h3><p>'+summary+'</p></div><div class="visual" aria-hidden="true"><div class="tile">'+esc(p.name)+'</div></div></article>');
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
