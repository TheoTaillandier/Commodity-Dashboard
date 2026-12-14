/* Browser verification on the compiled file, with no third-party data substitution. */
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const http=require('node:http');

(async()=>{
  const html=await fs.readFile(path.resolve('index2.html'));
  const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const output=path.resolve('ui-report');await fs.mkdir(output,{recursive:true});
  const reports=[];
  try{
    for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:760}]){
      const page=await browser.newPage({viewport}),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error'&&message.text().includes('Panneau indisponible'))errors.push(message.text());});
      // Offline is a real supported operating mode. Abort external calls;
      // retain the actual embedded data and exercise the visible fallback.
      await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('[data-page=markets]').click();
      const tiles=page.locator('#market-strip .market-quote');
      assert.equal(await tiles.count(),10);
      assert.deepEqual(await page.locator('.quote-head b').allTextContents(),
        ['Brent','WTI','Henry Hub','Or','EUR/USD','Blé US','Maïs US','Café','Cacao','Aluminium']);
      if(viewport.width===1440){
        const top=await tiles.evaluateAll(items=>items.map(t=>t.getBoundingClientRect().top));
        assert.equal(new Set(top).size,2);
        assert.equal(top[0],top[4]);assert.equal(top[5],top[9]);
      }
      for(const tile of await tiles.all()){
        await tile.click();
        assert.equal(await tile.getAttribute('aria-pressed'),'true');
        assert.equal(await tile.locator('strong').innerText(),await page.locator('#market-values strong').innerText());
      }
      for(const [group,names] of Object.entries({
        'Énergie':['Brent','WTI','Henry Hub','TTF','Essence USGC','Diesel USGC','Henry Hub mensuel'],
        'Métaux':['Cuivre','Aluminium','Nickel','Zinc','Or'],
        'Agriculture':['Blé US','Maïs US','Café','Cacao'],
        'FX':['EUR/USD','EUR/GBP','EUR/JPY'],
        'Spreads':['Crack 3-2-1','Brent − WTI','Diesel − essence','TTF − Henry Hub']
      })){
        await page.locator('#chart-groups').getByRole('button',{name:group,exact:true}).click();
        for(const name of names){
          await page.locator('#chart-picks').getByRole('button',{name,exact:true}).click();
          assert.ok((await page.locator('#market-chart-title').innerText()).includes(name));
          const href=await page.locator('#market-chart-link').getAttribute('href');
          assert.match(href,/^https:\/\/www\.(eia\.gov|worldbank\.org|ecb\.europa\.eu)\//);
          assert.equal(await page.locator('#chart-picks [aria-pressed="true"]').count(),1);
          assert.equal(await page.locator('#market-native-chart svg path').count(),1,name+' native historical chart');
          assert.doesNotMatch(await page.locator('.market-lens').innerText(),/NaN|undefined|Infinity/);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
        }
      }
      assert.equal(await page.locator('iframe,script[src]').count(),0);
      await page.locator('#chart-groups').getByRole('button',{name:'Énergie',exact:true}).click();
      await page.locator('#chart-picks').getByRole('button',{name:'TTF',exact:true}).click();
      assert.match(await page.locator('#market-chart-title').innerText(),/mensuelle/);
      await page.locator('#chart-picks').getByRole('button',{name:'Brent',exact:true}).click();
      for(const tab of ['markets','physical','power']){
        await page.locator('[data-page="'+tab+'"]').click();
        const sectors=tab==='physical'?['oil','gas','agri','metals']:[null];
        for(const sector of sectors){
          if(sector)await page.locator('[data-sector="'+sector+'"]').click();
          const state=await page.evaluate(()=>({
            width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
            badLinks:document.querySelectorAll('a[href="null"]').length,
            missingValues:[...document.querySelectorAll('table td strong')].filter(e=>/NaN|undefined/.test(e.textContent)).length,
            visiblePage:document.querySelector('.page:not([hidden])').id,
            annualCurves:document.querySelector('.page:not([hidden])').querySelectorAll('.year-line').length
          }));
          assert.equal(state.visiblePage,tab);
          assert.ok(state.scrollWidth<=state.width+1,'Page overflow '+JSON.stringify(state));
          assert.equal(state.badLinks,0,'Source URLs must remain valid');
          assert.equal(state.missingValues,0,'No invalid numeric values');
          if(sector)assert.ok(await page.locator('#metrics tbody tr').count(),'Official measurements are visible');
          if((sector==='oil'||tab==='power'))assert.ok(state.annualCurves>=3,'Three years of genuine observations');
          if(sector==='oil'){
            const positions=await page.evaluate(()=>['seasonal-physical','comparison-chart','oil-stock-seasonal'].map(id=>document.getElementById(id).getBoundingClientRect().top));
            assert.ok(positions[0]<positions[1]&&positions[1]<positions[2],'Brent annual, Brent/WTI, stocks order');
            const weekly=await page.evaluate(()=>{
              const rows=window.DeskMath.unpackSnapshot(JSON.parse(document.getElementById('snapshot-data').textContent)).history.oil_crude;
              const years=[...document.querySelectorAll('#oil-stock-seasonal .seasonal-legend button b')].map(e=>e.textContent);
              const dates=years.map(y=>rows.filter(p=>p.date.startsWith(y)&&!p.date.endsWith('02-29')).map(p=>p.date));
              const anchor=rows.at(-1).date.slice(4);
              return {curves:dates.filter(d=>d.length>=2).length,missing:dates.filter((d,i)=>
                !d.some(v=>Math.abs(Date.parse(v)-Date.parse(years[i]+anchor))<=4*86400000)).length};
            });
            assert.equal(await page.locator('#oil-stock-seasonal .year-line').count(),weekly.curves,'Every available year of crude inventories');
            const missing=(await page.locator('#oil-stock-seasonal .seasonal-comparisons').innerText()).match(/Non publié/g)||[];
            assert.equal(missing.length,weekly.missing,'Weekly comparisons require a measurement within four days');
            await page.locator('#comparison-chart .spread-panel summary').click();
            await page.locator('#comparison-chart .spread-panel svg').waitFor({state:'visible'});
            assert.equal(await page.locator('#comparison-chart .spread-panel svg').count(),1,'Brent/WTI spot spread is available');
          }
          if(sector==='metals'){
            assert.equal(await page.locator('.metal-legend button').count(),4,'Four monthly metal series');
            await page.locator('.metal-legend button').first().click();
            assert.equal(await page.locator('.metal-legend [aria-pressed=true]').count(),3,'Metal selection');
          }
          if(sector==='agri'){
            for(const [focus,label,expected] of [['fr','Grains France','FranceAgriMer'],['coffee','Café','USDA FAS'],['cocoa','Cacao','ICCO']]){
              await page.locator('#agri-filters').getByRole('button',{name:label,exact:true}).click();
              assert.ok((await page.locator('#metrics').innerText()).includes(expected),'Real '+label+' physical measurements');
              assert.ok(await page.locator('#metrics tbody tr').count(),'Physical source values are present');
              const width=await page.evaluate(()=>document.documentElement.scrollWidth);
              assert.ok(width<=viewport.width+1,'Agricultural submarket overflow');
              if(viewport.width!==320)await page.screenshot({path:path.join(output,[viewport.width,'physical',focus].join('-')+'.png'),fullPage:true});
              reports.push({viewport,tab,sector,focus,scrollWidth:width});
            }
            await page.locator('#agri-filters').getByRole('button',{name:'Grains US',exact:true}).click();
          }
          if(tab==='power'){
            assert.equal(await page.locator('#power-grid article').count(),6,'Six physical indicators including exchanges');
            assert.ok(await page.locator('#power-mix .mix-stack span').count(),'Production mix shares');
            const horizons=await page.evaluate(()=>{
              const read=id=>JSON.parse(document.getElementById(id).textContent);
              const year=rows=>Number(Math.ceil((Date.parse(rows.at(-1).at)-Date.parse(rows[0].at))/86400000)>=365);
              const prices=window.CockpitPowerMetrics.unpackPrices(read('power-price-data')).series;
              return [year(prices.de.length?prices.de:prices.fr),year(window.CockpitPowerMetrics.unpackRte(read('power-history-data')).points)];
            });
            for(const [i,control] of ['#power-price-span','#power-span'].entries())
              assert.equal(await page.locator(control).getByRole('button',{name:'1 an',exact:true}).count(),horizons[i],'One-year filter follows actual coverage');
            for(const market of ['Belgique','Italie du Nord','DE-LU']){
              await page.locator('#power-market-picks').getByRole('button',{name:market,exact:true}).click();
              assert.ok((await page.locator('#power-comparison-title').innerText()).includes(market));
              assert.ok((await page.locator('#power-price-meta').innerText()).includes('périodes du marché comparé'),'Comparator has actual embedded data');
              assert.equal(await page.locator('#power-price-chart svg').count(),1);
            }
            await page.locator('#power-spread-panel summary').click();
            await page.locator('#power-spread-chart svg').waitFor({state:'visible'});
            assert.equal(await page.locator('#power-spread-chart svg').count(),1,'Aligned delivery price spread is available');
            const positions=await page.evaluate(()=>['power-seasonal','power-grid','power-prices-panel'].map(id=>document.getElementById(id).getBoundingClientRect().top));
            assert.ok(positions[0]<positions[1]&&positions[1]<positions[2],'Annual and physical balance are above European comparison');
          }
          await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          if(viewport.width!==320)await page.screenshot({path:path.join(output,[viewport.width,tab,sector||'overview'].join('-')+'.png'),fullPage:true});
          reports.push({viewport,tab,sector,...state});
        }
      }
      assert.deepEqual(errors,[],'No uncaught UI exception');
      // A single download verifies the shared CSV exporter.
      if(viewport.width===1440){const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Exporter CSV ↓',exact:true}).click();const download=await downloadPromise;await download.saveAs(path.join(output,'measurements.csv'));}
      await page.close();
    }
    await fs.writeFile(path.join(output,'checks.json'),JSON.stringify(reports,null,2));
    console.log('UI VERIFIED: '+reports.length+' page/viewport checks; official tables, annual charts, offline mode, no overflow.');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
