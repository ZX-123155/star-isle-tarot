'use strict';
// 对所有牌阵检查可点击区域，单独的触控测试负责检查完整用户流程。
const {chromium}=require('playwright-core');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../artifacts');
const entry=pathToFileURL(path.resolve(__dirname,'../dist/小小塔罗.html')).href;

function measure() {
  const problems=[];
  const bounds=el=>el.getBoundingClientRect();
  const slots=Array.from(document.querySelectorAll('.slot'), bounds);
  const area=bounds(document.querySelector('.layout'));
  for (const [i,a] of slots.entries()){
    if (a.left<area.left-2 || a.right>area.right+2 || a.top<area.top-4 || a.bottom>area.bottom+4) {
      problems.push('边界 '+(i+1)+' '+[a.left-area.left,a.top-area.top,area.right-a.right,area.bottom-a.bottom].map(Math.round).join('/'));
    }
    for(let j=i+1;j<slots.length;j++){
      const b=slots[j], w=Math.min(a.right,b.right)-Math.max(a.left,b.left), h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if (w>1&&h>1) problems.push('交叠 '+(i+1)+'-'+(j+1)+' '+Math.round(w)+'×'+Math.round(h));
    }
  }
  if(document.documentElement.scrollWidth>innerWidth)problems.push('页面横向溢出');
  for(const el of document.querySelectorAll('.slot .role,.slot .legend,.slot .card-face,.slot .outline')){
    const r=bounds(el),b=bounds(el.closest('.slot'));
    if (r.width && (r.x<b.x-3 || r.right>b.right+3)) problems.push(el.className+' 超宽 '+el.textContent);
  }
  return problems;
}

async function check(page,width,height) {
  await page.setViewportSize({width,height});
  await page.goto(entry);
  await page.evaluate(()=>document.fonts.ready);
  const problems=[];
  const shot=label=>page.screenshot({path:path.join(out,'spread-'+width+'-'+label+'.png'),animations:'disabled'});
  const activate=selector=>page.locator(selector).first().evaluate(el=>el.click());
  await activate('[data-do=catalog]');
  const all=await page.locator('[data-choose]').evaluateAll(rows=>rows.map(row=>row.dataset.choose));
  assert.equal(all.length,19);
  await shot('catalog');
  for(const index of all){
    const name=await page.locator('[data-choose="'+index+'"] strong').textContent();
    const verify=async stage=>{
      for(const issue of await page.evaluate(measure)) problems.push([width,name,stage,issue].join(' '));
    };
    await activate('[data-choose="'+index+'"]');
    const capture=[320,390].includes(width) && [5,6,7,9,11,16,17,18].includes(Number(index));
    if(capture) await shot(index+'-home');
    await activate('[data-do=start]');
    await verify('抽牌');
    if(capture) await shot(index+'-draw');
    await activate('[data-do=auto]');
    await page.waitForFunction(()=>document.querySelectorAll('.slot canvas[data-painted]').length===document.querySelectorAll('.slot').length);
    await verify('解读');
    if (capture) await shot(index+'-result');
    if (index!=='0') {
      await activate('[data-do=switchView]');
      await verify('列表');
      if(capture && index==='5') await shot(index+'-list');
    }
    await activate('[data-do=home]');
    await activate('[data-do=catalog]');
  }
  return problems;
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const errors=[];
  try {
    const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    page.on('pageerror',err=>errors.push(err.message));
    for(const [width,height] of [[320,568],[390,844],[430,932],[768,1024],[1440,900],[844,390]]){
      const issues=await check(page,width,height);
      console.log(width+'×'+height+' 布局问题 '+issues.length,issues.slice(0,8));
      errors.push(...issues);
    }
    fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify(errors,null,2));
    assert.equal(errors.length,0,'详见 artifacts/geometry.json');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
