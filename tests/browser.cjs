'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'artifacts');
const entry = pathToFileURL(path.join(root, 'dist', '小小塔罗.html')).href;
const spreads = [
  ['每日一牌', '今日提示'],
  ['时间之流', '过去', '现在', '未来'],
  ['关系之镜', '自己', '对方', '联结', '建议'],
  ['选择之径', '现状', '尝试 A', '尝试 B', '收获 A', '收获 B'],
  ['内在罗盘', '核心', '阻力', '助力', '行动']
];

const snap = (page, label) => page.screenshot({
  path:path.join(out, 'browser-' + page.viewportSize().width + '-' + label + '.png'),
  animations:'disabled'
});
const act = (page, action) => page.locator('[data-do="' + action + '"]').first().tap();
const faces = (page, selector) => page.locator(selector + ' canvas[data-face]').evaluateAll(nodes =>
  nodes.map(c => ({id:c.dataset.face, side:c.classList.contains('reversed') ? '逆位' : '正位'})));
async function painted(page, rootSelector, expected) {
  await page.waitForFunction(([selector, n]) =>
    document.querySelectorAll(selector + ' canvas[data-painted]').length === n, [rootSelector, expected]);
  return faces(page, rootSelector);
}
async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    '页面存在横向溢出，屏幕宽度 ' + page.viewportSize().width);
}

async function useSpread(page, index) {
  const [name, ...roles] = spreads[index];
  const spread = page.locator('[data-spread]').nth(index);
  await spread.tap();
  assert.equal(await spread.getAttribute('aria-pressed'), 'true');
  assert.ok((await page.locator('.selected h2').innerText()).includes(name));
  assert.equal(await page.locator('.gallery i').count(), roles.length);
  await noOverflow(page);
  await act(page, 'start');
  const pile = page.locator('.pick');
  assert.equal(await pile.count(), 78);
  assert.ok((await page.locator('#prompt').innerText()).includes(roles[0]));
  if (index === 1) await snap(page, 'draw');

  // 牌堆重叠，手指落在当前牌左侧露出的窄条。
  const card = pile.nth(8 + index * 12);
  await card.evaluate(el => el.scrollIntoView({block:'center', inline:'center'}));
  await card.tap({position:{x:20,y:60}});
  let first;
  if (roles.length > 1) {
    assert.equal(await card.isDisabled(), true);
    [first] = await painted(page, '#positions', 1);
    assert.ok((await page.locator('#prompt').innerText()).includes(roles[1]));
    await act(page, 'auto');
  }
  const cards = await painted(page, '[data-slot]', roles.length);
  if (first) assert.deepEqual(cards[0], first, '一次抽完没有保留手抽的第一张牌');
  assert.equal(new Set(cards.map(c => c.id)).size, roles.length);
  assert.equal(await page.locator('[data-slot][aria-pressed=true]').getAttribute('data-slot'), '0');
  await noOverflow(page);
  await snap(page, 'result-' + index);
  for (const [i, role] of roles.entries()) {
    const slot = page.locator('[data-slot]').nth(i);
    await slot.tap();
    assert.equal(await slot.getAttribute('aria-pressed'), 'true');
    assert.equal(await slot.locator('.role').evaluate(el=>el.firstChild.textContent), role);
    const element = await slot.locator('.element').innerText();
    assert.ok(['火','水','风','土'].includes(element));
    assert.equal(await page.locator('.scope strong').innerText(), role);
    const detail = page.locator('#reading .detail');
    assert.equal(await detail.getAttribute('data-card'), cards[i].id);
    assert.equal(await detail.locator('span').innerText(), cards[i].side);
    const cardName = await detail.locator('strong').innerText();
    assert.equal(await slot.locator('.legend').innerText(), cardName + ' · ' + cards[i].side);
    const text = await page.locator('.paper p').allInnerTexts();
    assert.equal(text.length, 3);
    assert.ok(text.every(t => t.trim().length > 5 && !/undefined|@/.test(t)));
  }
  await act(page,'elements');
  assert.equal(await page.locator('.element-row').count(),4);
  assert.equal(await page.locator('[data-jump]').count(),roles.length);
  assert.equal(await page.locator('[data-versus]').count(),roles.length-1);
  if (roles.length>1) {
    await page.locator('[data-versus]').first().tap();
    assert.ok((await page.locator('.relation').innerText()).length>3);
    for (const [line, j] of [roles.length-1,0].entries()) {
      const compared = page.locator('.compared-card').nth(line);
      const slot = page.locator('[data-slot]').nth(j);
      const text = await compared.innerText();
      assert.ok(text.includes(roles[j]) && text.includes(cards[j].side));
      assert.ok(text.includes((await slot.locator('.legend').innerText()).split(' · ')[0]));
      assert.equal(await compared.locator('.element').innerText(),await slot.locator('.element').innerText());
    }
  }
  if (index===3) await snap(page,'elements');
  await page.locator('[data-jump="'+(roles.length-1)+'"]').tap();
  assert.deepEqual(await faces(page,'[data-slot]'),cards);
  if (index === 1) {
    for(const theme of [1,2,3,4,5,0]) {
      await page.locator('[data-topic="'+theme+'"]').tap();
      assert.equal(await page.locator('.context p').count(),theme===1?2:1);
      assert.deepEqual(await faces(page,'[data-slot]'),cards);
      if (theme===1) { await page.locator('#reading').scrollIntoViewIfNeeded(); await snap(page,'love'); }
    }
    await page.locator('#reading .detail').tap();
    assert.deepEqual(await painted(page, '.card-info', 1), cards.slice(-1));
    assert.ok((await page.locator('.card-info h3').first().innerText()).startsWith(cards[2].side));
    await act(page, 'close');
  }
  await act(page, 'home');
  return cards;
}

async function library(page) {
  await act(page, 'book');
  const ids = new Set();
  for (let i = 0; i < 5; i++) {
    const group = page.locator('[data-group]').nth(i);
    await group.tap();
    const cards = await painted(page, '.library', i ? 14 : 22);
    cards.forEach(c => ids.add(c.id));
    if (!i) await snap(page, 'book');
    const target = page.locator('.library button').last();
    const name = await target.locator('span').first().evaluate(e=>e.firstChild.textContent);
    await target.tap();
    assert.equal(await page.locator('#sheet-heading').innerText(), name);
    assert.deepEqual(await painted(page, '.card-info', 1), cards.slice(-1));
    assert.deepEqual((await page.locator('.card-info h3').allInnerTexts()).map(t=>t.slice(0,2)), ['正位', '逆位']);
    await page.locator('[data-topic="1"]').tap();
    assert.equal(await page.locator('.love p').count(),4);
    await page.locator('[data-topic="2"]').tap();
    assert.equal(await page.locator('.card-info .topic-panel p').count(),2);
    await page.locator('[data-topic="0"]').tap();
    if (!i) await snap(page, 'inspect');
    await act(page, 'return');
    assert.equal(await group.getAttribute('aria-pressed'), 'true');
  }
  assert.equal(ids.size, 78);
  await act(page, 'close');
}

async function browseElements(page) {
  await act(page,'book');
  const deck = new Set();
  for (const [i, label] of ['火','水','风','土'].entries()) {
    const filter = page.locator('[data-element="'+i+'"]');
    await filter.tap();
    assert.equal(await filter.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.book nav [aria-pressed=true]').count(),1);
    const cards = await painted(page,'.library',i===0 ? 21 : 19);
    assert.equal(cards.filter(c=>Number(c.id)<22).length, i===0 ? 7 : 5);
    assert.ok((await page.locator('.library .element').allInnerTexts()).every(t=>t===label));
    cards.forEach(c=>deck.add(c.id));
    assert.ok(await page.locator('.book').evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (!i) await snap(page,'element-book');
    const target = page.locator('.library button').last();
    await target.scrollIntoViewIfNeeded();
    const offset = await page.locator('.book').evaluate(el=>el.scrollTop);
    await target.tap();
    assert.deepEqual(await painted(page,'.card-info',1),cards.slice(-1));
    await act(page,'return');
    assert.ok(Math.abs(await page.locator('.book').evaluate(el=>el.scrollTop)-offset)<2);
    assert.equal(await filter.getAttribute('aria-pressed'),'true');
  }
  assert.equal(deck.size,78);
  await page.locator('[data-group="0"]').tap();
  await painted(page,'.library',22);
  assert.equal(await page.locator('.book [data-element][aria-pressed=true]').count(),0);
  await act(page,'close');
}

async function fullFlow(page) {
  const draws = [];
  for (let i = 0; i < spreads.length; i++) draws.push(await useSpread(page, i));
  await library(page);
  await browseElements(page);
  await act(page, 'history');
  assert.equal(await page.locator('[data-record]').count(), 5);
  await painted(page, '.record', 5);
  await snap(page, 'history');
  await page.locator('[data-record="1"]').tap();
  assert.equal(await page.locator('h1').innerText(), spreads[3][0]);
  assert.deepEqual(await painted(page, '[data-slot]', 5), draws[3]);
  await act(page, 'home');
  await page.evaluate(() => Object.defineProperty(window, 'crypto', {value:undefined}));
  await act(page, 'start');
  assert.match(await page.locator('#notice').innerText(), /无法获取系统随机数/);
  assert.equal(await page.locator('.pick').count(), 0);
}

async function check(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:true, offline:true});
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (req.url() !== entry && !/^(data:|blob:)/.test(req.url())) errors.push(req.url());
  });
  try {
    await page.goto(entry);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('h1').innerText(), '小小塔罗');
    assert.equal(await page.locator('[data-spread]').count(), 5);
    await noOverflow(page);
    await snap(page, 'home');
    if (width === 390) await fullFlow(page);
    else {
      await useSpread(page, 1);
      await browseElements(page);
    }
    assert.deepEqual(errors, []);
    console.log(width + '×' + height, width===390 ? '五种常用牌阵、手抽与补抽、逐位解读、牌典、记录和随机源异常通过' : '离线抽牌和解读通过');
  } catch (error) {
    await snap(page, 'error').catch(()=>{});
    console.error(width + '×' + height, errors);
    throw error;
  } finally {
    await page.close();
  }
}

async function main() {
  fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true});
  try {
    for (const [w,h] of [[390,844],[320,568],[768,1024],[1440,900]]) await check(browser,w,h);
  } finally {
    await browser.close();
  }
}
main().catch(err => {console.error(err);process.exitCode=1;});
