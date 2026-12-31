/* 전체 첫 화면(#subjects)과 분야별 첫 화면(#road) */
(() => {
  const total = (s) => { const list = Site.open(s); return `강의 ${list.length}개, 문제 ${list.reduce((n, l) => n + l.problems.length, 0)}개 중 ${list.reduce((n, l) => n + Store.count(l), 0)}개 해결`; };
  const go = (s) => { const l = Site.last(s); return el('a', { class: 'cta', href: Site.href(s, l || Site.open(s)[0]) }, l ? `${l.no}강 이어서 보기` : '1강부터 시작하기'); };
  const lessons = (s, detail) => el('ol', { class: 'lessons' }, SUBJECTS[s].course.map((l) => {
    const title = el('span', {}, el('b', {}, l.title), detail && l === Site.last(s) ? el('span', { class: 'last' }, '마지막으로 본 강의') : null, detail ? el('small', {}, l.goal) : null);
    const row = [el('span', { class: 'n' }, String(l.no)), title];
    return el('li', {}, l.file ? el('a', { href: Site.href(s, l) }, row, Site.count(l)) : el('div', { class: 'off' }, row, '준비 중'));
  }));

  if ($('#subjects')) {
    $('#subjects').append(...Object.entries(SUBJECTS).map(([s, { name, desc }]) => el('article', { class: 'subject', 'data-subject': s },
      el('div', { class: 'subject-field' },
        el('div', {}, el('h2', {}, el('a', { href: Site.home(s) }, name)), el('p', {}, desc), go(s)),
        el('img', { src: `${ROOT}${s}/cover.svg`, alt: '' })),
      lessons(s))));
    const r = Store.data.recent, l = r && Site.last(r);
    if (l) $('#recent').replaceChildren('최근에 본 강의: ', el('a', { href: Site.href(r, l) }, `${SUBJECTS[r].name} ${l.no}강. ${l.title}`));
    return;
  }

  const draw = () => {
    $('#progress').textContent = total(Site.id);
    $('#continue').replaceChildren(go(Site.id));
    $('#road').replaceChildren(lessons(Site.id, true));
  };
  draw();
  if (window.drawHero) drawHero($('#hero'));

  // 한 번 더 눌러야 지운다
  const btn = $('#reset');
  let armed = false;
  btn.addEventListener('click', () => {
    if (!armed) { armed = true; btn.textContent = '한 번 더 누르면 지워집니다'; setTimeout(() => { if (armed) { armed = false; btn.textContent = '기록 지우기'; } }, 4000); return; }
    armed = false; Store.reset(Site.id); btn.textContent = '지웠습니다'; draw();
  });
})();
