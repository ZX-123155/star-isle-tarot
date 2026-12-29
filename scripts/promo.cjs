'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const dist = path.resolve(__dirname,'../dist');

function savePng(name,bytes,w,h,limit) {
  assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),w);
  assert.equal(bytes.readUInt32BE(20),h);
  assert.ok(bytes.length<=limit*1024*1024);
  fs.writeFileSync(path.join(dist,name+'.png'),bytes);
  console.log(name,w,h,bytes.length);
}

// ICO 支持将不同缩放比例下的 PNG 作为独立图层，保留小尺寸清晰度。
function windowsIcon(frames) {
  const index = Buffer.alloc(6+16*frames.length);
  index.writeUInt16LE(1,2);
  index.writeUInt16LE(frames.length,4);
  let offset = index.length;
  frames.forEach(([size,png],i)=>{
    const base = 6 + i*16;
    index[base]=index[base+1]=size%256;
    index.writeUInt16LE(1,base+4);
    index.writeUInt16LE(32,base+6);
    index.writeUInt32LE(png.length,base+8);
    index.writeUInt32LE(offset,base+12);
    offset+=png.length;
  });
  fs.writeFileSync(path.join(dist,'little-tarot.ico'),Buffer.concat([index,...frames.map(f=>f[1])]));
}

async function renderPromotion(page) {
  await page.goto(pathToFileURL(path.join(dist,'小小塔罗.html')).href);
  await page.evaluate(async ()=>{
    const gallery = document.querySelector('.gallery');
    const sides = gallery.querySelectorAll('i');
    for (const [where,index] of [[0,0],[2,9]]) {
      sides[where].innerHTML = face({index,reversed:false});
      const canvas = sides[where].querySelector('canvas');
      canvas.getContext('2d').drawImage(await loadFace(index),0,0);
    }
    const header = document.querySelector('header');
    const controls = document.querySelector('.controls');
    header.remove();
    controls.innerHTML=`<div class="sending">${SPREADS.length} 种牌阵　·　四元素分析</div><div class="subtitle">78 张像素塔罗牌　正逆位解读</div>`;
    await document.fonts.ready;
  });
  await page.addStyleTag({content:`
    *{animation:none!important;transition:none!important}
    .sky{background-size:100% 100%;background-position:center}
    .sky:after{background:linear-gradient(0deg,#160b20a9,transparent 65%)}
    #app.home{display:flex;align-items:center;justify-content:space-evenly;height:600px;padding:25px 0}
    .home .brand h1{font-size:74px}
    .brand .divider{font-size:13px;letter-spacing:6px;margin-top:9px}
    .home .hero{width:414px;max-height:none}
    .gallery.time i:first-child{left:12%;transform:translate(-50%,-50%) rotate(-15deg)}
    .gallery.time i:last-child{left:88%;transform:translate(-50%,-50%) rotate(15deg)}
    .gallery canvas{width:100%;height:100%;border:1.5px solid #edba6d}
    .home .controls{width:100%;padding:0}
    .sending{font:400 30px var(--brush);color:#ffdc9f;letter-spacing:2px}
    .subtitle{font-size:15px;letter-spacing:2px;margin-top:10px;color:#f2d9df}
  `});
  await page.evaluate(()=>document.fonts.ready);
  savePng('cover',await page.screenshot(),900,1200,10);
  // 图标直接渲染应用内的猫与月亮徽章。
  await page.evaluate(()=>{
    const mark=document.querySelector('.gallery b');
    mark.style.backgroundImage=getComputedStyle(mark).backgroundImage;
    mark.className='seal';
    document.body.replaceChildren(mark);
  });
  await page.addStyleTag({content:`
    body{min-width:0;display:grid;place-items:center;background:#160d22;width:100vw;height:100vh}
    .seal{display:block;width:100vw;height:100vh;background-position:center 36%;background-size:102% auto;
      box-shadow:inset 0 0 8vw #16082380;position:relative}
  `});
  const back=await page.evaluate(()=>getComputedStyle(document.querySelector('.seal')).backgroundImage);
  assert.ok(back.startsWith('url('));
}

async function main(){
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:450,height:600},deviceScaleFactor:2,offline:true});
    await renderPromotion(page);
    await page.setViewportSize({width:256,height:256});
    savePng('icon',await page.screenshot(),512,512,5);
    const frames=[];
    for(const size of [256,128,64,48,32,16]){
      await page.setViewportSize({width:size/2,height:size/2});
      frames.push([size,await page.screenshot()]);
    }
    windowsIcon(frames);
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
