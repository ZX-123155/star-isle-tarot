'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');

const read = name => fs.readFileSync(path.resolve(__dirname,'..',name));
const api = vm.runInNewContext(['src/cards.js','src/spreads.js'].map(f=>read(f).toString()).join('\n')+'\n;({CARDS,SPREADS,readPosition})');
const {CARDS,SPREADS,readPosition} = api;

test('牌名逐一对应公版韦特牌的 78 张图和 156 个独立牌义',()=>{
  const rows = [...read('docs/deck.md').toString().matchAll(/\| `(\d\d\.webp)` \| (\S+) \|/g)];
  assert.equal(rows.length,78);
  assert.equal(CARDS.length,78);
  const files = new Set(), meanings = new Set();
  for (const [i,c] of CARDS.entries()) {
    assert.equal(rows[i][1],String(i).padStart(2,'0')+'.webp');
    assert.equal(c.name,rows[i][2]);
    files.add(createHash('sha256').update(read('assets/rws/'+rows[i][1])).digest('hex'));
    for (const side of [c.up,c.down]) {
      for (const name of ['keys','theme','meaning','action']) assert(side[name].trim(),c.name);
      assert(side.meaning.length>=20 && side.action.length>=12,c.name);
      meanings.add(side.meaning);
    }
  }
  assert.equal(files.size,78);
  assert.equal(meanings.size,156);
});

test('五种牌阵的 17 个位置均能解读每张正逆位牌',()=>{
  assert.equal(SPREADS.length,5);
  let total=0;
  for(const s of SPREADS) {
    assert.equal(s.roles.length,s.points.length);
    for(let i=0;i<s.roles.length;i++) {
      for(let index=0;index<78;index++) for(const reversed of [true,false]) {
        const r=readPosition(s,i,{index,reversed});
        assert.equal(r.role,s.roles[i][0]);
        assert.equal(r.orientation,reversed?'逆位':'正位');
        const source=CARDS[index][reversed?'down':'up'];
        assert.equal(r.meaning,source.meaning);
        assert.ok(r.question.includes(source.theme));
        assert.doesNotMatch(JSON.stringify(r),/@|undefined|null/);
        total++;
      }
    }
  }
  assert.equal(total,2652);
});

const {ELEMENTS,elementOf,countElements,pairedElements,distribution} = vm.runInNewContext(
  read('src/elements.js').toString()+';({ELEMENTS,elementOf,countElements,pairedElements,distribution})');

test('每张牌只有一个主元素，22 张大牌逐张校验，宫廷牌随花色',()=>{
  assert.deepEqual(Array.from(ELEMENTS.flatMap(e=>e.major)).sort((a,b)=>a-b),Array.from({length:22},(_,i)=>i));
  const names = CARDS.map((_,i)=>ELEMENTS[elementOf(i)].name).join('');
  assert.equal(names.slice(0,22),'风风水土火土风水火土火风水水火土火风水火火土');
  assert.equal(names.slice(22),'火'.repeat(14)+'水'.repeat(14)+'风'.repeat(14)+'土'.repeat(14));
  const cards = CARDS.map((_,index)=>({index,reversed:false}));
  assert.deepEqual(countElements(cards),countElements(cards.map(c=>({...c,reversed:true}))));
  assert.deepEqual(Array.from(countElements(cards),g=>g.length),[21,19,19,19]);
  assert.match(distribution(cards.slice(0,1)),/单牌不足/);
  for(let a=0;a<4;a++) for(let b=0;b<4;b++){
    const pair=pairedElements(a,b);
    assert.deepEqual(pair,pairedElements(b,a));
    assert.equal(pair[0],a===b?'同元素':Math.floor(a/2)===Math.floor(b/2)?'相对':a%2===b%2?'相助':'并行');
  }
});

test('逐牌核对画面提示和 936 段情境，每个主题都能在正位和逆位独立读取',()=>{
  const files=['major','wands','cups','swords','pentacles'];
  const topics=files.flatMap(f=>read('src/topics/'+f+'.txt').toString().trim().split(/\r?\n\s*\r?\n/));
  assert.equal(topics.length,78);
  const texts = new Set();
  const all = topics.map((chunk,i)=>{
    const [header,...lines]=chunk.split(/\r?\n/);
    const [name,scene]=header.split('|');
    assert.equal(name,CARDS[i].name);
    assert.ok(scene.length>16 && !/[<>]/.test(scene));
    assert.equal(lines.length,12,name);
    for(const line of lines) {
      assert.match(line,/^[^<>@]{25,100}[！。？]$/u,name+' '+line);
      texts.add(line);
    }
    return {name,scene,up:lines.slice(0,6),down:lines.slice(6)};
  });
  assert.equal(texts.size,936);
  const render=vm.runInNewContext(read('src/topics.js').toString()+';explainTopic',{TOPICS:all,CARDS});
  for (const [i,entry] of all.entries()) for(const side of ['up','down']) {
    assert.ok(render(i,side,0).includes(CARDS[i][side].meaning));
    entry[side].forEach((s,k)=>assert.ok(render(i,side,Math.max(1,k)).includes(s)));
  }
});
