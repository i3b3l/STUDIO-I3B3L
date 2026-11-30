import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {begin,recover,pending} from './recovery.mjs';
const base=mkdtempSync(join(tmpdir(),'studio-recovery-'));
try{
 const home=join(base,'index.html'), site=join(base,'sitemap.xml'), journal=join(base,'.studio-recovery.json');
 writeFileSync(home,'original');
 const moduleUrl=new URL('./recovery.mjs',import.meta.url).href;
 const child=spawnSync(process.execPath,['--input-type=module','-e',`import {begin} from ${JSON.stringify(moduleUrl)}; import {writeFileSync} from 'node:fs'; import {join} from 'node:path'; const b=process.argv[1];begin(b,[{p:'index.html',before:Buffer.from('original')},{p:'sitemap.xml',before:null}]);writeFileSync(join(b,'index.html'),'partial');writeFileSync(join(b,'sitemap.xml'),'new');process.exit(73);`,base],{encoding:'utf8'});
 assert.equal(child.status,73,child.stderr);assert.equal(readFileSync(home,'utf8'),'partial');assert.ok(pending(base));console.log('PASS abrupt child termination leaves journal');
 assert.equal(recover(base),true);assert.equal(readFileSync(home,'utf8'),'original');assert.ok(!existsSync(site));assert.ok(!pending(base));console.log('PASS restore after process termination');
 assert.equal(recover(base),false);console.log('PASS recovery idempotency');
 begin(base,[{p:'index.html',before:Buffer.from('original')}]);assert.throws(()=>begin(base,[]),/EEXIST/);assert.throws(()=>recover(base),/still active/);console.log('PASS concurrent writer exclusion');
 let j=JSON.parse(readFileSync(journal,'utf8'));j.entries[0].hash='invalid';writeFileSync(journal,JSON.stringify(j));assert.throws(()=>recover(base,{owner:true}),/checksum/);assert.equal(readFileSync(home,'utf8'),'original');console.log('PASS corrupted journal rejected');
 rmSync(journal);assert.throws(()=>begin(base,[{p:'../outside',before:null}]),/Invalid recovery path/);console.log('PASS unsafe recovery path rejected');
}finally{rmSync(base,{recursive:true,force:true})}
