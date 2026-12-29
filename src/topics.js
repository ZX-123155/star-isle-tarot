'use strict';

// TOPICS 由构建脚本从逐卡文稿生成。每个方向的六段含两个爱情情境。
const CATEGORIES = ['综合','爱情','事业','学业','财务','人际'];
let readingTheme = 0;
let bookTheme = 0;

function sectionTabs(theme,owner) {
  return `<div class="topics" role="group" aria-label="解读主题">
    ${CATEGORIES.map((name,i)=>`<button data-topic="${i}" data-owner="${owner}" aria-pressed="${theme===i}">${name}</button>`).join('')}
  </div>`;
}

function explainTopic(index,side,theme) {
  const data = TOPICS[index][side];
  if (theme===1) {
    return `<div class="love"><b>单身或暧昧</b><p>${data[0]}</p>
      <b>已有伴侣</b><p>${data[1]}</p></div>`;
  }
  if (theme===0) return `<p>${CARDS[index][side].meaning}</p>`;
  return `<p>${data[theme]}</p>`;
}

function topicPanel(index,side) {
  return `${sectionTabs(readingTheme,'result')}<div class="context">${explainTopic(index,side,readingTheme)}</div>`;
}

function bookTopics(index,side) {
  const list = (side==='down' ? ['down','up'] : ['up','down']).map(dir =>
    `<h3>${dir==='down'?'逆位':'正位'}　${CARDS[index][dir].keys}</h3>${explainTopic(index,dir,bookTheme)}
      ${bookTheme===0?`<p class="practice">${CARDS[index][dir].action}</p>`:''}`);
  return `${sectionTabs(bookTheme,'book')}${list.join('')}`;
}

function changeTopic(button) {
  const panel = button.closest('.topic-panel');
  const n = Number(button.dataset.topic);
  const index = Number(panel.dataset.index);
  const side = panel.dataset.direction;
  if (button.dataset.owner==='book') {
    bookTheme = n;
    panel.innerHTML = bookTopics(index,side);
  } else {
    readingTheme = n;
    current.theme = n;
    panel.innerHTML = topicPanel(index,side);
  }
  panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
