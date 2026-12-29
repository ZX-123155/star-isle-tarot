'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');

const read = name => fs.readFileSync(path.resolve(__dirname,'..',name));
const api = vm.runInNewContext(['src/cards.js','src/spreads.js'].map(f=>read(f).toString()).join('\n')+'\n;({CARDS,SPREADS,readPosition,CATALOG_GROUPS,READINGS,configureSpread,answerFor,YES_NO})');
const {CARDS,SPREADS,readPosition,CATALOG_GROUPS,READINGS,configureSpread,answerFor,YES_NO}=api;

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

test('19 种牌阵的 108 个默认位置均能解读每张正逆位牌',()=>{
  const counts={one:1,time:3,bond:4,choice:5,inner:4,celtic:10,star:7,horse:7,relationship:6,love:7,pyramid:4,
    career:7,decision:5,fork:5,yesno:3,seasons:4,year:12,chakra:7,planets:7};
  assert.equal(SPREADS.length,19);
  assert.deepEqual(Object.fromEntries(SPREADS.map(s=>[s.id,s.roles.length])),counts);
  assert.equal(new Set(SPREADS.map(s=>s.name)).size,19);
  assert.ok(CATALOG_GROUPS.slice(1).every(g=>SPREADS.some(s=>s.group===g)));
  let total=0;
  for(const s of SPREADS) {
    assert.ok(CATALOG_GROUPS.slice(1).includes(s.group));
    assert.ok(s.guide.length>=24 && s.hint && s.sample.endsWith('？'),s.id);
    assert.equal(new Set(s.roles.map(r=>r[0])).size,s.roles.length);
    assert.equal(new Set(s.points.map(([x,y])=>x+','+y)).size,s.roles.length);
    assert.ok(s.points.every(([x,y])=>x>0 && y>0 && x<100 && y<100));
    assert.ok(!s.path || s.path.flat().every(n=>n>0 && n<=s.roles.length));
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
  assert.equal(total,16848);
});

test('三张牌四种读法、是非牌的两种读法及正逆位倾向',()=>{
  for(const [id,n] of [['time',4],['yesno',2]]){
    const i=SPREADS.findIndex(s=>s.id===id);
    assert.equal(READINGS[id].length,n);
    const names=new Set();
    for(let j=0;j<n;j++){
      const s=configureSpread(i,j);
      assert.equal(s.points.length,s.roles.length);
      names.add(s.roles.map(r=>r[0]).join('/'));
      s.roles.forEach((r,k)=>{
        assert.ok(r[1] && r[2].split('@').length===2);
        for(let index=0;index<78;index++) for(const reversed of [true,false]){
          assert.ok(readPosition(s,k,{index,reversed}).question.includes(CARDS[index][reversed?'down':'up'].theme));
        }
      });
    }
    assert.equal(names.size,n);
  }
  for(const {yes,no} of YES_NO){
    assert.equal(new Set([...yes,...no]).size,yes.length+no.length);
    assert.ok([...yes,...no].every(i=>CARDS[i]));
  }
  assert.equal(answerFor({index:19,reversed:false}),'倾向是');
  assert.equal(answerFor({index:19,reversed:true}),'看条件');
  assert.equal(answerFor({index:16,reversed:false}),'倾向否');
});

test('年度牌阵按选择的月份连续跨年，修改配置不改写上次的牌位',()=>{
  const i=SPREADS.findIndex(s=>s.id==='year');
  const now=new Date(2026,11,29);
  const december=configureSpread(i,0,now);
  for(let n=1;n<=24;n++){
    const roles=configureSpread(i,n,now).roles;
    assert.equal(roles.length,12);
    roles.forEach(([label,scope],index)=>{
      const date=new Date(2026,n-1+index,1);
      assert.equal(label,(date.getMonth()+1)+'月');
      assert.ok(scope.startsWith(date.getFullYear()+' 年'));
    });
  }
  assert.equal(december.roles[0][0],'12月');
  assert.equal(december.roles[1][0],'1月');
  assert.ok(december.roles[1][1].startsWith('2027 年'));
  assert.equal(SPREADS[i].roles[0][0],'1月');
});

const {ELEMENTS,elementOf,countElements,pairedElements,distribution} = vm.runInNewContext(
  read('src/elements.js').toString()+';({ELEMENTS,elementOf,countElements,pairedElements,distribution})');

test('每个多牌位置均能找到另一张建议对照牌，年度相隔半年，单张不显示对照',()=>{
  const pair=vm.runInNewContext(read('src/elements.js').toString()+';suggestedPair');
  SPREADS.forEach((base,i)=>{
    const modes=READINGS[base.id]||[{}];
    modes.forEach((_,option)=>{
      const s=configureSpread(i,option);
      s.roles.forEach((role,j)=>{
        const target=pair(s,j);
        if(s.roles.length===1)return assert.equal(target,null);
        assert.ok(s.roles[target.index] && target.index!==j && target.question.length>8,s.name+role[0]);
        if(s.id==='year') assert.equal(Math.abs(target.index-j),6);
        if(s.id==='fork' && j===1) assert.equal(target.index,3);
        if(s.id==='celtic' && j===4) assert.equal(target.index,5);
      });
    });
  });
});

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
