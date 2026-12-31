(() => {
  // 차분 경로 그림은 암호 분석 첫 화면에만 있다
  if ($('#hero')) { const t = Trail.lecture(); $('#hero').append(Trail.draw(t.input, t.picks, { animate: true }).node); }

  const course = SUBJECT.course, open = course.filter((l) => l.file);
  function draw() {
    const total = open.reduce((n, l) => n + l.problems.length, 0), solved = open.reduce((n, l) => n + Store.count(l), 0);
    $('#progress').textContent = `공개된 강의 ${open.length}개, 문제 ${total}개 중 ${solved}개 해결`;
    const last = open.find((l) => l.no === Store.data[SUBJECT.last]);
    const cta = $('#continue');
    cta.href = Site.href(last || open[0]);
    cta.textContent = last ? `${last.no}강 이어서 보기` : '1강부터 시작하기';
    $('#road').replaceChildren(...course.map((l) => {
      if (!l.file) {
        return el('li', { class: 'off' }, el('span', { class: 'num' }, String(l.no)),
          el('div', { class: 'body' }, el('div', { class: 'title' }, l.title), el('p', {}, `${l.goal} · 준비 중`)));
      }
      const n = Store.count(l);
      return el('li', { class: n === l.problems.length ? 'open done' : 'open' }, el('span', { class: 'num' }, String(l.no)),
        el('div', { class: 'body' },
          el('div', { class: 'title' }, el('a', { href: Site.href(l) }, l.title)),
          el('p', {}, l.goal),
          el('div', { class: 'sub' }, el('span', {}, `문제 ${n}/${l.problems.length}`), Site.cells(l)),
          el('ul', { class: 'secs' }, l.sections.map(([id, name]) => el('li', {}, el('a', { href: `${Site.href(l)}#${id}` }, name))))));
    }));
  }
  draw();

  // 한 번 더 눌러야 지운다
  const btn = $('#reset');
  let armed = false;
  btn.addEventListener('click', () => {
    if (!armed) { armed = true; btn.textContent = '한 번 더 누르면 지워집니다'; setTimeout(() => { armed = false; btn.textContent = '기록 지우기'; }, 4000); return; }
    armed = false; Store.reset(SUBJECT); btn.textContent = '지웠습니다'; draw();
  });
})();
