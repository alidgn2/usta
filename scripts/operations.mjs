// Windows local agent. Run the installed copy, outside the checkout. No raw logs or keys on disk.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, renameSync, unlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash, randomUUID } from 'node:crypto';
import { PGlite } from './engine/package/dist/index.js';

process.chdir(import.meta.dirname);
const ref='vbkvemyylbiauwobewnt', remote='--remote='+ref;
const dir='archives', today=new Date().toISOString().slice(0,10);
const cli=readFileSync('cli.txt','utf8').trim();
const opts={timeout:120000,windowsHide:true,maxBuffer:256*1024*1024,stdio:['pipe','pipe','pipe']};
const call=(...args)=>JSON.parse(execFileSync(cli,[...args,remote,'--output-format','json'],opts));
const sql=(q,write=false)=>call('db','query',write?'--yes':'--read-only',q).rows;
const valid=x=>{if(!x)throw Error('check')};
const hash=b=>createHash('sha256').update(b).digest('hex');
function protect(bytes,action) {
  const command='Add-Type -AssemblyName System.Security; $ErrorActionPreference="Stop"; $b=[IO.MemoryStream]::new(); [Console]::OpenStandardInput().CopyTo($b); $v=[Security.Cryptography.ProtectedData]::'+action+'($b.ToArray(),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::OpenStandardOutput().Write($v,0,$v.Length)';
  return execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],{...opts,input:bytes});
}
let stage='inventory';
const tables="select n.nspname||'.'||c.relname as name, jsonb_object_agg(a.attname,format_type(a.atttypid,a.atttypmod)) as cols from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped where c.relkind in ('r','p') and not c.relispartition and (n.nspname='public' or (n.nspname='auth' and c.relname in ('users','identities','mfa_factors')) or (n.nspname='storage' and c.relname in ('objects','buckets'))) group by 1 order by 1";
const id=s=>{valid(/^[a-z_][a-z0-9_]*$/.test(s));return '"'+s+'"'};
const qualified=s=>s.split('.').map(id).join('.');
async function snapshot() {
  const schema=sql(tables);
  valid(['auth.users','auth.identities','public.user_profiles','public.messages','storage.objects','storage.buckets'].every(n=>schema.some(t=>t.name===n)));
  stage='data';
  // Single SQL statement: one consistent MVCC snapshot. Keep decimal and bigint values as SQL-generated JSON text.
  const result=sql(schema.map(({name})=>"select '"+qualified(name).replaceAll('"','')+"' as name,count(*)::int as total,coalesce(json_agg(t)::text,'[]') as records from "+qualified(name)+" t").join(' union all '));
  for(const t of schema){
    const row=result.find(r=>r.name===t.name);
    valid(JSON.parse(row.records).length===row.total);
    Object.assign(t,row);
  }
  const migrations=readdirSync('migrations').filter(n=>n.endsWith('.sql')).sort().map(n=>[n,readFileSync(join('migrations',n),'utf8')]);
  valid(migrations.length>0);
  const objects=JSON.parse(schema.find(t=>t.name==='storage.objects').records);
  const files=[];
  stage='storage-auth';
  if(objects.length){
    const key=call('projects','api-keys','--reveal').keys.find(k=>k.type==='secret')?.api_key;
    valid(key?.startsWith('sb_secret_'));
    stage='downloads';
    for(const o of objects){
      const parts=[o.bucket_id,...o.name.split('/')];
      valid(parts.every(p=>p&&p!=='.'&&p!=='..'));
      const res=await fetch('https://'+ref+'.supabase.co/storage/v1/object/authenticated/'+parts.map(encodeURIComponent).join('/'),{headers:{apikey:key},redirect:'error',signal:AbortSignal.timeout(45000)});
      valid(res.ok);
      const bytes=Buffer.from(await res.arrayBuffer());
      valid(bytes.length===Number(o.metadata.size));
      files.push({id:o.id,sha:hash(bytes),data:bytes.toString('base64')});
    }
    stage='storage-consistency';
    const current=sql('select id, version, updated_at from storage.objects');
    valid(current.length===objects.length&&objects.every(o=>current.some(c=>c.id===o.id&&c.version===o.version&&Date.parse(c.updated_at)===Date.parse(o.updated_at))));
  }
  return {ref,time:new Date().toISOString(),schema,files,migrations};
}
async function drill(path) {
  stage='decrypt';
  const data=JSON.parse(gunzipSync(protect(readFileSync(path),'Unprotect')));
  valid(data.ref===ref&&data.migrations.length);
  stage='restore';
  const db=new PGlite();
  let count=0;
  try {
    await db.exec('create schema auth;create schema storage;create table restored_files(id uuid primary key, contents bytea)');
    for(const t of data.schema){
      const columns=Object.entries(t.cols).map(([key,type])=>{
        valid(/^(bigint|boolean|character varying\(\d+\)|date|integer|jsonb|numeric|smallint|storage\.buckettype|auth\.factor_(type|status)|text|text\[\]|timestamp with time zone|uuid)$/.test(type));
        return id(key)+' '+(type.includes('.')?'text':type);
      });
      const table=qualified(t.name);
      await db.exec('create table '+table+'('+columns.join(',')+')');
      await db.query('insert into '+table+' select * from json_populate_recordset(null::'+table+',$1::json)',[t.records]);
      const check=(await db.query('select count(*)::int as total, coalesce(jsonb_agg(to_jsonb(r)),\'[]\')=$1::jsonb as same from '+table+' r',[t.records])).rows[0];
      valid(check.total===t.total&&check.same);count+=t.total;
    }
    stage='files';
    for (const f of data.files) {
      await db.query('insert into restored_files values ($1,$2)',[f.id,Buffer.from(f.data,'base64')]);
      const bytes=(await db.query('select contents from restored_files join storage.objects using(id) where id=$1',[f.id])).rows[0].contents;
      valid(hash(bytes)===f.sha);
    }
    valid(data.files.length===data.schema.find(t=>t.name==='storage.objects').total);
    console.log('Verified tables/rows/files:',data.schema.length,count,data.files.length);
    return data.time;
  } finally {await db.close()}
}
async function run(){
  mkdirSync(dir,{recursive:true});
  const list=()=>readdirSync(dir).filter(n=>/^\d{4}-\d{2}-\d{2}\.dpapi$/.test(n)).sort();
  if(process.argv.includes('--restore-test'))return drill(join(dir,list().at(-1)));
  let ok=false,restored=null,errors=null;
  try {
    const file=today+'.dpapi';
    if(!list().includes(file)){
      const data=await snapshot();
      stage='encrypt';
      const temp=join(dir,randomUUID()+'.partial');
      try {
        writeFileSync(temp,protect(gzipSync(JSON.stringify(data)),'Protect'),{flag:'wx',flush:true});
        restored=await drill(temp);
        renameSync(temp,join(dir,file));
      } catch (error) {
        try { unlinkSync(temp); } catch { /* No completed archive is removed. */ }
        throw error;
      }
      for(const old of list().slice(0,-7))unlinkSync(join(dir,old));
    }else{
      restored=await drill(join(dir,file));
    }
    ok=true;
  }catch{console.error('Backup failed:',stage)}
  stage='logs';
  try{
    const events=call('logs',...['postgres','auth','edge','functions','function-edge'].flatMap(s=>['--service',s]),'--level','error','--since','24h','--limit','1000');
    valid(Array.isArray(events));errors=events.length;
  }catch{console.error('Logs unavailable')}
  stage='heartbeat';
  const date=restored?"'"+new Date(restored).toISOString()+"'::timestamptz":'null';
  sql('insert into priskoci_ops.health as h (backup_ok,restored_at,server_errors) values ('+ok+','+date+','+errors+') on conflict(singleton) do update set checked_at=now(), backup_ok=excluded.backup_ok, restored_at=coalesce(excluded.restored_at,h.restored_at), server_errors=excluded.server_errors',true);
  console.log('Backup verified:',ok,'Server errors:',errors);
  if(!ok||errors===null)process.exitCode=2;
}
run().catch(()=>{console.error('Operation failed:',stage);process.exitCode=1});
