import {readFileSync} from 'node:fs';
export function validateRegistry(data){
 if(data?.schema!==1||!Array.isArray(data.projects)||data.projects.length>50)throw Error('Invalid registry');
 const ids=new Set(), origins=new Set();
 for(const p of data.projects){
 if(!p||typeof p.id!=='string'||!/^[a-z][a-z0-9-]{0,39}$/.test(p.id)||ids.has(p.id)||typeof p.enabled!=='boolean'||typeof p.name!=='string'||!p.name.trim()||p.name.length>60)throw Error('Invalid project identity');
 ids.add(p.id);
 const u=new URL(p.url);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||p.url!==u.href||origins.has(u.origin)||p.manifest!==u.origin+'/project.json')throw Error('Invalid origin or manifest');
 origins.add(u.origin);
 if(p.catalog!=='catalog/'+p.id+'.json'||p.detail!=='projetos/'+p.id+'/index.html')throw Error('Invalid project paths');
 }
 return data.projects.filter(p=>p.enabled);
}
export function loadRegistry(path=new URL('../catalog/registry.json',import.meta.url)){return validateRegistry(JSON.parse(readFileSync(path,'utf8')))}
if(process.argv[1]&&new URL(import.meta.url).pathname.endsWith('/registry.mjs')&&process.argv[1].endsWith('registry.mjs'))console.log('Enabled projects: '+loadRegistry().map(p=>p.id).join(', '));
