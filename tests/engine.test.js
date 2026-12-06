'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyze}=require('../analysis');
const {parseCSV}=require('../server');
const {catalog,categories}=require('../catalog');
test('catalog has multiple main categories and options',()=>{assert.ok(categories.length>=8);assert.ok(catalog.length>=35);});
test('parses official CSV format',()=>{const csv='observation_date,APU0000708111\n2025-01-01,5.12\n2025-02-01,4.96\n';assert.deepEqual(parseCSV(csv,'APU0000708111'),[{date:'2025-01-01',value:5.12},{date:'2025-02-01',value:4.96}]);});
test('forecast is computed from observations and not hardcoded',()=>{const observations=Array.from({length:24},(_,i)=>({date:`${2024+Math.floor(i/12)}-${String(1+i%12).padStart(2,'0')}-01`,value:3.2+i*.04}));const result=analyze(observations,90,'price','pantry');assert.ok(result.predicted>result.current);assert.equal(result.history.length,24);assert.ok(result.low<result.high);assert.ok(['BUY SOONER','WAIT IF FLEXIBLE','HOLD / MONITOR','BUY AS NEEDED'].includes(result.signal));});
test('insufficient data rejected',()=>assert.throws(()=>analyze([{date:'2026-01-01',value:1}],90),/Not enough/));

test('projected date is derived from most recent observation month and direction is explicit',()=>{const points=Array.from({length:24},(_,i)=>({date:`${2024+Math.floor(i/12)}-${String(1+i%12).padStart(2,'0')}-01`,value:2+i*.05}));const v=analyze(points,90,'price','pantry');assert.equal(v.forecastMonth,'2026-03');assert.equal(v.forecastDate,'2026-03-31');assert.equal(v.direction,'UP');const down=analyze(points.map(p=>({...p,value:10-(p.value-2)})),30,'price','pantry');assert.equal(down.direction,'DOWN');});

test('expanded catalog has distinct FRED identifiers and honest index units',()=>{
 assert.equal(catalog.length,52);
 assert.equal(categories.length-1,14);
 assert.equal(new Set(catalog.map(i=>i.series)).size,catalog.length);
 assert.ok(catalog.some(i=>i.category==='travel'&&i.kind==='index'));
 assert.ok(catalog.some(i=>i.category==='tech'&&i.kind==='index'));
 assert.ok(catalog.filter(i=>i.kind==='price').every(i=>i.unit!=='index'));
});
test('all statistical directions receive a visible tentative timing interpretation',()=>{
 const points=(sign)=>Array.from({length:24},(_,i)=>({date:`${2024+Math.floor(i/12)}-${String(1+i%12).padStart(2,'0')}-01`,value:10+sign*i*.1}));
 const up=analyze(points(1)),down=analyze(points(-1)),flat=analyze(points(0));
 assert.match(up.timingAdvice,/BUY SOONER/);
 assert.match(down.timingAdvice,/WAIT IF FLEXIBLE/);
 assert.match(flat.timingAdvice,/BUY AS NEEDED/);
 assert.equal(typeof up.whyTiming,'string');
});
