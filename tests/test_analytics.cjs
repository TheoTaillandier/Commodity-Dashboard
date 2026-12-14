const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../app/analytics');
const power=require('../app/power_metrics');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);
const basis={ask:49,bid:53,loss:2,transport:.7,capacity:.2,fees:.05,imbalance:.05,
  rate:10,days:36.5,volume:3000,firm:2000,credit:51000};

test('gas costs per delivered unit, cash cap, physical hedge quantity and break-even',()=>{
  const a=M.gas(basis);
  near(a.loss,1);near(a.delivered,51);near(a.funding,.51);near(a.threshold,51.51);
  near(a.breakEven,2.51);near(a.margin,1.49);near(a.quantity,1000);near(a.pnl,1490);
  near(a.entryVolume*.98,1000);near(a.cash,51000);
  near(M.gas({...basis,bid:a.threshold}).margin,0);
  near(M.gas({...basis,firm:0}).pnl,0);
  near(M.gas({...basis,capacity:3}).quantity,51000/53.8);
  assert.throws(()=>M.gas({...basis,loss:100}));
  assert.throws(()=>M.gas({...basis,fees:-1}));
  assert.throws(()=>M.gas({...basis,rate:NaN}));
  near(M.gas({...basis,ask:-10}).funding,0);
});

test('thermal parity and equal CO2 intensities',()=>{
  const x={electricity:105,gas:35,coal:20,eua:50,etaG:50,etaC:40,carbonG:.2,carbonC:.32,vomG:2,vomC:2};
  const a=M.power(x);
  near(a.spark,13);near(a.dark,13);near(a.switchGas,35);near(a.switchCarbon,50);
  assert.equal(M.power({...x,carbonC:.16}).switchCarbon,null);
  assert.throws(()=>M.power({...x,etaG:0}));
});
test('loaded vs delivered energy, compounded loss and diversion',()=>{
  const x={europe:34.12141633,asia:12,fx:1,daysEU:0,daysAS:2,boil:1,freightEU:1,freightAS:2,regas:0,cargo:1e6,diversion:.1};
  const a=M.lng(x);
  near(a.eu,9);near(a.asia,12*.99**2-2.1);near(a.pnl,a.difference*1e6);
  near(M.lng({...x,asia:a.threshold}).difference,0);
});
test('CIF duty and no overhedging of odd lots',()=>{
  const x={lme:2000,origin:80,freight:20,duty:5,local:10,rate:0,days:30,sale:250,hedge:5,tonnes:97,lot:25};
  const a=M.metal(x);
  near(a.duties,105);near(a.parity,220);near(a.pnl,2910);near(a.residual,22);near(a.lots,3);
  near(M.crack({crude:85,gasoline:2,diesel:2.5,variable:2,basis:1}).net,3);
});
test('calendar sign, bid ask frictions, year turn and strict adjacency',()=>{
  const row=M.curve('2027-12 30,00 31\n2028-01 32 33',.2)[1];
  near(row.spread,-2);near(row.carry,.8);near(row.reverse,-3.2);
  for(const s of ['2027-01 1 1\n2027-03 1 1','2027-01 3 2\n2027-02 5 6','2027-13 1 2\n2027-02 1 2'])
    assert.throws(()=>M.curve(s,0));
});
test('inner join, conflicting duplicates, no current point in reference',()=>{
  const a=Array.from({length:21},(_,i)=>({date:'2026-10-'+String(i+1).padStart(2,'0'),value:i}));
  assert.equal(M.paired(a,a.slice(1)).length,20);
  assert.equal(M.paired(a,[...a,{...a[4],value:999}]).length,20);
  const x=M.stats(a,20);
  near(x.mean,9.5);near(x.sigma,Math.sqrt(35));near(x.percentile,100);
  near(x.z,10.5/Math.sqrt(35));assert.equal(M.stats(a,19).z,null);
  assert.equal(M.stats(a.map(p=>({...p,value:1})),20).z,null);
  assert.equal(M.delta(a.slice(3),20),null);
});
test('no tolerance of 99/100 quarter-hours or conflicting duplicates',()=>{
  const q=Array.from({length:100},(_,i)=>({at:new Date(Date.parse('2026-10-24T22:00Z')+900000*i).toISOString(),value:i-60}));
  near(power.summarize(q).negativeMinutes,900);
  assert.equal(power.summarize(q.slice(1)),null);
  assert.equal(power.summarize([...q,{...q[0],value:44}]),null);
  assert.equal(M.activeDelivery(q.slice(0,10),Date.parse(q[10].at)),null);
});
test('per-zone precedence, coverage and newer snapshot safety',()=>{
  const pt={at:'2026-10-25T02:00:00Z',value:45};
  const base={generated_at:'2026-10-24T16:00Z',series:{fr:[pt],de:[pt]}};
  const cur={zone_checked:{fr:'2026-10-24T17:00Z'},series:{fr:[{...pt,value:0}],de:[{...pt,value:100}]}};
  const merged=power.mergePriceArchive(base,cur);
  near(merged.series.fr[0].value,0);near(merged.series.de[0].value,45);
  const old=JSON.parse(fs.readFileSync('data/snapshot.json'));
  M.checkSnapshot(old,Date.parse(old.generated_at));
  const bad=structuredClone(old);
  bad.metrics[0].value=Infinity;
  assert.throws(()=>M.checkSnapshot(bad,Date.parse(old.generated_at)));
  const duplicate=structuredClone(old);
  duplicate.metrics.push(duplicate.metrics[0]);
  assert.throws(()=>M.checkSnapshot(duplicate,Date.parse(old.generated_at)));
});
test('compiled archives decode exactly, including each hole and every field',()=>{
  const html=fs.readFileSync('index2.html','utf8');
  function embedded(id){return JSON.parse(html.split('id="'+id+'" type="application/json">')[1].split('</script>')[0]);}
  assert.deepEqual(power.unpackPrices(embedded('power-price-data')),JSON.parse(fs.readFileSync('data/power_prices.json')));
  assert.deepEqual(power.unpackRte(embedded('power-history-data')),JSON.parse(fs.readFileSync('data/power_fr.json')));
});

test('loss limit resizes a positive gross opportunity',()=>{
  const a=M.gas({...basis,stress:2.49,budget:250});
  near(a.quantity,250);near(a.stressedPnl,-250);
  near(M.gas({...basis,stress:1,budget:0}).quantity,1000);
  assert.throws(()=>M.gas({...basis,stress:-1}));
});
test('physical comparisons use exact lags and distinguish stock from throughput',()=>{
  const points=[{date:'2026-12-01',value:100},{date:'2026-12-08',value:110}];
  const data=Object.fromEntries(['oil_production','oil_imports','oil_exports','oil_refinery'].map((k,i)=>
    [k,[{date:points[1].date,value:[10,4,1,11][i]}]]));
  assert.match(M.physicalContext({points,id:'crude'},data),/14 M bbl/);
  data.oil_imports[0].date='2026-12-07';
  assert.doesNotMatch(M.physicalContext({points,id:'crude'},data),/14 M bbl/);
});

test('native curves match every input date and value. No hidden widget code',()=>{
  const {execFileSync}=require('node:child_process');
  const html=fs.readFileSync('index2.html','utf8');
  assert.doesNotMatch(html,/tradingview|tvwdb|<iframe|<script\s+src/i);
  const packed=JSON.parse(html.split('id="snapshot-data" type="application/json">')[1].split('</script>')[0]);
  const raw=JSON.parse(execFileSync('python',['-c',
    'from scripts.build_dashboard import load_snapshot; import json; print(json.dumps(load_snapshot()))'],
    {encoding:'utf8',maxBuffer:12e6}));
  assert.deepEqual(M.unpackSnapshot(packed),raw);
  assert.throws(()=>M.unpackSnapshot({history:{x:{daySteps:[2,120,0,180]}}}));
});
test('same-day refining economics and same-month US gas basis in original currency',()=>{
  const p=(d,value)=>({date:'2026-01-0'+d,value});
  const h={oil_prices:{wti:[p(1,85),p(3,83)]},price_usgc_regular:[p(1,2),p(2,2.1)],
    price_usgc_diesel:[p(1,2.5),p(3,3)],ttf_monthly:[{...p(1,30),usd_mmbtu:10}],pink_henry:[p(1,2)]};
  const v=M.marketSpreads(h);
  assert.equal(v.refining.length,1);near(v.refining[0].value,6);
  near(v.products[0].value,21);near(v.gas[0].value,8);
  delete h.ttf_monthly[0].usd_mmbtu;
  assert.equal(M.marketSpreads(h).gas.length,0);
});
test('pasted observations are strictly ordered, dated and finite. Negative basis accepted',()=>{
  const parse=v=>M.readLocalSeries(v,true,'2026-12-14');
  const input='2026-12-12\t1,5\t1\n2026-12-13;0.2;1.2';
  near(parse(input)[1].value,-1);
  for(const s of ['2026-12-13 0 0','2026-12-14 <script> 1','2026-12-14 3','2026-12-15 2 1',
                  '2026-12-14 1 2 3','2026-12-14 NaN 1','2026-12-14 1e4 2']){
    assert.throws(()=>parse(input+'\n'+s));
  }
  assert.throws(()=>parse('2026-02-29 1 2\n2026-03-01 1 2'));
  assert.equal(M.readLocalSeries('2026-10-30 -3.2\n2026-10-31 0',false,'2026-11-01')[0].value,-3.2);
});
test('ECB daily refresh requires all three aligned currencies and rejects regressions',()=>{
  const header='KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS,OBS_CONF';
  const lines=Object.entries({USD:1.2,GBP:.85,JPY:170}).flatMap(([c,v])=>[7,8].map(d=>
    'EXR.D.'+c+'.EUR.SP00.A,D,'+c+',EUR,SP00,A,2026-12-0'+d+','+v+',A,F'));
  const csv=[header,...lines].join('\r\n'),today='2026-12-08';
  const snapshot={history:{},sources:{},metrics:['usd','gbp','jpy'].map(c=>({id:'fx_eur'+c,as_of:'2026-12-07'}))};
  const s=M.updateFX(snapshot,csv,today+'T17:00:00Z');
  near(s.history.fx_eurjpy.at(-1).value,170);
  assert.equal(snapshot.metrics[0].as_of,'2026-12-07');
  assert.equal(s.metrics[0].as_of,'2026-12-08');
  for(const v of [csv.replace('1.2','2e5'),csv.replace('SP00','INVALID'),csv.replace('USD,EUR','USD,GBP'),
    csv.replace(',A,F',',M,F'),csv.split('\r\n').slice(0,-1).join('\n'),csv+'\n'+lines[0]]){
    assert.throws(()=>M.parseECB(v,today));
  }
  assert.throws(()=>M.updateFX(s,csv.replaceAll('-07,','-06,').replaceAll('-08,','-07,'),today+'T18:00:00Z'));
});
