/* Usage: node tests/benchmark.cjs ../baseline.html index2.html
 * Plain file URLs, same process and viewport, offline, alternating order.
 */
const {chromium}=require('playwright');
const {statSync}=require('node:fs');
const {resolve,basename}=require('node:path');
const {pathToFileURL}=require('node:url');
const median=values=>{
  const copy=[...values].sort((a,b)=>a-b),mid=copy.length/2;
  return +((copy[mid-1]+copy[mid])/2).toFixed(1);
};
(async()=>{
  const files=process.argv.slice(2).map(p=>resolve(p));
  if(!files.length)files.push(resolve('index2.html'));
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  try{
    const runs=files.map(file=>({name:basename(file),bytes:statSync(file).size,time:[],power:[]}));
    for(let i=0;i<9;i++){
      const order=[...files.keys()];
      if(i%2)order.reverse();
      for(const j of order){
        const p=await browser.newPage({viewport:{width:1440,height:960},timezoneId:'Europe/Paris'});
        await p.route('https://**',route=>route.abort());
        await p.goto(pathToFileURL(files[j]).href,{waitUntil:'domcontentloaded'});
        await p.waitForFunction(()=>document.querySelector('#desk:not([hidden]) svg, #markets:not([hidden]) .live-strip > *'));
        const observed=await p.evaluate(()=>{
          const dom=performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd;
          const nodes=document.querySelectorAll('*').length;
          const start=performance.now();
          document.querySelector('[data-page=power]').click();
          if(!document.querySelector('#power-price-chart svg'))throw new Error('Power not rendered');
          document.body.getBoundingClientRect();
          return {dom,nodes,power:performance.now()-start};
        });
        if(i>0){
          runs[j].time.push(observed.dom);runs[j].power.push(observed.power);
          runs[j].nodes=observed.nodes;
        }
        await p.close();
      }
    }
    console.log(JSON.stringify({version:browser.version(),results:runs.map(r=>({
      name:r.name,bytes:r.bytes,nodes:r.nodes,n:r.time.length,
      domContentLoadedMs:median(r.time),firstPowerClickMs:median(r.power)
    }))},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
