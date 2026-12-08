import { readFileSync, writeFileSync } from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
let html = read('./index.html');
const history = JSON.parse(read('./versions.json'));
const current = history[0];
const packageVersion = JSON.parse(read('./package.json')).version;
if (!current || current.version !== packageVersion) throw new Error('현재 버전과 package.json 버전이 일치해야 합니다.');
for (let i=0;i<history.length;i++) {
  const entry=history[i];
  if (!Number.isFinite(Date.parse(entry.changedAt)) || !entry.title || !Array.isArray(entry.changes) || !entry.changes.length) throw new Error('버전 기록 형식이 올바르지 않습니다.');
  if (i && Date.parse(history[i-1].changedAt) < Date.parse(entry.changedAt)) throw new Error('버전 기록은 최신순으로 정렬해야 합니다.');
}
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const time = entry => `<time datetime="${escape(entry.changedAt)}">${dateFormat.format(new Date(entry.changedAt)).replaceAll('-','.')} KST</time>`;
const versionInfo = `<div class="release-info"><div class="release-meta"><span class="version-label">v${escape(current.version)}</span><span>최근 변경 ${time(current)}</span></div></div>`;
const navigation = `<aside class="tool-nav" aria-label="배틀 유형별 도구">
  <div class="nav-group"><h2>동반자 배틀</h2><button type="button" data-tool="handicap" aria-pressed="true"><span>G핸디 사전 정산</span><small>플레이 전 핸디캡 포인트 계산</small></button></div>
  <div class="nav-group"><h2>AI 배틀</h2><button type="button" data-tool="mmr" aria-pressed="false"><span>MMR 로그 검증</span><small>매칭 점수와 경기 결과 대조</small></button></div>
</aside>`;
const main = `<main>
  <header class="masthead"><h1>중국 배틀존 시뮬레이션 도구</h1><p>배틀 유형에 맞는 도구를 선택해 계산하고 검증하세요</p>${versionInfo}</header>
  <div class="workspace">${navigation}<div class="workspace-content">
    ${read('./handicap-section.html')}
    ${read('./mmr-section.html')}
  </div></div>
</main>
`;
html = html.replace(/<main>[\s\S]*?(?=<script id="analysis-core">)/, main);
const script = read('./handicap-script.js');
html = html.replace(/<!-- HANDICAP_SCRIPT -->[\s\S]*?(?=\n<\/body>)/, '<!-- HANDICAP_SCRIPT -->\n<script id="handicap-core">\n' + script + '\n</script>');
html = html.replace(/\n<style id="design-refinement">[\s\S]*?<\/style>/, '');
html = html.replace('</head>', '<style id="design-refinement">\n' + read('./design.css') + '\n</style>\n</head>');
writeFileSync(new URL('./index.html', import.meta.url), html, 'utf8');
console.log('배포용 index.html 생성 완료');
