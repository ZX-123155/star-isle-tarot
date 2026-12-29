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

// 编号沿用牌阵说明的 1 起始顺序。每组优先使用包含当前牌位的第一对。
const PAIR_GUIDES={
  time:[[1,2,'过去留下的影响，今天还在怎样起作用？'],[2,3,'照着现在的做法往前走，哪些方面可能变化？']],
  body:[[1,2,'日常节奏和心情是否在相互支持？'],[2,3,'心里想要的体验和你看重的价值是否一致？']],
  mirror:[[1,3,'双方的理解有哪些异同，还需要问清哪一点？'],[1,2,'你的表达怎样影响了最近的互动？']],
  action:[[1,2,'选择的行动能否回应眼下的情况？'],[2,3,'可以怎样观察这一步的效果？']],
  bond:[[1,2,'把自己的感受和对方说过的话放在一起看。'],[3,4,'这个建议能否保护双方都认可的联结？']],
  choice:[[2,3,'两次尝试分别需要你准备什么？'],[4,5,'把两种收获放在同一时间范围里比较。'],[1,2,'从现有资源出发，哪一步最容易尝试？']],
  inner:[[1,4,'这个行动能回应核心需要吗？'],[2,3,'手里的支持能够减轻哪一部分阻力？']],
  celtic:[[1,2,'障碍与现状是同一件事的两面吗？'],[3,4,'什么在延续，什么正在变化？'],
    [5,6,'说出口的目标与内心的动机是否一致？'],[7,8,'自己对角色的理解与外部反馈是否有出入？'],[9,10,'对结果的解读里，有多少是自己的期待或担忧？']],
  star:[[1,4,'你认同的方向与已经拥有的基础如何衔接？'],[2,5,'你真正渴望的，和你表达出来的一样吗？'],
    [3,6,'有哪些习惯反应会放大或减轻眼前的挑战？'],[1,7,'如何把自己认同的方向放进现实的取舍里？']],
  horse:[[1,7,'从起点到可能的落点，变化最大的是哪里？'],[3,5,'对比未察觉的因素与看得见的外部条件。'],
    [4,6,'这条建议能帮你跨过哪一部分阻碍？'],[2,4,'当前处境有哪些部分容易被误当成障碍？']],
  relationship:[[1,2,'双方各自重视什么，哪些还需要当面确认？'],[3,4,'什么让彼此靠近，什么又让人退后？'],[5,6,'把已有的默契用在下一次互动里，会有什么变化？']],
  love:[[1,2,'你的需要与对方明确表达的想法怎样共存？'],[3,4,'相处中哪些细节让你觉得彼此靠近？'],
    [5,7,'这条建议照顾到最难开口的地方了吗？'],[3,6,'沿着当前的相处方式走，你愿意去往哪里？']],
  pyramid:[[1,2,'两边的需要有哪些交集？'],[3,4,'从现在到下一阶段，两人各愿意迈出哪一步？']],
  career:[[1,7,'目前的经验能支持你想要的职业方向吗？'],[3,6,'哪些外部资源能帮助处理当前的挑战？'],
    [4,5,'下一项任务可以练到目标技能吗？'],[2,4,'要抓住这个机会，最值得补的是哪项技能？']],
  decision:[[2,3,'从同一个目标看，两个前景各有什么价值？'],[4,5,'两个方案的关键条件，哪一个更容易核实？'],[1,2,'这个前景符合你最看重的标准吗？']],
  fork:[[2,4,'横向比较两条路径各自需要的投入。'],[3,5,'如果投入相同，你更希望得到哪类结果？'],[1,2,'怎样的起步方式符合当前处境？']],
  yesno:[[1,3,'如果这个条件改变，最初的倾向还适用吗？'],[1,2,'这个理由支持最初的倾向吗？']],
  seasons:[[1,3,'春季的投入和秋季期待的成果能对应上吗？'],[2,4,'忙碌之后，需要怎样的休整？']],
  chakra:[[1,2,'哪些安定的日常可以给创造力留出空间？'],[3,4,'自主决定与照顾彼此，怎样找到平衡？'],
    [5,6,'你的表达和第一感受一致吗？'],[6,7,'眼前的感受怎样连接到长久看重的事？']],
  planets:[[1,2,'你认同的方向与内心的感受能相互支持吗？'],[4,5,'想要的体验与实际投入是否一致？'],
    [6,7,'拓展机会时，哪些界限值得保留？'],[1,3,'怎样把自己看重的事说明白？']]
};

function suggestedPair(s,base) {
  if (s.roles.length===1) return null;
  if (s.id==='year') return {index:(base+6)%12,question:'隔着半年回望，哪些主题得到延续，哪些已经转变？'};
  const key=s.id==='time' ? ['time','body','mirror','action'][s.option||0] : s.id;
  const [a,b,question]=PAIR_GUIDES[key].find(([a,b])=>a===base+1||b===base+1);
  return {index:a+b-base-2,question};
}

function comparison(items, spread, base, other) {
  const item = items[base];
  if (items.length===1) return '';
  const suggestion=suggestedPair(spread,base);
  if(other===undefined) other=suggestion.index;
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
    <p><b>${type}</b>${note}</p>${other===suggestion.index ? `<p class="pair-guide">${suggestion.question}</p>` : ''}</div></section>`;
}

function compareWith(other) {
  const base=Number(app.querySelector('[data-slot][aria-pressed=true]').dataset.slot);
  const box=document.getElementById('pairing');
  box.innerHTML=comparison(current.cards,current.layout,base,other);
  box.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  if (other===undefined) box.scrollIntoView({block:'start'});
}

function openElements() {
  const items = current.cards;
  const s = current.layout;
  const base = Number(app.querySelector('[data-slot][aria-pressed=true]').dataset.slot);
  const rows = countElements(items).map((positions,i) => {
    const e = ELEMENTS[i];
    const list = positions.map(j => `<button data-jump="${j}">${s.roles[j][0]} · ${CARDS[items[j].index].name}${items[j].reversed?'逆位':'正位'} ${icon('right')}</button>`).join('');
    return `<div class="element-row"><h3>${elementTag(i)} ${positions.length} 张<span>${e.sense}</span></h3>
      ${list||'<p>'+e.prompt+'</p>'}</div>`;
  }).join('');
  const rules = ELEMENTS.map(e=>`<p>${e.name}　${e.suit}牌组、${e.major.map(i=>CARDS[i].name).join('、')}</p>`).join('');
  const link=items.length>5 ? `<button class="pair-link" data-do="toPair">双牌对照 · ${s.roles[base][0]} × ${s.roles[suggestedPair(s,base).index][0]}${icon('right')}</button>` : '';
  openSheet('四元素分析',`<p class="muted">${distribution(items)}</p>${link}${rows}
    <div id="pairing">${comparison(items,s,base)}</div>
    <details><summary>查看 78 张牌的元素归属</summary>
    <p>每张只计一次，宫廷牌按花色，逆位保留原元素。大牌归属有不同流派，这里魔术师取风，审判取火。元素组合只提供观察角度。</p>${rules}</details>`,'elements');
}
