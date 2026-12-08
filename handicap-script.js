/* Embedded into index.html so the delivered tool also works offline. */
function calculateHandicap(values) {
  if (!Array.isArray(values) || values.length < 2 || values.length > 4) throw new Error('참가 인원은 2~4명이어야 합니다.');
  const handicaps = values.map(value => {
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1000000) throw new Error('G핸디는 -1,000,000~1,000,000 사이의 숫자로 입력해 주세요.');
    return Math.trunc(value) || 0;
  });
  return handicaps.map((handicap, i) => {
    const differences = handicaps.map((other, j) => i === j ? null : handicap - other);
    const total = differences.reduce((sum, difference) => sum + (difference ?? 0), 0);
    const applied = Math.max(-9, Math.min(9, total));
    return { input: values[i], handicap, differences, total, applied, points: applied * 100 };
  });
}
function calculateTeamHandicap(red, blue) {
  if (!Array.isArray(red) || !Array.isArray(blue) || red.length !== 2 || blue.length !== 2) throw new Error('팀전은 각 팀 2명의 G핸디를 입력해 주세요.');
  const members = calculateHandicap([...red, ...blue]);
  const redTotal = members[0].handicap + members[1].handicap;
  const blueTotal = members[2].handicap + members[3].handicap;
  const difference = redTotal - blueTotal;
  const applied = Math.min(9, Math.abs(difference));
  const amount = applied * 100;
  const redPoints = Math.sign(difference) * amount || 0;
  return { members, redTotal, blueTotal, difference, applied, amount, redPoints, bluePoints: -redPoints || 0 };
}
(() => {
  const el = id => document.getElementById(id);
  const fmt = value => value.toLocaleString('ko-KR');
  const sign = value => (value > 0 ? '+' : '') + fmt(value);
  const examples = { mixed: [-4.7, 49, -9.5], equal: [18, 18, 18], boundary: [0, 3, 6], four: [-2.8, 0.9, 4.7, 9.1] };
  let inputs = [...examples.mixed, 18];
  let latest = null;
  const name = i => '플레이어 ' + String.fromCharCode(65 + i);
  function renderInputs() {
    el('hc-players').innerHTML = Array.from({ length: Number(el('hc-count').value) }, (_, i) => `<article class="player-card"><div class="player-card-title"><span class="player-avatar" aria-hidden="true">${String.fromCharCode(65+i)}</span><h3>${name(i)}</h3></div><label class="handicap-field"><span>G핸디</span><input type="number" step="any" min="-1000000" max="1000000" required data-hc="${i}" aria-label="${name(i)} G핸디" value="${inputs[i]}"></label><dl class="player-breakdown"><div><dt>절삭 핸디</dt><dd data-result="${i}-handicap"></dd></div><div><dt>차이 총합</dt><dd data-result="${i}-total"></dd></div><div><dt>상한 적용</dt><dd data-result="${i}-applied"></dd></div></dl><div class="player-settlement"><span>사전 정산 포인트</span><strong data-result="${i}-points"></strong></div></article>`).join('');
    renderResults();
  }
  function renderResults() {
    try {
      const fields = [...el('hc-players').querySelectorAll('input')];
      fields.forEach(field => field.removeAttribute('aria-invalid'));
      const values = fields.map(field => {
        if (!field.validity.valid || !Number.isFinite(field.valueAsNumber)) { field.setAttribute('aria-invalid', 'true'); throw new Error('모든 플레이어의 G핸디에 유효한 숫자를 입력해 주세요.'); }
        return field.valueAsNumber;
      });
      latest = calculateHandicap(values);
      latest.forEach((player, i) => {
        for (const key of ['handicap', 'total', 'applied', 'points']) {
          const cell = document.querySelector(`[data-result="${i}-${key}"]`);
          cell.textContent = (key === 'handicap' ? fmt(player[key]) : sign(player[key])) + (key === 'points' ? 'P' : '타');
          cell.className = key === 'points' ? player.points > 0 ? 'good' : player.points < 0 ? 'bad' : '' : '';
        }
      });
      const received = latest.reduce((sum, p) => sum + Math.max(0, p.points), 0);
      const paid = latest.reduce((sum, p) => sum - Math.min(0, p.points), 0);
      el('hc-received').textContent = '+' + fmt(received) + 'P';
      el('hc-paid').textContent = (paid ? '−' : '') + fmt(paid) + 'P';
      el('hc-net').textContent = sign(received - paid) + 'P';
      el('hc-balance').textContent = received === paid ? '전체 수령과 지급이 일치합니다.' : '플레이어별 총합에 상한을 적용하여 전체 수령과 지급에 차이가 있습니다. 입력한 공식의 결과를 그대로 표시합니다.';
      el('hc-details').innerHTML = latest.map((p, i) => `<div><strong>${name(i)}</strong><p>${p.differences.flatMap((difference, j) => difference === null ? [] : [`(${p.handicap} − ${latest[j].handicap < 0 ? '(' + latest[j].handicap + ')' : latest[j].handicap})`]).join(' + ')} = ${sign(p.total)}타</p><p>${Math.abs(p.total) > 9 ? '총합 상한 적용: ' : '적용 타수: '}${sign(p.applied)}타 × 100P = <strong>${sign(p.points)}P</strong></p></div>`).join('');
      el('hc-matrix').innerHTML = `<table><thead><tr><th scope="col">본인 / 상대</th>${latest.map((_, i) => `<th scope="col">${name(i)}</th>`).join('')}<th scope="col">차이 총합</th></tr></thead><tbody>${latest.map((p, i) => `<tr><th scope="row">${name(i)}</th>${p.differences.map(d => `<td>${d === null ? '—' : sign(d)}</td>`).join('')}<td>${sign(p.total)}</td></tr>`).join('')}</tbody></table>`;
      el('hc-status').textContent = '입력값 기준으로 계산했습니다. 양수: 수령 / 음수: 지급';
      el('hc-status').className = 'supporting';
      el('hc-output').hidden = false;
      el('hc-csv').disabled = false;
    } catch (error) {
      latest = null;
      document.querySelectorAll('[data-result]').forEach(cell => { cell.textContent = '—'; cell.className = ''; });
      el('hc-output').hidden = true;
      el('hc-csv').disabled = true;
      el('hc-status').className = 'bad';
      el('hc-status').textContent = error.message;
    }
  }
  el('hc-players').addEventListener('input', event => { if (event.target.matches('[data-hc]')) { inputs[Number(event.target.dataset.hc)] = event.target.value; renderResults(); } });
  el('hc-count').addEventListener('change', renderInputs);
  function loadExample(key) { const values = examples[key]; inputs = [...values, ...Array(4 - values.length).fill(18)]; el('hc-count').value = values.length; renderInputs(); }
  el('hc-example').addEventListener('change', event => loadExample(event.target.value));
  el('hc-reset').addEventListener('click', () => { el('hc-example').value = 'mixed'; loadExample('mixed'); el('hc-team-example').value = 'normal'; loadTeamExample('normal'); });
  el('hc-csv').addEventListener('click', () => {
    if (!latest) return;
    const rows = [['플레이어','입력G핸디','절삭G핸디','차이총합','상한적용타수','사전정산P'], ...latest.map((p, i) => [name(i), p.input, p.handicap, p.total, p.applied, p.points]), ['전체 합계','','','','',latest.reduce((sum, p) => sum + p.points, 0)], ['기준','소수점 0방향 절삭 / 플레이어별 차이 총합 ±9타 상한 / 100P']];
    const csv = '\ufeff' + rows.map(row => row.map(v => '"' + String(v).replaceAll('"','""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'G핸디_사전정산.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.querySelectorAll('[data-tool]').forEach(button => button.addEventListener('click', () => {
    const handicap = button.dataset.tool === 'handicap';
    el('mmr-panel').hidden = handicap;
    el('handicap-panel').hidden = !handicap;
    document.querySelectorAll('[data-tool]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
  }));
  const teamExamples = { normal: [1, 3, 4, 6], capped: [0, 2, 12, 18], tie: [1, 7, 3, 5], negative: [-4.7, -2.8, -1.5, 0.9] };
  let teamResult = null;
  function renderTeam() {
    try {
      const fields = [...el('hc-team-players').querySelectorAll('input')];
      fields.forEach(field => field.removeAttribute('aria-invalid'));
      const values = fields.map(field => {
        if (!field.validity.valid || !Number.isFinite(field.valueAsNumber)) { field.setAttribute('aria-invalid','true'); throw new Error('모든 팀원의 G핸디에 유효한 숫자를 입력해 주세요.'); }
        return field.valueAsNumber;
      });
      teamResult = calculateTeamHandicap(values.slice(0,2), values.slice(2));
      const r = teamResult;
      r.members.forEach((p,i) => { el('hc-team-trunc-' + i).textContent = fmt(p.handicap) + '타'; });
      el('hc-team-red').textContent = fmt(r.redTotal) + '타';
      el('hc-team-blue').textContent = fmt(r.blueTotal) + '타';
      el('hc-team-gap').textContent = fmt(r.applied) + '타';
      el('hc-team-transfer').textContent = r.amount === 0 ? '팀 합산 G핸디가 같아 사전 정산이 없습니다. 0P' : `${r.difference < 0 ? 'RED' : 'BLUE'}팀이 ${r.difference < 0 ? 'BLUE' : 'RED'}팀에 ${fmt(r.amount)}P 지급`;
      el('hc-team-results').innerHTML = [['RED',r.redTotal,r.redPoints],['BLUE',r.blueTotal,r.bluePoints]].map(([team,total,points])=>`<tr><th scope="row">${team}</th><td>${fmt(total)}타</td><td class="${points > 0 ? 'good' : points < 0 ? 'bad' : ''}">${sign(points)}P (${points > 0 ? '수령' : points < 0 ? '지급' : '정산 없음'})</td></tr>`).join('');
      el('hc-team-details').innerHTML = `<div><strong>팀 합산</strong><p>RED: (${r.members[0].handicap}) + (${r.members[1].handicap}) = ${r.redTotal}타</p><p>BLUE: (${r.members[2].handicap}) + (${r.members[3].handicap}) = ${r.blueTotal}타</p></div><div><strong>핸디 차이 및 정산</strong><p>|(${r.redTotal}) − (${r.blueTotal})| = ${Math.abs(r.difference)}타</p><p>${Math.abs(r.difference)>9?'9타 상한 적용: ': '적용 차이: '}${r.applied}타 × 100P = ${fmt(r.amount)}P</p></div>`;
      el('hc-team-status').textContent = '입력값 기준으로 계산했습니다. 양수: 수령 / 음수: 지급';
      el('hc-team-status').className = 'supporting';
      el('hc-team-output').hidden = false;
      el('hc-team-csv').disabled = false;
    } catch(error) {
      teamResult = null;
      for(let i=0;i<4;i++) el('hc-team-trunc-'+i).textContent='—';
      el('hc-team-output').hidden = true;
      el('hc-team-csv').disabled = true;
      el('hc-team-status').className = 'bad';
      el('hc-team-status').textContent = error.message;
    }
  }
  function loadTeamExample(key) {
    el('hc-team-players').innerHTML = teamExamples[key].map((value,i)=>`<article class="player-card"><div class="player-card-title"><span class="team-label ${i<2?'red-team':'blue-team'}">${i<2?'RED':'BLUE'}</span><h3>${name(i)}</h3></div><label class="handicap-field"><span>G핸디</span><input type="number" step="any" min="-1000000" max="1000000" required aria-label="${i<2?'RED':'BLUE'} ${name(i)} G핸디" value="${value}"></label><dl class="player-breakdown"><div><dt>절삭 핸디</dt><dd id="hc-team-trunc-${i}"></dd></div></dl></article>`).join('');
    renderTeam();
  }
  el('hc-team-players').addEventListener('input', renderTeam);
  el('hc-team-example').addEventListener('change', e=>loadTeamExample(e.target.value));
  el('hc-team-csv').addEventListener('click',()=>{
    if(!teamResult) return;
    const r=teamResult;
    const rows=[['팀','플레이어','입력G핸디','절삭G핸디'],...r.members.map((p,i)=>[i<2?'RED':'BLUE',name(i),p.input,p.handicap]),[],['팀','합산G핸디','실제차이절댓값','적용차이','팀사전정산P'],['RED',r.redTotal,Math.abs(r.difference),r.applied,r.redPoints],['BLUE',r.blueTotal,Math.abs(r.difference),r.applied,r.bluePoints],['기준','개인별 0방향 절삭 / 팀 합산 차이 최대 9타 / 100P / 팀원 배분 제외']];
    const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='G핸디_팀전_사전정산.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  document.querySelectorAll('[data-hc-mode]').forEach(button=>button.addEventListener('click',()=>{
    const team=button.dataset.hcMode==='team';
    el('hc-individual-panel').hidden=team;
    el('hc-team-panel').hidden=!team;
    document.querySelectorAll('[data-hc-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  }));
  renderInputs();
  loadTeamExample('normal');
})();
