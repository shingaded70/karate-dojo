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
  function view(s) {
    const entries = history(s), latest = entries[0], belts = Object.keys(BELTS);
    const next = belts[belts.indexOf(s.belt)+1];
    const att = attendance(s, ymd(new Date()).slice(0,7));
    const all = attendance(s);
    let h = '<section id="progress-section"><h2>Student progress</h2><div class="stats progress-stats">'+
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
  window.DojoProgress = {view, recordBelt, attendance, monthly, history};
})();
