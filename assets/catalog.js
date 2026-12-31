const field = id => document.getElementById(id);
let previewURL;
projects.forEach((p, i) => field('example').add(new Option(p.name, i)));
field('example').add(new Option('새 프로젝트', 'new'));
surfaces.forEach(s => field('template').add(new Option(s.id, s.id)));

function render() {
  const row = {};
  for (const key of ['name','description','href','image','template']) {
    const value = field(key).value.trim();
    if (value) row[key] = value;
  }
  if (field('sketch').checked) row.sketch = true;
  field('state-label').textContent = row.href ? '버튼 문구' : '상태';
  const caption = field('state').value.trim();
  if (caption) row[row.href ? 'action' : 'status'] = caption;
  field('snippet').value = JSON.stringify(row, null, 2) + ',';
  field('message').textContent = '';
  if (previewURL) row.image = previewURL;
  field('grid').replaceChildren(...surfaces.map((base, i) => {
    const item = document.createElement('div');
    item.className = 'sample';
    item.setAttribute('role','button');
    item.setAttribute('aria-pressed', String(base.id === row.template));
    item.tabIndex = 0;
    const label = document.createElement('small');
    label.textContent = String(i + 1).padStart(2, '0') + ' · ' + base.id;
    item.append(projectCard(row, base, true),label);
    item.onclick = () => {
      field('template').value = base.id;
      render();
      field('grid').children[i].focus({preventScroll:true});
    };
    item.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
    };
    return item;
  }));
}

function resetFile() {
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = null;
  field('file').value = '';
}
function loadExample() {
  resetFile();
  const p = projects[field('example').value] || {name:'PROJECT'};
  for (const k of ['name','description','image','href','template']) field(k).value = p[k] || '';
  field('state').value = p.action || p.status || '';
  field('sketch').checked = !!p.sketch;
  render();
}
field('example').onchange = loadExample;
field('file').onchange = () => {
  const file = field('file').files[0];
  if (!file) return;
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = URL.createObjectURL(file);
  field('image').value = 'thumbs/' + file.name;
  field('sketch').checked = false;
  render();
};
field('grid').addEventListener('error', e => {
  if (e.target.tagName === 'IMG') field('message').textContent = '이미지 파일이나 경로를 확인해 주세요.';
}, true);
for (const k of ['name','description','image','href','template','state','sketch']) {
  field(k).oninput = () => {
    if (k === 'image') resetFile();
    if (k === 'href') field('state').value = '';
    render();
  };
}
field('copy').onclick = async () => {
  const box = field('snippet');
  try {
    await navigator.clipboard.writeText(box.value);
    field('message').textContent = '프로젝트 설정을 복사했습니다.';
  } catch {
    box.select();
    field('message').textContent = '선택된 설정을 직접 복사해 주세요.';
  }
};
loadExample();
