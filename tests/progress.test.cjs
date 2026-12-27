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
test('weekly and monthly report periods use completed dates and local calendar',()=>{
  const {ctx}=setup();
  const weekly=ctx.DojoProgress.period('weekly',false,new Date(2025,0,8,12));
  assert.equal(weekly.start,'2024-12-30');assert.equal(weekly.end,'2025-01-05');
  const monthly=ctx.DojoProgress.period('monthly',false,new Date(2025,0,8,12));
  assert.equal(monthly.start,'2024-12-01');assert.equal(monthly.end,'2024-12-31');
  assert.equal(ctx.DojoProgress.period('weekly',true,new Date(2025,0,8,12)).end,'2025-01-08');
});
test('parent report includes only selected student and in-period attendance and scores',()=>{
  const a=setup(),values={date:'2025-01-02',remarks:'Practice kata'};
  for(let i=0;i<6;i++)values['skill'+i]='80';
  a.submit('progressf',values);
  a.ctx.S.students[1].assessments=[{date:'2025-01-02',scores:[1,1,1,1,1,1],remarks:'Other student private'}];
  const p=a.ctx.DojoProgress.period('weekly',false,new Date(2025,0,8,12));
  const r=a.ctx.DojoProgress.report(a.ctx.S.students[0],p);
  assert.equal(r.present,1);assert.equal(r.held,2);assert.equal(r.score,80);
  assert.ok(r.message.includes('Practice kata'));
  assert.ok(!r.message.includes('Other student private'));assert.ok(!r.message.includes('Second'));
  assert.ok(r.message.includes('2024-12-30 to 2025-01-05'));
  assert.equal(a.ctx.DojoProgress.report(a.ctx.S.students[0],a.ctx.DojoProgress.period('monthly',false,new Date(2025,0,8))).score,null);
});
test('sent history is explicitly saved once and included in backup without changing other data',()=>{
  const a=setup(),s=a.ctx.S.students[0],p=a.ctx.DojoProgress.period('weekly',false,new Date(2025,0,8));
  assert.equal(a.ctx.DojoProgress.schedule(s),'monthly');
  assert.equal(a.ctx.DojoProgress.recordSent(s,p),true);
  assert.equal(a.ctx.DojoProgress.recordSent(s,p),false);
  assert.equal(a.stored().students[0].reportHistory.length,1);
  assert.equal(JSON.parse(a.ctx.bkText()).data.students[0].reportHistory[0].key,p.key);
  assert.deepEqual(a.stored().students[1],legacy.students[1]);
  assert.deepEqual(a.stored().att,legacy.att);
});
test('PDF report payload contains only the selected student, dates and calculated progress',()=>{
  const a=setup(),student=a.ctx.S.students[0],values={date:'2025-01-02',remarks:'Practise kata'};
  for(let i=0;i<6;i++)values['skill'+i]='70';
  a.submit('progressf',values);
  class FakePdf {
    constructor(){this.lines=[];this.pages=1;}
    setFillColor(){} rect(){} setTextColor(){} setFont(){} setFontSize(){}
    text(text){this.lines.push(text);} splitTextToSize(text){return [text];}
    addPage(){this.pages++;}
  }
  a.ctx.window.jspdf={jsPDF:FakePdf};
  const p=a.ctx.DojoProgress.period('weekly',false,new Date(2025,0,8));
  const {name,doc}=a.ctx.DojoProgress.reportPdf(student,p);
  assert.equal(name,'Dojo-DJ-0001-weekly-2024-12-30.pdf');
  const text=doc.lines.join('\n');
  assert.ok(text.includes('Weekly Progress Report'));assert.ok(text.includes('Mira'));
  assert.ok(text.includes('Average performance: 70%'));assert.ok(text.includes('Practise kata'));
  assert.ok(!text.includes('Second'));
  assert.equal(a.stored().students[0].reportHistory,undefined);
});
test('report page exposes PDF share and the correct parent chat without sending text automatically',()=>{
  const a=setup();a.ctx.S.students[0].phone='9876543210';
  const view=a.ctx.DojoProgress.reportsView();
  assert.ok(view.includes('href="https://wa.me/919876543210"'));
  assert.ok(view.includes('data-report-share="s1"'));
  assert.ok(view.includes('data-report-pdf="s1"'));
  assert.ok(!view.includes('?text='));
});
