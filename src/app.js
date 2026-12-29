'use strict';

const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const recent = [];
let selected = 1;
let current;
let noticeTimer;

function notify(message) {
  const bar = document.getElementById('notice');
  bar.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { bar.textContent = ''; }, 3500);
}

function render(page, body) {
  const firstPaint = !app.firstElementChild;
  app.className = page;
  app.innerHTML = body;
  app.scrollTop = 0;
  window.scrollTo(0, 0);
  paintFaces(app);
  if (!firstPaint) app.querySelector('h1').focus({preventScroll:true});
}

function secondaryNav(title) {
  return `<header>
    <button data-do="home">${icon('left')}牌阵</button>
    <h1 tabindex="-1">${title}</h1>
    <button data-do="book">${icon('book')}牌典</button>
  </header>`;
}

function button(action, text) {
  return `<button class="primary" data-do="${action}">${icon('star')}${text}${icon('star')}</button>`;
}

function home() {
  render('home', `
    <header>
      <button data-do="book">${icon('book')}牌典</button>
      <button data-do="history">${icon('clock')}记录</button>
    </header>
    <section class="brand">
      <h1 tabindex="-1">小小塔罗</h1>
      <div class="divider" aria-hidden="true">${icon('star')} LITTLE TAROT ${icon('star')}</div>
    </section>
    <button class="hero" data-do="deal" aria-label="进入抽牌">
      ${halo()}<span class="gallery"></span>
    </button>
    <section class="controls">
      <div class="divider pick-title">选择牌阵</div>
      <nav aria-label="选择牌阵">
        ${SPREADS.map((s,i) => `<button data-spread="${i}" aria-label="${s.name}，${s.roles.length}张">
          ${diagram(s)}<span>${s.short}</span></button>`).join('')}
      </nav>
      <div class="selected" aria-live="polite"></div>
      ${button('start','开始抽牌')}
      <button class="note" data-do="about">${icon('info')}仅供娱乐与自我探索</button>
    </section>`);
  choose(selected);
}

function choose(i) {
  selected = i;
  const s = SPREADS[i];
  const images = app.querySelector('.gallery');
  images.className = 'gallery ' + s.id;
  images.innerHTML = s.points.map(([x,y,a],j) =>
    `<i style="--x:${x}%;--y:${y}%;--angle:${a}deg;--j:${j}"><b></b></i>`).join('');
  app.querySelectorAll('[data-spread]').forEach((b,j) => b.setAttribute('aria-pressed',j===i));
  app.querySelector('.selected').innerHTML = `
    <h2>${icon('star')}${s.name}<span>${s.roles.length} 张</span>${icon('star')}</h2>
    <p>${s.roles.map(r=>r[0]).join('<em>·</em>')}</p>`;
}

function start() {
  let cards;
  try {
    cards = shuffleDeck();
  } catch (err) {
    notify(err.message);
    return;
  }
  current = {spread:selected, cards:[], deck:cards};
  const s = SPREADS[selected];
  render('draw', `${secondaryNav(s.name)}
    <div class="intro">${s.hint}</div>
    <div id="positions"></div>
    <section class="drawing">
      <div id="prompt" aria-live="polite"></div>
      <div class="strip" aria-label="待选的牌">${cards.map((c,i) =>
        `<button class="pick" data-pick="${i}" aria-label="第 ${i+1} 张牌"></button>`).join('')}</div>
      <p class="slide-hint">${icon('left')}左右滑动，点选喜欢的牌${icon('right')}</p>
      ${button('auto', '一次抽完')}
    </section>`);
  const strip = app.querySelector('.strip');
  strip.scrollLeft = (strip.scrollWidth - strip.clientWidth) / 2;
  showProgress();
}

function layout(done) {
  const s = SPREADS[current.spread];
  const slots = s.points.map(([x,y],i) => {
    const item = current.cards[i];
    const role = s.roles[i][0];
    const data = item && readPosition(s, i, item);
    const art = item ? face(item) : `<span class="outline">${i+1}</span>`;
    const caption = `<span class="role">${role}${item ? elementTag(elementOf(item.index)) : ''}</span>`;
    const style = `style="--x:${x}%;--y:${y}%"`;
    if (!done) return `<div class="slot ${i===current.cards.length?'next':''}" ${style}>${art}${caption}</div>`;
    return `<button class="slot" ${style} data-slot="${i}" aria-pressed="false">
      ${art}${caption}<span class="legend">${data.name} · ${data.orientation}</span>
    </button>`;
  });
  return `<div class="layout ${s.id}">${slots.join('')}</div>`;
}

function showProgress() {
  const s = SPREADS[current.spread];
  const n = current.cards.length;
  const [role,scope] = s.roles[n];
  const positions = document.getElementById('positions');
  positions.innerHTML = layout(false);
  paintFaces(positions);
  document.getElementById('prompt').innerHTML =
    `<h2>为「${role}」抽一张牌 <small>${n+1} / ${s.roles.length}</small></h2><p>${scope}</p>`;
}

function pick(target) {
  const count = SPREADS[current.spread].roles.length;
  if (target) {
    const index = Number(target.dataset.pick);
    if (!current.deck[index]) return;
    current.cards.push(current.deck[index]);
    current.deck[index] = null;
    target.disabled = true;
    target.classList.add('picked');
  } else {
    // 固定取剩余洗好牌序的前几张。保留已手选的牌和位置。
    current.cards.push(...current.deck.filter(Boolean).slice(0, count - current.cards.length));
  }
  if (current.cards.length < count) return showProgress();
  const result = {spread:current.spread, cards:current.cards, time:new Date()};
  recent.unshift(result);
  if (recent.length > 20) recent.pop();
  showResult(result);
}

function showResult(result) {
  current = result;
  selected = current.spread;
  const s = SPREADS[selected];
  render('result', `${secondaryNav(s.name)}
    <p class="intro">${current.cards.length>1?'点选牌面，查看对应牌位的解读':'这一张，留给今天的自己'}</p>
    ${layout(true)}
    ${elementBar(current.cards)}
    <article id="reading" aria-live="polite"></article>
    <div class="actions"><button data-do="home">换个牌阵</button>
      <button data-do="start">${icon('again')}再抽一次</button></div>
    <button class="note" data-do="about">${icon('info')}仅供娱乐与自我探索</button>`);
  selectSlot(0);
}

function selectSlot(index) {
  const s = SPREADS[current.spread];
  const count = current.cards.length;
  app.querySelectorAll('[data-slot]').forEach((b,i) => b.setAttribute('aria-pressed',i===index));
  const item = current.cards[index];
  const d = readPosition(s,index,item);
  const link = (i,dir) => count === 1 ? '' :
    `<button data-step="${(i+count)%count}" aria-label="${dir==='left'?'上一张':'下一张'}">${icon(dir)}</button>`;
  const reading = document.getElementById('reading');
  reading.innerHTML = `<div class="scope">${link(index-1,'left')}
      <strong>${d.role}</strong><span>${d.scope}</span>${link(index+1,'right')}</div>
    <div class="paper">
      <button class="detail" data-card="${item.index}" data-side="${item.reversed?'down':'up'}" aria-label="放大${d.name}，查看正逆位">
        <strong>${d.name}</strong><span>${d.orientation}</span><small>${d.keys}</small>${icon('expand')}</button>
      <div class="topic-panel" data-index="${item.index}" data-direction="${item.reversed?'down':'up'}">
        ${topicPanel(item.index,item.reversed?'down':'up')}</div>
      <h3>${icon('moon')}在「${d.role}」这个位置</h3><p>${d.question}</p>
      <h3>${icon('star')}可以试试</h3><p>${d.action}</p>
    </div>`;
}

function openSheet(title, inner, type) {
  sheet.className = type || '';
  sheet.innerHTML = `<div class="sheet-title"><h2 id="sheet-heading">${title}</h2>
    <button data-do="close" aria-label="关闭">${icon('close')}</button></div>${inner}`;
  if (!sheet.open) {
    if (typeof sheet.showModal === 'function') sheet.showModal();
    else sheet.setAttribute('open','');
  }
  sheet.scrollTop = 0;
  sheet.querySelector('[data-do="close"]').focus({preventScroll:true});
  paintFaces(sheet);
}

function about() {
  openSheet('关于小小塔罗', `<div class="help">
    <h3>怎么抽牌</h3><p>选择牌阵，想好一个具体问题。开始后，左右滑动牌堆，按提示点牌。也可以一次抽完。点选结果中的牌面切换解读，点牌名放大查看正逆位。用「四元素」查看分布和两张牌的关系。切换爱情、事业等主题时，牌阵保持不变。</p>
    <h3>如何查看元素</h3><p>点「牌典」里的火、水、风、土，就能同时查看该元素的大牌和小牌。在抽牌结果中先选一张牌，点「四元素」，再选另一张牌进行对照。宫廷牌随花色，逆位保留原元素。</p>
    <h3>如何洗牌</h3><p>每次开始都用系统随机源，给 78 张牌各打四次随机分，按平均分排序。同分就重新洗牌。每张牌的正逆位独立随机决定，同一局内不会重复抽到同一张牌。</p>
    <h3>牌面与牌义</h3><p>牌面采用 Pamela Colman Smith 绘制的 1909 年韦特牌，图片来自 Taro’s Tarot。牌义参考「塔罗中国」公开资料，结合牌位编写了提问与建议。小牌逆位、情境解读和建议为原创延伸。</p>
    <p>仅供娱乐和自我梳理。牌面不预言结果，也无法替别人表达真实想法。只在本次打开期间保留最近 20 次抽牌记录。</p>
    </div>`);
}

function historyPanel() {
  const time = d => [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
  const rows = recent.map((r,i) => `<button class="record" data-record="${i}">
    ${face(r.cards[0])}<span><b>${SPREADS[r.spread].name}</b><small>${time(r.time)}</small>
    <span>${r.cards.map(c=>CARDS[c.index].name).join(' · ')}</span></span>${icon('right')}</button>`);
  openSheet('抽牌记录', `<p class="muted">只保留本次打开期间最近 20 次记录</p>
    ${rows.join('') || '<p class="empty">还没有抽牌记录。<br>选一个牌阵，抽出第一张牌吧。</p>'}`);
}

let bookTab = 0;
let bookElement = null;
let bookScroll = 0;
function book(restore) {
  const groups = ['大牌','权杖','圣杯','宝剑','星币'];
  const el = ELEMENTS[bookElement];
  const indices = CARDS.map((_,i)=>i).filter(i=>{
    if (el) return elementOf(i)===bookElement;
    return bookTab===0 ? i<22 : i>=22 && elementOf(i)===bookTab-1;
  });
  openSheet('塔罗牌典', `<nav aria-label="花色">${groups.map((g,i)=>
    `<button data-group="${i}" aria-pressed="${!el && i===bookTab}">${g}</button>`).join('')}</nav>
    <nav class="by-element" aria-label="按元素查牌"><span>按元素</span>${ELEMENTS.map((e,i)=>
      `<button data-element="${i}" aria-pressed="${i===bookElement}">${elementTag(i)}</button>`).join('')}</nav>
    ${el ? `<p class="match-note">${el.sense}　·　${el.major.length} 张大牌与 14 张${el.suit}牌</p>` : ''}
    <div class="library">${indices.map(index=>
      `<button data-card="${index}">${face({index})}<span>${CARDS[index].name}${elementTag(elementOf(index))}</span></button>`).join('')}</div>`,'book');
  if (restore) sheet.scrollTop = bookScroll;
}

function inspect(index, side) {
  bookTheme = side ? readingTheme : 0;
  const fromBook = sheet.open && sheet.classList.contains('book');
  if (fromBook) bookScroll = sheet.scrollTop;
  const c = CARDS[index];
  openSheet(c.name, `<div class="card-info">
      ${fromBook?'<button class="return" data-do="return">‹ 返回牌典</button>':''}
      ${face({index,reversed:side==='down'})}
      <div class="hint-block">${elementTag(elementOf(index))} ${TOPICS[index].scene}</div>
      <div class="topic-panel" data-index="${index}" data-direction="${side||'up'}">${bookTopics(index,side)}</div></div>`,'inspect');
}

function closeSheet() {
  if (typeof sheet.close === 'function') sheet.close();
  else sheet.removeAttribute('open');
}

const commands = {
  start, deal:start, home, elements:()=>openElements(), book:()=>book(false), about, history:historyPanel,
  auto:()=>pick(null), close:closeSheet, return:()=>book(true)
};
document.addEventListener('click', e => {
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) closeSheet();
  }
  const b = e.target.closest('button');
  if (!b || !b.isConnected || b.disabled) return;
  const d = b.dataset;
  if (d.do) commands[d.do]();
  else if ('spread' in d) choose(Number(d.spread));
  else if ('pick' in d) pick(b);
  else if ('slot' in d) selectSlot(Number(d.slot));
  else if ('topic' in d) changeTopic(b);
  else if ('jump' in d) { closeSheet(); selectSlot(Number(d.jump)); }
  else if ('versus' in d) {
    const base = Number(app.querySelector('[data-slot][aria-pressed=true]').dataset.slot);
    const box = document.getElementById('pairing');
    box.innerHTML = comparison(current.cards,SPREADS[current.spread],base,Number(d.versus));
    box.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  else if ('step' in d) selectSlot(Number(d.step));
  else if ('group' in d) { bookTab = Number(d.group); bookElement = null; book(false); }
  else if ('element' in d) { bookElement = Number(d.element); book(false); }
  else if ('card' in d) inspect(Number(d.card), d.side);
  else if ('record' in d) { closeSheet(); showResult(recent[Number(d.record)]); }
});

// 全屏小工具的状态栏、胶囊菜单由宿主绘制，普通浏览器沿用 CSS 安全区。
async function measureWindow() {
  const api = window.xhs && window.xhs.miniTool;
  if (!api) return;
  const root = document.documentElement;
  root.classList.add('host');
  try {
    const info = await api.getWindowInfo();
    const menu = info.menuButtons || {};
    const boxes = menu.capsule ? [menu.capsule] : [menu.me,menu.share,menu.back];
    const area = info.safeArea || {};
    const top = Math.max(area.top||0,...boxes.filter(b=>b && b.width>0).map(b=>b.bottom||0));
    if (top>0 && top<innerHeight/2) root.style.setProperty('--host-top', top+'px');
    if (area.bottom>0) root.style.setProperty('--host-bottom', Math.max(0,innerHeight-area.bottom)+'px');
  } catch (err) { /* 旧版宿主使用注入的 CSS 安全区和菜单预留高度。 */ }
}
measureWindow();
window.addEventListener('resize',measureWindow);
home();
