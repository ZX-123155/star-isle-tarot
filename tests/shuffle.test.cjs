'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../src/shuffle.js'), 'utf8');
const load = crypto => vm.runInNewContext(code + '\nshuffleDeck', {crypto, Uint32Array});
const allIds = Array.from({length: 78}, (_, i) => i);

test('系统随机源返回完整、不重复的 78 张牌，只暴露牌号和方向', () => {
  const deck = load(webcrypto)();
  assert.deepEqual(Array.from(deck, c => c.index).sort((a, b) => a - b), allIds);
  for (const c of deck) {
    assert.deepEqual(Object.keys(c).sort(), ['index', 'reversed']);
    assert.equal(typeof c.reversed, 'boolean');
  }
});

test('按四组分数均值排名，32 位高分相加不溢出，第五组按牌号独立决定方向', () => {
  const deck = load({getRandomValues(values) {
    assert.equal(values.length, 5 * 78);
    values.fill(0xffffffff);
    for (let r = 0; r < 4; r++) {
      values.fill(0, r * 78, r * 78 + 4);
      values[r * 78 + r] = 60 - r * 10;
      values[r * 78 + 4] = 20;
    }
    for (let i = 5; i < 78; i++) values[i] -= i;
    values.set(allIds, 4 * 78);
    return values;
  }})();
  assert.deepEqual(Array.from(deck, c => c.index), [3, 2, 1, 0, 4, ...allIds.slice(5).reverse()]);
  for (const c of deck) assert.equal(c.reversed, c.index % 2 === 1);
});

test('不同组取值导致均分相同也整轮重抽，丢弃冲突牌序及方向', () => {
  let calls = 0;
  const shuffle = load({getRandomValues(values) {
    calls++;
    values.fill(0);
    if (calls === 1) {
      values.set(allIds);
      values[78] = 1; // 第 0 和 1 张牌的均分同为 0.25。
    } else {
      values.set(allIds.slice().reverse());
      values.fill(1, 4 * 78);
    }
    return values;
  }});
  const deck = shuffle();
  assert.equal(calls, 2);
  assert.deepEqual(Array.from(deck, c => c.index), allIds.slice().reverse());
  assert.ok(deck.every(c => c.reversed));
});

test('缺少系统随机源、系统拒绝请求、持续冲突均提示错误', () => {
  assert.throws(load(undefined), /无法获取系统随机数/);
  assert.throws(load({getRandomValues() { throw new Error('unavailable'); }}), /无法获取系统随机数/);
  let calls = 0;
  assert.throws(load({getRandomValues(values) { calls++; return values.fill(0); }}), /连续出现异常/);
  assert.equal(calls, 8);
});

test('固定测试序列抽样，检查每张牌在每个位置的频次及正逆位', t => {
  // xorshift32 仅用于复现测试输入。小工具本身只使用系统随机数。
  let seed = 0x3a9bf471;
  const shuffle = load({getRandomValues(values) {
    for (let i = 0; i < values.length; i++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      values[i] = seed >>> 0;
    }
    return values;
  }});
  const draws = 15600;
  const bins = new Uint32Array(78 * 78);
  const rotations = new Uint32Array(78);
  for (let n = 0; n < draws; n++) {
    const deck = shuffle();
    assert.equal(deck.length, 78);
    assert.equal(new Set(deck.map(c => c.index)).size, 78);
    deck.forEach(({index, reversed}, pos) => {
      bins[pos * 78 + index]++;
      if (reversed) rotations[index]++;
    });
  }
  const expected = draws / 78;
  assert.ok(bins.every(hits => Math.abs(hits - expected) <= 6 * Math.sqrt(expected)));
  assert.ok(rotations.every(hits => Math.abs(hits / draws - 0.5) < 0.025));
  const first = bins.slice(0, 78);
  const reversedCount = rotations.reduce((a, b) => a + b, 0);
  t.diagnostic(JSON.stringify({
    draws, expected, firstRange: [Math.min(...first), Math.max(...first)],
    allPositionsRange: [Math.min(...bins), Math.max(...bins)],
    reversedCount, total: draws * 78, reversedRatio: reversedCount / (draws * 78)
  }));
});
