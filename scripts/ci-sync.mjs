import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateRegistry} from './registry.mjs';
import {release} from './release.mjs';
const registry=JSON.parse(readFileSync('catalog/registry.json','utf8'));
validateRegistry(registry);
// Production sources must be reviewed explicitly in source control.
const allowed=new Set(['https://previe-i3b3l.vercel.app/project.json','https://acerte-i3b3l.vercel.app/project.json']);
for(const p of registry.projects)if(p.enabled&&!allowed.has(p.manifest))throw Error('Source requires review: '+p.id);
const apply=process.argv.includes('--apply');
if(apply&&(process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_REF!=='refs/heads/main'))throw Error('Writes restricted to main CI');
const result=await release(registry,{apply});
console.log(JSON.stringify(result,null,2));
if(result.status==='blocked')process.exitCode=1;
if(apply&&result.status==='applied'){
 const paths=new Set(['index.html','sitemap.xml',...registry.projects.flatMap(p=>[p.catalog,p.detail])]);
 for(const p of result.changes){if(!paths.has(p))throw Error('Unexpected output: '+p);execFileSync('git',['add','-A','--',p],{stdio:'inherit'})}
}
