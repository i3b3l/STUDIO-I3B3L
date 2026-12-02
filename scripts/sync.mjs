import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8').replace(/^\uFEFF/,'');
const parse=s=>JSON.parse(s);
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function valid(m){if(m.schema!==1||m.id!=='previe'||m.status!=='published'||m.approved!==true||m.url!=='https://previe-i3b3l.vercel.app/'||!Number.isSafeInteger(m.version)||m.version<1)throw Error('Manifest not approved or invalid');const str=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\u0000-\u001f]/.test(s);if(!str(m.summary,240)||!Array.isArray(m.features)||m.features.length<1||m.features.length>8||!m.features.every(f=>str(f.title,48)&&str(f.description,220)))throw Error('Invalid content');return m}
const old=valid(parse(read('catalog/previe.json')));
let m=old;
if(process.argv.includes('--remote')){
const url='https://previe-i3b3l.vercel.app/project.json';
const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000),cache:'no-store'});
if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Published manifest unavailable');
const data=await r.text();if(data.length>20000)throw Error('Manifest too large');
m=valid(parse(data));if(m.version<old.version)throw Error('Older version rejected');if(m.version===old.version&&JSON.stringify(m)!==JSON.stringify(old))throw Error('Version conflict');
}
const replace=(s,re,v)=>{if(!re.test(s))throw Error('Missing template region');return s.replace(re,()=>v)};
let home=read('index.html'),detail=read('projetos/previe/index.html');
home=replace(home,/<h3>previe\.<\/h3><p>[^<]*<\/p>/,'<h3>previe.</h3><p>'+esc(m.summary)+'</p>');
detail=replace(detail,/<section class="features" aria-label="Funcionalidades">[\s\S]*?<\/section>/,'<section class="features" aria-label="Funcionalidades">'+m.features.map(f=>'<div class="feature"><h2>'+esc(f.title)+'</h2><p>'+esc(f.description)+'</p></div>').join('')+'</section>');
if(process.argv.includes('--check')){if(home!==read('index.html')||detail!==read('projetos/previe/index.html'))throw Error('Generated content differs');console.log('Catalog and HTML consistent');}else{for(const [p,s] of [['index.html',home],['projetos/previe/index.html',detail],['catalog/previe.json',JSON.stringify(m,null,2)+'\n']]){if(read(p)!==s)writeFileSync(resolve(root,p),s,'utf8')}console.log('Catalog synchronized: '+m.version)}
