(() => {
  const { rng, gauss, fix, maxAbs, hadamard } = QZ;
  const qTok = (row, b) => { const m = 2 ** (b - 1) - 1, s = maxAbs(row) / m || 1; return row.map((v) => s * Math.max(-m, Math.min(m, Math.round(v / s)))); };
  const matT = (A, B) => A.map((a) => B.map((b) => a.reduce((s, v, k) => s + v * b[k], 0)));
  const relErr = (Y, Z) => { let e = 0, n = 0; Y.forEach((r, i) => r.forEach((v, j) => { e += (v - Z[i][j]) ** 2; n += v * v; })); return Math.sqrt(e / n); };
  const ratio = (X) => X.reduce((s, r) => { const a = r.map(Math.abs); return s + Math.max(...a) / (a.reduce((t, v) => t + v, 0) / a.length); }, 0) / X.length;

  /* 변환과 비트 */
  {
    const box = lab('lab-trans', '변환을 골라 W4A4, W8A8 오차 보기 (토큰 64개, 채널 32개)');
    const r = rng(11), T = 64, D = 32, OUT = [3, 20];
    const X0 = Array.from({ length: T }, () => Array.from({ length: D }, (_, j) => gauss(r) * (OUT.includes(j) ? 25 : 1)));
    const W0 = Array.from({ length: 24 }, () => Array.from({ length: D }, () => gauss(r) / Math.sqrt(D)));
    const Y = matT(X0, W0);
    let mode = 0, alpha = 50, wb = 4, ab = 4;
    const view = el('div'), out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const colMax = (M) => M[0].map((_, j) => Math.max(...M.map((row) => Math.abs(row[j]))));
    const draw = () => {
      let X = X0, W = W0;
      if (mode === 1 || mode === 3) {
        const a = alpha / 100, mx = colMax(X0), mw = colMax(W0), s = mx.map((v, j) => v ** a / mw[j] ** (1 - a));
        X = X.map((row) => row.map((v, j) => v / s[j])); W = W.map((row) => row.map((v, j) => v * s[j]));
      }
      if (mode >= 2) { X = X.map(hadamard); W = W.map(hadamard); }
      const Z = matT(X.map((row) => qTok(row, ab)), W.map((row) => qTok(row, wb)));
      const e = relErr(Y, Z), mx = colMax(X), mw = colMax(W), top = Math.max(...mx);
      view.replaceChildren(
        el('p', { class: 'hint' }, '입력 채널별 활성값 최댓값 (막대 32개)'),
        el('div', { class: 'heat', style: 'grid-template-columns:repeat(32, minmax(0, 1fr));align-items:end;height:70px;max-width:none' }, mx.map((v) => el('i', { class: v > 0.5 * top && mode === 0 ? 'hot' : '', style: `aspect-ratio:auto;height:${Math.max(2, (70 * v) / top)}px` }))),
        el('p', { class: 'hint' }, '입력 채널별 가중치 최댓값'),
        el('div', { class: 'heat', style: 'grid-template-columns:repeat(32, minmax(0, 1fr));align-items:end;height:50px;max-width:none' }, mw.map((v) => el('i', { style: `aspect-ratio:auto;height:${Math.max(2, (50 * v) / Math.max(...mw))}px;background:var(--ok)` }))));
      out.replaceChildren(stats([[`W${wb}A${ab} 출력 오차`, fix(e, 4), e < 0.05 ? 'ok' : e > 0.2 ? 'bad' : ''], ['활성값 최댓값 / 평균', fix(ratio(X), 1)], ['가중치 최댓값 / 평균', fix(ratio(W), 1)]]));
      res.textContent = ['이상치 채널 두 개가 토큰마다 scale을 정해 나머지가 거칠게 양자화됩니다.', 'α를 바꾸며 활성값과 가중치의 막대가 어떻게 달라지는지 보세요. α가 클수록 활성값은 평평해지고 가중치가 울퉁불퉁해집니다.', '하다마르 회전 뒤에는 모든 채널의 크기가 비슷해집니다.', 'scale로 크기를 맞춘 뒤 돌리면 남은 차이까지 흩어집니다.'][mode];
    };
    const alphaBox = el('div');
    const alphaSl = slider('SmoothQuant α', 0, 100, alpha, (v) => { alpha = v; draw(); }, (v) => fix(v / 100, 2));
    box.append(chips(['변환 없음', 'SmoothQuant', '하다마르', 'SmoothQuant + 하다마르'], mode, (i) => { mode = i; alphaBox.hidden = !(i === 1 || i === 3); draw(); }).node,
      alphaBox, slider('가중치 비트', 2, 8, wb, (v) => { wb = v; draw(); }), slider('활성값 비트', 2, 8, ab, (v) => { ab = v; draw(); }), view, out, res);
    alphaBox.append(alphaSl); alphaBox.hidden = true;
    draw();
  }

  /* 하다마르로 흩기 */
  {
    const box = lab('lab-had', '한 좌표의 큰 값을 하다마르로 흩기 (길이 16)');
    const r = rng(21);
    let spike = 20, pos = 5, base = Array.from({ length: 16 }, () => gauss(r));
    const view = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const barsOf = (v, top, cls) => {
      const W = 640, H = 110, mid = H / 2, bw = W / v.length;
      return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img' },
        svg('line', { x1: 0, x2: W, y1: mid, y2: mid, class: 'axis' }),
        v.map((x, i) => { const hgt = Math.max(1.5, ((mid - 6) * Math.abs(x)) / top); return svg('rect', { x: i * bw + 3, width: bw - 6, y: x >= 0 ? mid - hgt : mid, height: hgt, class: cls, rx: 2 }); }));
    };
    const q4 = (v) => qTok(v, 4);
    const draw = () => {
      const v = base.map((x, i) => (i === pos ? spike : x)), h = hadamard(v), top = Math.max(maxAbs(v), maxAbs(h));
      const e1 = Math.sqrt(v.reduce((s, x, i) => s + (x - q4(v)[i]) ** 2, 0)), hq = q4(h);
      // 회전한 쪽은 양자화한 뒤 되돌려서 원래 좌표의 오차를 잰다
      const back = hadamard(hq), e2 = Math.sqrt(v.reduce((s, x, i) => s + (x - back[i]) ** 2, 0));
      view.replaceChildren(el('p', { class: 'hint' }, '원래 벡터'), barsOf(v, top, 'hot'), el('p', { class: 'hint' }, '하다마르로 돌린 벡터'), barsOf(h, top, 'line'));
      res.innerHTML = `길이는 둘 다 <b class="mono">${fix(Math.hypot(...v), 2)}</b>로 같습니다. 최댓값은 ${fix(maxAbs(v), 2)} → ${fix(maxAbs(h), 2)}. 4비트로 양자화했다가 되돌린 오차의 크기: 원래 좌표에서 <b class="mono">${fix(e1, 3)}</b>, 돌려서 양자화하면 <b class="mono">${fix(e2, 3)}</b>.`;
    };
    box.append(slider('큰 값의 크기', 0, 60, spike, (v) => { spike = v; draw(); }), slider('큰 값의 위치', 0, 15, pos, (v) => { pos = v; draw(); }), view, res,
      el('div', { class: 'row' }, button('다른 벡터', () => { base = Array.from({ length: 16 }, () => gauss(r)); draw(); }, true)));
    draw();
  }

  mountQuizzes({
    'q5-eq': { q: '입력 채널 두 개에서 보정 데이터의 활성값 최댓값이 (16, 1), 가중치 열의 최댓값이 (1, 1)입니다. SmoothQuant α = 0.5일 때 첫째 채널의 s₁은 얼마인가요?', type: 'num', answer: 4, tol: 1e-9, near: [[16, 'α = 0.5이므로 제곱근을 씁니다.'], [0.25, 's = max|X|^α / max|W|^(1−α)입니다. 분자와 분모를 확인하세요.']], hint: 's₁ = 16^0.5 / 1^0.5', sol: [
      '4',
      's₁ = 16^0.5 / 1^0.5 = 4 / 1 = 4입니다. s₂ = 1^0.5 / 1^0.5 = 1입니다.',
      '변환 뒤 활성값 최댓값은 (16/4, 1/1) = (4, 1), 가중치 열 최댓값은 (1 × 4, 1 × 1) = (4, 1)입니다.',
      '활성값의 채널 차이가 16배에서 4배로 줄고, 대신 가중치에 4배 차이가 생겼습니다. α = 0.5는 어려움을 양쪽에 반씩 나눕니다. 곱 xⱼwⱼ는 그대로이므로 출력은 바뀌지 않습니다.',
    ] },
    'q5-alpha': { q: 'SmoothQuant에서 α = 1로 두면 어떤 일이 일어나나요?', choices: [
      ['활성값 채널의 최댓값이 모두 1로 평평해지지만, 그 차이가 전부 가중치로 넘어가 가중치가 양자화하기 어려워진다', true],
      ['아무 변환도 하지 않은 것과 같다', false, '그것은 α = 0에 가깝습니다.'],
      ['활성값과 가중치가 모두 평평해진다', false, 'scale 하나로 두 쪽을 동시에 평평하게 할 수는 없습니다.'],
      ['출력이 바뀐다', false, '어떤 α든 출력은 그대로입니다.'],
    ], sol: [
      '활성값은 평평, 가중치가 울퉁불퉁',
      'α = 1이면 sⱼ = max|Xⱼ|입니다. 변환 뒤 활성값 채널 j의 최댓값은 max|Xⱼ| / sⱼ = 1로 모두 같아집니다.',
      '가중치 열 j에는 max|Xⱼ|가 곱해지므로, 활성값의 이상치 채널이 이제 가중치의 이상치 열이 됩니다. 가중치는 출력 채널별 scale을 쓰므로 한 행 안에 큰 열이 생기면 나머지 열이 거칠어집니다.',
      '실습에서 α = 1의 오차(0.028)가 α = 0과 비슷하게 나빴던 이유입니다. 어려움을 어디에 둘지 나누는 것이 α의 역할입니다.',
    ] },
    'q5-rot': { q: '길이 256인 벡터에서 한 좌표만 64이고 나머지는 0입니다. 정규화한 하다마르 행렬(원소 ±1/16)로 돌리면 각 좌표의 절댓값은 얼마가 되나요?', type: 'num', answer: 4, tol: 1e-9, near: [[0.25, '64 × (1/16)입니다.'], [64, '회전하면 크기가 모든 좌표로 나뉩니다.']], hint: '결과의 각 좌표 = 64 × (±1/√256)', sol: [
      '4',
      '정규화한 하다마르 행렬의 원소는 ±1/√256 = ±1/16입니다.',
      '한 좌표만 0이 아니므로 결과의 각 좌표는 64 × (±1/16) = ±4입니다.',
      '길이는 √(256 × 4²) = 64로 그대로입니다. 최댓값은 64에서 4로 16배 줄었으므로, 같은 비트에서 scale이 16배 작아집니다. 실제 활성값은 이상치 외의 값도 있어 이만큼 극적이지는 않지만 원리는 같습니다.',
    ] },
    'q5-had': { q: 'QuaRot 같은 방법이 무작위 직교 행렬 대신 하다마르 행렬을 즐겨 쓰는 가장 큰 실용적 이유는 무엇인가요?', choices: [
      ['실행 중에 곱해야 하는 곳에서 곱셈 없이 d log d번의 덧셈, 뺄셈으로 계산할 수 있기 때문', true],
      ['하다마르 행렬만 직교 행렬이기 때문', false, '무작위 직교 행렬도 직교입니다.'],
      ['하다마르 행렬은 출력을 바꾸지 않지만 무작위 직교 행렬은 바꾸기 때문', false, '어떤 직교 행렬이든 양쪽에 곱하면 출력은 그대로입니다.'],
      ['하다마르 행렬은 양자화 오차를 0으로 만들기 때문', false, '오차를 줄일 뿐입니다.'],
    ], sol: [
      '빠르게 계산할 수 있다',
      '대부분의 회전은 가중치에 미리 합쳐 두지만, 어텐션 안이나 FFN의 마지막 층 앞처럼 합칠 수 없는 곳에서는 실행 중에 회전을 곱해야 합니다.',
      '일반 직교 행렬은 d × d 행렬곱(d²번)이 들어 양자화로 아낀 시간을 잡아먹습니다. 하다마르는 나비 구조로 d log d번의 덧셈, 뺄셈이면 됩니다.',
      '또 원소 크기가 모두 같아 어떤 좌표의 이상치든 고르게 흩는다는 보장이 있습니다. 실습에서도 무작위 직교(W4A4 0.178)보다 하다마르(0.153)가 좋았습니다.',
    ] },
    'q5-1': { q: 'SmoothQuant의 활성값 나누기(X / s)를 실행 비용 없이 처리하는 방법으로 알맞은 것은 무엇인가요?', choices: [
      ['앞에 있는 정규화 층(LayerNorm, RMSNorm)의 채널별 곱하는 가중치를 s로 미리 나눠 둔다', true],
      ['실행 중에 토큰마다 s로 나눈다', false, '가능하지만 비용이 듭니다. 미리 합칠 수 있다는 것이 요점입니다.'],
      ['s를 양자화 scale에 합친다', false, 's는 입력 채널마다 달라서 행렬곱의 합 밖으로 꺼낼 수 없습니다(3강).'],
      ['나누지 않아도 된다', false, '나누지 않으면 출력이 바뀝니다.'],
    ], sol: [
      '앞 정규화 층의 가중치에 합친다',
      '트랜스포머에서 어텐션과 FFN의 입력은 정규화 층의 출력입니다. 정규화 층은 마지막에 채널별 가중치 γⱼ를 곱합니다.',
      'γⱼ를 γⱼ / sⱼ로 바꿔 두면 정규화 층의 출력이 처음부터 X / s가 됩니다. 실행할 때 추가 계산이 없습니다.',
      '가중치 쪽 W · s는 양자화 전에 한 번 곱해 두면 됩니다. 이렇게 변환을 앞뒤 층에 흡수하는 것이 등가 변환 기법들의 공통된 설계 원칙입니다.',
    ] },
    'q5-2': { q: '실습 코드 [3]에서 하다마르만 쓴 W4A4 오차는 0.153, SmoothQuant 뒤 하다마르는 0.066이었습니다. 둘을 함께 쓰면 더 좋은 이유로 가장 알맞은 것은 무엇인가요?', choices: [
      ['SmoothQuant는 채널 사이의 크기 차이를 활성값과 가중치 사이에서 나누고, 회전은 남은 차이를 모든 채널로 흩어 서로 다른 일을 하기 때문', true],
      ['변환을 두 번 하면 비트가 늘기 때문', false, '비트는 그대로입니다.'],
      ['하다마르만 쓰면 출력이 바뀌기 때문', false, '어느 쪽이든 출력은 그대로입니다.'],
      ['우연이다', false, '두 변환이 다루는 대상이 다르므로 함께 쓰는 것이 자연스럽습니다.'],
    ], sol: [
      '하는 일이 달라서 보완된다',
      '하다마르는 활성값과 가중치를 각각 고르게 만들지만, 활성값 전체가 가중치보다 훨씬 큰 범위를 가진다는 불균형은 그대로 둡니다. 4비트 활성값에는 여전히 부담입니다.',
      'SmoothQuant는 그 불균형을 가중치 쪽으로 일부 넘깁니다. 그러고 나서 돌리면 양쪽 다 적당한 크기로 고르게 퍼집니다.',
      '최근 기법(OSTQuant, FlatQuant 등)이 scale과 회전을 함께 학습하는 이유가 이것이고, 2025년 비교 연구도 둘을 함께 쓰는 것이 가장 좋다고 보고했습니다.',
    ] },
    'q5-code': { q: 'lesson5_solution.py에서 하다마르 회전 뒤 활성값의 (최댓값 / 평균 절댓값)은 얼마였나요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 2.7, tol: 0.06, near: [[37.1, '회전하기 전의 값입니다.'], [3.9, '무작위 직교 회전의 값입니다.']], sol: [
      '약 2.7',
      '회전 전에는 이상치 채널 때문에 한 토큰 안에서 최댓값이 평균의 약 37배였습니다.',
      '하다마르로 돌리면 2.7배가 됩니다. 정규분포에서 256개 중 최댓값이 평균 절댓값의 약 3배인 것과 비슷하니, 이상치가 거의 사라진 셈입니다.',
      'scale은 최댓값으로 정해지므로 이 비율이 작을수록 대부분의 값이 격자를 넉넉히 씁니다. W4A4 오차가 0.279에서 0.153으로 준 것이 그 결과입니다.',
    ] },
  });
})();
