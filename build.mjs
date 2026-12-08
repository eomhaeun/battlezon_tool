import { readFileSync, writeFileSync } from 'node:fs';
const path = new URL('./index.html', import.meta.url);
let html = readFileSync(path, 'utf8');
if (!html.includes('id="mmr-panel"')) {
  html = html.replace('<title>중국 배틀존 MMR QA 검증</title>', '<title>중국 배틀존 시뮬레이션 도구</title>');
  html = html.replace('<header class="masthead"><h1>중국 배틀존 MMR QA 검증</h1><p>AI 개인전과 팀전의 종료 MMR을 계산하고 다음 로그의 MMR과 대조합니다.</p></header>', '<header class="masthead"><h1>중국 배틀존 시뮬레이션 도구</h1><p>경기 로그의 MMR 검증과 G핸디 사전 정산 계산을 한곳에서 확인합니다.</p></header>\n<nav class="tool-nav" aria-label="계산 도구 선택"><button type="button" data-tool="mmr" aria-pressed="true">MMR 로그 검증</button><button type="button" data-tool="handicap" aria-pressed="false">G핸디 사전 정산</button></nav>\n<div id="mmr-panel">');
  html = html.replace('</main>', '</div>\n<!-- HANDICAP_SECTION -->\n</main>');
  html = html.replace('</body>', '<!-- HANDICAP_SCRIPT -->\n</body>');
  html = html.replace('</style>', `
.tool-nav{display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap}.tool-nav button{font-size:1rem;padding:10px 20px}.tool-nav [aria-pressed=true]{background:var(--accent);color:white;border-color:var(--accent)}
#handicap-panel{font-size:16px}#handicap-panel th,#handicap-panel td,#handicap-panel .supporting{font-size:14px}#handicap-panel input{width:140px}#handicap-panel h2+p{margin-top:8px}#handicap-panel h3{margin-top:24px}.hc-rule{padding:16px;background:var(--good-bg);border-left:3px solid var(--accent);margin-bottom:20px}.hc-totals{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:24px 0 12px}.hc-totals>div,.hc-details>div{padding:16px;background:var(--raised);border:1px solid var(--line);border-radius:8px}.hc-totals strong{display:block;font:600 1.65rem/1.6 var(--numbers)}.hc-details{display:grid;gap:12px;margin-top:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.hc-details p{margin-top:8px;overflow-wrap:anywhere}#hc-status{margin-top:12px}input[aria-invalid=true]{border-color:var(--bad)}@media(max-width:600px){.hc-totals{grid-template-columns:1fr}.tool-nav button{flex:1}}
</style>`);
}
const section = readFileSync(new URL('./handicap-section.html', import.meta.url), 'utf8');
html = html.replace(/<nav class="tool-nav"[\s\S]*?<\/nav>/, '<nav class="tool-nav" aria-label="계산 도구 선택"><button type="button" data-tool="mmr" aria-pressed="true"><span class="usage-badge usage-ai">AI 배틀</span><span>MMR 로그 검증</span></button><button type="button" data-tool="handicap" aria-pressed="false"><span class="usage-badge usage-companion">동반자 배틀</span><span>G핸디 사전 정산</span></button></nav>');
html = html.replace(/<div id="mmr-panel">(?:\s*<p class="tool-context">[\s\S]*?<\/p>)?/, '<div id="mmr-panel">\n<p class="tool-context"><span class="usage-badge usage-ai">AI 배틀</span><span>AI 배틀의 MMR 매칭 점수를 검증해요</span></p>');
const script = readFileSync(new URL('./handicap-script.js', import.meta.url), 'utf8');
const design = readFileSync(new URL('./design.css', import.meta.url), 'utf8');
html = html.replace(/\n<style id="design-refinement">[\s\S]*?<\/style>/, '');
html = html.replace('</head>', '<style id="design-refinement">\n' + design + '\n</style>\n</head>');
html = html.replace(/<!-- HANDICAP_SECTION -->[\s\S]*?(?=\n<\/main>)/, '<!-- HANDICAP_SECTION -->\n' + section);
html = html.replace(/<!-- HANDICAP_SCRIPT -->[\s\S]*?(?=\n<\/body>)/, '<!-- HANDICAP_SCRIPT -->\n<script id="handicap-core">\n' + script + '\n</script>');
writeFileSync(path, html, 'utf8');
console.log('배포용 index.html 생성 완료');
