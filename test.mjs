import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('./handicap-script.js', import.meta.url), 'utf8');
const context = vm.createContext({});
vm.runInContext(source.split('(() => {')[0], context);
const calculate = values => JSON.parse(JSON.stringify(context.calculateHandicap(values)));
const team = (red,blue) => JSON.parse(JSON.stringify(context.calculateTeamHandicap(red,blue)));
assert.deepEqual([team([1,3],[4,6]).redPoints,team([1,3],[4,6]).bluePoints],[-600,600]);
assert.equal(team([0,2],[12,18]).amount,900);
assert.equal(team([1,7],[3,5]).amount,0);
assert.equal(team([0,0],[4,5]).amount,900);
assert.equal(team([0,0],[4,4]).amount,800);
assert.equal(team([-4.7,-2.8],[-1.5,0.9]).redTotal,-6);
assert.equal(team([-4.7,-2.8],[-1.5,0.9]).amount,500);
assert.equal(team([0.9,0.9],[0,0]).amount,0); // Truncate each player before summing.
assert.equal(team([10,10],[1,1]).redPoints,900);
assert.throws(()=>team([1],[1,2]));
assert.throws(()=>team([NaN,0],[1,2]));
for(let n=0;n<100;n++) {
  const red=[n/3,-n/7],blue=[n/5,-n/11];
  const result=team(red,blue),swapped=team(blue,red);
  assert.equal(result.redPoints+result.bluePoints,0);
  assert.equal(result.redPoints,swapped.bluePoints);
  assert.ok(result.amount<=900);
}
assert.deepEqual(calculate([-4.7,49,-9.5]).map(p=>[p.handicap,p.total,p.applied,p.points]), [[-4,-48,-9,-900],[49,111,9,900],[-9,-63,-9,-900]]);
assert.deepEqual(calculate([0,3,6]).map(p=>p.points),[-900,0,900]);
assert.deepEqual(calculate([0,2,4]).map(p=>p.points),[-600,0,600]);
assert.deepEqual(calculate([18,18,18,18]).map(p=>p.points),[0,0,0,0]);
assert.deepEqual(calculate([-0.9,0.9]).map(p=>p.points),[0,0]);
assert.deepEqual(calculate([0,10]).map(p=>p.points),[-900,900]);
assert.deepEqual(calculate([0,8]).map(p=>p.points),[-800,800]);
assert.deepEqual(calculate([0,9]).map(p=>p.points),[-900,900]);
assert.equal(calculate([0,1,9])[0].points,-900); // Cap total (-10), rather than each pair (-1 -9).
assert.deepEqual(calculate([2,1,0]).map(p=>p.points),[300,0,-300]);
for(const values of [[NaN,0],[Infinity,0],['',0],[1000001,0],[0],[0,0,0,0,0]]) assert.throws(()=>calculate(values));
for(let count=2;count<=4;count++) for(let n=0;n<100;n++) {
  const values=Array.from({length:count},(_,i)=>((n*17+i*31)%101-50)/3);
  const result=calculate(values);
  assert.equal(result.reduce((s,p)=>s+p.total,0),0);
  result.forEach(p=>{assert.ok(Math.abs(p.points)<=900);assert.equal(p.points,p.applied*100);});
  assert.deepEqual(calculate([...values].reverse()).map(p=>p.points), result.map(p=>p.points).reverse());
}
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(script);
assert.ok(html.includes(source));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for (const [,id] of html.matchAll(/(?:byId|el)\('([\w-]+)'\)/g)) assert.ok(ids.includes(id),`화면 요소 누락: ${id}`);
console.log('계산 예시 / 경계값 / 잘못된 입력 / 300개 조합 / 배포 HTML 검사 통과');
