// Regenerate all traces in an isolated JVM. The JavaScript oracle never enters its input.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, delimiter, join, resolve } from 'node:path';
import { checkWaterPack, waterReference } from '../../js/data/water-replay.js';

const folder = import.meta.dirname;
const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const sha = value => createHash('sha256').update(value).digest('hex');
const digest = path => sha(readFileSync(path));
const lock = json(join(folder, 'runtime-lock.json'));
const args = new Set(process.argv.slice(2));
for (const arg of args) assert(['--write', '--suite','--handoff'].includes(arg), 'Unknown option ' + arg);
if (args.has('--write')) assert(args.has('--suite') || args.has('--handoff'), 'Choose --suite or --handoff to update evidence.');
const cache = join(folder, '.cache');
mkdirSync(cache, { recursive:true });
const scratch = mkdtempSync(join(cache, 'batch-'));
const fixture = join(folder, 'fixtures/water-v1.json');
assert.equal(digest(fixture), lock.fixture, 'Acceptance set changed. Review separately before updating the lock.');
const expected = json(fixture);
const inputs = expected.cases.map(({mandate,supplier,deputy}) => ({mandate,supplier,deputy}));
const input = join(scratch, 'inputs.json');
writeFileSync(input, JSON.stringify(inputs));
const allowed = ['PATH','HOME','JAVA_HOME','CLJ_CONFIG','CLJ_CACHE','LANG','TMPDIR'];
const env = Object.fromEntries(allowed.filter(k => process.env[k]).map(k => [k,process.env[k]]));
const cmd = (file,argv,opts={}) => execFileSync(file,argv,{
  cwd:folder, env, encoding:'utf8', maxBuffer:32*1024*1024, timeout:600000, killSignal:'SIGKILL',
  stdio:['ignore','pipe','inherit'],...opts,
});
const simmis = process.env.SIMMIS_DIR ? resolve(process.env.SIMMIS_DIR) : join(cache, 'simmis-'+lock.simmis);
if (!existsSync(simmis) && !process.env.SIMMIS_DIR) {
  const archive = join(scratch, 'sources.tar.gz');
  cmd('curl',['--proto','=https','--proto-redir','=https','-fsSL','--retry','2',
    'https://codeload.github.com/replikativ/simmis/tar.gz/'+lock.simmis,'-o',archive]);
  assert.equal(digest(archive),lock.archive,'Archive hash changed. Inspect the pinned sources before proceeding.');
  const stage = join(scratch,'simmis');
  mkdirSync(stage);
  cmd('tar',['-xzf',archive,'-C',stage,'--strip-components=1']);
  renameSync(stage,simmis);
}
const runtime = join(simmis,'runtime');
for(const [path,hash] of Object.entries(lock.sources)) assert.equal(digest(join(runtime,path)),hash,path);
const spec = '{:deps {pilot/simmis {:local/root '+JSON.stringify(runtime)+'}}}';
const cliEnv = {...env, JAVA_TOOL_OPTIONS:'-Duser.home='+env.HOME};
const cp = cmd('clojure',['-Srepro','-Sdeps',spec,'-Spath'], {env:cliEnv}).trim();
const entries = cp.split(delimiter).map(p=>resolve(folder,p));
assert(entries.includes(join(runtime,'src')), 'Simmis runtime missing from classpath');
const jarPaths = entries.filter(p=>p.endsWith('.jar'));
const jars = Object.fromEntries(jarPaths.map(p=>[basename(p),digest(p)]));
assert.equal(jarPaths.length,Object.keys(jars).length);
assert.deepEqual(jars,lock.jars,'Resolved dependencies changed. Review the classpath before execution.');
const java = env.JAVA_HOME ? join(env.JAVA_HOME,'bin/java') : 'java';
const version = cmd(java,['--version']).split('\n')[0];
assert.match(version,/\b22[. ]/,'Run with the JDK 22 baseline.');
const jvm = (ns,argv,upstream=false) => {
  const home = join(scratch,upstream?'upstream':ns==='lawscape.restart'?argv[0]:'engine');
  mkdirSync(home);
  const paths = upstream ? [...entries.slice(1), join(runtime,'test'), join(runtime,'examples')] : entries;
  const opts = ['-Xmx3g','-Djdk.virtualThreadScheduler.parallelism=32','-Duser.home='+home,
    '-cp',paths.join(delimiter),'clojure.main','-m',ns,...argv];
  return cmd(java,opts,{cwd:upstream?runtime:folder,env:{...env,HOME:home,DVERGR_HOME:join(home,'dvergr')}});
};
if(args.has('--handoff')){
  const phases=['write','reopen'].map(phase=>{
    const stdout=jvm('lawscape.restart',[phase,join(scratch,'store')]);
    const receipt=JSON.parse(stdout.trim().split('\n').at(-1));
    assert.equal(receipt.phase,phase);
    return receipt;
  });
  assert.equal(phases[0].snapshots,2);
  assert.equal(phases[1].matches_uninterrupted,true);
  assert.equal(phases[1].base_unchanged,true);
  assert.deepEqual(phases[1].cases,expected.cases.filter(r=>r.mandate==='exact' && r.supplier==='lien'));
  const receipt={restart_sha256:digest(join(folder,'src/lawscape/restart.clj')),phases};
  const path=join(folder,'evidence/handoff.json');
  if(args.has('--write')){
    mkdirSync(join(folder,'evidence'),{recursive:true});
    writeAtomic(path,JSON.stringify(receipt,null,2)+'\n');
  } else assert.deepEqual(receipt,json(path));
  console.log('PASS · File-backed minute-two snapshots recovered in the second JVM.');
  if(!args.has('--suite')) process.exit(0);
}
let suite;
if(args.has('--suite')) {
  console.log('Running the upstream simulation suite…');
  const out = jvm('is.simm.simulation.suite',[],true);
  const totals = out.match(/Ran (\d+) tests containing (\d+) assertions\.\s+0 failures, 0 errors\./);
  assert(totals,'No passing upstream suite summary');
  suite={tests:Number(totals[1]),assertions:Number(totals[2]),failures:0,errors:0};
  console.log(totals[0]);
}
const started = new Date();
const file = join(scratch,'results.json');
console.log('Executing '+inputs.length+' cases via Dvergr and Simmis, checking Datahike and Foerster…');
jvm('lawscape.water',[input,file]);
const ms = Date.now()-started.valueOf();
const result = json(file);
const pack = {source:'replikativ',schema:expected.schema,cases:result.cases};
assert(checkWaterPack(pack), 'Bad projection. Check the Clojure and JavaScript transitions.');
assert.deepEqual(pack.cases,expected.cases,'Mismatch with the frozen pre-pilot fixture.');
assert.deepEqual(pack.cases,inputs.map(waterReference),'Mismatch with the independent JS reference.');
assert.equal(result.simmis.steps,128);
assert.equal(result.dvergr.proposals,128);
assert.deepEqual(result.dvergr.granted_operations,['water/propose']);
assert.equal(result.datahike.db_with_count,32);
assert.equal(result.datahike.base_unchanged,true);
assert.equal(result.datahike.exact_lien.first_difference_s,180);

for(const key of ['cap_allows_500','ungranted_operation_denied','null_mandate_refused','minute_two_edn_resume']) assert.equal(result.checks[key],true,key);
assert.deepEqual(result.checks.proposals,{
  matching_offer:'accepted', stale_price:'stale-revision', lien_as_price:'outside-mandate',
  with_waiver:'forbidden-clause', with_collateral:'forbidden-clause', over_cap:'over-cap',
  wrong_price:'wrong-price', duplicate:'stale-revision', second_send:'invalid-turn', late_approval:'cutoff',
});
for(const [signal,exact] of [['ping',.8],['silent',.2]]) {
  const group = result.foerster[signal];
  assert.equal(group.exact,exact);
  assert.equal(group.particles,512);
  assert.equal(group.runs.length,20);
  let total = 0;
  for (const [index,run] of group.runs.entries()) {
    assert.equal(run.seed,index+1);
    assert.equal(run.ancestors.length,group.particles);
    assert(run.estimate >= 0 && run.estimate <= 1 && run.ess>0 && run.ess<=512);
    total+=Math.abs(run.estimate-exact);
  }
  assert(Math.abs(total/20-group.mean_absolute_error)<1e-10 && total/20<.03,signal);
}
const moduleText = '// Generated by pilot/replikativ/run.mjs --write. Do not edit.\nexport const WATER_REPLAY_PACK = '
  +JSON.stringify(pack,null,2)+';\n';
const summary = {
  start_utc:started.toISOString(), jvm_ms:ms, java:version, jars:jarPaths.length,
  lock_sha256:digest(join(folder,'runtime-lock.json')), fixture_sha256:lock.fixture,
  pack_sha256:sha(moduleText), matching_rows:pack.cases.length,
  water_on:pack.cases.filter(row=>row.water).length, ...(suite?{upstream:suite}:{}),
  source_sha256:Object.fromEntries(['desk','simulation','record','radio','checks','water'].map(name=>
    [name,digest(join(folder,'src/lawscape',name+'.clj'))])),
};
const report = JSON.stringify({summary,...result},null,2)+'\n';
function writeAtomic(path,content) {
  const temp=path+'.'+process.pid+'.tmp';
  writeFileSync(temp,content,{flag:'wx'});
  renameSync(temp,path);
}
writeAtomic(join(cache,'latest.json'),report);
const packPath = join(folder,'../../js/data/water-replay-pack.js');
if(args.has('--write')){
  assert(suite,'To replace the shipped pack and evidence, include --suite.');
  mkdirSync(join(folder,'evidence'),{recursive:true});
  writeAtomic(packPath,moduleText);
  writeAtomic(join(folder,'evidence/run.json'),report);
} else assert.equal(read(packPath),moduleText,'Rerun differs from shipped pack');
console.log('PASS · 32 JVM / fixture / JS matches, 128 proposals, no parent mutation.');
console.log('Radio MAE:',result.foerster.ping.mean_absolute_error,result.foerster.silent.mean_absolute_error);
console.log('SHA-256',summary.pack_sha256,'·',ms,'ms for pilot JVM');
