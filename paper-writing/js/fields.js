/* 논문 작성법 실습 도구가 함께 쓰는 입력 칸. 쓰는 대로 Store.note에 저장한다 */
const at = (id, title, make) => { if (document.getElementById(id)) make(lab(id, title)); };
const note = (id, empty) => Store.data.notes[id] ?? empty;

// 이름이 붙은 여러 줄 입력
const memo = (id, label, ph = '', rows = 2) => {
  const t = el('textarea', { rows, placeholder: ph, oninput: () => Store.note(id, t.value) });
  t.value = note(id, '');
  return el('p', {}, el('label', {}, el('b', {}, label), t));
};
// 저장되는 점검 목록. items는 [글, 덧붙임]
const checks = (id, items) => {
  const on = note(id, {});
  return el('ul', { class: 'checks' }, items.map(([text, more], i) => el('li', {}, el('label', {},
    el('input', { type: 'checkbox', checked: !!on[i], onchange: (e) => { on[i] = e.target.checked; Store.note(id, on); } }),
    el('span', {}, text, more ? el('small', {}, more) : null)))));
};
// 클립보드를 못 쓰는 환경에서는 글을 보여 주고 직접 복사하게 한다
const copyBtn = (text) => {
  const out = el('textarea', { rows: 8, readonly: true, hidden: true, 'aria-label': '복사할 글' });
  const b = button('마크다운으로 복사', async () => {
    out.value = text();
    try { await navigator.clipboard.writeText(out.value); out.hidden = true; b.textContent = '복사했습니다'; } catch { out.hidden = false; out.select(); b.textContent = '아래 글을 복사하세요'; }
    setTimeout(() => { b.textContent = '마크다운으로 복사'; }, 3000);
  }, true);
  return [b, out];
};
