'use strict';

// 使用文档中列明的一套大牌对照。小牌与宫廷牌统一按花色计一次。
const ELEMENTS = [
  {name:'火',suit:'权杖',sense:'意愿与行动',prompt:'哪件事值得先动手试一次？',major:[4,8,10,14,16,19,20]},
  {name:'水',suit:'圣杯',sense:'感受与关系',prompt:'哪一种情绪希望被认真听见？',major:[2,7,12,13,18]},
  {name:'风',suit:'宝剑',sense:'思考与沟通',prompt:'还有哪件事需要说清或求证？',major:[0,1,6,11,17]},
  {name:'土',suit:'星币',sense:'资源与落实',prompt:'手上有哪些时间、工具和支持？',major:[3,5,9,15,21]}
];

function elementOf(index) {
  return index>=22 ? Math.floor((index-22)/14) : ELEMENTS.findIndex(el=>el.major.includes(index));
}

function elementTag(el) {
  const triangle = (el===0 || el===2) ? 'M8 2 15 14H1Z' : 'M8 14 15 2H1Z';
  const bar = el===2 ? 'M1 9h14' : el===3 ? 'M1 7h14' : '';
  return `<span class="element e${el}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="${triangle}${bar}"/></svg>${ELEMENTS[el].name}</span>`;
}

function countElements(cards) {
  return ELEMENTS.map((_,el)=>cards.reduce((positions,item,i)=>{
    if (elementOf(item.index)===el) positions.push(i);
    return positions;
  },[]));
}

function elementBar(cards) {
  return `<button class="element-bar" data-do="elements"><strong>四元素</strong>
    ${countElements(cards).map((positions,i)=>`<span>${elementTag(i)}${positions.length}</span>`).join('')}
    ${icon('right')}</button>`;
}

function pairedElements(first,second) {
  if (first===second) return ['同元素','两张牌都指向'+ELEMENTS[first].sense+'，可以对照两个位置上这个主题有什么变化。'];
  return {
    '01':['相对','一边想尽快推动，一边需要照顾感受。先听清彼此在意什么，再约定行动的节奏。'],
    '02':['相助','想法能给行动指路，尝试又能检验想法。挑一个最想验证的判断，做次小实验。'],
    '03':['并行','热情与实际条件各有分量。看看想做的事，需要多少时间和资源才能落地。'],
    '12':['并行','感受与推理提供两种视角。分开写下自己感觉到的和已经确认的，看看哪里有差别。'],
    '13':['相助','有形的支持能接住情绪。把一句关心换成一件对方或自己真正用得上的小事。'],
    '23':['相对','设想与手边条件可能不同步。选出一条关键假设，找一个看得见的事实核对。']
  }[[first,second].sort().join('')];
}

function distribution(cards) {
  const totals = countElements(cards).map(group=>group.length);
  const max = Math.max(...totals);
  const names = n => ELEMENTS.filter((_,i)=>totals[i]===n).map(t=>t.name).join('、');
  if (cards.length===1) return '本次只抽了一张牌，可以观察它的元素主题，单牌不足以判断整体是否失衡。';
  const lead = max===1 ? '出现的元素各占一张。' : names(max)+'元素较集中。';
  return lead+(names(0) ? names(0)+'未出现，可以把这些角度当作补充问题。' : '四种元素都有出现。');
}

function comparison(items, spread, base, other) {
  const item = items[base];
  if (items.length===1) return '';
  const el = elementOf(item.index);
  const [type,note] = pairedElements(el,elementOf(items[other].index));
  const description = i => `<div class="compared-card">
    ${elementTag(elementOf(items[i].index))}
    <span>${spread.roles[i][0]} · ${CARDS[items[i].index].name}</span>
    <small>${items[i].reversed?'逆位':'正位'}</small></div>`;
  return `<section class="comparison">
    <h3>选一个牌位，与「${spread.roles[base][0]}」对照</h3>
    <div class="compare-buttons">${items.map((c,i)=>i===base?'':`<button data-versus="${i}" aria-pressed="${i===other}">${spread.roles[i][0]}</button>`).join('')}</div>
    <div class="relation" aria-live="polite">${description(base)}${description(other)}
    <p><b>${type}</b>${note}</p></div></section>`;
}

function openElements(other) {
  const items = current.cards;
  const s = SPREADS[current.spread];
  const base = Number(app.querySelector('[data-slot][aria-pressed=true]').dataset.slot);
  const rows = countElements(items).map((positions,i) => {
    const e = ELEMENTS[i];
    const list = positions.map(j => `<button data-jump="${j}">${s.roles[j][0]} · ${CARDS[items[j].index].name}${items[j].reversed?'逆位':'正位'} ${icon('right')}</button>`).join('');
    return `<div class="element-row"><h3>${elementTag(i)} ${positions.length} 张<span>${e.sense}</span></h3>
      ${list||'<p>'+e.prompt+'</p>'}</div>`;
  }).join('');
  const rules = ELEMENTS.map(e=>`<p>${e.name}　${e.suit}牌组、${e.major.map(i=>CARDS[i].name).join('、')}</p>`).join('');
  openSheet('四元素分析',`<p class="muted">${distribution(items)}</p>${rows}
    <div id="pairing">${comparison(items,s,base,other===undefined?(base+1)%items.length:other)}</div>
    <details><summary>查看 78 张牌的元素归属</summary>
    <p>每张只计一次，宫廷牌按花色，逆位保留原元素。大牌归属有不同流派，这里魔术师取风，审判取火。元素组合只提供观察角度。</p>${rules}</details>`,'elements');
}
