/* Local what-if lab. Nothing in these panels is a provider quote. */
(function(){
  'use strict';
  const M=window.DeskMath,{el,n,change,button,table,plot,direction}=window.DeskView;
  const $=id=>document.getElementById(id);
  const defs={
    gas:{name:'PEG / TTF',title:'Acheter au TTF et livrer au PEG',model:'Transport physique',
      fields:[
        ['Prix · même période et profil'],
        ['ask','TTF ask · €/MWh',35],['bid','PEG bid · €/MWh',36.2],
        ['Coûts par MWh livré'],
        ['transport','Transport · €',0.42],['capacity','Capacité marginale · €',0.15],
        ['imbalance','Équilibrage · €',0.08],['fees','Autres frais · €',0.04],
        ['loss','Pertes sur entrée · %',0.6],['rate','Taux annuel · %',5],
        ['days','Portage · jours',10],['credit','Crédit disponible · €',350000],
        ['Volume livré sur la période'],
        ['volume','Demande · MWh',10000],['firm','Capacité ferme · MWh',6000],
        ['Limite de perte sous stress'],['stress','Baisse du bid · €/MWh',1],['budget','Perte tolérée · €',5000]],
      note:'Additionner les tronçons réellement réservables, y compris les frontières intermédiaires. Le tarif de capacité est marginal ou d’opportunité. Ne pas recompter un coût irrécupérable. Confirmer profil, nominations, qualité, crédit et liquidité des deux jambes.'},
    lng:{name:'GNL',title:'Dérouter un cargo de l’Europe vers l’Asie',model:'Netbacks au chargement',
      fields:[['Offres de vente et change'],['europe','Hub UE bid · €/MWh',40],['asia','DES Asie bid · $/MMBtu',13.5],
        ['fx','USD par EUR',1.08],['regas','Accès UE + regaz · €/MWh',1.5],
        ['Voyage depuis le même port'],['daysEU','Europe · jours',12],['daysAS','Asie · jours',28],
        ['boil','Pertes nettes · %/j',0.1],['cargo','Chargement · MMBtu',3400000],
        ['Coûts par MMBtu chargé'],['freightEU','Fret Europe · $',0.9],['freightAS','Fret Asie · $',1.9],
        ['diversion','Déroutement · $',0.15]],
      note:'Aligner la fenêtre de livraison de chaque bid sur son ETA. Fret tout compris, hors gaz perdu déjà déduit. Inclure soutes, canaux, assurance, portage et ballast dans les coûts. Contrôler clauses de destination, slots et qualité. La comparaison suppose le même achat FOB.'},
    power:{name:'Power & CO₂',title:'Comparer gaz et charbon au coût marginal',model:'Dispatch thermique',
      fields:[['Prix de la même livraison'],['electricity','Électricité · €/MWhé',100],['eua','EUA · €/tCO₂',70],
        ['Cycle combiné gaz'],['gas','Gaz · €/MWhth',35],['etaG','Rendement net · %',55],
        ['carbonG','tCO₂ par MWhth',0.202],['vomG','Coût variable · €/MWhé',2.5],
        ['Centrale à charbon'],['coal','Charbon · €/MWhth',15],['etaC','Rendement net · %',39],
        ['carbonC','tCO₂ par MWhth',0.341],['vomC','Coût variable · €/MWhé',4]],
      note:'Les deux combustibles sont rendus centrale, sur la même base calorifique que les rendements et facteurs CO₂. Les marges intègrent les coûts variables hors combustible. Vérifier démarrage, minimum technique, rampes, indisponibilités et coûts de couverture.'},
    metal:{name:'Métaux',title:'Importer du métal et couvrir le prix de base',model:'Parité import · cuivre ou aluminium',
      fields:[['Base LME commune aux deux jambes'],['lme','LME · $/t',9300],['origin','Prime origine FOB · $/t',55],
        ['freight','Fret + assurance · $/t',75],['duty','Droits sur CIF · %',0],
        ['local','Logistique + autres · $/t',40],['sale','Prime de vente bid · $/t',215],
        ['Portage et couverture'],['hedge','Hedge + rolls · $/t',8],['rate','Taux annuel · %',5],
        ['days','Portage · jours',35],['tonnes','Quantité ouverte · t',1010],['lot','Taille d’un lot · t',25]],
      note:'Même qualité, devise et période de fixation. Renseigner les droits selon l’origine et le régime douanier. Ajouter les coûts carbone applicables et le financement de TVA si nécessaire. Couverture vendeuse uniquement tant que le métal est long à prix fixé et la vente reste flottante. Le risque de prime reste ouvert.'},
    crack:{name:'Crack 3-2-1',title:'Évaluer une marge de raffinage simplifiée',model:'Trois barils de brut',
      fields:[['Même mois et même devise'],['crude','Brut ask · $/bbl',80],['gasoline','Essence bid · $/gal',2.1],
        ['diesel','Distillat bid · $/gal',2.45],['variable','Coût variable · $/bbl',5],
        ['basis','Ajustement rendu · $/bbl',1.2]],
      note:'Deux barils d’essence et un de distillat pour trois de brut, sans gain volumique. Convertir les cents en dollars par gallon. Un ajustement positif augmente le coût rendu. Contrôler rendement réel, qualité, lieu, hydrogène, disponibilité et limites de stockage.'},
    curve:{name:'Courbe à terme',title:'Lire une courbe et chiffrer son portage',model:'Contrats mensuels',
      fields:[['Référence unique'],['product','Produit / place','TTF · exemple'],['unit','Unité',['€/MWh','$/bbl','$/t','$/MMBtu']],
        ['asof','Relevé UTC · AAAA-MM-JJ hh:mm','2026-12-14 08:00'],['fees','Coût des deux jambes par unité',0.08],
        ['Mois, bid et ask · coller depuis Excel'],
        ['strip','AAAA-MM  bid  ask','2027-01   36.20   36.35\n2027-02   36.80   36.95\n2027-03   36.10   36.25\n2027-04   33.65   33.85\n2027-05   33.95   34.15\n2027-06   34.20   34.35']],
      note:'Une seule place, un seul produit, même unité, une coupe de marché synchrone. Courbe au mid. Pour un achat proche et une vente lointaine, la colonne Portage indique le budget restant après bid/ask et frais, avant stockage, pertes, financement et contraintes de livraison. Vérifier les heures contractuelles par lot.'}
  };
  function row(name,value,unit='',digits=2){return [name,typeof value==='string'?value:n(value,digits),unit];}
  function headline(result,items){
    const block=el('div','','result-kpi');
    for(const [label,value,unit,digits=2,signal=false] of items){
      const cell=el('div');cell.append(el('small',label),el('strong',n(value,digits),signal?direction(value):''),el('span',unit));block.append(cell);
    }
    result.append(block);
  }
  function section(result,title,headers,rows){
    const frame=el('div','','scroll-table');frame.append(table(headers,rows));
    result.append(el('h3',title),frame);
  }
  function gas(s,result){
    const a=M.gas(s),unit='€/MWh';
    headline(result,[['Spread brut',a.gross,unit],['Seuil de spread',a.breakEven,unit,3],['Marge nette',a.margin,unit,3,true]]);
    const verdict=a.quantity<=0?'Aucun volume sous les limites saisies.':
      a.margin<=0?'La vente ne couvre pas les coûts.':a.limited?'Marge positive sur un volume contraint.':'Marge positive sous les hypothèses saisies.';
    result.append(el('p',verdict+' Vérification opérationnelle requise.','verdict'));
    section(result,'Passage du spread à la marge',['Par MWh livré','€/MWh','Calcul'],[
      row('Vente − achat',a.gross,'Bid PEG − ask TTF',3),
      row('Effet des pertes',-a.loss,'Ask − ask / (1 − pertes)',3),
      row('Tarifs de route',-s.transport,'Trajet complet',3),
      row('Capacité',-s.capacity,'Coût marginal',3),
      row('Équilibrage et frais',-s.imbalance-s.fees,'Montants saisis',3),
      row('Financement',-a.funding,'Base positive × taux × jours / 365',3),
      row('Marge nette',a.margin,'Bid − coût complet',3)]);
    section(result,'Volume et seuil de vente',['Mesure','Niveau','Unité'],[
      row('Bid PEG minimum',a.threshold,unit,3),row('Entrée à acheter',a.entryVolume,'MWh'),
      row('Volume livré plafonné',a.quantity,'MWh'),row('Non couvert',a.uncovered,'MWh'),
      row('Trésorerie mobilisée',a.cash,'€'),row('Résultat du scénario',a.pnl,'€'),
      row('Résultat si le bid baisse de '+n(s.stress)+' €/MWh',a.stressedPnl,'€'),
      row('Plafond lié à la perte',Number.isFinite(a.lossLimit)?a.lossLimit:'Non contraignant','MWh')]);
    section(result,'Sensibilité · coût additionnel de congestion',['Choc €/MWh','Marge €/MWh','Livrable MWh','Résultat €'],
      [0,0.1,0.25,0.5,1].map(shock=>{
        const alt=M.gas({...s,capacity:s.capacity+shock});
        return [change(shock),n(alt.margin,3),n(alt.quantity,1),n(alt.pnl)];
      }));
    result.append(el('p','Volume recalculé avant engagement. Le stress suppose une baisse du bid avant verrouillage de la vente. Une perte réelle peut dépasser ce scénario.','fineprint'));
  }
  function curve(s,result){
    const points=M.curve(s.strip,s.fees);
    if(!s.product.trim()||!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s.asof))throw new Error('Préciser le produit et l’horodatage UTC.');
    const at=new Date(s.asof.replace(' ','T')+':00Z');
    if(!Number.isFinite(at.getTime())||at.toISOString().slice(0,16).replace('T',' ')!==s.asof)throw new Error('Horodatage UTC invalide.');
    if(points[0].date<s.asof.slice(0,7))throw new Error('Le premier mois précède le relevé.');
    const front=points[1].spread;
    headline(result,[['M1 au mid',points[0].mid,s.unit,3],['M1 − M2',front,s.unit,3],['M1 − dernier',points[0].mid-points.at(-1).mid,s.unit,3]]);
    result.append(el('p',(front<0?'Contango':front>0?'Backwardation':'Courbe plate')+' entre les deux premiers mois · '+s.product+' · '+s.asof+' UTC','verdict'));
    const chart=el('div');result.append(chart);
    plot(chart,points.map(p=>({date:p.date,value:p.mid})),{label:'Courbe au mid',unit:s.unit,monthly:true,precision:3});
    section(result,'Prix et écarts par unité · '+s.unit,['Mois','Bid','Ask','Mid','Préc. − mois','Portage','Inverse'],
      points.map(p=>[p.date,n(p.bid,3),n(p.ask,3),n(p.mid,3),n(p.spread,3),n(p.carry,3),n(p.reverse,3)]));
    result.append(el('p','Inverse = bid précédent − ask du mois − frais. Nécessite du stock disponible ou un emprunt de matière.','fineprint'));
  }
  function calculate(id,s,result){
    if(id==='gas')return gas(s,result);
    if(id==='curve')return curve(s,result);
    const a=M[id](s);
    if(id==='power'){
      headline(result,[['Clean spark net',a.spark,'€/MWhé',2,true],['Clean dark net',a.dark,'€/MWhé',2,true],['Gaz à parité',a.switchGas,'€/MWhth']]);
      section(result,'Coûts variables et points de bascule',['Mesure','Niveau','Unité'],[
        row('Coût gaz complet',a.ccgt,'€/MWhé'),row('Coût charbon complet',a.coal,'€/MWhé'),
        row('Intensité gaz',a.intensityG,'tCO₂/MWhé',3),row('Intensité charbon',a.intensityC,'tCO₂/MWhé',3),
        row('EUA à parité',a.switchCarbon,'€/tCO₂')]);
      result.append(el('p',a.switchCarbon==null?'Intensités identiques. Aucun seuil carbone unique.':a.switchCarbon<0?
        'Le point de bascule théorique est hors du domaine des prix carbone positifs.':'Les seuils égalisent les coûts variables des deux centrales.','verdict'));
    }else if(id==='lng'){
      headline(result,[['Netback UE',a.eu,'$/MMBtu'],['Netback Asie',a.asia,'$/MMBtu'],['Asie − UE',a.difference,'$/MMBtu',3,true]]);
      section(result,'Comparaison au chargement',['Mesure','Niveau','Unité'],[
        row('UE après accès, avant pertes',a.euPrice,'$/MMBtu livré'),row('Énergie livrée UE',s.cargo*a.euRetention,'MMBtu',0),
        row('Énergie livrée Asie',s.cargo*a.asRetention,'MMBtu',0),row('Seuil DES Asie',a.threshold,'$/MMBtu',3),
        row('Écart par cargo',a.pnl,'$',0)]);
    }else if(id==='metal'){
      headline(result,[['Prime à parité',a.parity,'$/t'],['Marge nette',a.margin,'$/t',2,true],['Résultat',a.pnl,'$',0,true]]);
      section(result,'Coût rendu et exposition',['Mesure','Niveau','Unité'],[
        row('CIF',a.cif,'$/t'),row('Droits',a.duties,'$/t'),row('Rendu avant portage',a.landed,'$/t'),
        row('Financement',a.funding,'$/t'),row('Couverture sans survente',a.lots,'lots',0),
        row('Reliquat non couvert',a.residual,'t'),row('Perte sur reliquat si −100 $/t',a.residual*100,'$')]);
    }else{
      headline(result,[['Crack brut',a.gross,'$/bbl'],['Après coûts',a.net,'$/bbl',2,true],['Brut à parité',a.threshold,'$/bbl']]);
      section(result,'Par baril de brut traité',['Mesure','Niveau','Unité'],[
        row('Panier de produits',a.products,'$/bbl'),row('Brut rendu',s.crude+s.basis,'$/bbl'),row('Conversion',s.variable,'$/bbl')]);
    }
    const [driver,label,deltas,measure,unit]={
      lng:['daysAS','Jours Asie',[0,2,5,10],'difference','$/MMBtu'],power:['eua','EUA €/tCO₂',[0,10,20,40],'spark','€/MWhé'],
      metal:['days','Jours de portage',[0,10,20,30],'margin','$/t'],crack:['crude','Brut $/bbl',[0,1,2,5],'net','$/bbl']
    }[id];
    section(result,'Sensibilité · autres hypothèses constantes',[label,({power:'Spark net',lng:'Asie − UE',metal:'Marge nette',crack:'Crack net'})[id],unit],
      deltas.map(d=>{
        const v=s[driver]+d;
        try{const x=M[id]({...s,[driver]:v});return [n(v),n(x[measure],3),'Δ '+change(x[measure]-a[measure],3)];}
        catch{return [n(v),'Hors plage','—'];}
      }));
  }
  function create(){
    const drafts=new Map();
    let active='gas',draw;
    function open(id=active){
      active=id;
      const def=defs[id],work=$('scenario-work');
      $('scenario-tabs').replaceChildren(...Object.entries(defs).map(([k,v])=>button(v.name,()=>open(k),id===k)));
      const inputs=el('section','','card inputs'),output=el('section','','card result');
      const header=el('div','','bar'),tag=el('span','Exemple fictif','badge warn');
      header.append(el('h2','Hypothèses'),tag);inputs.append(header);
      const controls=el('div','','control-grid'),fields={};
      const draft=drafts.get(id);
      if(draft)tag.textContent='Simulation modifiée';
      for(const [key,label,value] of def.fields){
        if(!label){controls.append(el('h3',key));continue;}
        const wrapper=el('label',label),input=el(key==='strip'?'textarea':Array.isArray(value)?'select':'input');
        input.id='input-'+key;input.name=key;input.autocomplete='off';input.spellcheck=false;
        if(Array.isArray(value))for(const v of value)input.append(el('option',v));
        if(typeof value==='number')input.inputMode='decimal';
        input.value=draft?.[key]??(Array.isArray(value)?value[0]:value);
        wrapper.append(input);controls.append(wrapper);fields[key]=input;
      }
      inputs.append(controls,el('p',def.note,'fineprint'));
      const h=el('div','','bar');h.append(el('h2',def.title),el('small',def.model));
      const body=el('div','','result-body');body.id='results';body.setAttribute('aria-live','polite');
      output.append(h,body);work.replaceChildren(inputs,output);
      draw=()=>{
        body.replaceChildren();
        const s={};
        try{
          for(const [key,label,value] of def.fields){
            if(!label)continue;
            const raw=fields[key].value.trim();
            if(typeof value==='number'&&!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw))throw new Error('Vérifier le champ « '+label+' ».');
            s[key]=typeof value==='number'?Number(raw.replace(',','.')):raw;
          }
          calculate(id,s,body);
          body.append(el('p','Simulation uniquement · exemple ou saisie manuelle · aucune exécution confirmée.','fineprint'));
        }catch(error){body.replaceChildren(el('p',error.message,'negative verdict'));}
      };
      controls.oninput=()=>{
        drafts.set(id,Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value])));
        tag.textContent='Simulation modifiée';draw();
      };
      draw();
    }
    $('scenario-reset').onclick=()=>{drafts.delete(active);open();};
    return {open,resize:()=>{if(active==='curve'&&draw)draw();}};
  }
  window.DeskScenarios={create};
})();
