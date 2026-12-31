/* 페이지 이동: 머리말, 강의 목차, 이전·다음, 찾기, 용어 설명 */
const Site = (() => {
  const id = document.body.dataset.subject, no = Number(document.body.dataset.lesson) || 0;
  const subject = SUBJECTS[id];
  const home = (s) => `${ROOT}${s}/index.html`;
  const href = (s, l) => `${ROOT}${s}/lessons/${l.file}`;
  const open = (s) => SUBJECTS[s].course.filter((l) => l.file);
  const last = (s) => open(s).find((l) => l.no === Store.data.last[s]);
  const lesson = subject && open(id).find((l) => l.no === no);

  // 푼 문제를 칸이나 숫자로 보여 준다. 문제를 풀면 바로 바뀐다
  function live(node, draw) { draw(node); document.addEventListener('progress', () => draw(node)); return node; }
  const label = (l) => `문제 ${l.problems.length}개 중 ${Store.count(l)}개 해결`;
  const cells = (l) => live(el('span', { class: 'cells', role: 'img' }), (n) => {
    n.replaceChildren(...l.problems.map((p) => el('i', { class: Store.data.solved[p] ? 'on' : '' })));
    n.setAttribute('aria-label', label(l));
  });
  const count = (l) => live(el('span'), (n) => {
    const k = Store.count(l);
    n.textContent = `${k}/${l.problems.length}`; n.title = label(l);
    n.className = `count${k === l.problems.length ? ' all' : ''}`;
  });

  function header() {
    const dark = () => document.documentElement.dataset.theme === 'dark';
    const theme = live(el('button', { type: 'button', onclick: () => {
      Store.data.theme = document.documentElement.dataset.theme = dark() ? 'light' : 'dark'; Store.save();
      theme.textContent = dark() ? '밝게' : '어둡게';
    } }), (n) => { n.textContent = dark() ? '밝게' : '어둡게'; });
    const menu = no ? el('button', { type: 'button', class: 'menu-btn', 'aria-expanded': 'false', 'aria-controls': 'sidebar', onclick: () => toggleMenu() }, '목차') : null;
    document.body.prepend(el('header', { class: 'top' }, menu,
      el('a', { class: 'brand', href: `${ROOT}index.html` }, '통합 학습'),
      el('nav', { 'aria-label': '분야' }, Object.entries(SUBJECTS).map(([s, { name }]) => el('a', { href: home(s), 'aria-current': s === id ? (no ? 'true' : 'page') : null }, name))),
      el('button', { type: 'button', class: 'find', onclick: search }, '찾기', el('kbd', {}, 'Ctrl K')), theme));
  }
  function toggleMenu(on) {
    const now = document.body.classList.toggle('menu-open', on);
    $('.menu-btn').setAttribute('aria-expanded', now);
  }

  function sidebar() {
    const links = lesson.sections.map(([sec, name]) => [document.getElementById(sec), el('a', { href: `#${sec}`, onclick: () => toggleMenu(false) }, name)]);
    const side = el('aside', { id: 'sidebar', class: 'side', 'aria-label': '강의 목차' },
      el('a', { class: 'side-home', href: home(id) }, subject.name),
      el('ol', {}, subject.course.map((l) => {
        const row = [el('span', { class: 'n' }, String(l.no)), el('span', {}, l.title)];
        if (!l.file) return el('li', { class: 'off', title: '준비 중' }, row);
        const cur = l === lesson;
        return el('li', { class: cur ? 'cur' : null }, el('a', { href: href(id, l), 'aria-current': cur ? 'page' : null }, row, count(l)),
          cur ? el('ul', {}, links.map(([, a]) => el('li', {}, a))) : null);
      })));
    $('main').before(side);
    const cur = $('.cur', side);
    if (cur.offsetTop + cur.offsetHeight > side.clientHeight) side.scrollTop = cur.offsetTop - 80;
    // 지금 읽는 절 표시
    const mark = () => {
      let cur = links[0];
      for (const l of links) if (l[0].getBoundingClientRect().top < innerHeight * 0.3) cur = l;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = links[links.length - 1];
      links.forEach((l) => l[1].classList.toggle('here', l === cur));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
    // 좁은 화면에서 목차 바깥을 누르면 닫는다
    document.addEventListener('click', (e) => { if (document.body.classList.contains('menu-open') && !e.target.closest('.side, .menu-btn')) { e.preventDefault(); toggleMenu(false); } }, true);
  }

  function pager() {
    const list = open(id), i = list.indexOf(lesson), prev = list[i - 1], next = list[i + 1];
    const link = (l, cls, word) => el('a', { class: cls, href: l ? href(id, l) : home(id) }, el('small', {}, l ? word : '강의 목록'), el('b', {}, l ? `${l.no}강. ${l.title}` : `${subject.name} 첫 화면`));
    const nav = el('nav', { class: 'pager', 'aria-label': '이전, 다음 강의' }, link(prev, 'prev', '이전 강의'), link(next, 'next', '다음 강의'));
    $('main').append(nav);
    // 글을 쓰거나 값을 바꾸는 중이 아니면 ←, →로 강의를 옮긴다
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest?.('input, textarea, select, button, dialog, .scroll')) return;
      const to = { ArrowLeft: prev, ArrowRight: next }[e.key];
      if (to) location.href = href(id, to);
    });
  }

  /* 모든 분야의 강의와 절에서 찾는다 */
  let box;
  function search() {
    if (!box) {
      const all = Object.entries(SUBJECTS).flatMap(([s, { name }]) => open(s).flatMap((l) => [
        { text: `${l.no}강. ${l.title}`, where: name, href: href(s, l), key: `${l.title} ${l.goal} ${name} ${l.no}강`, top: true },
        ...l.sections.map(([sec, title]) => ({ text: title, where: `${name} ${l.no}강. ${l.title}`, href: `${href(s, l)}#${sec}`, key: `${title} ${l.title}` }))]));
      const plain = (t) => t.toLowerCase().replace(/\s+/g, '');
      const list = el('ul'), none = el('p', { hidden: true }, '찾는 내용이 없습니다. 다른 낱말로 찾아 보세요.');
      let at = 0;
      const pick = (i) => { const li = [...list.children]; at = Math.max(0, Math.min(li.length - 1, i)); li.forEach((n, k) => n.classList.toggle('on', k === at)); li[at]?.scrollIntoView({ block: 'nearest' }); };
      const draw = () => {
        const words = input.value.trim().split(/\s+/).filter(Boolean).map(plain);
        const hit = words.length ? all.filter((x) => words.every((w) => plain(x.key).includes(w))).sort((a, b) => !!b.top - !!a.top).slice(0, 30) : all.filter((x) => x.top);
        list.replaceChildren(...hit.map((x) => el('li', {}, el('a', { href: x.href, onclick: () => box.close() }, x.text, el('small', {}, x.where)))));
        none.hidden = hit.length > 0; pick(0);
      };
      const input = el('input', { type: 'text', placeholder: '강의나 절 이름', 'aria-label': '강의나 절 찾기', autocomplete: 'off', oninput: draw, onkeydown: (e) => {
        if (e.isComposing) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick(at + (e.key === 'ArrowDown' ? 1 : -1)); }
        if (e.key === 'Enter') { e.preventDefault(); $('.on a', list)?.click(); }
      } });
      box = el('dialog', { class: 'search', 'aria-label': '찾기', onclick: (e) => { if (e.target === box) box.close(); } }, input, list, none);
      box.start = () => { input.value = ''; draw(); };
      document.body.append(box);
    }
    if (box.open) return;
    box.start(); box.showModal();
  }

  /* 점선 밑줄이 있는 용어를 누르면 뜻을 보여 준다 */
  function terms() {
    let tip = null;
    const close = () => { tip?.remove(); tip = null; };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.term'), same = tip && tip.owner === b;
      close();
      if (!b || same) return;
      const [name, text] = subject.terms[b.dataset.t];
      tip = el('div', { class: 'tip', role: 'status' }, el('b', {}, name), el('span', {}, text));
      tip.owner = b;
      document.body.append(tip);
      const r = b.getBoundingClientRect();
      tip.style.left = `${Math.max(12, Math.min(r.left, innerWidth - tip.offsetWidth - 12)) + scrollX}px`;
      tip.style.top = `${r.bottom + scrollY + 6}px`;
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); if (document.body.classList.contains('menu-open')) toggleMenu(false); } });
  }

  header();
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search(); } });
  if (lesson) {
    Store.visit(id, no);
    $('.lesson-head').append(el('div', { class: 'meta' }, '푼 문제', cells(lesson)));
    sidebar(); pager(); terms();
    // 목차를 만들며 본문이 밀리므로 주소의 절로 다시 맞춘다
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  return { id, home, href, open, last, count };
})();
