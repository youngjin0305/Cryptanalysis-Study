/* AI 모델 양자화 실습 도구의 공용 부품: 난수, 양자화 함수, 작은 그래프, 메모와 점검 목록 */
const QZ = (() => {
  // 시드를 줄 수 있는 난수(mulberry32). 같은 시드면 같은 그림이 나온다
  const rng = (seed = 1) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = (r = Math.random) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const fix = (v, d = 3) => Number(v).toFixed(d);
  const maxAbs = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const mse = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length;
  const energy = (a) => a.reduce((s, v) => s + v * v, 0) / a.length;
  // 대칭 균일 양자화: 정수 −(2^(b−1) − 1) ~ 2^(b−1) − 1
  const symQ = (x, s, b) => { const m = 2 ** (b - 1) - 1; return Math.max(-m, Math.min(m, Math.round(x / s))); };
  const symDQ = (a, b, clip = 1) => { const s = (clip * maxAbs(a)) / (2 ** (b - 1) - 1) || 1; return a.map((x) => s * symQ(x, s, b)); };
  // 비대칭 균일 양자화: 정수 0 ~ 2^b − 1
  const asymDQ = (a, b) => {
    const lo = Math.min(0, ...a), hi = Math.max(0, ...a), n = 2 ** b - 1, s = (hi - lo) / n || 1, z = Math.round(-lo / s);
    return a.map((x) => s * (Math.max(0, Math.min(n, Math.round(x / s) + z)) - z));
  };
  // 표에 있는 값(코드북) 중 가장 가까운 값으로 바꾼다. 값은 [-1, 1] 범위로 정규화되어 있다고 본다
  const nearest = (grid, x) => grid.reduce((best, g) => (Math.abs(g - x) < Math.abs(best - x) ? g : best), grid[0]);
  const gridDQ = (a, grid, s) => a.map((x) => s * nearest(grid, x / s));
  // 길이가 2의 거듭제곱인 배열의 정규화된 하다마르 변환 (자기 자신이 역변환)
  const hadamard = (v) => {
    const a = [...v];
    for (let h = 1; h < a.length; h *= 2) for (let i = 0; i < a.length; i += 2 * h) for (let j = i; j < i + h; j++) { const x = a[j], y = a[j + h]; a[j] = x + y; a[j + h] = x - y; }
    const k = 1 / Math.sqrt(a.length);
    return a.map((x) => x * k);
  };
  return { rng, gauss, fix, maxAbs, mse, energy, symQ, symDQ, asymDQ, nearest, gridDQ, hadamard };
})();

/* 작은 그래프. series = [{ pts: [[x, y], ...], cls, dots }] */
const plot = ({ w = 640, h = 240, xr, yr, series = [], xlab = '', ylab = '', xticks = [], yticks = [], marks = [], logy = false, xfmt = String, yfmt = String }) => {
  const L = 52, R = 14, T = 26, B = 36;
  const ty = (y) => (logy ? Math.log10(y) : y);
  const X = (x) => L + ((x - xr[0]) / (xr[1] - xr[0])) * (w - L - R);
  const Y = (y) => T + (1 - (ty(y) - ty(yr[0])) / (ty(yr[1]) - ty(yr[0]))) * (h - T - B);
  const clampY = (y) => Math.max(T, Math.min(h - B, Y(y)));
  return svg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'plot', role: 'img' },
    yticks.flatMap((t) => [svg('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), class: 'grid' }), svg('text', { x: L - 8, y: Y(t) + 4, 'text-anchor': 'end' }, yfmt(t))]),
    xticks.flatMap((t) => [svg('line', { x1: X(t), x2: X(t), y1: h - B, y2: h - B + 4, class: 'axis' }), svg('text', { x: X(t), y: h - B + 18, 'text-anchor': 'middle' }, xfmt(t))]),
    svg('line', { x1: L, x2: w - R, y1: h - B, y2: h - B, class: 'axis' }),
    marks.map(([x, cls]) => svg('line', { x1: X(x), x2: X(x), y1: T, y2: h - B, class: cls || 'mark' })),
    series.flatMap((s) => s.dots
      ? s.pts.map(([x, y]) => svg('circle', { cx: X(x), cy: clampY(y), r: s.r || 3.5, class: s.cls || 'line' }))
      : svg('polyline', { points: s.pts.map(([x, y]) => `${X(x)},${clampY(y)}`).join(' '), class: s.cls || 'line' })),
    svg('text', { x: w - R, y: h - 4, 'text-anchor': 'end', class: 'axl' }, xlab),
    svg('text', { x: 4, y: 6, class: 'axl', 'dominant-baseline': 'hanging' }, ylab));
};

// 이름이 붙은 여러 줄 입력. 쓰는 대로 저장한다
const memo = (id, label, ph = '', rows = 2) => {
  const t = el('textarea', { rows, placeholder: ph, oninput: () => Store.note(id, t.value) });
  t.value = Store.data.notes[id] ?? '';
  return el('p', {}, el('label', {}, el('b', {}, label), t));
};
// 저장되는 점검 목록. items는 [글, 덧붙임]
const checks = (id, items) => {
  const on = Store.data.notes[id] ?? {};
  return el('ul', { class: 'checks' }, items.map(([text, more], i) => el('li', {}, el('label', {},
    el('input', { type: 'checkbox', checked: !!on[i], onchange: (e) => { on[i] = e.target.checked; Store.note(id, on); } }),
    el('span', {}, text, more ? el('small', {}, more) : null)))));
};

// 분야 첫 화면의 그림: 80억 파라미터 모델의 가중치 크기
window.drawHero = (box) => {
  const rows = [['FP32', 32], ['BF16', 16], ['FP8, INT8', 8], ['INT4 (그룹 128)', 4.125], ['삼진 (1.58비트)', 1.58]];
  const gb = (b) => (8e9 * b) / 8 / 1e9;
  box.append(el('div', { class: 'mem-chart' },
    rows.map(([name, b]) => el('div', { class: 'mem-row' }, el('b', {}, name),
      el('div', { class: 'mem-track' }, el('span', { style: `width:${(100 * b) / 32}%` }), el('small', {}, `${gb(b).toFixed(1)} GB`)))),
    el('p', { class: 'mem-axis' }, '가중치만 센 크기. 24 GB 그래픽카드 한 장에 BF16은 빠듯하고 INT4는 여유 있게 들어갑니다.')));
};
