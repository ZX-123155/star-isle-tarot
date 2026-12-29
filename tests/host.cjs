'use strict';

// 用模拟器直接加载待提审的 ZIP，测试站只提供本地 SDK 与 JSZip。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright-core');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'artifacts');
const sdk = path.join(root, 'node_modules', '@skillbuilder', 'miniapp-simulator');
const files = new Map([
  ['/jszip.js', path.join(root, 'node_modules', 'jszip', 'dist', 'jszip.min.js')],
  ['/sw.js', path.join(sdk, 'dist', 'sw', 'miniapp-simulator-service-worker.js')]
]);
for (const name of fs.readdirSync(path.join(sdk, 'lib'))) {
  if (name === 'index.js' || /^(index|options)-[\w-]+\.mjs$/.test(name)) {
    files.set('/' + name, path.join(sdk, 'lib', name));
  }
}

function serve(req, res) {
  const route = new URL(req.url, 'http://127.0.0.1').pathname;
  if (route === '/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">' +
      '<div id="mount" style="width:500px;height:960px"></div><script src="/jszip.js"></script>');
  }
  if (!files.has(route)) return res.writeHead(404).end();
  res.setHeader('Content-Type', 'application/javascript');
  res.end(fs.readFileSync(files.get(route)));
}

async function loadRelease(page, zip) {
  // 不让小工具的 Service Worker 代为请求测试站上的压缩包。
  await page.evaluate(async encoded => {
    const {createMiniAppSimulator} = await import('/index.js');
    const sim = createMiniAppSimulator({
      mount: '#mount', renderer: 'iframe-service-worker', serviceWorker: {scriptUrl: '/sw.js'},
      device: 'iphone-15-pro', contentMode: 'fullscreen', tracker: false
    });
    const release = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    await sim.loadZip(release.buffer);
  }, zip.toString('base64'));
  const isApp = frame => frame !== page.mainFrame() && /\/index\.html(?:[?#]|$)/.test(frame.url());
  const frame = page.frames().find(isApp) || await page.waitForEvent('framenavigated', isApp);
  await frame.locator('h1').waitFor();
  return frame;
}

async function testReading(frame, capture) {
  assert.match(await frame.locator('h1').innerText(), /小小塔罗/);
  assert.equal(await frame.locator('button[data-spread]').count(), 5);
  assert.match(await frame.locator('body').innerText(), /时间之流/);
  const cryptoReady = await frame.evaluate(() => {
    const words = new Uint32Array(4);
    return crypto.getRandomValues(words) === words && words.some(n => n !== 0);
  });
  assert.ok(cryptoReady, '模拟器内无法获取系统随机数');
  await frame.waitForFunction(() => document.documentElement.style.getPropertyValue('--host-top'));
  await frame.evaluate(() => document.fonts.ready);
  await frame.waitForTimeout(650);
  const safe = await frame.evaluate(async () => {
    const info = await window.xhs.miniTool.getWindowInfo();
    const capsule = info.menuButtons.capsule;
    const top = document.querySelector('header').getBoundingClientRect().top;
    const bottom = document.querySelector('[data-do=start]').getBoundingClientRect().bottom;
    return {top, bottom, capsuleBottom:capsule.bottom, safeBottom:info.safeArea.bottom};
  });
  console.log('安全区',safe);
  assert.ok(safe.top >= safe.capsuleBottom && safe.bottom <= safe.safeBottom);
  await capture('home');
  await frame.locator('[data-do="start"]').tap();
  const auto = frame.locator('[data-do="auto"]');
  await auto.waitFor();
  await capture('draw');
  await auto.tap();

  const slots = frame.locator('button[data-slot]');
  const reading = frame.locator('#reading');
  await reading.waitFor();
  assert.equal(await slots.count(), 3);
  await frame.waitForFunction(() => {
    const buttons = Array.from(document.querySelectorAll('button[data-slot]'));
    return buttons.length === 3 && buttons.every(btn => {
      const canvas = btn.querySelector('canvas[data-face][data-painted]');
      return canvas && canvas.width > 0 && canvas.height > 0;
    });
  });
  const faces = await slots.locator('canvas[data-face]').evaluateAll(nodes => nodes.map(el => el.dataset.face));
  assert.equal(new Set(faces).size, 3, '时间之流三张牌应各不相同');
  await capture('result');

  const readings = new Set();
  for (const i of [1, 2, 0]) {
    await slots.nth(i).tap();
    await frame.waitForFunction(index => {
      const cards = document.querySelectorAll('button[data-slot]');
      return cards[index].getAttribute('aria-pressed') === 'true' &&
        document.querySelectorAll('button[data-slot][aria-pressed="true"]').length === 1 &&
        document.querySelector('#reading').innerText.trim().length > 0;
    }, i);
    readings.add((await reading.innerText()).trim());
    if (i === 1) await capture('reading');
  }
  assert.equal(readings.size, 3, '选择牌位应切换对应解读');
  const action = frame.locator('.actions [data-do=home]');
  await action.scrollIntoViewIfNeeded();
  assert.ok(await action.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight), '底部操作无法滚动到可视范围');
  await action.tap();
  await frame.locator('[data-do=book]').tap();
  await frame.locator('[data-element="2"]').tap();
  assert.equal(await frame.locator('.library button').count(),19);
  await frame.locator('.library button').last().tap();
  await frame.locator('[data-do=return]').tap();
  assert.equal(await frame.locator('[data-element="2"]').getAttribute('aria-pressed'),'true');
  await frame.locator('[data-do=close]').tap();
  await frame.locator('[data-do=history]').tap();
  await frame.locator('[data-record]').first().tap();
  await frame.locator('#reading .detail').tap();
  assert.equal(await frame.locator('[data-do=return]').count(),0);
  await frame.locator('[data-do=close]').tap();
  await frame.locator('header [data-do=home]').tap();
  await frame.locator('[data-do=catalog]').tap();
  assert.equal(await frame.locator('[data-choose]').count(),19);
  await capture('catalog');
  await frame.locator('[data-choose="16"]').tap();
  await frame.locator('[data-do=guide]').tap();
  await frame.locator('#month').selectOption('11');
  await frame.locator('[data-do=guided]').tap();
  await capture('annual-draw');
  assert.ok(await auto.evaluate(async el=>{
    const box=el.getBoundingClientRect();
    const info=await window.xhs.miniTool.getWindowInfo();
    return box.top>=info.menuButtons.capsule.bottom && box.bottom<=info.safeArea.bottom;
  }),'年度补抽按钮在首次进入时应完整可见');
  await auto.tap();
  await frame.waitForFunction(()=>document.querySelectorAll('[data-slot] canvas[data-painted]').length===12);
  assert.equal(await frame.locator('.scope strong').innerText(),'11月');
  await capture('annual-result');
  await frame.locator('[data-do=switchView]').tap();
  await frame.locator('[data-slot="11"]').tap();
  assert.equal(await frame.locator('.scope strong').innerText(),'10月');
  assert.ok(await reading.evaluate(async el=>{
    const info=await window.xhs.miniTool.getWindowInfo();
    const y=el.getBoundingClientRect().top;
    return y>=info.menuButtons.capsule.bottom-1 && y<innerHeight*.7;
  }),'未滚到可见的解读区');
  await frame.locator('[data-do=elements]').tap();
  assert.equal(await frame.locator('[data-versus]').count(),11);
  await frame.locator('[data-versus="9"]').tap();
  await frame.locator('.compared-card').last().scrollIntoViewIfNeeded();
  assert.ok((await frame.locator('.compared-card').last().innerText()).includes('8月'));
  await capture('annual-pair');
  await frame.locator('[data-do=close]').tap();
}

async function main() {
  const zip = fs.readFileSync(path.join(root, 'dist', 'little-tarot.zip'));
  fs.mkdirSync(out, {recursive: true});
  const server = http.createServer(serve);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const blocked = new Set(), errors = [];
  let browser, page;
  try {
    browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true});
    page = await browser.newPage({viewport: {width: 520, height: 980}, hasTouch: true});
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => {
      if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource')) {
        errors.push(msg.text().slice(0, 250));
      }
    });
    await page.context().route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin || url.protocol === 'data:') return route.continue();
      blocked.add(url.hostname);
      return route.abort();
    });
    await page.goto(origin);
    const capture = label => page.screenshot({path: path.join(out, 'host-' + label + '.png')});
    const frame = await loadRelease(page, zip);
    await testReading(frame, capture);
    assert.deepEqual(errors, []);
    console.log('模拟器已验证发布包、系统随机数、19 种牌阵入口、时间线逐位解读及跨年十二牌对照。');
  } catch (error) {
    if (page) await page.screenshot({path: path.join(out, 'host-error.png')}).catch(() => {});
    if (errors.length) console.error('页面错误', errors);
    throw error;
  } finally {
    if (blocked.size) console.log('已拦截外部请求', [...blocked]);
    if (browser) await browser.close();
    server.closeAllConnections();
    server.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
