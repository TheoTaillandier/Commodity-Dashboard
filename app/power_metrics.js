/* Price calculations share one definition across cards and the market overview. */
(function () {
  'use strict';
  const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
  const offsetFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',timeZoneName:'shortOffset'});
  const parisDay = at => {
    const parts=Object.fromEntries(dayFormatter.formatToParts(new Date(at))
      .filter(p=>['year','month','day'].includes(p.type)).map(p=>[p.type,p.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
  };
  function midnight(day) {
    const utc=Date.parse(day+'T00:00:00Z');
    const offset=offsetFormatter.formatToParts(new Date(utc)).find(p=>p.type==='timeZoneName').value;
    const hours=Number(offset.match(/GMT([+-]\d+)/)?.[1]||0);
    return utc-hours*3600000;
  }
  function summarize(items) {
    const samples = new Map();
    for (const point of items || []) {
      const t = Date.parse(point.at);
      if (!Number.isFinite(point.value) || !Number.isFinite(t) ||
          (samples.has(t) && samples.get(t) !== point.value)) return null;
      samples.set(t, point.value);
    }
    if (samples.size < 2) return null;
    const day = parisDay(Math.min(...samples.keys()));
    const next = new Date(Date.parse(day+'T00:00Z')+86400000).toISOString().slice(0,10);
    const start = midnight(day), end = midnight(next), minutes = (end - start)/60000;
    const step = minutes / samples.size;
    if (![15,30,60].includes(step)) return null;
    let total = 0, negativeMinutes = 0;
    for (let at = start; at < end; at += step*60000) {
      if (!samples.has(at)) return null;
      const price = samples.get(at);
      total += price;
      if (price < 0) negativeMinutes += step;
    }
    return {day,mean:total/samples.size,minutes,expectedMinutes:minutes,negativeMinutes,step};
  }
  function unpackPrices({runs900, ...other}) {
    if (!runs900) return other;
    const series = {};
    for (const [zone, blocks] of Object.entries(runs900)) {
      series[zone] = blocks.flatMap(([start, values]) => values.map((value,i) => ({
        at:new Date((start+900*i)*1000).toISOString().replace('.000Z','+00:00'), value
      })));
    }
    return {...other, series};
  }
  function unpackRte({groups, ...other}) {
    if (!groups) return other;
    const points = groups.flatMap(([fields, rows]) => rows.map(row =>
      Object.fromEntries(fields.map((key,i) => [key, row[i]]))));
    return {...other, points};
  }
  function mergePriceArchive(archive,current) {
    const series = {}, licence = {}, checked = {};
    for (const zone of ['fr','de','be','it_north']) {
      const at = current.zone_checked?.[zone] || (!current.zone_checked && current.live_checked_at);
      const preferCurrent = Date.parse(at) > Date.parse(archive.generated_at);
      const [old, recent] = preferCurrent ? [archive,current] : [current,archive];
      const byTime = new Map();
      for (const source of [old,recent]) {
        for (const p of source.series?.[zone] || []) {
          const t = Date.parse(p.at);
          if (Number.isFinite(t) && Number.isFinite(p.value) && Math.abs(p.value) <= 5000) byTime.set(t,p);
        }
      }
      series[zone] = [...byTime.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
      licence[zone] = recent.licence?.[zone] || old.licence?.[zone];
      if (preferCurrent) checked[zone] = at;
    }
    return {...archive,series,licence,zone_checked:checked,live_checked_at:checked.fr};
  }
  const api={summarize,parisDay,mergePriceArchive,unpackPrices,unpackRte};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.CockpitPowerMetrics=api;
})();
