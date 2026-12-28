const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

async function main(){
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1360,height:960},colorScheme:'light'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(60000);
    await page.goto(process.env.SITE || pathToFileURL('index.html').href);
    await page.waitForSelector('.grid');
    const click = id => page.click('#'+id);
    const status = () => page.textContent('#status');
    await click('step');
    assert.equal(await status(),'Paused');
    await click('run');
    await click('run');
    assert.equal(await status(),'Paused');
    await click('stop');
    assert.equal(await status(),'Stopped');
    await click('clear');
    await click('compare');
    await page.evaluate(() => {
      document.getElementById('step').click();
      for(let j=0;j<2000 && document.getElementById('status').textContent==='Paused';j++){
        document.getElementById('step').click();
      }
    });
    assert.equal(await status(),'Path found');
    const costs = await page.locator('.metrics div:nth-child(3) b').allTextContents();
    assert.ok(Number(costs[0]) > 0);
    assert.equal(costs[0],costs[1]);
    if(process.env.SCREENSHOT) await page.screenshot({path:'assets/search-result.png',fullPage:true});
    const additions = ['greedy','wastar','bibfs','bidijkstra','minimax'];
    for(const [index, name] of additions.entries()){
      await page.keyboard.press(String((index+6)%10));
      assert.equal(await page.inputValue('#algorithm'),name);
      await page.selectOption('#second',additions[(index+1)%5]);
      await click('step');
      assert.equal(await status(),'Paused');
    }
    await page.selectOption('#second','greedy');
    await page.evaluate(() => {
      for(let j=0;j<1000 && document.getElementById('status').textContent !== 'Path found';j++){
        document.getElementById('step').click();
      }
    });
    assert.deepEqual(await page.locator('.metrics div:nth-child(4) b').allTextContents(),['1','8']);
    if(process.env.SCREENSHOT) await page.screenshot({path:'assets/terrain-comparison.png',fullPage:true});
    await click('single');
    await click('reset');
    await page.click('[data-index="0"]');
    assert.equal(await page.locator('.cell.t0').count(),1);
    const download = page.waitForEvent('download');
    await click('save');
    const file = await (await download).path();
    await click('reset');
    await page.setInputFiles('#file',file);
    await page.waitForSelector('.t0.cell');
    await click('theme');
    assert.equal(await page.locator('html.dark').count(),1);
    await page.setViewportSize({width:375,height:820});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const mobile = await browser.newPage({viewport:{width:390,height:850},hasTouch:true});
    await mobile.goto(page.url());
    await mobile.tap('[data-index="0"]');
    assert.equal(await mobile.locator('.cell.t0[data-index="0"]').count(),1);
    assert.deepEqual(errors,[]);
    console.log('Playback, comparison, file round trip, theme, mobile and touch passed.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
