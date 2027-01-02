(() => {
  const { rng, gauss, fix } = QZ;

  /* 양자화 놀이터 */
  {
    const box = lab('lab-quant', '분포, 비트, 클리핑을 바꿔 보기');
    const N = 20000, r = rng(2);
    const half = () => Math.abs(gauss(r));
    const lap = () => { const u = r() - 0.5; return -Math.sign(u) * Math.log(1 - 2 * Math.abs(u)) / Math.SQRT2; };
    const sets = [Array.from({ length: N }, () => gauss(r)), Array.from({ length: N }, lap), Array.from({ length: N }, half)];
    let d = 0, asym = 0, bits = 4, clipPct = 100;
    const view = el('div'), curve = el('div'), out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    // 범위 [lo, hi]에 2^b칸(대칭은 2^b − 1칸)을 둔 양자화기로 MSE를 잰다
    const quantizer = (data, ratio) => {
      let lo, hi, n;
      const mx = Math.max(...data), mn = Math.min(...data), am = Math.max(mx, -mn);
      if (asym) { lo = Math.min(0, mn) * ratio; hi = mx * ratio; n = 2 ** bits - 1; } else { hi = am * ratio; lo = -hi; n = 2 ** bits - 2; }
      const s = (hi - lo) / n, z = Math.round(-lo / s);
      const f = (x) => s * (Math.max(0, Math.min(n, Math.round(x / s) + z)) - z);
      let e = 0, c = 0;
      for (const x of data) { const y = f(x); e += (x - y) ** 2; if (x > hi + s / 2 || x < lo - s / 2) c++; }
      return { s, lo, hi, n, z, mse: e / data.length, clipped: c / data.length };
    };
    const hist = (data, q) => {
      const lo = Math.min(...data), hi = Math.max(...data), B = 80, cnt = new Array(B).fill(0);
      for (const x of data) cnt[Math.min(B - 1, Math.floor(((x - lo) / (hi - lo)) * B))]++;
      const mx = Math.max(...cnt), W = 640, H = 170, X = (v) => 10 + ((v - lo) / (hi - lo)) * (W - 20);
      const grid = [];
      for (let k = 0; k <= q.n; k++) { const v = q.s * (k - q.z); if (v >= lo && v <= hi) grid.push(v); }
      return svg('svg', { viewBox: `0 0 ${W} ${H + 24}`, class: 'plot', role: 'img', 'aria-label': '값의 분포와 양자화 격자' },
        cnt.map((c, i) => svg('rect', { x: 10 + (i * (W - 20)) / B, y: H - (c / mx) * (H - 10), width: (W - 20) / B - 1, height: (c / mx) * (H - 10), class: 'soft' })),
        grid.map((v) => svg('line', { x1: X(v), x2: X(v), y1: H - 4, y2: H + 6, class: 'mark2', style: 'stroke-dasharray:none;stroke-width:2' })),
        [q.lo, q.hi].filter((v) => v > lo && v < hi).map((v) => svg('line', { x1: X(v), x2: X(v), y1: 4, y2: H, class: 'mark' })),
        svg('text', { x: 10, y: H + 20 }, fix(lo, 2)), svg('text', { x: W - 10, y: H + 20, 'text-anchor': 'end' }, fix(hi, 2)));
    };
    const draw = () => {
      const data = sets[d], q = quantizer(data, clipPct / 100);
      view.replaceChildren(hist(data, q));
      const pts = []; for (let p = 10; p <= 100; p += 2) pts.push([p, quantizer(data, p / 100).mse]);
      const best = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
      const ymax = Math.max(...pts.map((p) => p[1]));
      curve.replaceChildren(plot({ h: 200, xr: [10, 100], yr: [Math.max(1e-5, Math.min(...pts.map((p) => p[1])) / 2), ymax * 1.5], logy: true, xticks: [10, 25, 50, 75, 100], series: [{ pts }, { pts: [[clipPct, q.mse]], dots: true, cls: 'hot', r: 5 }], marks: [[best[0], 'mark2']], xlab: '클리핑 범위 (최댓값의 %)', ylab: 'MSE (로그 눈금)' }));
      out.replaceChildren(stats([['scale', fix(q.s, 4)], ['MSE', fix(q.mse, 5)], ['SQNR', `${fix(10 * Math.log10(data.reduce((a, x) => a + x * x, 0) / data.length / q.mse), 1)} dB`], ['잘린 값', `${fix(100 * q.clipped, 2)}%`]]));
      res.innerHTML = `가장 좋은 클리핑 범위는 최댓값의 약 <b>${best[0]}%</b>, 그때 MSE ${fix(best[1], 5)}입니다. 회색 막대는 값의 분포, 파란 눈금은 표현할 수 있는 값, 주황 점선은 클리핑 경계입니다.`;
    };
    box.append(chips(['정규분포', '라플라스', 'ReLU 출력'], d, (i) => { d = i; draw(); }).node,
      chips(['대칭', '비대칭'], asym, (i) => { asym = i; draw(); }).node,
      slider('비트', 2, 8, bits, (v) => { bits = v; draw(); }),
      slider('클리핑 (최댓값의 %)', 10, 100, clipPct, (v) => { clipPct = v; draw(); }, (v) => `${v}%`),
      view, curve, out, res);
    draw();
  }

  /* 정수 내적 */
  {
    const box = lab('lab-dot', '정수만으로 내적 계산하기 (INT8, 대칭)');
    const r = rng(5), body = el('div');
    const fresh = () => {
      const x = Array.from({ length: 6 }, () => +fix(gauss(r), 2)), w = Array.from({ length: 6 }, () => +fix(gauss(r) * 0.3, 3));
      const sx = QZ.maxAbs(x) / 127, sw = QZ.maxAbs(w) / 127;
      const qx = x.map((v) => Math.round(v / sx)), qw = w.map((v) => Math.round(v / sw));
      const acc = qx.reduce((a, q, i) => a + q * qw[i], 0), y = x.reduce((a, v, i) => a + v * w[i], 0), yq = sx * sw * acc;
      body.replaceChildren(el('div', { class: 'scroll' }, el('table', {},
        el('tr', {}, el('th', {}, 'k'), ...x.map((_, i) => el('th', { class: 'm' }, String(i)))),
        el('tr', {}, el('td', {}, 'x'), ...x.map((v) => el('td', { class: 'm' }, fix(v, 2)))),
        el('tr', {}, el('td', {}, 'q_x'), ...qx.map((v) => el('td', { class: 'm' }, String(v)))),
        el('tr', {}, el('td', {}, 'w'), ...w.map((v) => el('td', { class: 'm' }, fix(v, 3)))),
        el('tr', {}, el('td', {}, 'q_w'), ...qw.map((v) => el('td', { class: 'm' }, String(v)))),
        el('tr', {}, el('td', {}, 'q_x·q_w'), ...qx.map((v, i) => el('td', { class: 'm' }, String(v * qw[i])))))),
      el('div', { class: 'result', html: `s<sub>x</sub> = ${fix(sx, 5)}, s<sub>w</sub> = ${fix(sw, 5)}<br>정수 합 Σq<sub>x</sub>q<sub>w</sub> = <b class="mono">${acc}</b> (INT32에 모은다)<br>s<sub>x</sub>s<sub>w</sub> × ${acc} = <b class="mono">${fix(yq, 5)}</b>, 실수로 계산한 값 <b class="mono">${fix(y, 5)}</b>, 차이 ${fix(Math.abs(y - yq), 5)}` }));
    };
    box.append(body, el('div', { class: 'row' }, button('새 값', fresh, true)));
    fresh();
  }

  mountQuizzes({
    'q2-scale': { q: '최댓값이 2.8인 텐서를 4비트 대칭 양자화합니다(정수 −7~7, scale = 최댓값 / 7). x = 1.1은 어떤 정수가 되나요?', type: 'num', answer: 3, near: [[2, '1.1 / 0.4 = 2.75를 반올림하세요.'], [1.2, '정수 q를 묻습니다. 1.2는 복원한 값입니다.']], hint: 's = 2.8 / 7', sol: [
      '3',
      's = 2.8 / 7 = 0.4입니다.',
      'x / s = 1.1 / 0.4 = 2.75이고, 반올림하면 3입니다. 범위 −7~7 안이므로 자르지 않습니다.',
      '복원하면 0.4 × 3 = 1.2로, 오차는 0.1입니다. 오차의 최댓값은 s/2 = 0.2입니다.',
    ] },
    'q2-zp': { q: '값의 범위가 [−0.5, 3.0]인 활성값을 8비트 비대칭 양자화합니다(정수 0~255). zero-point z는 얼마인가요?', type: 'num', answer: 36, near: [[36.43, 'z는 정수로 반올림합니다.'], [128, '대칭일 때처럼 가운데가 아닙니다. 범위가 한쪽으로 치우쳐 있습니다.']], hint: 's = 3.5 / 255, z = round(0.5 / s)', sol: [
      '36',
      's = (3.0 − (−0.5)) / 255 = 3.5 / 255 ≈ 0.013725입니다.',
      'z = round(−min / s) = round(0.5 / 0.013725) = round(36.43) = 36입니다.',
      '실수 0은 정수 36에 정확히 놓입니다. 그 대가로 범위의 끝이 조금 움직입니다. 정수 0은 −36s ≈ −0.494, 정수 255는 219s ≈ 3.006을 나타냅니다.',
      '대칭 양자화라면 [−3, 3]을 써야 해서 −3~−0.5 구간의 정수를 낭비합니다.',
    ] },
    'q2-noise': { q: '범위는 그대로 두고 비트를 하나 줄이면, 반올림 오차의 평균 제곱은 약 몇 배가 되나요?', type: 'num', answer: 4, tol: 0.3, near: [[2, 's가 두 배가 되고, 평균 제곱은 s²에 비례합니다.'], [0.25, '비트를 줄이면 오차는 커집니다.']], hint: '오차의 평균 제곱 ≈ s² / 12', sol: [
      '약 4배',
      '비트가 하나 줄면 같은 범위를 절반 개수의 칸으로 나누므로 s가 약 두 배가 됩니다.',
      '평균 제곱 오차는 s² / 12에 비례하므로 2² = 4배입니다.',
      'dB로는 10 log₁₀ 4 ≈ 6 dB입니다. 8비트에서 4비트로 가면 약 4⁴ = 256배, 24 dB가 나빠집니다. 대칭 양자화는 칸 수가 2ᵇ − 1이 아니라 2ᵇ − 2라서 정확히는 4보다 조금 큽니다.',
    ] },
    'q2-clip': { q: '정규분포를 4비트로 양자화할 때 최댓값보다 좁게 자르는 편이 MSE가 작은 이유로 가장 알맞은 것은 무엇인가요?', choices: [
      ['드문 큰 값 몇 개를 잘라 생기는 오차보다, s가 작아져 대부분의 값에서 줄어드는 반올림 오차가 더 크기 때문', true],
      ['잘린 값은 오차가 0이기 때문', false, '잘린 값은 오히려 오차가 큽니다.'],
      ['최댓값이 항상 잘못 측정되기 때문', false, '측정은 정확합니다. 문제는 그 값이 드물다는 것입니다.'],
      ['비트가 적으면 클리핑이 반올림을 대신하기 때문', false, '클리핑과 반올림은 둘 다 일어납니다.'],
    ], sol: [
      '반올림 오차의 감소가 클리핑 오차보다 크다',
      '전체 MSE는 (범위 안 값의 반올림 오차) + (범위 밖 값의 클리핑 오차)입니다.',
      'c를 줄이면 s = c / 7이 줄어 반올림 오차 s²/12가 c²에 비례해 줄어듭니다. 이 감소는 거의 모든 값에 적용됩니다.',
      '클리핑 오차는 |x| > c인 값에서만 생기는데, 정규분포에서 |x| > 2.5인 값은 약 1.2%뿐입니다.',
      '그래서 c를 최댓값에서 줄여 가면 처음에는 전체 오차가 줄다가, 잘리는 값이 많아지는 지점부터 다시 늘어납니다. 그 사이의 최적점이 4비트 정규분포에서 약 2.5σ입니다.',
    ] },
    'q2-int': { q: 'INT8 대칭 양자화(정수 −127~127)한 입력 4,096개와 가중치 4,096개의 정수 내적 Σq<sub>x</sub>q<sub>w</sub>가 가질 수 있는 가장 큰 절댓값은 얼마인가요?', type: 'num', answer: 66064384, near: [[16129, '곱 하나의 최댓값입니다. 4,096개를 더합니다.'], [67108864, '−128을 쓰지 않으므로 127 × 127입니다.']], hint: '127 × 127 × 4096', sol: [
      '66,064,384',
      '곱 하나의 최대 절댓값은 127 × 127 = 16,129입니다.',
      '4,096개가 모두 최대이고 부호가 같으면 16,129 × 4,096 = 66,064,384입니다.',
      '이 값은 약 2²⁶이라 INT32(최대 약 2.1 × 10⁹)에 여유 있게 들어갑니다. 16비트에 모으면 곧 넘치므로 누적은 32비트로 합니다. 4비트끼리 곱할 때도 같은 이유로 누적기는 넓게 둡니다.',
    ] },
    'q2-1': { q: '범위 [−1, 2]를 4비트 비대칭 양자화합니다(정수 0~15). x = 0.75를 양자화했다가 복원하면 얼마가 되나요?', type: 'num', answer: 0.8, tol: 1e-9, near: [[0.75, '격자에 없는 값입니다. s와 z부터 구하세요.'], [9, '정수 q입니다. 복원값 s(q − z)를 구하세요.']], hint: 's = 3 / 15 = 0.2, z = round(1 / 0.2)', sol: [
      '0.8',
      's = (2 − (−1)) / 15 = 0.2, z = round(1 / 0.2) = 5입니다.',
      'q = round(0.75 / 0.2) + z = round(3.75) + 5 = 4 + 5 = 9입니다. 0~15 안이므로 자르지 않습니다.',
      '복원값은 s(q − z) = 0.2 × (9 − 5) = 0.8입니다. 오차는 0.05로 s/2 = 0.1보다 작습니다.',
    ] },
    'q2-code': { q: 'lesson2_solution.py [4]에서 라플라스 분포의 MSE는 최댓값으로 자를 때보다 가장 좋은 c를 쓸 때 약 몇 분의 1이 되나요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 4.6, tol: 0.15, near: [[2.6, '정규분포의 비율입니다.']], hint: '0.1261 / 0.0275', sol: [
      '약 4.6분의 1',
      '0.1261 / 0.0275 ≈ 4.59입니다. 정규분포는 0.0332 / 0.0128 ≈ 2.6입니다.',
      '라플라스는 꼬리가 두꺼워 최댓값(약 9σ)이 중심에서 멀리 떨어져 있습니다. 최댓값에 맞추면 s가 매우 커지므로 클리핑의 이득이 큽니다.',
      'LLM의 가중치와 활성값은 정규분포보다 꼬리가 두꺼운 경우가 많습니다. 범위를 어떻게 정하느냐가 4비트에서 특히 중요한 이유입니다. 더 근본적인 해결책은 분포 자체를 바꾸는 것이고, 5강의 회전이 그 방법입니다.',
    ] },
  });
})();
