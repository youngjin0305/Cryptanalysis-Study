/* 문제: 답 읽기, 채점, 반복 연습 */

/* ---------- 답 읽기 ---------- */
const Answer = (() => {
  const hexNum = (s) => { const t = s.trim().replace(/^0x/i, '').replace(/[\s_]/g, ''); return /^[0-9a-f]+$/i.test(t) ? parseInt(t, 16) : null; };
  const number = (s) => {
    const t = s.replace(/[,\s개쌍표약]/g, '');
    let m;
    if ((m = t.match(/^([\d.]+)\/([\d.]+)$/))) return m[1] / m[2];
    if ((m = t.match(/^([\d.]+)%$/))) return m[1] / 100;
    return /^\d*\.?\d+$/.test(t) ? Number(t) : null;
  };
  // 2^-300, 2^(-300), 2⁻³⁰⁰, -300 을 모두 지수로 읽는다
  const pow2 = (s) => {
    const t = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/[⁻−–]/g, '-').replace(/[\s^(){}*]/g, '');
    const m = t.match(/^2?(-\d+)$/);
    return m ? Number(m[1]) : null;
  };
  const hexSet = (s) => { const p = s.replace(/[{}]/g, '').split(/[,\s]+/).filter(Boolean).map(hexNum); return p.length && !p.includes(null) ? [...new Set(p)].sort((a, b) => a - b).join() : null; };
  return {
    hex: { read: hexNum, ph: '16진수', bad: '16진수로 적어 주세요. 예: 1B' },
    num: { read: number, ph: '숫자나 분수', bad: '숫자나 분수로 적어 주세요. 예: 200, 3/8' },
    pow2: { read: pow2, ph: '2^-n 꼴', bad: '2^-60처럼 적어 주세요.' },
    set: { read: hexSet, ph: '쉼표로 구분한 16진수', bad: '16진수를 쉼표로 구분해 적어 주세요. 예: 0A, 1F' },
  };
})();

/* ---------- 채점 문제 ----------
   { q, type: hex|num|pow2|set, answer, tol, near: {값: 도움말}, hint, sol }
   { q, choices: [[글, 정답 여부, 틀렸을 때 도움말], ...], sol }
   sol은 [답, 1단계, 2단계, ...] 또는 글 하나 */
const solution = (sol) => (Array.isArray(sol)
  ? `<p><b>답</b> ${sol[0]}</p><ol>${sol.slice(1).map((s) => `<li>${s}</li>`).join('')}</ol>`
  : `<b>풀이</b> ${sol}`);
function mountQuiz(box, id, quiz) {
  const done = () => Store.data.solved[id];
  const status = el('span', { class: 'q-state' });
  const msg = el('p', { class: 'q-msg', role: 'status' });
  const sol = el('div', { class: 'q-sol', hidden: true, html: solution(quiz.sol) });
  const paint = () => { status.textContent = done() ? '해결' : ''; box.classList.toggle('solved', !!done()); };
  const say = (ok, text) => { msg.className = `q-msg ${ok ? 'ok' : 'no'}`; msg.innerHTML = text; };
  const right = () => { Store.solve(id); say(true, '정답입니다.'); sol.hidden = false; showBtn.hidden = true; paint(); };

  const showBtn = el('button', { type: 'button', class: 'ghost', onclick: () => { sol.hidden = !sol.hidden; showBtn.textContent = sol.hidden ? '풀이 보기' : '풀이 닫기'; } }, '풀이 보기');
  const hintBtn = quiz.hint ? el('button', { type: 'button', class: 'ghost', onclick: () => { msg.className = 'q-msg'; msg.innerHTML = `힌트: ${quiz.hint}`; } }, '힌트') : null;

  let body;
  if (quiz.choices) {
    const order = quiz.choices.map((c, i) => [c, i]).sort(() => Math.random() - 0.5);
    body = el('form', { class: 'q-choices', onsubmit: (e) => {
      e.preventDefault();
      const c = quiz.choices[new FormData(e.target).get('c')];
      if (!c) return say(false, '하나를 골라 주세요.');
      c[1] ? right() : say(false, `아닙니다. ${c[2] || ''}`);
    } },
    order.map(([c, i]) => el('label', {}, el('input', { type: 'radio', name: 'c', value: i }), el('span', { html: c[0] }))),
    el('div', { class: 'q-row' }, el('button', { type: 'submit' }, '제출'), hintBtn, showBtn));
  } else {
    const kind = Answer[quiz.type];
    const input = el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: kind.ph, 'aria-label': '답' });
    body = el('form', { class: 'q-row', onsubmit: (e) => {
      e.preventDefault();
      const v = kind.read(input.value);
      if (v === null) return say(false, kind.bad);
      if (quiz.check) { const r = quiz.check(v); return r === true ? right() : say(false, r); }
      const same = (a) => (typeof a === 'number' ? Math.abs(v - a) <= (quiz.tol || 1e-9) : v === a);
      const want = quiz.type === 'set' ? kind.read(quiz.answer) : quiz.answer;
      if (same(want)) return right();
      const near = (quiz.near || []).find(([a]) => same(quiz.type === 'set' ? kind.read(a) : a));
      say(false, near ? `아닙니다. ${near[1]}` : '아닙니다. 다시 계산해 보세요.');
    } }, input, el('button', { type: 'submit' }, '제출'), hintBtn, showBtn);
  }
  box.classList.add('quiz');
  box.append(el('div', { class: 'q-head' }, el('b', {}, box.dataset.title || '확인 문제'), status), el('div', { class: 'q-text', html: quiz.q }), body, msg, sol);
  paint();
}

/* ---------- 반복 연습 ----------  make()가 { q, type, answer, sol } 을 새로 만든다 */
function mountDrill(box, id, kinds) {
  box.classList.add('lab');
  const names = Object.keys(kinds);
  let kind = names[0], cur, streak = 0, locked = false;
  const q = el('div', { class: 'q-text' }), msg = el('p', { class: 'q-msg', role: 'status' });
  const input = el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': '답' });
  const btn = el('button', { type: 'submit' }, '제출');
  const skip = el('button', { type: 'button', class: 'ghost', onclick: () => { streak = 0; show(); stat(); } }, '건너뛰기');
  const score = el('span', { class: 'drill-score' });
  const stat = () => { score.textContent = `연속 ${streak}개 · 누적 ${Store.data.drills[id] || 0}개`; };
  const next = () => { cur = kinds[kind](); q.innerHTML = cur.q; input.value = ''; input.placeholder = Answer[cur.type].ph; msg.textContent = ''; msg.className = 'q-msg'; btn.textContent = '제출'; locked = false; input.readOnly = false; skip.hidden = false; };
  const show = () => { msg.className = 'q-msg'; msg.innerHTML = cur.sol; lock(); };
  const lock = () => { locked = true; input.readOnly = true; btn.textContent = '다음 문제'; skip.hidden = true; };
  const tabs = el('div', { class: 'chips' }, names.map((n) => el('button', { type: 'button', 'aria-pressed': n === kind, onclick: (e) => {
    kind = n; [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', b === e.target)); next();
  } }, n)));
  box.append(el('div', { class: 'lab-head' }, el('b', {}, '반복 연습'), score), tabs, q,
    el('form', { class: 'q-row', onsubmit: (e) => {
      e.preventDefault();
      if (locked) { next(); input.focus(); return; }
      const read = Answer[cur.type].read, v = read(input.value);
      if (v === null) { msg.className = 'q-msg no'; msg.textContent = Answer[cur.type].bad; return; }
      const ok = v === (cur.type === 'set' ? read(cur.answer) : cur.answer);
      if (ok) { streak++; Store.data.drills[id] = (Store.data.drills[id] || 0) + 1; Store.save(); } else streak = 0;
      msg.className = `q-msg ${ok ? 'ok' : 'no'}`;
      msg.innerHTML = `${ok ? '정답입니다.' : '아닙니다.'} ${cur.sol}`;
      lock(); stat();
    } }, input, btn, skip), msg);
  next(); stat();
}
const mountQuizzes = (quizzes) => document.querySelectorAll('[data-quiz]').forEach((n) => mountQuiz(n, n.dataset.quiz, quizzes[n.dataset.quiz]));
