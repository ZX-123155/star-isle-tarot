'use strict';
const {chromium}=require('playwright-core');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

const out=path.resolve(__dirname,'../artifacts');
const entry=pathToFileURL(process.env.TAROT_ENTRY||path.resolve(__dirname,'../dist/小小塔罗.html')).href;
const labels=['每日一牌','时间之流','关系之镜','选择之径','内在罗盘','凯尔特十字','六芒星','马蹄铁','关系牌阵',
  '爱情关系','爱情金字塔','事业规划','决策牌阵','二择一','是非牌阵','四季牌阵','年度牌阵','七脉轮','七行星'];
const sizes=[1,3,4,5,4,10,7,7,6,7,4,7,5,5,3,4,12,7,7];

const tap=(p,s)=>p.locator(s).first().tap();
const act=(p,key)=>tap(p,'[data-do="'+key+'"]');
const shot=(p,key)=>p.screenshot({path:path.join(out,'flow-'+p.viewportSize().width+'-'+key+'.png'),animations:'disabled'});
const array=(p)=>p.locator('[data-slot]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
const waitForFaces=(p,n)=>p.waitForFunction(n=>document.querySelectorAll('[data-slot] [data-painted]').length===n,n);
const clearSheet=async p=>{
  assert.ok(await p.locator('#sheet[open]').evaluate(e=>e.scrollWidth<=e.clientWidth));
  await act(p,'close');
};
const selection=(p)=>p.locator('.scope strong').innerText();
async function catalogSelection(p,index){
  await act(p,'catalog');
  const list=p.locator('#sheet[open] [data-choose]');
  assert.equal(await list.count(),19);
  const option=p.locator('[data-choose="'+index+'"]');
  assert.ok((await option.innerText()).includes(labels[index]));
  await option.tap();
  assert.equal(await p.locator('#sheet[open]').count(),0);
  assert.ok((await p.locator('.selected h2').innerText()).includes(labels[index]));
}
async function filters(p){
  await act(p,'catalog');
  await shot(p,'catalog');
  const filtered=[];
  for(let g=1;g<=5;g++){
    await tap(p,'[data-filter="'+g+'"]');
    const seen=await p.locator('#sheet [data-choose]').evaluateAll(els=>els.map(el=>Number(el.dataset.choose)));
    assert.ok(seen.length);
    filtered.push(...seen);
    assert.equal(await p.locator('.catalog-tabs [aria-pressed=true]').getAttribute('data-filter'),String(g));
  }
  assert.deepEqual(filtered.sort((a,b)=>a-b),labels.map((_,i)=>i));
  await clearSheet(p);
}
async function readSpread(p,index){
  const n=sizes[index];
  await catalogSelection(p,index);
  assert.equal(await p.locator('.gallery i').count(),n);
  await act(p,'guide');
  if(index===16) await p.locator('#month').selectOption('11');
  const roles=await p.locator('#sheet .guide-role b').allInnerTexts();
  assert.equal(roles.length,n);
  if(index===16) assert.deepEqual(roles.slice(0,3),['11月','12月','1月']);
  if([5,16].includes(index))await shot(p,'guide-'+index);
  await act(p,'guided');
  const manual=index===16 ? [20,36,53] : [26];
  const first=[];
  for (const [i,id] of manual.entries()){
    assert.ok((await p.locator('#prompt').innerText()).includes(roles[i]));
    const button=p.locator('[data-pick="'+id+'"]');
    await button.evaluate(el=>el.scrollIntoView({block:'center',inline:'center'}));
    await button.tap({position:{x:16,y:38}});
    if(n===1)break;
    assert.equal(await button.isDisabled(),true);
    const drawn=p.locator('#positions canvas').nth(i);
    first.push(await drawn.getAttribute('data-face'));
  }
  if(n>1) await act(p,'auto');
  await waitForFaces(p,n);
  const cards=await array(p);
  assert.equal(cards.length,n);
  const ids=await p.locator('[data-slot] canvas').evaluateAll(els=>els.map(el=>el.dataset.face));
  assert.equal(new Set(ids).size,n);
  assert.deepEqual(ids.slice(0,first.length),first);
  assert.equal(await p.locator('.layout .element').count(),n);
  assert.equal(await selection(p),roles[0]);
  assert.equal(await p.locator('#reading [data-topic][aria-pressed=true]').innerText(),
    [9,10].includes(index)?'爱情':index===11?'事业':'综合');
  if(index===14) assert.match(await p.locator('.answer strong').innerText(),/倾向[是否]|看条件/);
  if(index===5) assert.match(await p.locator('.across canvas').evaluate(el=>getComputedStyle(el).transform),/matrix\(0, -?1, -?1, 0,/);
  for (const [pos,name] of roles.entries()){
    const btn=p.locator('[data-slot="'+pos+'"]');
    await btn.tap();
    assert.equal(await selection(p),name);
    assert.equal(await p.locator('#reading .detail').getAttribute('data-card'),ids[pos]);
    assert.equal(await btn.getAttribute('aria-pressed'),'true');
    assert.doesNotMatch(await p.locator('#reading').innerText(),/undefined|@|NaN|\[object/);
  }
  if(n<2) {
    assert.equal(await p.locator('[data-do=switchView]').count(),0);
  } else {
    await act(p,'switchView');
    assert.equal(await p.locator('.as-list .legend:visible').count(),n);
    await tap(p,'[data-slot="0"]');
    assert.equal(await selection(p),roles[0]);
    await act(p,'backToLayout');
    await act(p,'switchView');
    assert.equal(await p.locator('.as-list').count(),0);
  }
  await tap(p,'#reading [data-topic="3"]');
  await act(p,'guide');
  assert.equal(await p.locator('#sheet [data-jump]').count(),n);
  await tap(p,'[data-jump="'+(n-1)+'"]');
  assert.equal(await selection(p),roles[n-1]);
  await act(p,'elements');
  assert.equal(await p.locator('.element-row [data-jump]').count(),n);
  assert.equal(await p.locator('.comparison [data-versus]').count(),n-1);
  if (n>5) {
    await act(p,'toPair');
    assert.ok((await p.locator('.pair-guide').innerText()).length>8);
  }
  if(index===16) assert.equal(await p.locator('[data-versus][aria-pressed=true]').getAttribute('data-versus'),'5');
  if(n>1){
    await tap(p,'[data-versus="0"]');
    const pair=await p.locator('.compared-card').allInnerTexts();
    assert.ok(pair[0].includes(roles[n-1]) && pair[1].includes(roles[0]));
    if(index===16) await shot(p,'pair');
  }
  await clearSheet(p);
  assert.deepEqual(await array(p),cards);
  assert.equal(await p.locator('#reading [aria-pressed=true]').innerText(),'学业');
  await act(p,'home');
  return cards;
}
async function variants(p){
  await catalogSelection(p,1);
  for(const [i,first] of ['过去','身','自己','情境'].entries()){
    await act(p,'guide');
    await tap(p,'[data-option="'+i+'"]');
    assert.equal(await p.locator('.guide-role b').first().innerText(),first);
    await act(p,'guided');
    await act(p,'auto');
    assert.equal(await selection(p),first);
    await act(p,'home');
  }
  await catalogSelection(p,14);
  await act(p,'guide');
  await tap(p,'[data-option="1"]');
  await act(p,'guided');
  await act(p,'auto');
  await waitForFaces(p,1);
  assert.equal((await array(p)).length,1);
  assert.equal(await p.locator('.answer strong').count(),1);
  await act(p,'home');
}
async function revisit(p,previous){
  await catalogSelection(p,16);
  await act(p,'guide');
  await p.locator('#month').selectOption('13');
  assert.equal(await p.locator('.guide-role b').first().innerText(),'1月');
  await clearSheet(p);
  await act(p,'history');
  await p.locator('[data-record]').filter({hasText:'年度牌阵'}).first().tap();
  await waitForFaces(p,12);
  assert.deepEqual(await array(p),previous);
  assert.equal(await selection(p),'11月');
  assert.equal(await p.locator('#reading [aria-pressed=true]').innerText(),'学业');
  await act(p,'home');
}

async function exercise(browser,width,height){
  const errors=[];
  const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true});
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!/^(data|file|blob):/.test(r.url()))errors.push(r.url())});
  try{
    await p.goto(entry);
    await p.evaluate(()=>document.fonts.ready);
    await filters(p);
    let annual;
    for(const index of (width===390?labels.map((_,i)=>i):[5,16,17])){
      const cards=await readSpread(p,index);
      if(index===16) annual=cards;
      console.log(width,labels[index],cards.length);
    }
    await revisit(p,annual);
    await variants(p);
    assert.deepEqual(errors,[]);
    if(width===390){
      await act(p,'history');
      assert.equal(await p.locator('[data-record]').count(),20);
    }
  }catch(e){
    await shot(p,'error').catch(()=>{});
    console.error(width,errors);
    throw e;
  } finally {await p.close()}
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try{
    for(const [w,h] of [[390,844],[320,568]]) await exercise(browser,w,h);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
