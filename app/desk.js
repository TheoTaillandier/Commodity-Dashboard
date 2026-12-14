/* Overview of dated, comparable observations. No remote script on this page. */
(function () {
  'use strict';
  const M=window.DeskMath, P=window.CockpitPowerMetrics;
  const $=id=>document.getElementById(id);
  const el=(tag,text='',cls='')=>{
    const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;
  };
  const n=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
  const change=(v,d=2)=>(v>0?'+':'')+n(v,d);
  const direction=v=>v<0?'negative':v>0?'positive':'';
  const short=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'—';
  const date=d=>d?.length===10?short(d)+'/'+d.slice(0,4):d||'—';
  const timestamp=t=>Number.isFinite(Date.parse(t))?new Date(t).toLocaleString('fr-FR',{
    dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}):'—';
  const DAY=86400000;
  function button(label,fn,selected) {
    const b=el('button',label);b.type='button';b.onclick=fn;
    if(selected!==undefined)b.setAttribute('aria-pressed',String(selected));
    return b;
  }
  function table(headers,rows) {
    const t=el('table','','desk-table'),head=t.createTHead().insertRow(),body=t.createTBody();
    for(const text of headers)head.append(el('th',text));
    for(const row of rows){
      const tr=body.insertRow();
      for(const value of row)tr.insertCell().append(value instanceof Node?value:document.createTextNode(value??'—'));
    }
    return t;
  }
  function svgNode(name,attrs,text){
    const node=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    if(text!=null)node.textContent=text;return node;
  }
  function plot(host,points,{label,unit,mean=null,maxGap=4,monthly=false,precision=2}){
    host.replaceChildren();
    if(points.length<2){host.append(el('p','Historique insuffisant pour tracer deux observations.','empty'));return;}
    const width=Math.max(235,Math.round(host.clientWidth)), height=width<450?202:224;
    const large=points.some(p=>Math.abs(p.value)>=1000);
    const left=width<400?(large||precision>2?62:46):70,right=width-17,top=17,bottom=height-29;
    const svg=svgNode('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':label+' · '+unit,
      tabindex:0,'aria-description':'Flèches gauche et droite pour lire les observations.'});
    const add=(...args)=>{const v=svgNode(...args);svg.append(v);return v;};
    const values=points.map(p=>p.value),lo=Math.min(...values),hi=Math.max(...values);
    const pad=(hi-lo||Math.max(Math.abs(hi),1))*.09;
    const min=lo-pad,max=hi+pad;
    const y=v=>bottom-(v-min)/(max-min)*(bottom-top);
    const times=points.map(p=>monthly?Number(p.date.slice(0,4))*12+Number(p.date.slice(5,7)):Date.parse(p.date)/DAY);
    if(monthly)maxGap=1;
    const multiYear=times.at(-1)-times[0]>365;
    const x=i=>left+(right-left)*(times[i]-times[0])/(times.at(-1)-times[0]);
    const decimals=hi-lo<.15?Math.min(5,Math.max(precision,3)):hi-lo<3?2:hi-lo<25?1:0;
    for(let i=0;i<5;i++){
      const v=lo+(hi-lo||pad)*(i/4);
      if(hi===lo&&i)break;
      add('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'var(--border)'});
      add('text',{x:left-9,y:y(v)+4,'text-anchor':'end'},n(v,decimals));
    }
    const ticks=Math.min(width>600?6:width>370?4:3,points.length);
    for(let i=0;i<ticks;i++){
      const j=Math.round(i*(points.length-1)/(ticks-1));
      add('text',{x:x(j),y:height-6,'text-anchor':i===ticks-1?'end':i===0?'start':'middle'},
        monthly||multiYear?points[j].date.slice(0,7):short(points[j].date));
    }
    if(min<0&&max>0)add('line',{x1:left,x2:right,y1:y(0),y2:y(0),stroke:'#778b9c','stroke-dasharray':'3 4'});
    if(Number.isFinite(mean))add('line',{x1:left,x2:right,y1:y(mean),y2:y(mean),stroke:'var(--warm)','stroke-dasharray':'5 5'});
    let segment='';
    for(let i=0;i<points.length;i++){
      const gap=i>0&&times[i]-times[i-1]>maxGap;
      segment+=((i===0||gap)?'M':'L')+x(i).toFixed(2)+' '+y(values[i]).toFixed(2)+' ';
      if(monthly || gap || times[i+1]-times[i]>maxGap)add('circle',{cx:x(i),cy:y(values[i]),r:2.6,fill:'var(--accent)'});
    }
    add('path',{d:segment,stroke:'var(--accent)','stroke-width':2,fill:'none','stroke-linejoin':'round'});
    const guide=add('line',{y1:top,y2:bottom,stroke:'#71869b','stroke-dasharray':'3 3'});
    const pin=add('circle',{r:4.25,fill:'var(--accent)',stroke:'var(--surface)','stroke-width':2});
    const tooltip=el('div','','plot-tip');
    let index=points.length-1;
    function show(i,visible=true){
      index=Math.max(0,Math.min(points.length-1,i));
      const p=points[index],px=x(index),py=y(p.value);
      guide.setAttribute('x1',px);guide.setAttribute('x2',px);
      pin.setAttribute('cx',px);pin.setAttribute('cy',py);
      tooltip.textContent=(monthly?p.date.slice(0,7):date(p.date))+'   '+n(p.value,precision)+' '+unit;
      tooltip.hidden=!visible;
      tooltip.style.left=Math.max(0,Math.min(width-tooltip.offsetWidth,px-tooltip.offsetWidth/2))+'px';
      tooltip.style.top=(py<48?py+10:py-36)+'px';
      guide.setAttribute('opacity',visible?'1':'0');
      svg.setAttribute('aria-label',label+' · '+tooltip.textContent);
    }
    svg.onpointermove=e=>{
      const px=e.clientX-svg.getBoundingClientRect().left;
      let j=0;while(j<points.length-1 && px>(x(j)+x(j+1))/2)j++;
      show(j);
    };
    svg.onpointerleave=svg.onblur=()=>show(points.length-1,false);
    svg.onfocus=()=>show(index);
    svg.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();show(e.key==='Home'?0:e.key==='End'?points.length-1:index+(e.key==='ArrowRight'?1:-1));
    };
    host.className='desk-plot';host.append(svg,tooltip);show(points.length-1,false);
  }

  const powerCache=new WeakMap();
  function daily(rows) {
    if(!rows)return [];
    if(powerCache.has(rows))return powerCache.get(rows);
    const groups=new Map();
    // Query only the local date of the start of each hour. Paris DST boundaries
    // are on whole UTC hours. Both repeated autumn hours retain their own stamps.
    let hour,day;
    for(const p of rows){
      const current=Math.floor(Date.parse(p.at)/3600000);
      if(hour!==current){hour=current;day=P.parisDay(p.at);}
      if(!groups.has(day))groups.set(day,[]);
      groups.get(day).push(p);
    }
    const out=[];
    for(const [date,points] of groups){
      const result=P.summarize(points);
      if(result)out.push({date,value:result.mean});
    }
    powerCache.set(rows,out);
    return out;
  }

  function create({get,switchPage,stale,safeLink,scenario,refresh}){
    let active='brent',windowDays=90,series=[],registryOpen=false;
    const registry=$('audit');
    function dataset(){
      const {snapshot:s,prices}=get(),h=s.history;
      const fr=daily(prices.series?.fr),de=daily(prices.series?.de);
      return [
        ['brent','Brent − WTI','$/bbl',M.paired(h.oil_prices?.brent,h.oil_prices?.wti),5,8,
          'Spot FOB · EIA · Europe / Cushing','L’écart inclut qualité et lieu de livraison. Vérifier la base côte US, le fret et les dates de chargement avant de comparer deux cargaisons.','crack','Brent','WTI'],
        ['gas','Remplissage FR − UE','pt',M.paired(h.gas_fr,h.gas_eu),1,4,
          'GIE AGSI+ · points de capacité','L’UE inclut la France. Une décote de remplissage peut renforcer la demande locale de gaz. Vérifier soutirages, émissions GNL et capacité d’entrée avant de chiffrer PEG − TTF.','gas','FR','UE'],
        ['lng','Émission GNL France','GWh/j',M.clean(h.lng_fr_sendout),1,4,
          'GIE ALSI · send-out France','Une hausse des émissions apporte du gaz au réseau. Elle peut aussi répondre à une pointe de demande. Distinguer déchargement, stock en cuve et regazéification.','lng'],
        ['power','Électricité FR − DE-LU','€/MWh',M.paired(fr,de),1,1,
          'Day-ahead · Energy-Charts / SMARD · CC BY 4.0','Journées de livraison complètes en heure de Paris. Examiner les contraintes de réseau et la charge résiduelle avant d’attribuer l’écart aux coûts de production.','power','FR','DE-LU'],
        ['crude','Brut US hors SPR','M bbl',M.clean(h.oil_crude),7,13,
          'EIA WPSR · WCESTUS1','Le mouvement du brut seul ne mesure pas la demande finale. Comparer les stocks de produits, les entrées en raffinerie et les exportations.','crack'],
        ['runs','Raffinage US','%',M.clean(h.oil_utilization),7,13,
          'EIA WPSR · WPULEUS3','Un taux élevé absorbe du brut et augmente l’offre de produits. Comparer le niveau aux arrêts saisonniers et à la demande apparente.','crack'],
        ['cushing','Stocks à Cushing','M bbl',M.clean(h.oil_cushing),7,13,
          'EIA WPSR · Cushing, Oklahoma','Un stock local réduit peut renchérir le prompt WTI. Vérifier les nominations pipeline et le spread de calendrier avant de conclure à une tension.','curve'],
        ['demand','Essence US livrée','M bbl/j',M.clean(h.oil_gasoline_supplied),7,13,
          'EIA WPSR · WGFUPUS2','Le product supplied mesure les sorties du système primaire. Lire plusieurs semaines et la saisonnalité avant d’en déduire une évolution des ventes finales.','crack']
      ].map(([id,title,unit,points,gap,limit,source,note,model,left,right])=>
        ({id,title,unit,points,gap,limit,source,note,model,left,right,precision:unit.startsWith('M bbl')?3:unit==='GWh/j'?1:2}));
    }
    function health(item) {
      const {snapshot}=get();
      const source=snapshot.sources[item.source_key||M.sourceFor(item.id)]||{};
      const status=source.status==='error'?'Repli':source.status==='manual'?'Manuel':
        source.status==='structural'?'Annuel':source.status==='needs_key'?'Clé absente':
        source.status==='ok'?'Publié':'À vérifier';
      return {source,status:status+(item.detail?.startsWith('Estimé')?' · estimé':'')+(stale(item)?' · archive':'')};
    }
    function audit(){
      if(!registryOpen)return;
      const {snapshot:s}=get();
      const q=$('audit-filter').value.trim().toLowerCase(),rows=[];
      for(const m of s.metrics){
        const {source,status}=health(m),obs=m.observed_at||m.target_at||(m.id.startsWith('power_forecast_')&&source.as_of)||(m.source?.includes('RTE')&&s.sources.rte_power?.as_of);
        if(![m.id,m.label,m.source,status,m.unit].join(' ').toLowerCase().includes(q))continue;
        const url=safeLink(m.url),link=el(url?'a':'span',m.source);
        if(url){link.href=url;link.target='_blank';link.rel='noopener noreferrer';}
        const name=el('span',m.label);name.title=m.id+' · '+(m.detail||m.comparison);
        rows.push([name,n(m.value,3)+' '+m.unit,obs?timestamp(obs):date(m.as_of),status,
          link,date(m.published_at||source.published),timestamp(source.checked_at),timestamp(source.last_success_at||
            (source.status==='ok'?source.checked_at:null))]);
      }
      $('audit-rows').replaceChildren(table(['Mesure','Niveau','Observation / cible','État','Source','Publication','Contrôle','Dernier succès'],rows));
      $('audit-health').textContent=rows.length+' mesure(s) · heures de Paris · — information non fournie. Accès en erreur ou déconnectés · '+
        (Object.entries(s.sources).filter(([,v])=>['error','needs_key','needs_licence'].includes(v.status))
          .map(([k])=>k).join(', ')||'aucun')+
        (s.retired_sources?' · Anciennes routes EIA remplacées · '+Object.keys(s.retired_sources).join(', '):'');
    }
    $('audit-toggle').onclick=()=>{
      registryOpen=!registryOpen;registry.hidden=!registryOpen;
      $('audit-toggle').setAttribute('aria-expanded',String(registryOpen));audit();
      if(registryOpen)$('audit-filter').focus();
    };
    $('audit-filter').oninput=audit;
    $('desk-refresh').onclick=async()=>{
      const b=$('desk-refresh');b.disabled=true;b.textContent='Contrôle…';
      try{await refresh();}finally{b.disabled=false;b.textContent='Actualiser ↻';}
    };
    function rowData(item){
      const end=item.points.at(-1),p=item.points.at(-2);
      const old=!end || Date.now()>Date.parse(end.date)+DAY*(item.limit+1);
      const delta=end&&p&&Date.parse(end.date)-Date.parse(p.date)<=item.gap*DAY?end.value-p.value:null;
      const {snapshot}=get();
      const feeds={gas:['gie_fr','gie'],lng:['alsi_fr'],brent:['price_brent','price_wti'],
        power:['power_price_fr','power_price_de'],crude:['oil_crude'],runs:['oil_utilization'],
        cushing:['oil_cushing'],demand:['oil_gasoline_supplied']}[item.id];
      const fallback=feeds.some(k=>snapshot.sources[k]?.status==='error');
      return {end,delta,status:!end?'Absent':old?'Archive':fallback?'Repli':item.id==='power'?'Livraison':''};
    }
    function select(id){
      active=id;
      for(const b of $('ticker-list').children)b.setAttribute('aria-pressed',String(b.dataset.series===id));
      focus();
    }
    function focus(){
      const item=series.find(s=>s.id===active);if(!item)return;
      const {end,delta,status}=rowData(item),title=$('focus-title');
      title.textContent=item.title+' · '+item.unit;
      $('windows').replaceChildren(...[30,90,365].map(d=>button(d===365?'1 an':d+' j',()=>{windowDays=d;focus();},windowDays===d)));
      const numbers=$('focus-numbers'),context=$('desk-context');
      for(const name of ['focus-numbers','focus-source','focus-stats','focus-chart','desk-context'])$(name).replaceChildren();
      if(!end){numbers.append(el('p','Aucune observation comparable. Vérifier les sources et les droits.'));return;}
      numbers.append(el('strong',n(end.value,item.precision)),el('b',change(delta,item.precision)+(item.unit==='%'?' pt':''),direction(delta)),
        el('span',(status?status+' · ':'')+date(end.date),status&&status!=='Livraison'?'amber':''));
      if(item.left)numbers.append(el('small',item.left+' '+n(end.left)+'   /   '+item.right+' '+n(end.right)));
      const result=M.stats(item.points,windowDays),visible=[...result.prior,end];
      plot($('focus-chart'),visible,{label:item.title,unit:item.unit,mean:result.mean,maxGap:item.gap,precision:item.precision});
      const expected=1+Math.round((Date.parse(end.date)-Date.parse(visible[0].date))/(item.gap===7?DAY*7:DAY));
      const coverage=item.id==='brent'?String(visible.length):visible.length+' / '+expected;
      $('focus-source').textContent=item.source+'   ·   '+date(visible[0].date)+' – '+date(end.date)+'   ·   '+coverage+' obs.'+
        (result.n<20?' · Repères statistiques limités, moins de 20 antécédents.':'');
      const stats=$('focus-stats');
      for(const [key,value] of [['Moy. antérieure',n(result.mean,item.precision)],['Écart-type',n(result.sigma)],
        ['Z-score',n(result.z)],['Percentile',result.percentile==null?'—':n(result.percentile,0)+' %']]){
        const v=el('div');v.append(el('small',key),el('strong',value));stats.append(v);
      }
      stats.title='Dernier point exclu des références. Minimum de 20 valeurs antérieures pour z-score et percentile.';
      const explanation=el('div');
      explanation.append(el('strong','Lecture physique'),el('span',M.physicalContext(item,get().snapshot.history)+item.note));
      const cta=button(({gas:'Coût PEG–TTF',crack:'Crack 3-2-1',power:'Fuel switching',lng:'Netbacks GNL',curve:'Courbe à terme'})[item.model]+'  →',()=>scenario(item.model));
      context.append(explanation,cta);
    }
    function bottom(){
      const container=$('desk-bottom'),{byId,snapshot:s}=get();container.replaceChildren();
      const groups=[
        ['Gaz France','gas',[['gas_fr','Remplissage'],['gas_fr_net','Soutirage net'],['lng_fr_sendout','Émission GNL']],'GIE · AGSI+ / ALSI'],
        ['Flux de brut US','oil',[['oil_production','Production'],['oil_imports','Importations'],['oil_exports','Exportations']],'EIA · moyennes hebdomadaires'],
        ['Électricité France','power',[['power_load','Demande'],['power_residual','Charge résiduelle'],['power_exchange','Solde physique']],'RTE · '+timestamp(s.sources.rte_power?.as_of)+' · Paris']
      ];
      for (const [title,sector,items,source] of groups){
        const section=el('section','','card'),header=el('div','','bar');
        header.append(el('h2',title),button('Détail ↗',()=>{
          if(sector==='power')return switchPage('power');
          switchPage('physical');document.querySelector('[data-sector="'+sector+'"]').click();
        }));
        section.append(header);
        for(const [id,label] of items){
          const m=byId[id],row=el('div','','balance');
          const quality=m?health(m).status:'Indisponible';
          row.title=quality+' · '+(m?.detail||'');
          row.append(el('span',label),el('b',m?n(m.value,m.unit==='MW'?0:m.unit==='GWh/j'?1:m.unit==='%'?2:3)+' '+m.unit:'—'),
            el('small',m?(id==='power_exchange'?m.value<0?'Export':m.value>0?'Import':'Nul':short(m.as_of)):'—',quality!=='Publié'?'amber':''));
          section.append(row);
        }
        const flagged=items.map(([id])=>byId[id]).filter(Boolean).map(m=>health(m).status).find(s=>s!=='Publié');
        section.append(el('div',source+(flagged?' · '+flagged:''),'fineprint'));container.append(section);
      }
    }
    function render(){
      const {snapshot,notice}=get();
      $('desk-clock').textContent='Instantané du '+timestamp(snapshot.generated_at)+' · Paris   /   '+notice;
      const issues=Object.values(snapshot.sources).filter(v=>v.status==='error').length;
      const auditButton=$('audit-toggle');
      auditButton.textContent=issues?'Sources · '+issues+' en erreur':'Qualité des sources';
      auditButton.classList.toggle('amber',issues>0);
      series=dataset();
      const list=$('ticker-list');list.replaceChildren();
      for(const item of series){
        const {end,delta,status}=rowData(item);
        const b=button('',()=>select(item.id),active===item.id);
        b.dataset.series=item.id;b.className='ticker';
        b.addEventListener('click',()=>{
          if(innerWidth<=880)document.querySelector('.focus').scrollIntoView({block:'start'});
        });
        const text=el('span',item.title);
        text.append(el('small',item.unit+(status?' · '+status:''),status&&status!=='Livraison'?'amber':''));
        b.append(text,el('b',n(end?.value,item.precision)),el('span',change(delta,item.precision),direction(delta)),el('small',short(end?.date)));
        b.title=item.source+' · '+date(end?.date)+(item.unit==='%'?' · Δ en points':'');list.append(b);
      }
      if(!series.find(item=>item.id===active)?.points.length)active=series.find(item=>item.points.length)?.id||'brent';
      select(active);bottom();audit();
    }
    return {render,resize:focus};
  }
  window.DeskView={create,plot,table,button,n,change,el,direction};
})();
