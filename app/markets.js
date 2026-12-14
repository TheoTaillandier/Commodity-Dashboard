/* Native market tape. Sources are part of the compiled document.
 * The only external links on this panel are explicit navigation by the reader. */
(function(){
  'use strict';
  const M=window.DeskMath;
  const {el,n,button,change,direction,plot}=window.DeskView;
  const $=id=>document.getElementById(id);
  const day=86400000;
  const pinkPage='https://www.worldbank.org/en/research/commodity-markets';
  const eiaPage='https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm';
  const groups={energy:'Énergie',spreads:'Spreads',metals:'Métaux',agri:'Agriculture',fx:'FX',local:'Import local'};
  const strip=['price_brent','price_wti','price_henry','pink_gold','fx_eurusd',
               'pink_wheat','pink_corn','pink_coffee','pink_cocoa','pink_aluminum'];
  const listing=[
    ['price_brent','Brent','energy','Brent Europe FOB. Lieu de chargement et qualité diffèrent du WTI Cushing.'],
    ['price_wti','WTI','energy','WTI Cushing FOB. Tenir compte du coût de transport jusqu’au golfe du Mexique.'],
    ['price_henry','Henry Hub','energy','Prix spot au Henry Hub en Louisiane. Comparer les hubs sur une même période et dans la même unité.'],
    ['ttf_monthly','TTF','energy','Moyennes mensuelles en $/MMBtu converties en €/MWh avec le change moyen du mois. La cotation spot NGP est distincte.'],
    ['price_usgc_regular','Essence USGC','energy','Essence conventionnelle regular FOB, golfe du Mexique américain. Une cotation en gallon US vaut 42 fois ce prix par baril.'],
    ['price_usgc_diesel','Diesel USGC','energy','Diesel n° 2 à très basse teneur en soufre, US Gulf Coast. Comparer la tension du distillat à celle de l’essence.'],
    ['pink_henry','Henry Hub mensuel','energy','Moyenne du spot de Louisiane. Le spread TTF − Henry Hub utilise deux moyennes du même mois en $/MMBtu.'],
    ['pink_copper','Cuivre','metals','Cuivre grade A. Moyenne mensuelle de règlements, hors prime régionale et fret.'],
    ['pink_aluminum','Aluminium','metals','Lingot primaire non allié, teneur minimale de 99,7 %. La prime de livraison se traite séparément.'],
    ['pink_nickel','Nickel','metals','Cathodes, teneur minimale de 99,8 %. Distinguer ce grade des intermédiaires utilisés dans les batteries.'],
    ['pink_zinc','Zinc','metals','Zinc haute qualité, teneur minimale de 99,95 %. Les coûts de traitement du concentré ne sont pas inclus.'],
    ['pink_gold','Or','metals','Moyenne par once troy. Changement de référence en juin 2025, du fixing londonien de l’après-midi à une moyenne spot.'],
    ['pink_wheat','Blé US','agri','Soft Red Winter n° 2 livré au port, golfe du Mexique. Export physique en $/t.'],
    ['pink_corn','Maïs US','agri','Maïs jaune n° 2, FOB ports américains du golfe du Mexique. Vérifier la base locale avant une couverture sur Chicago.'],
    ['pink_coffee','Café','agri','Arabica, autres doux · indicateur ICO, ex-dock New York et Brême/Hambourg.'],
    ['pink_cocoa','Cacao','agri','Référence ICCO en $/kg construite sur les trois premières échéances de Londres et New York.'],
    ['fx_eurusd','EUR/USD','fx','Dollars pour un euro. Diviser le prix en dollars par ce taux pour obtenir un prix en euros.'],
    ['fx_eurgbp','EUR/GBP','fx','Livres pour un euro. Taux de référence de la BCE, sans spread de transaction.'],
    ['fx_eurjpy','EUR/JPY','fx','Yens pour un euro. Vérifier l’échéance de couverture avant de convertir une facture à terme.']
  ];
  const imports=[
    ['PEG bid − TTF ask','€/MWh'],['TTF','€/MWh'],['PEG','€/MWh'],['JKM','$/MMBtu'],
    ['Cuivre 3M','$/t'],['Aluminium 3M','$/t'],['EUA','€/tCO₂'],['Blé meunier France','€/t'],['Maïs France','€/t']
  ];
  const exchanges=[
    ['Brent · ICE','https://www.ice.com/products/219/Brent-Crude-Futures'],
    ['WTI · CME','https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.html'],
    ['Henry Hub · CME','https://www.cmegroup.com/markets/energy/natural-gas/natural-gas.html'],
    ['Or · CME','https://www.cmegroup.com/markets/metals/precious/gold.html'],
    ['TTF · ICE Endex','https://www.ice.com/products/27996665/Dutch-TTF-Natural-Gas-Futures'],
    ['JKM · ICE','https://www.ice.com/products/6753280/jkm-lng-platts-future'],
    ['Cuivre · LME','https://www.lme.com/Metals/Non-ferrous/LME-Copper'],
    ['Aluminium · LME','https://www.lme.com/Metals/Non-ferrous/LME-Aluminium'],
    ['Blé · Euronext','https://live.euronext.com/en/products/commodities/milling-wheat-derivatives'],
    ['Maïs · Euronext','https://live.euronext.com/en/product/commodity-futures/EMA-DPAR/contract-specification'],
    ['Blé SRW · CME','https://www.cmegroup.com/markets/agriculture/grains/wheat/specs'],
    ['Maïs · CME','https://www.cmegroup.com/markets/agriculture/grains/corn/specs'],
    ['Café C · ICE','https://www.ice.com/products/15/Coffee'],
    ['Cacao · ICE','https://www.ice.com/products/7/Cocoa-Futures']
  ];
  function stamp(d,monthly){
    if (!d)return '—';
    return monthly?d.slice(5,7)+'/'+d.slice(0,4):d.split('-').reverse().join('/');
  }
  function prepare(snapshot){
    const h=snapshot.history, map=new Map(snapshot.metrics.map(m=>[m.id,m]));
    const out=listing.map(([key,name,group,info])=>{
      const m=map.get(key),isTTF=key==='ttf_monthly';
      const provider=m?.source_key||M.sourceFor(key);
      const monthly=isTTF||key.startsWith('pink_');
      const points=(key==='price_brent'||key==='price_wti'?h.oil_prices?.[key.slice(6)]:h[key])||[];
      const fx=group==='fx';
      return {key,name,group,info,monthly,points,unit:isTTF?'€/MWh':m?.unit||'',
        feeds:[isTTF?'ttf_monthly':provider],source:isTTF?'Banque mondiale / BCE':m?.source||'Source indisponible',
        kind:monthly?'Moy. mensuelle':fx?'Réf. BCE':'Spot EIA',
        precision:fx?(key==='fx_eurjpy'?2:5):key.startsWith('price_usgc_')||key==='price_henry'?3:2,
        url:isTTF?pinkPage:m?.url};
    });
    const spreads=M.marketSpreads(h);
    for(const [key,name,monthly,feeds,info] of [
      ['refining','Crack 3-2-1',false,['price_wti','price_usgc_regular','price_usgc_diesel'],
        '42 × (2 × essence + diesel) / 3 − WTI. Produits USGC et brut Cushing. Marge brute théorique avant acheminement, rendements réels, coûts variables et couverture.'],
      ['premium','Brent − WTI',false,['price_brent','price_wti'],
        'Prix FOB Europe moins Cushing, à dates communes. Qualité, transport intérieur, fret maritime et financement expliquent une partie de la base.'],
      ['products','Diesel − essence',false,['price_usgc_regular','price_usgc_diesel'],
        '42 × (diesel ULSD − essence regular). Les deux prix portent sur le golfe du Mexique américain. Un écart positif valorise le distillat.'],
      ['gas','TTF − Henry Hub',true,['ttf_monthly','pink_monthly'],
        'Moyennes mensuelles en dollars du même mois. Écart brut avant gaz de procédé, liquéfaction, fret, pertes, regazéification et transport. Aucun droit de capacité présumé.']
    ]){
      out.push({key,name,group:'spreads',monthly,feeds,info,points:spreads[key],
        precision:2,kind:monthly?'Écart mensuel':'Écart spot',unit:monthly?'$/MMBtu':'$/bbl',
        source:monthly?'Calcul · Banque mondiale':'Calcul · EIA',url:monthly?pinkPage:eiaPage});
    }
    return out;
  }

  function summary(item,snapshot,today){
    const {points,monthly,feeds}=item;
    const end=points.at(-1),prev=points.at(-2);
    if(!end)return {status:'Indisponible'};
    const gap=monthly?31:5;
    const delta=prev&&Date.parse(end.date)-Date.parse(prev.date)<=gap*day?end.value-prev.value:null;
    const pct=Number.isFinite(delta)&&prev.value>0&&end.value>=0&&item.group!=='spreads'&&!item.pair?
      100*delta/prev.value:null;
    const backup=feeds.some(k=>snapshot.sources[k]?.status==='error');
    const old=Date.parse(today)-Date.parse(end.date)>(monthly?67:item.group==='fx'?5:8)*day;
    return {end,delta,pct,status:[backup?'Repli':'',old?'Archive':''].filter(Boolean).join(' · ')};
  }
  function create({get,parisDay,safeLink}){
    let active='price_brent',series=[],local=null,days=90,months=24;
    function selected(){return series.find(i=>i.key===active)||series[0];}
    function select(key){
      active=key;
      for(const b of $('market-strip').children)b.setAttribute('aria-pressed',String(b.dataset.key===active));
      const group=selected().group;
      const choices=(host,items,pick,run)=>{
        const id=host.querySelector(':focus')?.dataset.key;
        host.replaceChildren(...items.map(([k,label])=>{
          const b=button(label,()=>run(k),pick===k);b.dataset.key=k;
          b.classList.toggle('active',pick===k);return b;
        }));
        if(id)Array.from(host.children).find(b=>b.dataset.key===id)?.focus({preventScroll:true});
      };
      choices($('chart-groups'),Object.entries(groups).filter(([k])=>k!=='local'||local),group,
        g=>select(series.find(s=>s.group===g).key));
      choices($('chart-picks'),series.filter(s=>s.group===group).map(s=>[s.key,s.name]),active,select);
      focus();
    }
    function focus(){
      const item=selected(); if(!item)return;
      const {name,unit,precision,monthly,points}=item;
      const {end,delta,pct,status}=summary(item,get(),parisDay());
      $('market-chart-title').textContent=name+' · '+item.kind;
      const source=$('market-chart-link'),url=safeLink(item.url);
      source.hidden=!url;
      if(url)source.href=url;else source.removeAttribute('href');
      const windows=$('market-windows');
      windows.replaceChildren(...(monthly?[[12,'1 an'],[24,'2 ans'],[0,'Tout']]:[[30,'30 j'],[90,'90 j'],[365,'1 an'],[0,'Tout']])
        .map(([k,label])=>button(label,()=>{
          if(monthly)months=k;else days=k;
          focus();windows.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        },k===(monthly?months:days))));
      for(const id of ['market-values','market-native-chart','market-caption','market-stats','market-reading'])$(id).replaceChildren();
      if(!end){
        $('market-native-chart').append(el('p','Série absente de cette copie. Aucune valeur de remplacement.','empty'));
        return;
      }
      const cutoff=new Date(end.date);
      if(monthly)cutoff.setUTCMonth(cutoff.getUTCMonth()-months+1);
      else cutoff.setUTCDate(cutoff.getUTCDate()-days+1);
      const start=(monthly?months:days)?cutoff.toISOString().slice(0,10):'';
      const slice=points.filter(p=>p.date>=start);
      const values=slice.map(p=>p.value);
      $('market-values').append(el('strong',n(end.value,precision)),el('span',unit),
        el('b',change(delta,precision)+(pct==null?'':'  ('+change(pct,2)+' %)'),direction(delta)),
        el('span',stamp(end.date,monthly)+(status?' · '+status:''),status?'amber':''));
      plot($('market-native-chart'),slice,{label:name,unit,precision,monthly,maxGap:5});
      $('market-caption').textContent=item.source+' · '+stamp(slice[0].date,monthly)+' – '+stamp(end.date,monthly)+
        ' · '+slice.length+' obs. · '+unit;
      const checks=item.feeds.map(k=>Date.parse(get().sources[k]?.checked_at));
      if(checks.length&&checks.every(Number.isFinite)){
        const at=new Date(Math.min(...checks)).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
        $('market-caption').append(' · '+(checks.length>1?'Contrôle le plus ancien':'Contrôle')+' '+at+' Paris');
      }
      const multi=values.length>=2;
      for (const [label,v] of [['Bas',Math.min(...values)],['Haut',Math.max(...values)],
        ['Moyenne',values.reduce((a,b)=>a+b,0)/values.length],['Δ période',multi?end.value-values[0]:null]]){
        const div=el('div');div.append(el('small',label),el('strong',label.startsWith('Δ')?change(v,precision):n(v,precision)));
        $('market-stats').append(div);
      }
      const read=$('market-reading');
      if(item.key==='refining'){
        read.append(el('b','WTI '+n(end.crude)+' $/bbl   ·   Essence '+n(end.gasoline,3)+' $/gal   ·   Diesel '+n(end.diesel,3)+' $/gal'));
      }else if(Number.isFinite(end.left)&&Number.isFinite(end.right)){
        const legsUnit=item.key==='products'?'$/gal':unit;
        const d=item.key==='products'?3:precision;
        read.append(el('b',name.split(' − ')[0]+' '+n(end.left,d)+' '+legsUnit+'   ·   '+name.split(' − ')[1]+' '+n(end.right,d)+' '+legsUnit));
      }
      read.append(el('span',item.info));
    }
    function render(){
      const snap=get();
      series=prepare(snap);
      if(local)series.push(local);
      const host=$('market-strip');
      host.replaceChildren(...strip.map(k=>{
        const item=series.find(s=>s.key===k);
        const {end,delta,pct,status}=summary(item,snap,parisDay());
        const b=button('',()=>{
          select(k);
          if($('market-chart-title').getBoundingClientRect().top>window.innerHeight*.55)
            $('market-chart-title').scrollIntoView({block:'start'});
        },k===active);
        b.className='market-quote';b.dataset.key=k;
        b.setAttribute('aria-label','Afficher le graphique '+item.name);
        const head=el('span','','quote-head'),quote=el('span','','quote-level'),foot=el('span','','quote-date');
        head.append(el('b',item.name),el('small',item.unit));
        quote.append(el('strong',n(end?.value,item.precision)),el('span',pct==null?change(delta,item.precision):change(pct,2)+' %',direction(delta)));
        foot.append(el('small',item.kind),el('small',status||stamp(end?.date,item.monthly),status?'amber':''));
        if(status&&end)foot.prepend(el('small',stamp(end.date,item.monthly)));
        b.title=item.source+' · '+stamp(end?.date,item.monthly)+' · '+item.info;
        b.append(head,quote,foot);
        return b;
      }));
      select(active);
    }
    imports.forEach(([name,unit],i)=>{const o=el('option',name+' · '+unit);o.value=String(i);$('local-type').append(o);});
    function hint(){
      $('local-hint').textContent=$('local-type').value==='0'?'Date   PEG bid   TTF ask   (€/MWh)':'Date   Prix · '+imports[Number($('local-type').value)][1];
    }
    $('local-type').onchange=hint;hint();
    $('local-form').onsubmit=e=>{
      e.preventDefault();
      try{
        const i=Number($('local-type').value),pair=i===0;
        const source=$('local-source').value.trim();
        if(!source)throw new Error('Renseigner la source.');
        const points=M.readLocalSeries($('local-data').value,pair,parisDay());
        days=0;
        const [name,unit]=imports[i];
        local={key:'local',name,unit,points,pair,kind:'Saisie locale',group:'local',precision:3,
          feeds:[],source:'Import non vérifié · '+source,monthly:false,
          info:pair?'Écart brut PEG bid moins TTF ask, avant frais, contraintes de transport et pertes.':'Saisie personnelle. Vérifier le contrat, le fixing et l’échéance.'};
        active='local';render();
        $('local-status').textContent=points.length+' lignes en mémoire. Aucun envoi ni export.';
        $('market-chart-title').scrollIntoView({block:'start'});
      }catch(err){
        $('local-status').textContent='Import refusé. '+err.message+(local?' Série précédente conservée.':'');
      }
    };
    $('clear-local').onclick=()=>{
      local=null;$('local-form').reset();hint();
      $('local-status').textContent='Saisie supprimée.';
      if(active==='local')active='price_brent';
      render();
    };
    for(const [title,url] of exchanges){
      const link=el('a',title+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      $('exchange-links').append(link);
    }
    return {render,resize:focus};
  }
  window.MarketView={create};
})();
