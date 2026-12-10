const fx = require('./fixture'), { chromium } = require('playwright');
(async () => { const f = await fx.boot(); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true }); await ctx.addInitScript(() => sessionStorage.setItem('sysboot', '1'));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(f.base + '/#/arena'); await p.waitForTimeout(1500); await p.keyboard.press('Space'); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(800); await p.keyboard.up('ArrowDown'); await p.keyboard.press('l'); await p.waitForTimeout(600);
  console.log('canvas', await p.locator('canvas.d2d').count(), 'hud', await p.locator('.d2d-hud').innerText()); console.log('errors', JSON.stringify(errs));
  await p.screenshot({ path: process.env.OUT || '/tmp/arena.png' }); await b.close(); process.exit(0); })();
