const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const html = fs.readFileSync('index.html','utf8');
const source = html.match(/<script>\n([\s\S]*)<\/script>/)[1].replace(/\nrender\(\);\s*$/, '');
const legacy = { students:[{id:'s1',code:'DJ-0001',name:'Mira',belt:'White',joined:'2025-01-01',start:'2025-01',fee:200,day:5,tours:[]},{id:'s2',code:'DJ-0002',name:'Second',belt:'Yellow'}],att:{'2024-12-30':['s1'],'2025-01-01':['s1'],'2025-01-02':['s2']},paid:{s1:['2025-01']},rem:{},settings:{sid:2},ledger:[{id:'l1',amount:100}],amt:{},bills:{} };
function setup() {
  const storage = new Map([['dojo-manager-v1',JSON.stringify(legacy)]]);
  const events = {};
  const document = {addEventListener:(type,fn)=>(events[type]??=[]).push(fn),querySelectorAll:()=>[],getElementById:()=>null};
  const ctx = vm.createContext({window:{},document,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},alert:()=>{},console,FormData:class {constructor(form){this.form=form;}get(k){return this.form.values[k]??null;}}});
  vm.runInContext(fs.readFileSync('progress.js','utf8'),ctx);
  ctx.DojoProgress=ctx.window.DojoProgress;
  vm.runInContext(source,ctx);
  ctx.render=()=>{};
  ctx.sel='s1';
  return {storage,ctx,events,submit:(id,values)=>events.submit[0]({target:{id,values},preventDefault(){}}),stored:()=>JSON.parse(storage.get('dojo-manager-v1'))};
}
test('legacy storage and all existing records survive loading',()=>{
  const a=setup(); const data=a.stored();
  for(const field of ['students','att','paid','rem','ledger','amt','bills']) assert.deepEqual(data[field],legacy[field]);
});
test('attendance excludes pre-admission dates and computes per student',()=>{
  const {ctx}=setup();
  assert.equal(ctx.DojoProgress.attendance(ctx.S.students[0],'2025-01').percent,50);
  assert.equal(ctx.DojoProgress.attendance(ctx.S.students[0],'2024-12').held,0);
});
test('assessments validate, preserve other students, compute trend and escape remarks',()=>{
  const a=setup(), values={date:'2025-01-02',remarks:'<script>alert(1)</script>'};
  for(let i=0;i<6;i++)values['skill'+i]=String(i*10);
  a.submit('progressf',{...values,skill0:'101'});
  assert.equal(a.stored().students[0].assessments,undefined);
  a.submit('progressf',values);
  assert.deepEqual(a.stored().students[0].assessments[0].scores,[0,10,20,30,40,50]);
  assert.deepEqual(a.stored().students[1],legacy.students[1]);
  assert.equal(a.ctx.DojoProgress.monthly(a.ctx.S.students[0],new Date(2025,0,5)).at(-1).score,25);
  const view=a.ctx.DojoProgress.view(a.ctx.S.students[0]);
  assert.ok(view.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!view.includes('<script>alert(1)</script>'));
});
test('belt history and backup preserve present and historical records',()=>{
  const a=setup();
  a.submit('beltf',{belt:'Yellow',date:'2025-01-02',note:'Passed'});
  const data=a.stored();
  assert.equal(data.students[0].belt,'Yellow');
  assert.equal(data.students[0].beltHistory[0].from,'White');
  assert.equal(JSON.parse(a.ctx.bkText()).data.students[0].beltHistory[0].note,'Passed');
  for(const field of ['att','paid','rem','ledger','amt','bills']) assert.deepEqual(data[field],legacy[field]);
  assert.equal(a.ctx.applyBackup(a.ctx.bkText()),true);
  assert.deepEqual(a.stored(),data);
});
test('failed progress save rolls back memory and preserves last stored data',()=>{
  const a=setup(),before=a.stored();
  a.ctx.localStorage.setItem=()=>{throw Error('quota');};
  a.submit('beltf',{belt:'Yellow',date:'2025-01-02'});
  assert.equal(a.ctx.S.students[0].belt,'White');
  assert.deepEqual(a.stored(),before);
});
