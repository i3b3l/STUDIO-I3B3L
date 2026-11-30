import {mkdirSync,copyFileSync,cpSync,rmSync,readFileSync,lstatSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {validateRegistry} from './registry.mjs';
const registry=JSON.parse(readFileSync('catalog/registry.json','utf8'));
const active=validateRegistry(registry);
const out='dist';
rmSync(out,{recursive:true,force:true});mkdirSync(out);
for(const p of ['index.html','robots.txt','sitemap.xml',...active.map(p=>p.detail)]){
 if(!lstatSync(p).isFile())throw Error('Invalid public file: '+p);
 mkdirSync(dirname(join(out,p)),{recursive:true});copyFileSync(p,join(out,p));
}
mkdirSync(join(out,'assets'));
for(const p of ['studio.css','studio.js','icon.svg','og-studio.png','og-previe.png'])copyFileSync(join('assets',p),join(out,'assets',p));
console.log('Public build created: '+active.length+' active projects; internal files excluded');
