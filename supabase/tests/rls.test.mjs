import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
const SCHEMA = new URL('../schema.sql', import.meta.url)
const db = new PGlite()
const stub = `
create role authenticated; create role anon;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant usage on schema public, auth, storage to authenticated;
grant all on all tables in schema storage to authenticated;
grant execute on all functions in schema auth to authenticated;
`
await db.exec(stub)
await db.exec(fs.readFileSync(SCHEMA, 'utf8'))
const A='00000000-0000-0000-0000-00000000000a', B='00000000-0000-0000-0000-00000000000b', C='00000000-0000-0000-0000-00000000000c'
await db.exec(`insert into auth.users values ('${A}','a@x','{"display_name":"Alice","country":"FR"}'),('${B}','b@x','{"display_name":"Bob","country":"ES"}'),('${C}','c@x','{}')`)
async function as(u, sql, params) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${u}', false); set role authenticated;`)
  try { return (await db.query(sql, params)).rows } finally { await db.exec('reset role') }
}
let pass = 0, fail = 0
async function expect(desc, fn, check) {
  let res, err
  try { res = await fn() } catch (e) { err = e }
  const ok = check(res, err)
  ok ? pass++ : fail++
  console.log(ok ? '✔' : '✖', desc, ok ? '' : (err?.message ?? JSON.stringify(res)))
}
const ok = (r, e) => !e
const denied = (r, e) => !!e
const rows = n => (r, e) => !e && r.length === n

const profs = (await db.query('select display_name, country from profiles order by display_name')).rows
await expect('trigger created profiles', async()=>profs, r => r.length===3 && r.find(p=>p.display_name==='c'))
const lid = (await as(A, `select create_league('Chefs','EUR',10) as id`))[0].id
const code = (await as(A, `select invite_code from leagues`))[0].invite_code
await expect('C cannot see league', () => as(C, 'select * from leagues'), rows(0))
await expect('C cannot see Alice profile', () => as(C, `select * from profiles where id='${A}'`), rows(0))
await expect('B joins with lowercase code', () => as(B, `select join_league($1)`, [code.toLowerCase()]), ok)
await expect('bad code rejected', () => as(C, `select join_league('ZZZZZZ')`), denied)
await expect('B sees Alice profile now', () => as(B, `select * from profiles where id='${A}'`), rows(1))
await expect('B sees 2 members', () => as(B, `select * from league_members`), rows(2))
await expect('B cannot insert duel', () => as(B, `insert into duels (league_id, ingredient_id, ingredient_name, budget, cook_deadline, created_by) values ('${lid}','leek','Leek',10,now(),'${B}')`), denied)
await expect('B cannot promote self', () => as(B, `update league_members set role='admin' where user_id='${B}' returning *`), rows(0))
const did = (await as(A, `insert into duels (league_id, ingredient_id, ingredient_name, budget, cook_deadline, created_by) values ('${lid}','leek','Leek',10,now(),'${A}') returning id`))[0].id
await expect('C cannot add entry', () => as(C, `insert into entries (duel_id,user_id,title) values ('${did}','${C}','x')`), denied)
const ea = (await as(A, `insert into entries (duel_id,user_id,title,cost) values ('${did}','${A}','Leek tart',8) returning id`))[0].id
const eb = (await as(B, `insert into entries (duel_id,user_id,title,cost) values ('${did}','${B}','Leek soup',9) returning id`))[0].id
await expect('B cannot create entry for A', () => as(B, `insert into entries (duel_id,user_id,title) values ('${did}','${A}','fake')`), denied)
await expect('open: B only sees own entry', () => as(B, `select * from entries`), rows(1))
await expect("open: admin does NOT see others entries", () => as(A, `select * from entries`), rows(1))
await expect("submitters visible to members", () => as(B, `select * from duel_submitters($1)`, [did]), rows(2))
await expect("submitters hidden from outsiders", () => as(C, `select * from duel_submitters($1)`, [did]), rows(0))
await expect('open: B cannot rate yet', () => as(B, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${ea}','${B}',5,5,5)`), denied)

// Kitchen notebook: private to its owner (admins included) while cooking, revealed + locked from judging on
const NOTEBOOK = {
  purchases: { cols: 'name,price', vals: `'Leek',2.5`, edit: 'price=1' },
  recipe_tests: { cols: 'title,recipe', vals: `'Tart v1','too salty'`, edit: `notes='x'` },
  ideas: { cols: 'title', vals: `'Leek ice cream'`, edit: `done=true, score=7, feedback='nice'` },
}
for (const [tb, { cols, vals, edit }] of Object.entries(NOTEBOOK)) {
  const add = (u, owner) => as(u, `insert into ${tb} (duel_id,user_id,${cols}) values ('${did}','${owner}',${vals})`)
  await expect(`open: B adds own ${tb}`, () => add(B, B), ok)
  await expect(`open: admin adds own ${tb}`, () => add(A, A), ok)
  await expect(`open: B cannot add ${tb} for A`, () => add(B, A), denied)
  await expect(`open: admin cannot add ${tb} for B`, () => add(A, B), denied)
  await expect(`outsider cannot add ${tb}`, () => add(C, C), denied)
  await expect(`open: B only sees own ${tb}`, () => as(B, `select * from ${tb}`), (r, e) => !e && r.length === 1 && r[0].user_id === B)
  await expect(`open: admin does NOT see B's ${tb}`, () => as(A, `select * from ${tb} where user_id='${B}'`), rows(0))
  await expect(`open: B edits own ${tb}`, () => as(B, `update ${tb} set ${edit} where user_id='${B}' returning *`), rows(1))
  await expect(`open: admin cannot edit B's ${tb}`, () => as(A, `update ${tb} set ${edit} where user_id='${B}' returning *`), rows(0))
  await expect(`open: B cannot hand own ${tb} to A`, () => as(B, `update ${tb} set user_id='${A}' where user_id='${B}'`), denied)
}
for (const n of [0, 11]) await expect(`idea mark ${n}/10 rejected`, () => as(B, `update ideas set score=${n} where user_id='${B}'`), denied)
await expect('negative price rejected', () => as(B, `insert into purchases (duel_id,user_id,name,price) values ('${did}','${B}','x',-1)`), denied)
await as(A, `update duels set status='judging' where id='${did}'`)
for (const [tb, { cols, vals, edit }] of Object.entries(NOTEBOOK)) {
  await expect(`judging: B sees everyone's ${tb}`, () => as(B, `select * from ${tb}`), rows(2))
  await expect(`judging: outsider sees no ${tb}`, () => as(C, `select * from ${tb}`), rows(0))
  await expect(`judging: ${tb} locked (insert)`, () => as(B, `insert into ${tb} (duel_id,user_id,${cols}) values ('${did}','${B}',${vals})`), denied)
  await expect(`judging: ${tb} locked (update)`, () => as(B, `update ${tb} set ${edit} returning *`), rows(0))
  await expect(`judging: ${tb} locked (delete)`, () => as(B, `delete from ${tb} returning *`), rows(0))
}
await expect('judging: B sees all entries', () => as(B, `select * from entries`), rows(2))
await expect('judging: B cannot edit own entry', () => as(B, `update entries set title='z' where id='${eb}' returning *`), rows(0))
await expect('judging: admin can edit B entry', () => as(A, `update entries set notes='photo added' where id='${eb}' returning *`), rows(1))
await expect('judging: B rates A', () => as(B, `insert into ratings (entry_id,rater_id,taste,presentation,creativity,comment) values ('${ea}','${B}',8,7,9,'yum')`), ok)
await expect('judging: B upsert rating', () => as(B, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${ea}','${B}',9,7,9) on conflict (entry_id,rater_id) do update set taste=excluded.taste`), ok)
await expect('judging: B cannot rate own', () => as(B, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${eb}','${B}',10,10,10)`), denied)
await expect('judging: B cannot rate as A', () => as(B, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${eb}','${A}',10,10,10)`), denied)
await expect('score out of range rejected', () => as(A, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${eb}','${A}',11,1,1)`), denied)
await as(A, `insert into ratings (entry_id,rater_id,taste,presentation,creativity) values ('${eb}','${A}',6,6,6)`)
await expect('judging: B sees only own rating', () => as(B, `select * from ratings`), rows(1))
await as(A, `update duels set status='closed' where id='${did}'`)
await expect('closed: B sees all ratings', () => as(B, `select * from ratings`), rows(2))
await expect('closed: B cannot change rating', () => as(B, `update ratings set taste=1 returning *`), rows(0))
await expect('C sees no entries/ratings', async () => [...await as(C, 'select * from entries'), ...await as(C, 'select * from ratings')], rows(0))
await expect('storage: upload in own folder', () => as(B, `insert into storage.objects (bucket_id,name) values ('dish-photos','${B}/x.jpg')`), ok)
await expect('storage: upload in other folder denied', () => as(B, `insert into storage.objects (bucket_id,name) values ('dish-photos','${A}/x.jpg')`), denied)
await expect('B leaves league', () => as(B, `delete from league_members where user_id='${B}' returning *`), rows(1))
await expect('B no longer sees duels', () => as(B, `select * from duels`), rows(0))
await expect('schema re-run is idempotent', () => db.exec(fs.readFileSync(SCHEMA, 'utf8')), ok)
await expect('schema re-run keeps the data', async () => (await db.query('select * from purchases')).rows, rows(2))
await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`)
await expect('anon: duels readable but empty (keep-alive)', async () => (await db.query('select * from duels')).rows, rows(0))
await expect('anon: cannot read profiles', () => db.query('select * from profiles'), denied)
await expect('anon: cannot read ideas', () => db.query('select * from ideas'), denied)
await expect('anon: cannot read purchases', () => db.query('select * from purchases'), denied)
await expect('anon: cannot call join_league', () => db.query(`select join_league('${code}')`), denied)
await db.exec('reset role')
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
