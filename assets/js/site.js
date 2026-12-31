/* 모든 페이지가 함께 쓰는 것: 저장, 머리말과 목차, 용어 설명, 채점, 작은 화면 부품 */
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  }
  n.append(...kids.flat().filter((k) => k != null));
  return n;
};
const $ = (sel, root = document) => root.querySelector(sel);

/* 지금 보는 분야. body의 data-subject가 없으면 암호 분석이고, 모든 분야를 모은 첫 화면(hub)에서는 undefined다 */
const SUBJECT = SUBJECTS[document.body.dataset.subject || 'crypto'];

/* ---------- 저장 (이 브라우저의 localStorage) ---------- */
const Store = (() => {
  const KEY = 'cryptanalysis-study';
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 저장소를 못 쓰면 이번 방문 동안만 기억한다 */ }
  data.solved ||= {}; data.drills ||= {}; data.notes ||= {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 위와 같음 */ } };
  return {
    data, save,
    solve(id) { if (data.solved[id]) return; data.solved[id] = 1; save(); document.dispatchEvent(new CustomEvent('progress')); },
    count: (lesson) => (lesson.problems || []).filter((id) => data.solved[id]).length,
    note(id, v) { data.notes[id] = v; save(); },
    // 한 분야의 기록만 지운다
    reset(s) {
      const mine = new RegExp(`^${s.prefix}\\d`);
      for (const box of [data.solved, data.drills, data.notes]) for (const id of Object.keys(box)) if (mine.test(id)) delete box[id];
      delete data[s.last]; save();
    },
  };
})();

/* ---------- 머리말, 목차, 이전/다음 ---------- */
const Site = (() => {
  const no = Number(document.body.dataset.lesson) || 0;
  const root = no ? '../' : '';
  const course = SUBJECT ? SUBJECT.course : [];
  const lesson = course.find((l) => l.no === no);
  const href = (l, s = SUBJECT) => `${root}${s.dir}${l.file}`;
  const home = SUBJECT && `${root}${SUBJECT.home}`;

  function cells(l) {
    const box = el('span', { class: 'cells' });
    const draw = () => {
      box.replaceChildren(...l.problems.map((id) => el('i', { class: Store.data.solved[id] ? 'on' : '' })));
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', `문제 ${l.problems.length}개 중 ${Store.count(l)}개 해결`);
    };
    draw();
    document.addEventListener('progress', draw);
    return box;
  }

  function header() {
    const dark = () => document.documentElement.dataset.theme === 'dark';
    const themeBtn = el('button', { type: 'button', class: 'ghost', onclick: () => {
      const t = dark() ? 'light' : 'dark';
      document.documentElement.dataset.theme = t; Store.data.theme = t; Store.save(); label();
    } });
    const label = () => { themeBtn.textContent = dark() ? '밝은 화면' : '어두운 화면'; };
    label();
    const menu = no && el('button', { type: 'button', class: 'ghost menu-btn', 'aria-expanded': 'false', 'aria-controls': 'sidebar', onclick: () => {
      const open = document.body.classList.toggle('menu-open');
      menu.setAttribute('aria-expanded', open);
    } }, '목차');
    document.body.prepend(el('header', { class: 'top' },
      menu || null,
      el('a', { class: 'brand', href: `${root}index.html` }, '통합 학습'),
      SUBJECT ? el('a', { class: 'subject', href: home }, SUBJECT.name) : null,
      el('nav', { class: 'top-nav', 'aria-label': SUBJECT ? '강의 바로 가기' : '분야 바로 가기' },
        SUBJECT ? null : Object.values(SUBJECTS).map((s) => el('a', { href: s.home }, s.name)),
        course.filter((l) => l.file).map((l) => el('a', { href: href(l), 'aria-current': l.no === no ? 'page' : null, title: l.title }, `${l.no}강`))),
      themeBtn));
    // 좁은 화면에서는 지금 강의가 보이도록 메뉴를 옆으로 민다
    const nav = $('.top-nav'), cur = $('[aria-current]', nav);
    if (cur) nav.scrollLeft = cur.offsetLeft - nav.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
  }

  function sidebar() {
    const links = [];
    const side = el('aside', { id: 'sidebar', class: 'side' },
      el('a', { class: 'side-home', href: `${root}index.html` }, '모든 분야'),
      el('a', { class: 'side-home', href: home }, `${SUBJECT.name} 로드맵`),
      el('ol', {}, course.map((l) => {
        if (!l.file) return el('li', { class: 'off' }, el('span', { class: 'n' }, String(l.no)), el('span', {}, l.title));
        const item = el('li', { class: l.no === no ? 'cur' : '' },
          el('a', { href: href(l) }, el('span', { class: 'n' }, String(l.no)), el('span', {}, l.title, cells(l))));
        if (l.no === no) {
          item.append(el('ul', {}, l.sections.map(([id, name]) => {
            const a = el('a', { href: `#${id}`, onclick: () => document.body.classList.remove('menu-open') }, name);
            links.push([id, a]);
            return el('li', {}, a);
          })));
        }
        return item;
      })),
      course.every((l) => l.file) ? null : el('p', { class: 'side-note' }, '회색 강의는 아직 내용이 없습니다.'));
    $('main').before(side);
    // 지금 읽는 절 표시
    const mark = () => {
      let cur = links[0];
      for (const l of links) if (document.getElementById(l[0]).getBoundingClientRect().top < innerHeight * 0.3) cur = l;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = links[links.length - 1];
      links.forEach((l) => l[1].classList.toggle('here', l === cur));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  function pager() {
    const open = course.filter((l) => l.file);
    const i = open.indexOf(lesson);
    const link = (l, dir) => l ? el('a', { href: href(l), class: dir }, el('small', {}, dir === 'prev' ? '이전 강의' : '다음 강의'), `${l.no}강. ${l.title}`)
      : el('a', { href: home, class: dir }, el('small', {}, '목록'), `${SUBJECT.name} 로드맵`);
    $('main').append(el('nav', { class: 'pager', 'aria-label': '이전, 다음 강의' }, link(open[i - 1], 'prev'), link(open[i + 1], 'next')));
  }

  function terms() {
    let tip = null;
    const close = () => { tip?.remove(); tip = null; };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.term');
      const same = tip && tip.owner === b;
      close();
      if (!b || same) return;
      const [name, text] = SUBJECT.terms[b.dataset.t];
      tip = el('div', { class: 'tip', role: 'status' }, el('b', {}, name), el('span', {}, text));
      tip.owner = b;
      document.body.append(tip);
      const r = b.getBoundingClientRect();
      tip.style.left = `${Math.max(12, Math.min(r.left, innerWidth - tip.offsetWidth - 12)) + scrollX}px`;
      tip.style.top = `${r.bottom + scrollY + 6}px`;
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); document.body.classList.remove('menu-open'); } });
  }

  function start() {
    header();
    if (!lesson) return;
    Store.data[SUBJECT.last] = no; Store.save();
    $('.meta').append(cells(lesson));
    sidebar(); pager(); terms();
    // 목차를 만들며 본문이 밀리므로 주소의 절로 다시 맞춘다
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  return { start, cells, href };
})();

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
// 4x4 상태. cell(i)는 [글, 클래스, 설명]. 칸 번호는 r + 4c. onpick이 있으면 누를 수 있다
const aesState = (cell, onpick, cls = '') => el('div', { class: `state ${cls}` }, Array.from({ length: 16 }, (_, n) => {
  const i = (n >> 2) + 4 * (n % 4), [text, c, label] = cell(i), attrs = { class: c || null, 'aria-label': `${n >> 2}행 ${n % 4}열${label ? `, ${label}` : ''}` };
  return onpick ? el('button', { type: 'button', ...attrs, onclick: () => onpick(i) }, text) : el('i', attrs, text);
}));
// 확률을 2의 거듭제곱으로 적는다
const log2 = (v, d = 1) => (v > 0 ? `2<sup>${Math.log2(v).toFixed(d).replace('-', '−')}</sup>` : '0');
const pct = (v, d = 1) => `${(100 * v).toFixed(d)}%`;
const lab = (id, title) => { const n = document.getElementById(id); n.classList.add('lab'); n.append(el('div', { class: 'lab-head' }, el('b', {}, title))); return n; };
const mountQuizzes = (quizzes) => document.querySelectorAll('[data-quiz]').forEach((n) => mountQuiz(n, n.dataset.quiz, quizzes[n.dataset.quiz]));
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v);
  n.append(...kids.flat().filter((k) => k != null));
  return n;
};

Site.start();
