/* 첫 화면. SUBJECTS에 등록된 분야를 카드로 늘어놓는다 */
$('#subjects').append(...Object.values(SUBJECTS).map((s) => {
  const open = s.course.filter((l) => l.file);
  const total = open.reduce((n, l) => n + l.problems.length, 0), solved = open.reduce((n, l) => n + Store.count(l), 0);
  const last = open.find((l) => l.no === Store.data[s.last]);
  return el('article', { class: 'subject-card' },
    el('h2', {}, el('a', { href: s.home }, s.name)),
    el('p', {}, s.desc),
    el('p', { class: 'prog' }, `강의 ${open.length}개, 문제 ${total}개 중 ${solved}개 해결`),
    el('a', { class: 'cta', href: Site.href(last || open[0], s) }, last ? `${last.no}강 이어서 보기` : '1강부터 시작하기'),
    el('ol', {}, open.map((l) => {
      const n = Store.count(l), all = n === l.problems.length;
      return el('li', {}, el('a', { href: Site.href(l, s) }, el('span', {}, String(l.no)), el('span', {}, l.title),
        el('span', { class: all ? 'all' : null, 'aria-label': `문제 ${l.problems.length}개 중 ${n}개 해결` }, `${n}/${l.problems.length}`)));
    })));
}));
