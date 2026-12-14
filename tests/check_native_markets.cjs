/* This test exercises the exact downloadable file with every network request denied. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const file=pathToFileURL(path.resolve('index2.html')).href;
  await fs.mkdir('ui-report',{recursive:true});
  try{
    for(const width of [1440,820,390,320]){
      const page=await browser.newPage({viewport:{width,height:960},timezoneId:'Europe/Paris'});
      page.setDefaultTimeout(7500);
      const requests=[],errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',m=>{if(m.text().includes('Panneau indisponible'))errors.push(m.text());});
      await page.route(/^https?:/,route=>{requests.push(route.request().url());return route.abort();});
      const l=s=>page.locator(s);
      await page.goto(file);
      await page.waitForFunction(()=>document.querySelector('#desk-clock').textContent.includes('indisponible'));
      await l('[data-page=markets]').click();
      await l('#market-native-chart svg').waitFor();
      assert.equal(await l('script[src], iframe').count(),0);
      assert.equal(await l('#market-strip .market-quote strong').count(),10);
      await l('#chart-groups [data-key=spreads]').click();
      await l('#market-windows button').last().click();
      await l('#market-native-chart svg').press('Home');
      await l('#market-native-chart .plot-tip').waitFor({state:'visible'});
      assert.match(await l('#market-reading').innerText(),/WTI.*Essence.*Diesel/);
      if(width===1440)await page.screenshot({path:'ui-report/crack.png'});
      await l('#local-panel summary').click();
      await l('#local-source').fill('Test manuel <b>copie</b>');
      await l('#local-data').fill('2025-01-02\t40,85\t40,12\n2025-01-03\t41,50\t42,00');
      await l('#local-form button[type=submit]').click();
      assert.equal(await l('#market-values strong').innerText(),'-0,500');
      assert.equal(await l('#market-caption b').count(),0);
      assert.equal(await l('#market-chart-link').isVisible(),false);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Local form overflow');
      await l('#local-data').fill('2025-01-02 5 1\n2025-01-02 4 3');
      await l('#local-form button[type=submit]').click();
      assert.match(await l('#local-status').innerText(),/refusé/);
      assert.equal(await l('#market-values strong').innerText(),'-0,500');
      if(width===1440){
        const downloaded=page.waitForEvent('download');
        await l('#export-data').click();
        const text=await fs.readFile(await (await downloaded).path(),'utf8');
        assert.doesNotMatch(text,/Test manuel/);
        assert.match(text,/price_usgc_regular/);
      }
      await l('#clear-local').click();
      assert.equal(await l('#chart-groups [data-key=local]').count(),0);
      assert.equal(await l('#local-data').inputValue(),'');
      await l('#contracts summary').click();
      assert.ok(await l('#exchange-links a').count()>=10);
      assert.deepEqual(errors,[]);
      assert.ok(requests.every(url=>url.endsWith('snapshot.json')),JSON.stringify(requests));
      assert.ok(requests.length<=1,'No additional requests while reading, editing or exporting quotes');
      console.log(width,'Native quotes and spreads, import, reset and no market network dependency');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
