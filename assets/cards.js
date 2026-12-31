// 시트당 3열 × 2행. 칸 번호, 글 영역(상 우 하 좌 %), 잉크, 배치 순서.
const surfaces = [
  ['clipboard', 0, '28 15 10 16'],
  ['carton', 1, '18 12 10 17', 'black'],
  ['plywood', 2, '16 13 11 13', 'navy'],
  ['graph', 3, '16 12 14 18', 'navy', 'art'],
  ['yellow', 4, '14 17 13 16', 'black'],
  ['plaster', 5, '18 15 15 15', 'brick', 'art'],
  ['hatch', 6, '16 15 16 20'],
  ['sticky', 7, '14 14 17 14', 'navy'],
  ['binder', 8, '23 14 11 14', 'brick'],
  ['slats', 9, '13 17 12 18', 'black'],
  ['tile', 10, '13 12 15 13', 'navy', 'art'],
  ['tarp', 11, '15 16 15 16', 'black'],
  ['alloy', 12, '15 15 15 17', 'navy'],
  ['envelope', 13, '20 15 15 16', 'brick', 'art'],
  ['blueclip', 14, '21 14 12 14'],
  ['canvas', 15, '14 13 13 16', 'black'],
  ['taped', 16, '16 14 16 14', 'navy'],
  ['peach', 17, '17 15 15 14', 'brick'],
  ['tractor', 18, '12 16 12 16', 'navy', 'art'],
  ['chipboard', 19, '14 14 14 14', 'black'],
  ['folder', 20, '17 14 13 18', 'navy'],
  ['warning', 21, '13 14 20 14', 'black'],
  ['twine', 22, '20 14 12 14', 'brick'],
  ['concrete', 23, '14 15 15 15', 'black', 'art'],
  ['chalk', null, '12 12 11 12', 'white', 'art'],
  ['corners', null, '12 12 12 12', 'white'],
  ['survey', null, '15 14 14 14', 'white', 'art'],
  ['double', null, '12 12 12 12', 'white'],
  ['ticket', null, '14 13 13 13', 'white'],
  ['arcs', null, '15 16 14 16', 'white', 'art']
].map(([id, cell, inset, ink = 'black', order = 'title']) => ({id, cell, inset, ink, order}));

// Draw without replacement, reserving fixed templates before random picks.
function assignSurfaces(items) {
  const pinned = items.map(item => surfaces.find(s => s.id === item.template));
  const pool = surfaces.filter(s => !pinned.includes(s));
  let bag = [];
  let last;
  return pinned.map(fixed => {
    if (fixed) {
      last = fixed;
      return fixed;
    }
    if (!bag.length) bag = pool.length ? [...pool] : [...surfaces];
    let index = Math.floor(Math.random() * bag.length);
    if (bag[index] === last) index = (index + 1) % bag.length;
    last = bag.splice(index, 1)[0];
    return last;
  });
}

function projectCard(project, surface, preview = false) {
  const active = !preview && project.href;
  const card = document.createElement(active ? 'a' : 'article');
  card.className = 'project';
  card.dataset.surface = surface.id;
  card.dataset.ink = surface.ink;
  card.dataset.order = surface.order;
  card.style.setProperty('--inset', surface.inset.split(' ').map(n => n + '%').join(' '));
  if (active) {
    card.href = project.href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
  }
  function part(tag, cls, parent, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  const base = part('div', 'surface', card);
  const cell = surface.cell;
  if (cell === null) {
    base.classList.add('chalk');
  } else {
    base.style.backgroundImage = 'url("assets/bases/sheet-' + Math.floor(cell / 6) + '.webp")';
    base.style.backgroundPosition = (cell % 3 * 50) + '% ' + (Math.floor(cell / 3) % 2 * 100) + '%';
  }
  const content = part('div', 'card-body', card);
  if (cell === null) content.classList.add('chalk');
  const title = part('h2', 'card-title', content, project.name);
  const desc = project.description && part('p', 'caption', content, project.description);
  if (project.image) {
    const image = part('img', project.sketch ? 'illustration sketch' : 'illustration photo', content);
    image.alt = '';
    image.addEventListener('error', () => {
      image.remove();
      card.dataset.missing = 'true';
      console.warn('썸네일을 열 수 없습니다.', project.image);
    }, {once: true});
    image.src = project.image;
  }
  const label = project.href ? (project.action || '열기') + ' ↗' : project.status || '구상 중';
  const tag = part('span', project.href ? 'go' : 'state', content, label);
  card.title = [project.name, project.description, label].filter(Boolean).join(' · ');
  // Fit both plain Latin and full-width Hangul titles without scaling the image.
  for (const [el, max, width] of [[title, 15, 105], [desc, 8, 100], [tag, 9, 72]]) {
    if (!el) continue;
    const em = [...el.textContent].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1 : .63), 0);
    el.style.fontSize = Math.max(el === title ? 8 : 6, Math.min(max, width / em)) + 'cqw';
  }
  return card;
}

const stage = document.querySelector('.projects');
if (stage) {
  const bases = assignSurfaces(projects);
  const extra = document.createElement('div');
  extra.className = 'more-projects';
  projects.forEach((project, i) => {
    const card = projectCard(project, bases[i]);
    (i < 3 ? stage : extra).append(card);
  });
  if (extra.childElementCount) {
    stage.append(extra);
    stage.closest('.yard').classList.add('expanded');
  }
}
