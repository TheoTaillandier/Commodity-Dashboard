/* Independent file:// path. No web server or market access is required. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const file=pathToFileURL(path.resolve('index2.html')).href;
  const output='ui-report';
  await fs.mkdir(output,{recursive:true});
  try{
    for(const width of [1440,820,390,320]){
      const page=await browser.newPage({viewport:{width,height:960},timezoneId:'Europe/Paris'});
      const errors=[],requests=[];
      page.setDefaultTimeout(6000);
      page.on('pageerror',err=>errors.push(err.message));
      await page.route('https://**',route=>{requests.push(route.request().url());return route.abort();});
      await page.goto(file,{waitUntil:'domcontentloaded'});
      const l=s=>page.locator(s);
      const verify=async(label)=>{
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,label+' overflow '+width);
        assert.doesNotMatch(await l('.page:not([hidden])').innerText(),/NaN|undefined|Infinity/,label);
      };
      await l('#focus-chart svg').waitFor();
      await verify('Desk');
      assert.equal(await l('iframe').count(),0);
      await page.screenshot({path:output+'/'+width+'-desk.png',fullPage:true});
      await l('#audit-toggle').click();
      await l('#audit-filter').fill('WPULEUS3');
      assert.equal(await l('#audit-rows tbody tr').count(),1);
      await verify('Registre');
      await l('#audit-toggle').click();
      for(const row of await l('#ticker-list button').all()){
        await row.click();
        if(!(await l('#focus-chart svg').count()))continue;
        await l('#windows button').last().click();
        await l('#focus-chart svg').press('ArrowLeft');
        assert.equal(await l('#focus-chart .plot-tip').isVisible(),true);
        await verify('Graphique');
      }
      await l('[data-series=gas]').click();
      if(await l('#desk-context button').count())await l('#desk-context button').click();
      else await l('[data-page=scenarios]').click();
      for(const [i,tab] of (await l('#scenario-tabs button').all()).entries()){
        await tab.click();
        await verify('Scénario '+i);
        assert.equal(await l('.result-kpi strong').count(),3,'Three outputs');
        if([0,5].includes(i))await page.screenshot({path:output+'/'+width+'-scenario-'+i+'.png',fullPage:true});
      }
      await l('#input-strip').fill('2027-01 30 31\n2027-03 33 33');
      assert.match(await l('#results').innerText(),/manquant/);
      await l('#scenario-reset').click();
      await l('#input-product').fill('<img src=x onerror=alert(1)>');
      assert.equal(await l('#results img').count(),0);
      await l('#scenario-tabs button').first().click();
      await l('#input-firm').fill('0');
      assert.match(await l('#results').innerText(),/Aucun volume/);
      await l('#input-loss').fill('100');
      assert.match(await l('#results').innerText(),/hors limites/);
      await l('#input-loss').fill('0,35');
      assert.equal(await l('.result-kpi strong').count(),3);
      await l('[data-page=desk]').click();
      await l('[data-page=scenarios]').click();
      assert.equal(await l('#input-loss').inputValue(),'0,35');
      assert.ok(requests.every(url=>url.endsWith('snapshot.json')),'No scenario data or remote widget requests');
      assert.deepEqual(errors,[]);
      console.log(width,'Desk, registry, keyboard, 6 scenarios, validation, no third-party requests');
      await page.close();
    }
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    const s=JSON.parse(await fs.readFile('data/snapshot.json','utf8'));
    let broken=true;
    await page.route('https://**',route=>{
      const name=route.request().url().split('/').at(-1);
      if(name!=='snapshot.json')return route.abort();
      const next=structuredClone(s);
      next.generated_at=new Date(Date.now()-100).toISOString();
      next.metrics[0].value=broken?null:next.metrics[0].value;
      return route.fulfill({json:next});
    });
    await page.goto(file,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#desk-clock').textContent.includes('indisponible'));
    const before=await page.locator('#focus-numbers strong').innerText();
    broken=false;
    await page.locator('#desk-refresh').click();
    await page.locator('#desk-refresh:enabled').waitFor();
    assert.equal(before,await page.locator('#focus-numbers strong').innerText(),'Failed refresh cannot erase published values');
    assert.deepEqual(errors,[]);
    console.log('Invalid snapshot, partial sync and fallback retained.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
