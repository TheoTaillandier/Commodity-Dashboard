/* Pure functions shared by the standalone terminal and the Node test suite. */
(function () {
  'use strict';
  const day = 86400000;
  const finite = Number.isFinite;
  function requireRange(value, min, max, name) {
    if (!finite(value) || value < min || value > max) throw new RangeError(name + ' hors limites');
    return value;
  }
  function check(fields, rules) {
    for (const [k,[min,max]] of Object.entries(rules)) requireRange(fields[k],min,max,k);
  }
  const cost = [0,100000], rate = [0,100], price = [-10000,10000], time = [0,730];
  function gas(s) {
    check(s,{ask:price,bid:price,loss:[0,25],transport:cost,capacity:cost,imbalance:cost,
      fees:cost,rate,days:time,volume:[0,1e9],firm:[0,1e9],credit:[0,1e12]});
    const inlet = s.ask/(1-s.loss/100);
    const delivered = inlet+s.transport+s.capacity+s.imbalance+s.fees;
    const funding = Math.max(0,delivered)*s.rate/100*s.days/365;
    const threshold = delivered+funding;
    const margin = s.bid-threshold, gross = s.bid-s.ask;
    const stressed = margin - requireRange(s.stress??0,0,1e4,'Stress');
    const riskCap = requireRange(s.budget??1e12,0,1e12,'Budget de perte');
    const fundingLimit = delivered>0 ? s.credit/delivered : Infinity;
    const lossLimit = stressed<0 ? riskCap/-stressed : Infinity;
    const quantity = Math.min(s.volume,s.firm,fundingLimit,lossLimit);
    return {gross,loss:inlet-s.ask,delivered,funding,threshold,margin,breakEven:gross-margin,
      quantity,entryVolume:quantity/(1-s.loss/100),cash:quantity*Math.max(0,delivered),
      pnl:quantity*margin,stressedPnl:quantity*stressed,lossLimit,fundingLimit,limited:quantity<s.volume,uncovered:s.volume-quantity};
  }
  function power(s) {
    check(s,{electricity:price,gas:price,coal:[0,5000],eua:cost,etaG:[1,100],etaC:[1,100],
      carbonG:[0,2],carbonC:[0,2],vomG:cost,vomC:cost});
    const thermalG = 100/s.etaG, thermalC = 100/s.etaC;
    const intensityG = s.carbonG*thermalG, intensityC = s.carbonC*thermalC;
    const ccgt = (s.gas+s.eua*s.carbonG)*thermalG+s.vomG;
    const coal = (s.coal+s.eua*s.carbonC)*thermalC+s.vomC;
    const switchGas = (coal-s.vomG)/thermalG-s.eua*s.carbonG;
    const diff = intensityC-intensityG;
    const switchCarbon = Math.abs(diff)<1e-8 ? null :
      (s.gas*thermalG+s.vomG-s.coal*thermalC-s.vomC)/diff;
    return {ccgt,coal,spark:s.electricity-ccgt,dark:s.electricity-coal,switchGas,switchCarbon,
      intensityG,intensityC};
  }
  function metal(s) {
    check(s,{lme:[0.01,100000],origin:price,freight:cost,duty:rate,local:cost,
      rate,days:time,sale:price,hedge:cost,tonnes:[0,1000000],lot:[0.01,1e5]});
    const cif = s.lme+s.origin+s.freight;
    if (cif<0 || s.lme+s.sale<0) throw new Error('Valeur physique négative');
    const duties = cif*s.duty/100;
    const landed = cif+duties+s.local;
    const funding = landed*s.rate/100*s.days/365;
    const parity = landed+funding+s.hedge-s.lme;
    const margin = s.sale-parity, lots = Math.floor(s.tonnes/s.lot);
    return {cif,duties,landed,funding,parity,margin,lots,residual:s.tonnes-s.lot*lots,pnl:s.tonnes*margin};
  }
  function crack(s) {
    check(s,{crude:price,gasoline:[0,50],diesel:[0,50],variable:cost,basis:price});
    const products = 42*(2*s.gasoline+s.diesel)/3;
    const gross = products-s.crude;
    return {products,gross,net:gross-s.variable-s.basis,threshold:products-s.variable-s.basis};
  }
  function lng(s) {
    check(s,{europe:price,asia:price,fx:[0.0001,100],daysEU:time,daysAS:time,
      boil:[0,5],freightEU:cost,freightAS:cost,regas:cost,cargo:[0,1e9],diversion:cost});
    const euRetention=(1-s.boil/100)**s.daysEU, asRetention=(1-s.boil/100)**s.daysAS;
    const euPrice=(s.europe-s.regas)*s.fx/3.412141633;
    const eu=euPrice*euRetention-s.freightEU;
    const asia=s.asia*asRetention-s.freightAS-s.diversion;
    return {euPrice,euRetention,asRetention,eu,asia,difference:asia-eu,
      threshold:(eu+s.freightAS+s.diversion)/asRetention,pnl:(asia-eu)*s.cargo};
  }
  function curve(input, fees) {
    requireRange(fees,0,10000,'Frais aller-retour');
    const lines=input.trim().split(/\r?\n/);
    if (lines.length < 2 || lines.length > 36) throw new Error('Saisir 2 à 36 mois successifs.');
    const rows=[];
    for (const line of lines) {
      const match=line.trim().match(/^(\d{4})-(0[1-9]|1[0-2])[\t ;]+(-?\d+(?:[.,]\d+)?)[\t ;]+(-?\d+(?:[.,]\d+)?)$/);
      if (!match) throw new Error('Ligne '+(rows.length+1)+' invalide. Format AAAA-MM bid ask.');
      const [,y,m,b,a]=match, month=Number(y)*12+Number(m);
      const bid=requireRange(Number(b.replace(',','.')),-1e5,1e5,'Bid');
      const ask=requireRange(Number(a.replace(',','.')),-1e5,1e5,'Ask');
      if (bid>ask) throw new Error('Bid supérieur à l’ask en '+y+'-'+m+'.');
      const prev=rows.at(-1), mid=(bid+ask)/2;
      if (prev && prev.month+1!==month) throw new Error('Mois manquant, répété ou désordonné.');
      rows.push({date:y+'-'+m,month,bid,ask,mid,spread:prev?prev.mid-mid:null,
        carry:prev?bid-prev.ask-fees:null,reverse:prev?prev.bid-ask-fees:null});
    }
    return rows;
  }
  function validDay(d) {
    return /^\d{4}-\d\d-\d\d$/.test(d) && finite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
  }
  function clean(series) {
    const seen=new Map();
    for (const p of series||[]) {
      if (!validDay(p?.date) || !finite(p.value)) continue;
      if (seen.has(p.date) && seen.get(p.date)!==p.value) seen.set(p.date,null);
      else seen.set(p.date,p.value);
    }
    return [...seen].filter(([,v])=>finite(v)).sort(([a],[b])=>a<b?-1:1).map(([date,value])=>({date,value}));
  }
  function paired(a,b) {
    const right = new Map(clean(b).map(p=>[p.date,p.value]));
    return clean(a).filter(p=>right.has(p.date)).map(({date,value})=>
      ({date,value:value-right.get(date),left:value,right:right.get(date)}));
  }
  function stats(series, days) {
    const points=clean(series), latest=points.at(-1);
    if (!latest) return null;
    const prior=points.slice(0,-1).filter(p=>Date.parse(latest.date)-Date.parse(p.date)<=days*day);
    const n=prior.length, values=prior.map(p=>p.value);
    const mean=n?values.reduce((a,b)=>a+b,0)/n:null;
    const sigma=n>1?Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)):null;
    const rank=values.reduce((a,b)=>a+(b<latest.value?1:b===latest.value?0.5:0),0);
    return {latest,prior,n,mean,sigma,z:n>=20&&sigma>1e-10?(latest.value-mean)/sigma:null,
      percentile:n>=20?100*rank/n:null};
  }
  function delta(series,lag) {
    const end=series.at(-1);
    if (!end) return null;
    const then=series.find(p=>Date.parse(p.date)===Date.parse(end.date)-lag*day);
    return then?end.value-then.value:null;
  }
  function physicalContext(item,history) {
    const end=item.points.at(-1);
    if(!end)return '';
    const signed=v=>(v>0?'+':'')+v.toLocaleString('fr-FR',{maximumFractionDigits:2});
    const sameDay=key=>history[key]?.find(p=>p.date===end.date)?.value;
    const lag=delta(item.points,7);
    if(item.id==='gas'){
      const years=[1,2,3].map(d=>String(Number(end.date.slice(0,4))-d)+end.date.slice(4));
      const prev=item.points.filter(p=>years.includes(p.date)).map(p=>p.value).sort((a,b)=>a-b);
      return (lag===null?'':'Sur 7 jours, l’écart a varié de '+signed(lag)+' pt. ')+
        (prev.length===3?'Médiane à date des trois années précédentes, '+signed(prev[1])+' pt. ':'');
    }
    if(item.id==='lng'){
      const week=offset=>Array.from({length:7},(_,i)=>item.points.find(p=>
        Date.parse(p.date)===Date.parse(end.date)-(offset+i)*day)?.value);
      const a=week(0),b=week(7),avg=v=>v.reduce((sum,x)=>sum+x,0)/7;
      if(a.every(finite)&&b.every(finite)&&avg(b)>0)
        return 'Débit moyen sur 7 jours de '+signed(avg(a)).replace('+','')+' GWh/j ('+signed(100*(avg(a)/avg(b)-1))+' % sur la semaine). ';
    }
    if(item.id==='crude'){
      const [production,imports,exports,runs]=['oil_production','oil_imports','oil_exports','oil_refinery'].map(sameDay);
      if([production,imports,exports,runs,lag].every(finite)){
        const flow=7*(production+imports-exports-runs);
        return 'Production + imports − exports − raffinage sur 7 jours, '+signed(flow)+' M bbl. Écart au mouvement du stock commercial, '+
          signed(lag-flow)+' M bbl (SPR, ajustements et arrondis à rapprocher). ';
      }
    }
    if(item.id==='brent'){
      const prev=item.points.at(-2);
      if(prev&&Date.parse(end.date)-Date.parse(prev.date)<=5*day)
        return 'Depuis le '+prev.date.split('-').reverse().join('/')+', Brent '+signed(end.left-prev.left)+
          ' et WTI '+signed(end.right-prev.right)+' $/bbl. ';
    }
    return lag===null?'':'Variation sur 7 jours de '+signed(lag)+' '+(item.unit==='%'?'pt':item.unit)+'. ';
  }
  function activeDelivery(points, now) {
    // The series can transition from hourly to 15-minute products. A hole must not
    // extend the last product. Delivery lengths are inferred from neighbouring quotes.
    const idx=points.findLastIndex(p=>Date.parse(p.at)<=now);
    if (idx<0) return null;
    const start=Date.parse(points[idx].at);
    const gaps=[start-Date.parse(points[idx-1]?.at),Date.parse(points[idx+1]?.at)-start]
      .filter(ms=>[900000,1800000,3600000].includes(ms));
    return gaps.length && now<start+Math.min(...gaps)?points[idx]:null;
  }
  // Only the first nine fields are used. Descriptive fields to the right can contain commas.
  const fxLimits={USD:[.4,3],GBP:[.3,2],JPY:[40,400]};
  function parseECB(text,today){
    const [header,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if(text.length>100000||!header.startsWith('KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS,'))
      throw new Error('Format BCE inconnu');
    const quotes={USD:[],JPY:[],GBP:[]};
    for(const row of lines){
      const [key,freq,code,denom,product,kind,date,raw,status]=row.split(',',9);
      const points=quotes[code],v=Number(raw);
      if(!Object.hasOwn(quotes,code)||key!=='EXR.D.'+code+'.EUR.SP00.A'||freq!=='D'||denom!=='EUR'||
         product!=='SP00'||kind!=='A'||status!=='A'||!validDay(date)||date>today||!/^\d+(?:\.\d+)?$/.test(raw)||
         !(v>fxLimits[code][0]&&v<fxLimits[code][1])||date<=points.at(-1)?.date)
        throw new Error('Référence BCE rejetée');
      points.push({date,value:v});
    }
    const dates=quotes.USD.map(p=>p.date);
    if(dates.length<2||dates.length>20||Date.parse(today)-Date.parse(dates.at(-1))>8*day||
      Object.values(quotes).some(pts=>pts.length!==dates.length||pts.some((p,i)=>p.date!==dates[i])))
      throw new Error('Calendriers BCE incomplets');
    return quotes;
  }
  function updateFX(snapshot,raw,now){
    const quotes=parseECB(raw,now.slice(0,10));
    const as_of=quotes.USD.at(-1).date;
    const history={...snapshot.history},metrics=snapshot.metrics.slice();
    for(const [code,rows] of Object.entries(quotes)){
      const key='fx_eur'+code.toLowerCase(),i=metrics.findIndex(m=>m.id===key);
      if(i<0||metrics[i].as_of>as_of||history[key]?.at(-1)?.date>as_of)
        throw new Error('Relevé BCE antérieur ou série inconnue');
      history[key]=[...new Map([...(history[key]||[]),...rows].map(p=>[p.date,p])).values()]
        .sort((a,b)=>a.date.localeCompare(b.date));
      const prev=history[key].at(-2),latest=rows.at(-1);
      const adjacent=Date.parse(as_of)-Date.parse(prev.date)<=5*day;
      metrics[i]={...metrics[i],as_of,value:latest.value,
        change:adjacent?Number((latest.value-prev.value).toFixed(6)):null,
        comparison:adjacent?'vs relevé précédent':'intervalle trop long'};
    }
    const src={...snapshot.sources.ecb_daily,status:'ok',checked_at:now,last_success_at:now,as_of,direct:true};
    return {...snapshot,history,metrics,sources:{...snapshot.sources,ecb_daily:src}};
  }

  function unpackSnapshot(s) {
    function restore(rows) {
      if (!rows?.daySteps) return rows;
      const out=[], values=rows.daySteps;
      if (!Array.isArray(values)||values.length%2)throw new Error('Archive de dates incomplète');
      let d=0;
      for(let i=0;i<values.length;i+=2){
        if(!Number.isInteger(values[i])||values[i]<=0||!finite(values[i+1]))throw new Error('Point illisible');
        d+=values[i];
        out.push({date:new Date(d*day).toISOString().slice(0,10),value:values[i+1]});
      }
      return out;
    }
    const history={};
    for(const [k,v] of Object.entries(s.history)){
      history[k]=k==='oil_prices'?Object.fromEntries(Object.entries(v).map(([leg,a])=>[leg,restore(a)])):restore(v);
    }
    return {...s,history};
  }
  function marketSpreads(h) {
    const legs=h.oil_prices||{};
    const premium=paired(legs.brent,legs.wti);
    const products=paired(h.price_usgc_diesel,h.price_usgc_regular);
    const productMap=new Map(products.map(p=>[p.date,p]));
    const refining=[];
    for (const p of clean(legs.wti)){
      const pair=productMap.get(p.date);
      if(!pair)continue;
      const s={crude:p.value,gasoline:pair.right,diesel:pair.left};
      const value=crack({...s,basis:0,variable:0}).gross;
      refining.push({date:p.date,value,...s});
    }
    const ttfUSD=(h.ttf_monthly||[]).map(r=>({date:r.date,value:r.usd_mmbtu}));
    const gas=paired(ttfUSD,h.pink_henry);
    return {premium,refining,gas,products:products.map(p=>({...p,value:p.value*42}))};
  }
  // Accept one observation per ISO date. No file storage, HTML or dynamic evaluation.
  function readLocalSeries(raw,pair,today){
    const rows=raw.trim().split(/\r?\n/);
    if(raw.length>150000||rows.length<2||rows.length>3000)throw new Error('Entre 2 et 3 000 lignes attendues.');
    const points=[];
    for (const [i,row] of rows.entries()){
      const [date,...fields]=row.trim().split(/[\t ;]+/);
      if(!validDay(date)||date>today||(i&&date<=points.at(-1).date))
        throw new Error('Ligne '+(i+1)+' · date invalide, future, en double ou désordonnée.');
      if(fields.length!==(pair?2:1)||fields.some(s=>!/^[-+]?\d+(?:[.,]\d+)?$/.test(s)))
        throw new Error('Ligne '+(i+1)+' · vérifier les colonnes et les nombres.');
      const [left,right]=fields.map(s=>requireRange(Number(s.replace(',','.')),-1e6,1e6,'Prix'));
      points.push(pair?{date,value:left-right,left,right}:{date,value:left});
    }
    return points;
  }
  function sourceFor(id) {
    const direct={price_henry:'henry',price_ttf:'ttf_ngp',oil_norway_liquids:'norway',
      power_forecast_fr:'entsoe_fr',power_forecast_de:'entsoe_de'};
    if (direct[id]) return direct[id];
    for (const [re,key] of [[/^gas_fr/,'gie_fr'],[/^gas_eu/,'gie'],[/^lng_fr/,'alsi_fr'],[/^lng_eu/,'alsi'],
      [/^gas_/,'gas'],[/^power_/,'rte_power'],[/^metal_/,'metals'],[/^ag_fr_/,'cereobs'],
      [/^ag_coffee_/,'coffee'],[/^ag_cocoa_/,'cocoa'],[/^ag_.*_(harvest|condition)$/,'crop_progress'],
      [/^ag_/,'wasde'],[/^oil_(production|imports|exports|refinery)$/,'oil_flows'],[/^oil_/,'oil']]) {
      if(re.test(id))return key;
    }
    return id.replace('price_','');
  }
  function checkSnapshot(s,now=Date.now()) {
    if(s?.schema!==3||!finite(Date.parse(s.generated_at))||Date.parse(s.generated_at)>now+300000||
       !s.history||!s.sources||!Array.isArray(s.metrics)||!s.metrics.length||
       !Array.isArray(s.calendar)||!Array.isArray(s.stories)) throw new Error('Format d’instantané invalide');
    const ids=new Set();
    for(const m of s.metrics){
      if(!m || typeof m.id!=='string'|| !/^[a-z][a-z0-9_]*$/.test(m.id)||ids.has(m.id)||
         !['label','source','unit','comparison','sector','as_of'].every(k=>typeof m[k]==='string')||
         !finite(m.value)||(m.change!=null&&!finite(m.change))||
         !/^\d{4}(?:-(0[1-9]|1[0-2])(?:-\d\d)?)?$/.test(m.as_of)||
         (m.as_of.length===10&&!validDay(m.as_of))||
         Date.parse(m.as_of)>now+(m.id.startsWith('power_forecast')?3:1)*day||
         (m.unit==='%' && (m.value<0 || m.value>(m.id==='oil_utilization'?110:100)))) {
        throw new Error('Mesure rejetée');
      }
      ids.add(m.id);
    }
    for (const [key,value] of Object.entries(s.history)) {
      for(const rows of key==='oil_prices'?Object.values(value):[value]) {
        if(!Array.isArray(rows) || rows.some((p,i)=>key==='power_fr'?
          !finite(Date.parse(p?.at))||!finite(p.load)||p.load<5000||p.load>120000||Date.parse(p.at)>now+300000:
          !validDay(p?.date)||!finite(p.value)||(i>0&&p.date<=rows[i-1].date)||
          (key.startsWith('fx_eur')&&(p.value<=0||p.value>400))||
          (key.startsWith('pink_')&&(p.value<=0||p.value>200000||!p.date.endsWith('-01')))||
          (key.startsWith('price_usgc_')&&(p.value<0||p.value>20))||
          (key==='price_henry'&&(p.value< -20||p.value>250))||
          Date.parse(p.date)>now+(key==='power_prices_daily'?2:1)*day||
          (['gas_fr','gas_eu'].includes(key)&&(p.value<0||p.value>100)))) {
          throw new Error('Historique invalide');
        }
      }
    }
    if(s.calendar.some(e=>!finite(Date.parse(e?.at)))||s.stories.some(e=>!e||typeof e.title!=='string')||
       Object.values(s.sources).some(src=>!src||typeof src.status!=='string')){
      throw new Error('Publications invalides');
    }
    return s;
  }
  function reconcile(s) {
    const metrics=new Map(s.metrics.map(m=>[m.id,m]));
    const legs={price_brent:s.history.oil_prices?.brent,price_wti:s.history.oil_prices?.wti,oil_crude:s.history.oil_crude};
    for (const [key,rows] of Object.entries(legs)) {
      const m=metrics.get(key), last=rows?.at(-1), prior=rows?.at(-2);
      if(!last||!m||last.date<=m.as_of)continue;
      const src=key==='oil_crude'?'oil_history':'oil_price_history';
      const source=s.sources[src];
      const change=prior && (key!=='oil_crude'||Date.parse(last.date)-Date.parse(prior.date)===7*day)?
        last.value-prior.value:null;
      metrics.set(key,{...m,value:last.value,change,as_of:last.date,source_key:src,source:source?.provenance||'EIA · historique',
        url:source?.url||m.url,comparison:'vs observation précédente',detail:'Repli sur historique daté'});
    }
    s.metrics=[...metrics.values()];
    return s;
  }
  function mergeSnapshot(current,next) {
    checkSnapshot(next);
    if(Date.parse(next.generated_at)<=Date.parse(current.generated_at))return current;
    // Keep independently verified EIA observations when the server still runs an
    // older schema revision. Never restore withdrawn keyed/licensed feeds.
    const values=new Map(next.metrics.map(m=>[m.id,m]));
    const retainedPower=Date.parse(current.sources.rte_power?.as_of)>Date.parse(next.sources.rte_power?.as_of);
    if(retainedPower){
      next.history.power_fr=current.history.power_fr;
      next.sources.rte_power={...current.sources.rte_power,status:'error',message:'Observation RTE antérieure'};
      for(const [k,m] of values)if(m.sector==='power'&&!k.startsWith('power_forecast_'))values.delete(k);
    }
    const keepFX=current.sources.ecb_daily?.direct && (!next.sources.ecb_daily?.as_of||
      next.sources.ecb_daily.as_of<current.sources.ecb_daily.as_of||
      (next.sources.ecb_daily.as_of===current.sources.ecb_daily.as_of&&
      Date.parse(current.sources.ecb_daily.checked_at)>Date.parse(next.sources.ecb_daily.checked_at)));
    if(keepFX){
      next.sources.ecb_daily=current.sources.ecb_daily;
      for(const m of current.metrics.filter(m=>m.id.startsWith('fx_eur'))){
        next.history[m.id]=current.history[m.id];
        values.set(m.id,m);
      }
    }
    const nativeKey=k=>/^(fx_eur|pink_|price_usgc_|price_henry$)/.test(k);
    for(const m of current.metrics){
      const incoming=values.get(m.id);
      if(!incoming && !nativeKey(m.id) && !/^(?:gas_(fr|eu)|lng_|power_|price_ttf|metal_yoy_)/.test(m.id) &&
         !['oil_gasoline_supplied','oil_utilization'].includes(m.id))throw new Error('Mesure requise absente');
      if(incoming && incoming.unit!==m.unit) throw new Error('Unité modifiée');
      if((retainedPower&&m.sector==='power'&&!m.id.startsWith('power_forecast_'))||
         (incoming && incoming.as_of<m.as_of && !m.id.startsWith('power_forecast_'))||
         ((m.id.startsWith('metal_yoy_')||nativeKey(m.id))&&!incoming)||
         (m.source_key===m.id && /^(oil_|price_)/.test(m.id) && !incoming)){
        values.set(m.id,m);
        if(m.source_key && !next.sources[m.source_key])next.sources[m.source_key]=current.sources[m.source_key];
      }
    }
    const combine=(old=[],recent=[])=>[...new Map([...old,...recent].map(p=>[p.date,p])).values()]
      .sort((a,b)=>a.date.localeCompare(b.date));
    const h=next.history, prev=current.history;
    for(const key of new Set([...Object.keys(prev),...Object.keys(h)])){
      if (key==='oil_prices'){
        h[key] ||= {};
        for(const leg of ['brent','wti'])h[key][leg]=combine(prev[key]?.[leg],h[key][leg]);
      }else if(key!=='power_fr'&&(h[key]||nativeKey(key)||/^(oil_|metal_yoy_)/.test(key))) h[key]=combine(prev[key],h[key]);
    }
    // An older collector may still publish only the latest Henry Hub spot.
    for(const [key,m] of values){
      if(!nativeKey(key))continue;
      if(!h[key])h[key]=[];
      const stamp=m.as_of.length===7?m.as_of+'-01':m.as_of;
      const last=h[key].at(-1);
      if(!last||last.date<stamp)h[key].push({date:stamp,value:m.value});
      else if(last.date!==stamp||Math.abs(last.value-m.value)>1e-6)throw new Error('Désaccord prix et historique');
    }
    return reconcile({...next,metrics:[...values.values()]});
  }
  const api={parseECB,updateFX,unpackSnapshot,marketSpreads,readLocalSeries,gas,power,metal,crack,lng,curve,clean,paired,stats,delta,physicalContext,activeDelivery,checkSnapshot,
    reconcile,mergeSnapshot,sourceFor};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.DeskMath=api;
})();
