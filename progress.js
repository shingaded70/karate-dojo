/* Student progress is stored on each existing student, inside dojo-manager-v1. */
(function () {
  'use strict';
  const skills = ['Punching', 'Kicking', 'Kata', 'Kumite', 'Flexibility', 'Discipline'];
  const list = (s, k) => Array.isArray(s[k]) ? s[k] : [];
  const safeDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
  const validScore = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100;
  const validAssessment = a => a && safeDate(a.date) && Array.isArray(a.scores) &&
    a.scores.length === skills.length && a.scores.every(validScore);
  const average = a => Math.round(a.reduce((sum, n) => sum + n, 0) / a.length);
  const history = s => list(s, 'assessments').filter(validAssessment).slice().sort((a,b) =>
    b.date.localeCompare(a.date) || String(b.created || '').localeCompare(String(a.created || '')));
  const beltHistory = s => list(s, 'beltHistory').filter(b => b && safeDate(b.date) &&
    Object.hasOwn(BELTS, b.from) && Object.hasOwn(BELTS, b.to)).slice().sort((a,b) =>
    b.date.localeCompare(a.date) || String(b.created || '').localeCompare(String(a.created || '')));
  function attendance(s, month) {
    const dates = Object.keys(S.att || {}).filter(d => safeDate(d) && d <= ymd(new Date()) &&
      (!month || d.startsWith(month)) && (!safeDate(s.joined) || d >= s.joined) && Array.isArray(S.att[d]));
    const present = dates.filter(d => S.att[d].includes(s.id)).length;
    return {present, held: dates.length, percent: dates.length ? Math.round(present / dates.length * 100) : null};
  }
  function monthly(s, today = new Date()) {
    const entries = history(s), months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = ymd(d).slice(0,7), assessed = entries.filter(a => a.date.startsWith(key));
      const scores = assessed.flatMap(a => a.scores);
      months.push({key, score: scores.length ? average(scores) : null, count: assessed.length});
    }
    return months;
  }
  function recordBelt(s, to, date, note) {
    if (!Object.hasOwn(BELTS, to) || !Object.hasOwn(BELTS, s.belt) || s.belt === to || !safeDate(date) || date > ymd(new Date())) return false;
    s.beltHistory = list(s, 'beltHistory').concat({from:s.belt, to, date, note:String(note || '').slice(0,1000), created:new Date().toISOString()});
    s.belt = to;
    return true;
  }
  function commit(s, changes) {
    const previous = Object.keys(changes).map(k => [k, Object.hasOwn(s,k), s[k]]);
    Object.assign(s, changes);
    if (save()) return true;
    previous.forEach(([k, existed, value]) => { if (existed) s[k] = value; else delete s[k]; });
    return false;
  }
  const schedule = s => ['weekly','monthly','off'].includes(s.reportSchedule) ? s.reportSchedule : 'monthly';
  const reportPeriods = new Map();
  function period(kind, current = false, now = new Date()) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start, end;
    if (kind === 'weekly') {
      start = new Date(today); start.setDate(start.getDate() - (start.getDay()+6)%7 - (current?0:7));
      end = new Date(start); end.setDate(end.getDate()+6);
    } else {
      start = new Date(today.getFullYear(),today.getMonth()-(current?0:1),1);
      end = new Date(start.getFullYear(),start.getMonth()+1,0);
    }
    if (end > today) end = today;
    return {kind,start:ymd(start),end:ymd(end),current,key:kind+'|'+ymd(start)+'|'+ymd(end)};
  }
  function report(s, p) {
    const afterJoin = d => !safeDate(s.joined) || d >= s.joined;
    const included = d => safeDate(d) && d>=p.start && d<=p.end && afterJoin(d);
    const dates = Object.keys(S.att||{}).filter(d=>included(d)&&Array.isArray(S.att[d]));
    const present = dates.filter(d=>S.att[d].includes(s.id)).length;
    const assessments = history(s).filter(a=>included(a.date));
    const latest = assessments[0], scores = assessments.flatMap(a=>a.scores);
    const changes = beltHistory(s).filter(b=>included(b.date));
    const lines = [
      (S.settings?.dojo || 'Karate Dojo')+' | '+(p.kind==='weekly'?'Weekly':'Monthly')+' student progress report',
      'Student: '+s.name+(s.code?' ('+s.code+')':''),
      'Period: '+p.start+' to '+p.end,
      'Current belt: '+s.belt,
      'Attendance: '+(dates.length?present+'/'+dates.length+' classes ('+Math.round(100*present/dates.length)+'%)':'No classes recorded for this period.'),
      'Assessments: '+assessments.length,
      'Average performance: '+(scores.length?average(scores)+'%':'Not assessed this period'),
      ...(latest ? ['Latest skill assessment ('+latest.date+'): '+skills.map((skill,i)=>skill+' '+latest.scores[i]+'%').join(', '),
        'Instructor remarks: '+(latest.remarks||'No remarks recorded.')] : ['Instructor remarks: No assessment recorded for this period.']),
      ...(changes.length ? ['Belt changes: '+changes.map(b=>b.date+' '+b.from+' to '+b.to).join('; ')] : []),
      'Thank you, '+(S.settings?.inst || 'Karate instructor')
    ];
    return {message:lines.join('\n'),present,held:dates.length,count:assessments.length,score:scores.length?average(scores):null};
  }
  function reportPdf(s,p) {
    const J=window.jspdf?.jsPDF;
    if(!J) throw new Error('PDF tool is unavailable.');
    const doc=new J({unit:'mm',format:'a4'});
    const result=report(s,p), lines=result.message.split('\n');
    const title=(p.kind==='weekly'?'Weekly':'Monthly')+' Progress Report';
    const pageWidth=210, margin=16, contentWidth=178;
    let y=0;
    function heading(){
      doc.setFillColor(22,36,59);doc.rect(0,0,pageWidth,35,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(17);
      doc.text('Karate Dojo',margin,13);
      doc.setFontSize(12);doc.text(title,margin,23);
      doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(p.start+' to '+p.end,margin,30);
      doc.setTextColor(22,36,59);y=45;
    }
    heading();
    doc.setFontSize(11);doc.setFont('helvetica','normal');
    for(const line of lines){
      const safe=String(line).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
      const wrapped=doc.splitTextToSize(safe,contentWidth);
      for(const part of wrapped){
        if(y>274){doc.addPage();heading();doc.setFontSize(11);doc.setFont('helvetica','normal');}
        doc.text(part,margin,y);y+=6;
      }
      y+=3;
    }
    const code=String(s.code||s.id||'student').replace(/[^A-Za-z0-9_-]/g,'-').slice(0,48)||'student';
    return {doc,name:'Dojo-'+code+'-'+p.kind+'-'+p.start+'.pdf'};
  }
  async function sendPdf(s,p,share){
    try {
      const {doc,name}=reportPdf(s,p);
      if(window.dojoNativeExport){
        const b64=doc.output('datauristring').split(',')[1];
        if(share&&window.dojoNativeShare)window.dojoNativeShare(name,b64);
        else window.dojoNativeExport(name,'application/pdf',b64);
        return;
      }
      if(share&&typeof File!=='undefined'){
        const file=new File([doc.output('blob')],name,{type:'application/pdf'});
        if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Karate progress report'});return;}
      }
      doc.save(name);
      if(share)alert('PDF downloaded. Attach it to the parent’s WhatsApp conversation.');
    } catch(e){if(e?.name!=='AbortError')alert('Could not prepare the PDF. Check the PDF tool and try again.');}
  }
  const sent = (s,p) => list(s,'reportHistory').find(r=>r&&r.key===p.key);
  const eligible = (s,p) => !safeDate(s.joined)||s.joined<=p.end;
  function recordSent(s,p) {
    if (!eligible(s,p)||sent(s,p)) return false;
    return commit(s,{reportHistory:list(s,'reportHistory').concat({key:p.key,kind:p.kind,start:p.start,end:p.end,sentAt:new Date().toISOString()})});
  }
  function reportPanel(s) {
    const mode=schedule(s), kind=mode==='off'?'monthly':mode, current=reportPeriods.get(s.id)===true;
    const p=period(kind,current), r=report(s,p), prior=sent(s,p);
    const raw=String(s.phone||'').trim(), digits=raw.replace(/\D/g,''), ph=!raw.startsWith('+')&&digits.length===10?'91'+digits:digits;
    const validPhone=/^[1-9]\d{7,14}$/.test(ph);
    const id=esc(s.id), target=window.dojoNativeExport?'':' target="_blank" rel="noopener noreferrer"';
    return '<div class="card report-card"><b>'+esc(s.name)+'</b><p class="progress-muted">'+esc(s.code||'')+' · '+esc(s.belt)+' belt</p>'+
      '<label for="schedule-'+id+'">Report frequency</label><select id="schedule-'+id+'" data-report-schedule="'+id+'">'+
      ['monthly','weekly','off'].map(k=>'<option value="'+k+'"'+(k===mode?' selected':'')+'>'+({weekly:'Weekly',monthly:'Monthly',off:'Off (manual)'})[k]+'</option>').join('')+'</select>'+
      '<label for="period-'+id+'">Report period</label><select id="period-'+id+'" data-report-period="'+id+'"><option value="last"'+(!current?' selected':'')+'>Last completed '+kind.replace('ly','')+'</option><option value="current"'+(current?' selected':'')+'>Current '+kind.replace('ly','')+' to date</option></select>'+
      '<p class="progress-muted">'+esc(p.start)+' to '+esc(p.end)+(prior?' · Sent (marked '+esc(prior.sentAt.slice(0,10))+')':mode==='off'?' · Manual only':current?' · In progress':' · '+(eligible(s,p)?'Pending':'Before admission'))+'</p>'+
      '<details><summary>Preview parent report</summary><pre>'+esc(r.message)+'</pre></details>'+
      '<div class="acts">'+(validPhone?'<a class="btn" href="https://wa.me/'+ph+'"'+target+'>Open parent chat</a>':'<span class="progress-muted">Add a valid parent phone number in student details.</span>')+
      '<button class="btn pri" data-report-pdf="'+id+'">Save PDF</button><button class="btn pri" data-report-share="'+id+'">Share PDF</button>'+
      (!prior&&eligible(s,p)?'<button class="btn ok" data-report-sent="'+id+'">Mark sent</button>':'')+'</div>'+
      '<p class="progress-muted">'+(validPhone?'Parent number ends in '+esc(ph.slice(-4))+'. ':'')+(list(s,'reportHistory').length?list(s,'reportHistory').length+' reports marked sent. ':'')+'Confirm delivery yourself before marking sent.</p></div>';
  }
  function reportsView() {
    const due = S.students.filter(s=>schedule(s)!=='off'&&eligible(s,period(schedule(s)))&&!sent(s,period(schedule(s))));
    const other = S.students.filter(s=>!due.includes(s));
    return '<h2>Parent progress reports</h2><div class="card"><b>'+due.length+' pending reports</b><p class="progress-muted">Weekly reports cover Monday to Sunday; monthly reports cover a calendar month. Reports for the last completed period appear here. Preview and save or share a PDF. Choose the correct parent chat in WhatsApp; no messages are sent automatically.</p></div>'+
      (due.length?' <h2>Pending</h2>'+due.map(reportPanel).join(''):'<div class="empty">No pending reports for the last completed period.</div>')+
      (other.length?'<h2>Other students</h2>'+other.map(reportPanel).join(''):'');
  }
  document.addEventListener('change',e=>{
    const d=e.target.dataset||{}; if(!d.reportSchedule&&!d.reportPeriod)return;
    const s=find(d.reportSchedule||d.reportPeriod); if(!s)return;
    if(d.reportSchedule&&['weekly','monthly','off'].includes(e.target.value)) commit(s,{reportSchedule:e.target.value});
    if(d.reportPeriod) reportPeriods.set(s.id,e.target.value==='current');
    render();
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-report-copy],[data-report-sent],[data-report-pdf],[data-report-share]');if(!el)return;
    const d=el.dataset,s=find(d.reportCopy||d.reportSent||d.reportPdf||d.reportShare);if(!s)return;
    const p=period(schedule(s)==='off'?'monthly':schedule(s),reportPeriods.get(s.id)===true);
    if(d.reportCopy)copyText(report(s,p).message,el);
    if(d.reportPdf||d.reportShare)sendPdf(s,p,!!d.reportShare);
    if(d.reportSent&&confirm('Have you actually sent this report to the parent?')){recordSent(s,p);render();}
  });
  function view(s) {
    const entries = history(s), latest = entries[0], belts = Object.keys(BELTS);
    const next = belts[belts.indexOf(s.belt)+1];
    const att = attendance(s, ymd(new Date()).slice(0,7));
    const all = attendance(s);
    let h = '<section id="progress-section"><h2>Student progress</h2><button class="btn" data-t="reports">Open parent reports</button><div class="stats progress-stats">'+
      '<div class="stat"><b>'+(latest ? average(latest.scores)+'%' : '—')+'</b><span>Latest assessment</span></div>'+
      '<div class="stat"><b>'+(att.percent === null ? '—' : att.percent+'%')+'</b><span>This month · '+att.present+'/'+att.held+' classes</span></div>'+
      '<div class="stat"><b>'+all.present+'/'+all.held+'</b><span>Classes attended since admission</span></div></div>'+
      '<div class="card"><b>Current belt: '+esc(s.belt)+'</b><p class="progress-muted">Next target: '+(next ? esc(next)+' belt' : 'Instructor-defined advancement')+'</p>'+
      '<div class="belt-track">'+belts.map(b => '<span class="belt-step '+(b===s.belt?'current':'')+'"><i style="background:'+BELTS[b]+'"></i>'+esc(b)+(b===s.belt?' (current)':'')+'</span>').join('')+'</div></div>';
    if (latest) {
      h += '<div class="card"><b>Latest skills · '+esc(latest.date)+'</b>'+
        skills.map((skill,i) => '<div class="skill-line"><span>'+skill+'</span><b>'+latest.scores[i]+'%</b><progress value="'+latest.scores[i]+'" max="100" aria-label="'+skill+'"></progress></div>').join('')+
        '<p class="progress-note">'+esc(latest.remarks || 'No instructor remarks.')+'</p></div>';
    }
    h += '<div class="card"><b>Monthly performance (last 12 months)</b><p class="progress-muted">Mean assessment score; — means not assessed.</p><div class="progress-chart">'+monthly(s).map(m=>
      '<div class="bc"><div class="bt"><i style="height:'+ (m.score === null ? 0 : m.score)+'%"></i></div><span>'+esc(m.key.slice(5)+'/'+m.key.slice(2,4))+'</span><b>'+ (m.score===null?'—':m.score+'%')+'</b></div>').join('')+'</div></div>';
    h += '<h2>Record assessment</h2><form class="card" id="progressf"><label class="full">Assessment date<input name="date" type="date" required max="'+ymd(new Date())+'" value="'+ymd(new Date())+'"></label>'+
      skills.map((skill,i)=>'<label>'+skill+' (0–100)<input name="skill'+i+'" inputmode="numeric" type="number" min="0" max="100" step="1" required></label>').join('')+
      '<label class="full">Instructor remarks<textarea name="remarks" rows="3" maxlength="1000" placeholder="Strengths and areas to improve"></textarea></label><button class="btn pri full" type="submit">Save assessment</button></form>'+
      '<h2>Assessment history</h2>';
    h += entries.length ? entries.map(a=>'<details class="card progress-history"><summary>'+esc(a.date)+' · '+average(a.scores)+'%</summary><p>'+skills.map((skill,i)=>skill+': '+a.scores[i]+'%').join(' · ')+'</p><p class="progress-note">'+esc(a.remarks || 'No remarks.')+'</p></details>').join('') : '<div class="empty">No assessments yet.</div>';
    h += '<h2>Belt changes</h2><form class="card" id="beltf"><label>New belt<select name="belt" required><option value="">Select belt</option>'+belts.filter(b=>b!==s.belt).map(b=>'<option>'+esc(b)+'</option>').join('')+'</select></label><label>Grading date<input name="date" type="date" required max="'+ymd(new Date())+'" value="'+ymd(new Date())+'"></label><label class="full">Grading remarks<textarea name="note" rows="2" maxlength="1000"></textarea></label><button class="btn pri full" type="submit">Record belt change</button></form>';
    const bh = beltHistory(s);
    h += bh.length ? bh.map(b=>'<div class="card"><b>'+esc(b.from)+' → '+esc(b.to)+'</b><p class="progress-muted">'+esc(b.date)+'</p><p class="progress-note">'+esc(b.note || '')+'</p></div>').join('') : '<div class="empty">No belt changes recorded. Existing belt is unchanged.</div>';
    return h+'<p class="progress-muted">Private to this device/browser profile. Progress is included in your dojo backup. Keep the device locked and backup files confidential.</p></section>';
  }
  document.addEventListener('submit', e => {
    if (!['progressf','beltf'].includes(e.target.id)) return;
    e.preventDefault();
    const s = sel && find(sel); if (!s) return;
    const f = new FormData(e.target), date = f.get('date');
    if (!safeDate(date) || date > ymd(new Date())) { alert('Choose a valid date on or before today.'); return; }
    if (e.target.id === 'progressf') {
      const raw = skills.map((_,i)=>f.get('skill'+i)), scores = raw.map(Number);
      if (raw.some(n=>n===null || String(n).trim()==='') || !scores.every(n=>validScore(n)&&Number.isInteger(n))) { alert('Enter all six scores from 0 to 100.'); return; }
      if (!commit(s, {assessments:list(s,'assessments').concat({date,scores,remarks:String(f.get('remarks')||'').trim().slice(0,1000),created:new Date().toISOString()})})) return;
    } else {
      const copy = Object.assign({},s);
      if (!recordBelt(copy,f.get('belt'),date,f.get('note'))) { alert('Select a different valid belt.'); return; }
      if (!commit(s, {belt:copy.belt,beltHistory:copy.beltHistory})) return;
    }
    render();
    document.getElementById('progress-section')?.scrollIntoView({block:'start'});
  });
  window.DojoProgress = {view, recordBelt, attendance, monthly, history, period, report, reportsView, recordSent, schedule, reportPdf};
})();
