/* 암호 분석 실습 도구의 화면 부품: 비트 입력, 16진수 선택, AES 상태, 2의 거듭제곱 표기 */
/* ---------- 비트를 눌러 바꾸는 입력 ---------- */
function bitField(label, width, value, onchange, group = 4) {
  const digits = Math.ceil(width / 4);
  const out = el('output', { class: 'mono' });
  const btns = Array.from({ length: width }, (_, i) => el('button', { type: 'button', class: 'bit', 'aria-label': `${label} ${i + 1}번째 비트`, onclick: () => set(value ^ (1 << (width - 1 - i)), true) }));
  const row = el('div', { class: 'bits' });
  for (let i = 0; i < width; i += group) row.append(el('span', { class: 'nib' }, btns.slice(i, i + group)));
  function set(v, fire) {
    value = v;
    btns.forEach((b, i) => { const on = (v >> (width - 1 - i)) & 1; b.textContent = on; b.setAttribute('aria-pressed', !!on); });
    out.textContent = Ciphers.hex(v, digits);
    if (fire) onchange(v);
  }
  set(value);
  return { node: el('div', { class: 'bitfield' }, el('span', { class: 'bf-label', html: label }), row, out), set, get: () => value };
}
/* 읽기 전용 비트열. mark가 'diff'면 1인 비트를 활성 색으로 칠한다 */
const bitView = (v, width, cls = '', group = 4) => {
  const row = el('div', { class: `bits view ${cls}` });
  for (let i = 0; i < width; i += group) {
    row.append(el('span', { class: 'nib' }, Array.from({ length: group }, (_, j) => { const on = (v >> (width - 1 - i - j)) & 1; return el('i', { class: on ? 'on' : '' }, String(on)); })));
  }
  return row;
};
const hexSelect = (label, n, value, onchange, width = 1) => {
  const s = el('select', { class: 'mono', onchange: () => onchange(Number(s.value)) }, Array.from({ length: n }, (_, i) => el('option', { value: i, selected: i === value }, Ciphers.hex(i, width))));
  return { node: el('label', { class: 'field' }, label, s), set: (v) => { s.value = v; } };
};
// 4x4 상태. cell(i)는 [글, 클래스, 설명]. 칸 번호는 r + 4c. onpick이 있으면 누를 수 있다
const aesState = (cell, onpick, cls = '') => el('div', { class: `state ${cls}` }, Array.from({ length: 16 }, (_, n) => {
  const i = (n >> 2) + 4 * (n % 4), [text, c, label] = cell(i), attrs = { class: c || null, 'aria-label': `${n >> 2}행 ${n % 4}열${label ? `, ${label}` : ''}` };
  return onpick ? el('button', { type: 'button', ...attrs, onclick: () => onpick(i) }, text) : el('i', attrs, text);
}));
// 확률을 2의 거듭제곱으로 적는다
const log2 = (v, d = 1) => (v > 0 ? `2<sup>${Math.log2(v).toFixed(d).replace('-', '−')}</sup>` : '0');
