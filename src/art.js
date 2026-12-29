'use strict';

const ART = {
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15M6 9l3 .5M6 12l3 .5M15 10l3-.5M15 13l3-.5"/>',
  clock: '<path d="M3.5 11A8.8 8.8 0 1 1 5 17M3 5v6h5M12 7v5l3 2"/>',
  left: '<path d="m14.5 5-7 7 7 7"/>',
  right: '<path d="m9.5 5 7 7-7 7"/>',
  close: '<path d="M5.5 5.5l13 13m0-13-13 13"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 0c1.2 9.6 2 10.4 12 12-10 1.6-10.8 2.4-12 12C10.8 14.4 10 13.6 0 12 10 10.4 10.8 9.6 12 0Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.25"/>',
  again: '<path d="M3.5 11A8.8 8.8 0 1 1 5 17M3 5v6h5"/>',
  expand: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  moon: '<path d="M14 2.8A9.3 9.3 0 1 0 21 15 9 9 0 0 1 14 2.8Z"/><path d="M18 4v6m-3-3h6"/>'
};
function icon(key) {
  return `<svg class="icon" focusable="false" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ART[key]}</svg>`;
}

function diagram(spread) {
  const boxes = spread.points.map(([x,y]) =>
    `<rect x="${x * .42 - 4}" y="${y * .52 - 7}" width="8" height="14" rx="1.5"/>`
  ).join('');
  return `<svg class="layout-icon" aria-hidden="true" viewBox="0 4 42 44" stroke="currentColor" stroke-width="1.8" fill="none">${boxes}</svg>`;
}

function halo() {
  const ornaments = [[39,125,4],[314,71,4],[71,40,5],[105,50,2],[181,13,5],
    [331,203,3],[27,188,3],[283,34,2],[307,140,2],[130,22,2],[244,49,4]];
  return `<svg class="halo" viewBox="0 0 360 286" aria-hidden="true">
    <g stroke="#edbb80" stroke-width=".75" fill="none">
      <circle opacity=".42" cx="180" cy="149" r="123"/>
      <circle opacity=".5" cx="180" cy="149" r="129" stroke-dasharray="1 5"/>
      <ellipse opacity=".62" transform="rotate(-20 180 149)" cx="180" cy="149" rx="175" ry="74"/>
      <path opacity=".35" d="M16 122q111-172 298-51"/>
    </g>
    ${ornaments.map(([x,y,r]) => `<path class="spark" fill="#ffdfad" transform="translate(${x} ${y}) scale(${r})" d="M0-2 .32-.33 1.4 0 .32.33 0 2-.32.33-1.4 0-.32-.33Z"/>`).join('')}
  </svg>`;
}

function face(item) {
  return `<canvas aria-hidden="true" class="card-face${item.reversed ? ' reversed' : ''}" width="68" height="120" data-face="${item.index}"></canvas>`;
}

// 牌面以低分辨率像素网格显示。原图在包内保持不变，同一张牌只采样一次。
const cachedFaces = new Map();
function loadFace(index) {
  if (cachedFaces.has(index)) return cachedFaces.get(index);
  const job = new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 68;
      canvas.height = 120;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = 'contrast(1.14) saturate(1.1)';
      ctx.drawImage(img, 0, 0, 68, 120);
      resolve(canvas);
    };
    img.src = FACE_PATHS[Number(index)];
  });
  cachedFaces.set(index, job);
  return job;
}

function paintFaces(container) {
  container.querySelectorAll('canvas[data-face]:not([data-painted])').forEach(canvas => {
    const index = canvas.dataset.face;
    loadFace(index).then(source => {
      canvas.getContext('2d').drawImage(source, 0, 0);
      canvas.dataset.painted = 'true';
    }).catch(() => {
      cachedFaces.delete(index);
      if (canvas.isConnected) notify('牌面未能载入，请重新打开。');
    });
  });
}
