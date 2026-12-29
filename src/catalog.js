'use strict';

// 所有设置只影响下一次抽牌。已完成的结果另存一份当时的牌位和主题。
const spreadOptions = new Map();
const featured = ['celtic','love','career','year','star','horse','relationship','pyramid','fork','decision',
  'yesno','seasons','planets','chakra','one','time','bond','choice','inner'];

function chosenSpread(index = selected) {
  return configureSpread(index,spreadOptions.get(index));
}

function catalog(group=0) {
  const filters = CATALOG_GROUPS.map((label,i)=>
    `<button data-filter="${i}" aria-pressed="${group===i}">${label}</button>`).join('');
  const options = featured.map(id=>SPREADS.findIndex(s=>s.id===id))
    .filter(index=>!group || SPREADS[index].group===CATALOG_GROUPS[group]);
  const rows = options.map(index=>{
    const s=chosenSpread(index);
    const pressed=index===selected;
    const count= s.id==='yesno' ? '1 / 3' : s.roles.length;
    const alias=s.id==='time' ? ' · 三张牌' : '';
    const caption=s.id==='year' ? '年度运势 · 自选起始月份' : s.hint;
    return `<button data-choose="${index}" class="catalog-item" aria-pressed="${pressed}">
      <span class="motif">${diagram(s)}</span>
      <span class="catalog-text"><strong>${s.name}${alias}</strong><small>${caption}</small></span>
      <span class="count">${count} 张</span>${icon(pressed?'check':'right')}</button>`;
  }).join('');
  openSheet('全部牌阵',`<div class="catalog-tabs" role="group" aria-label="按用途筛选">${filters}</div>
    <div class="catalog-options">${rows}</div>`,'catalog');
  sheet.querySelector('#sheet-heading').insertAdjacentHTML('beforeend',`<small>${options.length} 种</small>`);
}

function choose(index) {
  selected=index;
  const s=chosenSpread();
  const preview=app.querySelector('.gallery');
  const type=s.roles.length===1?'one':s.id==='yesno'?'time':s.id;
  preview.className='gallery '+type+(s.rows?' arranged':'');
  preview.style.setProperty('--rows',s.rows||1);
  const shown=s.points.map(([x,y,a=0],j)=>{
    // 预览保留交叉的原形。进入抽牌和解读页时，两张中心牌错开，便于分别点选。
    if(s.cross && j<2) y=49;
    return `<i style="--x:${x}%;--y:${y}%;--angle:${a}deg;--j:${j}"><b></b></i>`;
  });
  preview.innerHTML=positionLines(s)+shown.join('');
  app.querySelectorAll('[data-spread]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.spread)===index));
  app.querySelector('[data-do=catalog]').classList.toggle('chosen',index>=5);
  const brief=s.id==='year' ? s.label+' · 连续十二个月' :
    s.roles.length>5 ? s.hint : s.roles.map(r=>r[0]).join('<em>·</em>');
  const option=s.id==='year' ? '选月份' : READINGS[s.id] ? '换读法' : '看牌位';
  app.querySelector('.selected').innerHTML=`
    <h2><button class="view-guide" data-do="guide" aria-label="${s.name}，${s.roles.length} 张，${option}">
      ${s.name}<span>${s.roles.length} 张</span><small>${option}${icon('right')}</small></button></h2>
    <p class="${s.roles.length>=5?'long-summary':''}">${brief}</p>`;
}

function spreadControls(s) {
  if (s.id==='year') {
    const y=new Date().getFullYear();
    const months=Array.from({length:24},(_,i)=>{
      const name=(y+Math.floor(i/12))+' 年 '+(i%12+1)+' 月';
      return `<option value="${i+1}"${s.option===i+1?' selected':''}>${name}</option>`;
    }).join('');
    return `<label class="month-start">起始月份<select id="month" aria-label="起始月份">${months}</select></label>`;
  }
  if (!READINGS[s.id]) return '';
  const choices=READINGS[s.id].map((mode,i)=>
    `<button data-option="${i}" aria-pressed="${s.option===i}">${mode.label}</button>`);
  return `<div class="mode-options" role="group" aria-label="选择读法">${choices.join('')}</div>`;
}

function spreadGuide() {
  const before=app.classList.contains('home');
  const s=before ? chosenSpread() : current.layout;
  const rows=s.roles.map(([role,scope],i)=>{
    const inner=`<span>${i+1}</span><b>${role}</b><small>${scope}</small>`;
    if (before) return `<div class="guide-role">${inner}</div>`;
    return `<button class="guide-role" data-jump="${i}">${inner}${icon('right')}</button>`;
  }).join('');
  const form=before ? spreadControls(s) : '';
  openSheet(s.name,`${form}
    <div class="guide-sample">${diagram(s)}<div><b>${s.roles.length} 张 · ${s.label || s.group}</b><p>${s.sample}</p></div></div>
    <section class="how"><h3>${icon('moon')}怎么读</h3><p>${s.guide}</p></section>
    <h3>${icon('star')}${before?'抽牌顺序':'点选牌位查看解读'}</h3><div class="guide-roles">${rows}</div>
    ${before?`<div class="guide-footer">${button('guided','开始抽牌')}</div>`:''}`,'spread-guide');
}

function setSpreadOption(value) {
  spreadOptions.set(selected,value);
  choose(selected);
  spreadGuide();
}

function resultTools(s) {
  const subtitle=s.id==='year'||(READINGS[s.id] && s.option) ? s.label :
    s.roles.length===1?'今日提示':s.roles.length+' 张';
  return `<div class="result-tools" id="tools">
    <button data-do="guide">${icon('info')}牌阵读法</button>
    <span>${subtitle}</span>
    ${s.roles.length>1?`<button data-do="switchView" aria-pressed="false">${icon('list')}列表</button>`:''}
    </div>`;
}

function switchView() {
  const list=app.querySelector('.layout').classList.toggle('as-list');
  const b=app.querySelector('[data-do=switchView]');
  b.innerHTML=list ? icon('grid')+'阵形' : icon('list')+'列表';
  b.setAttribute('aria-pressed',list);
  b.setAttribute('aria-label',list?'切换为阵形':'切换为列表');
}

function revealReading() {
  const reading=document.getElementById('reading');
  const top=reading.getBoundingClientRect().top;
  const limit=document.documentElement.classList.contains('host') ?
    parseFloat(getComputedStyle(app).paddingTop) : 0;
  if(top>innerHeight*.64 || top<limit-6) reading.scrollIntoView({block:'start'});
}

