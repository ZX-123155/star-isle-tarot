'use strict';

const ART = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',
  up:'<path d="m6 13 6-6 6 6M12 7v14M5 3h14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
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
  const w=spread.axis ? 5 : spread.rows===4 ? 6.6 : spread.rows===3 ? 8 : 10;
  const h=spread.axis ? 6.5 : w*1.55;
  const boxes=spread.points.map(([x,y],i)=>{
    const angle=spread.cross && i===1 ? 90 : 0;
    return `<rect transform="translate(${x*.56} ${y*.6}) rotate(${angle})" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="1.6"/>`;
  }).join('');
  const lines=(spread.path||[]).map(path=>{
    const coords=path.map(n=>{
      const [x,y]=spread.points[n-1];
      return (x*.56)+','+(y*.6);
    }).join(' ');
    return `<polyline points="${coords}" opacity=".42" stroke-width="1.2" fill="none"/>`;
  }).join('');
  return `<svg class="layout-icon" aria-hidden="true" viewBox="-2 -1 60 62" stroke="currentColor" stroke-width="${spread.rows ? 1.65 : 2.1}" fill="none">${lines}${boxes}</svg>`;
}

function positionLines(spread) {
  if (!spread.path) return '';
  const lines = spread.path.map(group=>{
    const coords = group.map(n=>spread.points[n-1].slice(0,2).join(',')).join(' ');
    return `<polyline points="${coords}" vector-effect="non-scaling-stroke"/>`;
  });
  return `<svg class="position-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
    stroke="currentColor" stroke-width="1.2" fill="none">${lines.join('')}</svg>`;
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
