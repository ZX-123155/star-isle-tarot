'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {zipSync,unzipSync} = require('fflate');
const {chromium} = require('playwright-core');

const root = path.resolve(__dirname,'..');
const read = (...p) => fs.readFileSync(path.join(root,...p));
const source = name => read('src',name).toString().replace(/\r\n/g,'\n');
const dist = path.join(root,'dist');
const files = {};
const scripts = ['cards.js','shuffle.js','spreads.js','art.js','elements.js','topics.js','catalog.js','app.js'];
const data = (name,mime) => 'data:'+mime+';base64,'+files[name].toString('base64');

function includeFonts() {
  // 上游按 Unicode 分片。只带封面、牌阵名和弹窗标题用到的原始分片。
  const directory = 'node_modules/@fontsource/ma-shan-zheng';
  const names = require('node:vm').runInNewContext(source('spreads.js')+';SPREADS.map(s=>s.name).join("")');
  const glyphs = [...'小小塔罗关于抽牌记录塔罗牌典全部牌阵十九种四元素分析'+names];
  const rules = read(directory,'400.css').toString().match(/@font-face\s*\{[^}]+\}/g);
  const chosen = [];
  for (const rule of rules) {
    const ranges = [...rule.matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/gi)];
    if (!glyphs.some(c=>ranges.some(([,a,b])=>c.codePointAt(0)>=parseInt(a,16) && c.codePointAt(0)<=parseInt(b||a,16)))) continue;
    const full = rule.match(/url\(\.\/files\/([^)]+)\)/)[1];
    const id = 'brush-'+chosen.length+'.woff2';
    files[id] = read(directory,'files',full);
    chosen.push(rule.replace('files/'+full,id));
  }
  assert(chosen.length>0);
  files['licenses.json'] = Buffer.from(JSON.stringify({font:read(directory,'LICENSE').toString(),
    cards:'1909 Rider-Waite-Smith, Pamela Colman Smith. Scans by Holly Voley via tarostarot.com/tarot-card-data. Public domain.'}));
  return chosen.join('\n');
}

async function artwork() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try {
    const page = await browser.newPage();
    for (const name of ['sky','back']) {
      const webp = await page.evaluate(async source=>{
        const image = new Image();
        image.src = 'data:image/png;base64,'+source;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext('2d').drawImage(image,0,0);
        return canvas.toDataURL('image/webp',.91);
      },read('assets',name+'.png').toString('base64'));
      assert(webp.startsWith('data:image/webp;base64,'));
      files[name+'.webp'] = Buffer.from(webp.split(',')[1],'base64');
    }
  } finally { await browser.close(); }
}

function packageTopics() {
  const sets = ['major','wands','cups','swords','pentacles'].map(name=>source('topics/'+name+'.txt').trim());
  const entries = sets.join('\n\n').split(/\n\s*\n/).map(block=>{
    const [header,...lines] = block.split('\n').map(line=>line.trim());
    const [name,scene] = header.split('|');
    assert(scene && lines.length===12 && lines.every(s=>s.length>=25),name);
    return {name,scene,up:lines.slice(0,6),down:lines.slice(6)};
  });
  const deck = require('node:vm').runInNewContext(source('cards.js')+';CARDS');
  assert.equal(entries.length,78);
  entries.forEach((entry,i)=>assert.equal(entry.name,deck[i].name));
  return 'const TOPICS = '+JSON.stringify(entries)+';\n';
}

function assemble() {
  const topics = packageTopics();
  const cards = Array.from({length:78},(_,i) => {
    const name = String(i).padStart(2,'0')+'.webp';
    files[name] = read('assets/rws',name);
    return name;
  });
  const sources = inline => 'const FACE_PATHS = '+JSON.stringify(cards.map(name=>
    inline ? data(name,'image/webp') : './'+name))+';\n';
  for (const id of scripts) {
    const js = source(id);
    assert.doesNotMatch(js,/\b(fetch|XMLHttpRequest|WebSocket|eval|localStorage|sessionStorage|ai_chat|rewardAuthor|submitScore|getRankList|getMyRank)\b|new Function/);
    files[id] = Buffer.from((id==='art.js'?sources(false):id==='topics.js'?topics:'')+js);
  }
  const css = [includeFonts(),source('style.css'),source('catalog.css')].join('\n').replace(/\.png/g,'.webp');
  const html = source('index.html');
  files['style.css'] = Buffer.from(css);
  files['index.html'] = Buffer.from(html);
  const offline = css.replace(/url\(['"]?\.\/([\w.-]+)['"]?\)/g,(_,name)=>
    'url("'+data(name,name.endsWith('woff2')?'font/woff2':'image/webp')+'")');
  const license = files['licenses.json'].toString().replace(/<\//g,'<\\/');
  const single = html.replace('<link rel="stylesheet" href="./style.css">',()=>
    '<style>'+offline+'</style>\n<script type="application/json" id="credits">'+license+'</script>')
    .replace(/<script defer src="\.\/([\w.-]+)"><\/script>/g,'')
    .replace('</body>',()=>'<script>\n'+sources(true)+topics+scripts.map(source).join('\n;\n')+'\n</script>\n</body>');
  fs.writeFileSync(path.join(dist,'小小塔罗.html'),single);
}

function pack() {
  const entries = {};
  for (const name of Object.keys(files).sort()) {
    assert.match(name,/^[a-z\d-]+\.(js|css|webp|html|woff2|json)$/);
    entries[name] = [files[name],{mtime:new Date(2025,0,1),level:/webp|woff2/.test(name)?0:9}];
  }
  const zip = zipSync(entries);
  const unpacked = unzipSync(zip);
  const total = Object.values(files).reduce((sum,raw)=>sum+raw.length,0);
  assert(zip.length<=10485760 && total<=31457280);
  assert.deepEqual(Object.keys(unpacked).sort(),Object.keys(files).sort());
  for (const name of Object.keys(files)) assert(files[name].equals(unpacked[name]));
  fs.writeFileSync(path.join(dist,'little-tarot.zip'),zip);
  console.log(Object.keys(files).length+' files, '+zip.length+' bytes, uncompressed '+total);
  console.log('SHA256',createHash('sha256').update(zip).digest('hex'));
}

(async function build() {
  fs.mkdirSync(dist,{recursive:true});
  await artwork();
  assemble();
  pack();
})().catch(error=>{console.error(error);process.exitCode=1;});
