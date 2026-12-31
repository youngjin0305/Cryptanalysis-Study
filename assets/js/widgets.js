/* 모든 분야의 실습 도구가 함께 쓰는 화면 부품 */
/* 막대: [이름, 값, 강조] 목록 */
const bars = (rows, max, fmt = String) => el('div', { class: 'bars' }, rows.map(([name, v, hot]) =>
  el('div', { class: hot ? 'hot' : '' }, el('span', { class: 'mono' }, name), el('span', { class: 'track' }, el('i', { style: `width:${Math.min(100, 100 * v / max)}%` })), el('span', { class: 'mono' }, fmt(v)))));
// 하나만 고르는 단추 묶음
const chips = (names, value, onpick, cls = '') => {
  const box = el('div', { class: `chips ${cls}` }, names.map((n, i) => el('button', { type: 'button', 'aria-pressed': i === value, onclick: () => { set(i); onpick(i); } }, n)));
  const set = (i) => [...box.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  return { node: box, set };
};
const button = (name, onclick, ghost) => el('button', { type: 'button', class: ghost ? 'ghost' : null, onclick }, name);
const slider = (name, min, max, value, oninput, fmt = String) => {
  const out = el('output', { html: fmt(value) });
  return el('label', { class: 'slider' }, el('span', { html: name }), el('input', { type: 'range', min, max, value, oninput: (e) => { const v = Number(e.target.value); out.innerHTML = fmt(v); oninput(v); } }), out);
};
const stats = (list) => el('div', { class: 'stats' }, list.map(([name, v, cls]) => el('div', {}, el('span', {}, name), el('b', { class: `big ${cls || ''}`, html: v }))));
const pct = (v, d = 1) => `${(100 * v).toFixed(d)}%`;
const lab = (id, title) => { const n = document.getElementById(id); n.classList.add('lab'); n.append(el('div', { class: 'lab-head' }, el('b', {}, title))); return n; };
