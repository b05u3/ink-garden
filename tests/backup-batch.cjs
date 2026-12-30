const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module"), load = Module._load;
const notices = [];
Module._load = function(key, ...args) {
  if (key === "obsidian") return { Notice: class { constructor(message){notices.push(message);} } };
  return load.call(this,key,...args);
};
const { safePath, blob } = require("../src/api");
const { scan, identity, key, auto, scheduledBatch, upload } = require("../src/sync");
const { summarizeHealth } = require("../src/health");
const limit = 20 * 1024 * 1024;

function fixture(files, tree = []) {
  const calls = [], reads = [];
  const d = { repo:"fixture/notes", user:"fixture", branch:"main", bases:{}, interval:15,
    autoNew:true, pin:key({id:9,branch:"main"}) };
  d.scope = identity(d);
  const api = async (path, body) => {
    if (path === "user") return {login:"fixture"};
    if (path === "repos/fixture/notes") return {id:9, full_name:d.repo, visibility:"private",permissions:{push:true}};
    if (path.includes("/ref/")) return {object:{sha:"abc"}};
    if (path.includes("/trees/")) return {tree};
    if (path === "graphql") {
      calls.push(body.variables.input.fileChanges.additions.map(r=>r.path));
      return { data: { createCommitOnBranch: { commit: { url:"synthetic" } } } };
    }
    throw Error("Unexpected request");
  };
  const vault = {
    configDir:".obsidian", getFiles:()=>files, getFileByPath:path=>files.find(f=>f.path===path),
    readBinary:async f=>{reads.push(f.path);return Buffer.from("ok");}
  };
  const p = { app:{vault,workspace:{getLeavesOfType:()=>[]}}, data:d, dirty:new Set(),
    refresh(){},save:async()=>true,api:()=>api };
  return {p,calls,reads};
}
const file = (path,size=2)=>({path,stat:{size}});
const entry = path=>({mode:"100644",path,sha:blob(Buffer.from("ok"))});

test("oversized notes do not block eligible uploads or get read, manual limits stay strict",async()=>{
  const {p,reads,calls}=fixture([file("big.md",limit+1),file("note.md")]);
  await auto(p);
  assert.deepEqual(calls,[["note.md"]]);
  assert.deepEqual(reads,["note.md","note.md"]);
  assert(notices.some(s=>s.includes("Over 20 MiB: 1")));
  const state=await scan(p);
  await assert.rejects(upload(p,state,state.rows,"manual"),/20 MB/);
  assert.equal(calls.length,1);
});

test("empty scheduled batch cannot send a commit",async()=>{
  const {p,calls}=fixture([file("big.md",limit+1)]);
  await auto(p);
  assert.deepEqual(calls,[]);
});

test("batch caps bytes and file count while leaving deferred work for the next scan",()=>{
  const a={size:limit-2},b={size:3},c={size:2};
  assert.deepEqual(scheduledBatch([a,b,c]),{batch:[a,c],oversize:0,deferred:1});
  const rows=Array.from({length:501},()=>({size:0}));
  const result=scheduledBatch(rows);
  assert.equal(result.batch.length,500);
  assert.equal(result.deferred,1);
  assert.equal(rows.length,501);
});

test("health and scheduled transfers skip all colliding spellings and preserve safe rows",async()=>{
  const {p,reads,calls}=fixture([file("A.md"),file("Cafe\u0301.md"),file("ok.md")],
    [entry("A.md"),entry("a.md"),entry("Café.md")]);
  const health=summarizeHealth(await scan(p,{record:false}));
  assert.equal(health.count.ambiguous,4);
  assert.equal(health.count.matched,0);
  assert.equal(health.eligible,5);
  assert.deepEqual(p.data.bases,{});
  await auto(p);
  assert.deepEqual(calls,[["ok.md"]]);
  assert(reads.every(path=>path==="ok.md"));
  assert.deepEqual(Object.keys(p.data.bases[p.data.pin]),["ok.md"]);
  assert.equal(safePath("Cafe\u0301/a.md",{exclude:"CAFÉ"}),false);
  assert.equal(safePath("Cafés/a.md",{exclude:"CAFÉ"}),true);
});

test("a rename during a scan aborts before reading the newly excluded note",async()=>{
  const later=file("other.md");
  const {p,calls}=fixture([file("ok.md"),later]);
  let reads=0;
  p.app.vault.readBinary=async ()=>{reads++;later.path=".obsidian/private.md";return Buffer.from("ok");};
  await assert.rejects(auto(p),/changed/);
  assert.equal(reads,1);
  assert.equal(calls.length,0);
});
