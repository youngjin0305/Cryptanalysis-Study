/* 예제 SPN의 차분 경로 그림. 분야 첫 화면과 1강이 함께 쓴다. */
const Trail = (() => {
  const W = 640, BX = (i) => 28 + i * 152, BW = 128, BH = 44, TOP = 58, STEP = 128;
  const bitX = (b) => BX(b >> 2) + 16 + (b % 4) * 32;
  const boxY = (r) => TOP + r * STEP;
  const NOTES = [2, 6, 5];

  // picks[r][i]: r라운드 i번 S-box에서 고른 출력 차분. 가능하지 않으면 가장 자주 나오는 것으로 바꾼다
  function run(input, picks) {
    const rounds = [];
    let d = input, p = 1, n = 0;
    for (let r = 0; r < 3; r++) {
      let out = 0;
      for (let i = 0; i < 4; i++) {
        const a = Ciphers.nib(d, i), row = Ciphers.DDT[a];
        if (!row[picks[r][i]]) picks[r][i] = row.indexOf(Math.max(...row));
        if (a) { p *= row[picks[r][i]] / 16; n++; }
        out |= picks[r][i] << (12 - 4 * i);
      }
      const next = Ciphers.perm(out);
      rounds.push({ in: d, out, next, p });
      d = next;
    }
    return { rounds, end: d, p, active: n };
  }

  // opts: { onBit(i), onBox(r, i), selected: [r, i], animate }
  function draw(input, picks, opts = {}) {
    const t = run(input, picks);
    const on = (v, b) => (v >> (15 - b)) & 1;
    const g = svg('svg', { viewBox: `0 0 ${W} ${boxY(3) + BH + 6}`, class: `spn${opts.animate ? ' animate' : ''}`, role: 'img', 'aria-label': `차분 경로 ${[input, ...t.rounds.map((r) => r.next)].map((v) => Ciphers.hex(v, 4)).join(', ')}` });
    const idle = svg('g'), hot = svg('g');
    for (let r = 0; r < 4; r++) {
      const v = r < 3 ? t.rounds[r].in : t.end;
      for (let b = 0; b < 16; b++) {
        if (r === 0) (on(v, b) ? hot : idle).append(svg('path', { d: `M${bitX(b)} 34V${boxY(0)}`, class: on(v, b) ? 'w on' : 'w' }));
        if (r === 3) continue;
        const to = 4 * (b % 4) + (b >> 2), y0 = boxY(r) + BH, y1 = boxY(r + 1), o = on(t.rounds[r].out, b);
        (o ? hot : idle).append(svg('path', { d: `M${bitX(b)} ${y0}v10L${bitX(to)} ${y1 - 10}V${y1}`, class: o ? 'w on' : 'w', style: o ? `--d:${r * 0.35 + 0.2}s` : null }));
      }
    }
    g.append(idle, hot);
    for (let r = 0; r < 4; r++) {
      const v = r < 3 ? t.rounds[r].in : t.end;
      for (let i = 0; i < 4; i++) {
        const a = Ciphers.nib(v, i), sel = opts.selected && opts.selected[0] === r && opts.selected[1] === i;
        const can = opts.onBox && a && r < 3;
        const act = can && (() => opts.onBox(r, i));
        const box = svg('g', { class: `box${a ? ' on' : ''}${sel ? ' sel' : ''}${can ? ' can' : ''}${r === 3 ? ' last' : ''}`, tabindex: can ? 0 : null, role: can ? 'button' : null,
          'aria-label': can ? `${r + 1}라운드 ${i + 1}번 S-box, 입력 차분 ${Ciphers.hex(a)}` : null, 'data-box': `${r}${i}`,
          onclick: act || (() => {}), onkeydown: (e) => { if (act && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(); } } },
        svg('rect', { x: BX(i), y: boxY(r), width: BW, height: BH, rx: 3 }),
        svg('text', { x: BX(i) + BW / 2, y: boxY(r) + 29 }, a ? (r < 3 ? `${Ciphers.hex(a)} → ${Ciphers.hex(picks[r][i])}` : Ciphers.hex(a)) : (r < 3 ? 'S' : '0')));
        g.append(box);
      }
    }
    for (let b = 0; b < 16; b++) {
      const o = on(input, b);
      const act = opts.onBit && (() => opts.onBit(b));
      g.append(svg('g', { class: `ib${o ? ' on' : ''}${act ? ' can' : ''}`, tabindex: act ? 0 : null, role: act ? 'button' : null, 'data-bit': b, 'aria-label': act ? `입력 차분 ${b + 1}번째 비트 ${o}` : null,
        onclick: act || (() => {}), onkeydown: (e) => { if (act && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(); } } },
      svg('rect', { x: bitX(b) - 14, y: 6, width: 28, height: 28, rx: 3 }), svg('text', { x: bitX(b), y: 26 }, String(o))));
    }
    return { node: g, ...t };
  }
  const lecture = () => ({ input: 0x0B00, picks: [[0, NOTES[0], 0, 0], [0, 0, NOTES[1], 0], [0, NOTES[2], NOTES[2], 0]] });
  return { draw, run, lecture };
})();

/* 분야 첫 화면(home.js)이 부른다 */
window.drawHero = (box) => { const t = Trail.lecture(); box.append(Trail.draw(t.input, t.picks, { animate: true }).node); };
