(() => {
  const { rng, gauss, fix, maxAbs } = QZ;
  // 작은 행렬 계산
  const inv = (A) => {
    const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
    }
    return M.map((r) => r.slice(n));
  };
  const cholU = (A) => { // A = Uᵀ U, U 위삼각
    const n = A.length, L = A.map(() => new Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
    return L[0].map((_, j) => L.map((r) => r[j]));
  };
  const quad = (e, H) => e.reduce((s, a, i) => s + a * e.reduce((t, b, j) => t + H[i][j] * b, 0), 0);

  /* GPTQ 한 열씩 */
  {
    const box = lab('lab-gptq', 'GPTQ를 한 열씩 따라가기 (가중치 한 행, 입력 8개, 3비트)');
    const D = 8, BITS = 3, M = 2 ** (BITS - 1) - 1;
    let seed = 4, order = 0, st;
    const body = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const init = () => {
      const r = rng(seed);
      // 입력끼리 상관이 있도록 잠재 변수 3개를 섞는다
      const Z = Array.from({ length: 200 }, () => [gauss(r), gauss(r), gauss(r)]);
      const mixv = Array.from({ length: D }, () => [gauss(r), gauss(r), gauss(r)]);
      const scale = Array.from({ length: D }, (_, k) => (k === 2 || k === 5 ? 3 : 1));
      const X = Z.map((z) => mixv.map((m, k) => scale[k] * (m[0] * z[0] + m[1] * z[1] + m[2] * z[2] + 0.3 * gauss(r))));
      const H0 = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => X.reduce((s, x) => s + x[i] * x[j], 0) / X.length));
      const damp = 0.01 * H0.reduce((s, r2, i) => s + r2[i], 0) / D;
      const H = H0.map((row, i) => row.map((v, j) => v + (i === j ? damp : 0)));
      const w0 = Array.from({ length: D }, () => gauss(r) * 0.5);
      const s = maxAbs(w0) / M, q = (v) => s * Math.max(-M, Math.min(M, Math.round(v / s)));
      const perm = order ? [...Array(D).keys()].sort((a, b) => H[b][b] - H[a][a]) : [...Array(D).keys()];
      const Hp = perm.map((i) => perm.map((j) => H[i][j]));
      st = { H, w0, s, q, perm, U: cholU(inv(Hp)), w: perm.map((i) => w0[i]), wq: new Array(D).fill(null), i: 0, rtn: w0.map(q) };
    };
    const step = () => {
      if (st.i >= D) return;
      const { U, w, wq, q } = st, i = st.i;
      wq[i] = q(w[i]);
      const err = (w[i] - wq[i]) / U[i][i];
      for (let j = i + 1; j < D; j++) w[j] -= err * U[i][j];
      st.i++;
      draw(i);
    };
    const draw = (just = -1) => {
      const { perm, w, wq, w0, rtn, H, q, i } = st;
      // 원래 순서로 되돌려 보여 준다
      const cur = new Array(D), fixd = new Array(D);
      perm.forEach((k, p) => { cur[k] = w[p]; fixd[k] = wq[p]; });
      const rowOf = (name, arr, f, hotk) => el('tr', {}, el('td', {}, name), ...arr.map((v, k) => el('td', { class: 'm', style: k === hotk ? 'color:var(--hot);font-weight:700' : null }, f(v, k))));
      const justk = just >= 0 ? perm[just] : -1;
      body.replaceChildren(el('div', { class: 'scroll' }, el('table', {},
        el('tr', {}, el('th', {}, '입력 채널'), ...w0.map((_, k) => el('th', { class: 'm' }, `${k}${k === 2 || k === 5 ? '*' : ''}`))),
        el('tr', {}, el('td', {}, '순서'), ...w0.map((_, k) => el('td', { class: 'm' }, String(perm.indexOf(k) + 1)))),
        rowOf('원래 w', w0, (v) => fix(v, 3)),
        rowOf('지금 w', cur, (v, k) => (fixd[k] === null ? fix(v, 3) : '·'), justk),
        rowOf('GPTQ ŵ', fixd, (v) => (v === null ? '' : fix(v, 3)), justk),
        rowOf('RTN ŵ', rtn, (v) => fix(v, 3)))));
      const final = cur.map((v, k) => (fixd[k] === null ? q(v) : fixd[k]));
      const eG = quad(w0.map((v, k) => v - final[k]), H), eR = quad(w0.map((v, k) => v - rtn[k]), H);
      res.innerHTML = `${i}/${D}열 고정. 남은 열을 지금 값에서 반올림한다고 치면 출력 오차 (w − ŵ)ᵀH(w − ŵ) = <b class="mono">${fix(eG, 4)}</b>, RTN은 <b class="mono">${fix(eR, 4)}</b>.${i === D ? (eG < eR ? ' GPTQ가 더 작습니다.' : ' 이번 가중치에서는 RTN이 더 작습니다. 새 가중치로 여러 번 해 보세요.') : ''}`;
    };
    const restart = () => { init(); draw(); };
    box.append(chips(['열 순서대로', 'H 대각이 큰 열부터'], order, (k) => { order = k; restart(); }).node, body,
      el('div', { class: 'row' }, button('다음 열', step), button('처음부터', restart, true), button('새 가중치', () => { seed++; restart(); }, true)), res,
      el('p', { class: 'hint' }, '*는 입력이 3배 큰 채널입니다. 주황 글씨가 방금 고정한 열입니다. 고정한 열의 반올림 오차가 아직 고정하지 않은 열의 “지금 w”를 움직이는 것을 보세요.'));
    restart();
  }

  mountQuizzes({
    'q4-obj': { q: '층별 재구성 목표 ‖XWᵀ − XŴᵀ‖²를 계산하는 데 보정 데이터 X 전체가 필요할까요?', choices: [
      ['아니다. H = XᵀX (d × d) 하나만 있으면 된다', true],
      ['그렇다. 토큰마다 따로 계산해야 한다', false, '전개하면 X는 XᵀX 꼴로만 들어갑니다.'],
      ['W만 있으면 되고 X는 필요 없다', false, 'X가 없으면 입력 채널의 크기와 상관을 알 수 없습니다.'],
      ['X의 대각 성분만 있으면 된다', false, '채널 사이의 상관(비대각 성분)이 오차 보상의 핵심입니다.'],
    ], sol: [
      'H = XᵀX만 있으면 된다',
      '행 하나에 대해 ‖X(w − ŵ)‖² = (w − ŵ)ᵀ XᵀX (w − ŵ)입니다.',
      '그래서 토큰 수 n이 아무리 많아도 d × d 행렬 H 하나로 요약됩니다. 보정 데이터를 층에 흘리면서 H에 XᵀX를 더해 가면 됩니다.',
      '4096차원 층이라면 H는 약 1,600만 개 값이고, 같은 층의 모든 출력 채널이 같은 H를 공유합니다. GPTQ가 빠른 이유 중 하나입니다.',
    ] },
    'q4-round': { q: '본문 2절의 예에서 w = (0.6, 0.6), H = [[1, 0.9], [0.9, 1]]일 때 ŵ = (1, 0)의 출력 오차 eᵀHe는 얼마인가요? (e = w − ŵ)', type: 'num', answer: 0.088, tol: 1e-6, near: [[0.608, '(1, 1)의 값입니다.'], [0.52, '비대각 성분 2 × 0.9 × e₁e₂를 더하세요.']], hint: 'e = (−0.4, 0.6). eᵀHe = e₁² + e₂² + 2 × 0.9 × e₁e₂', sol: [
      '0.088',
      'e = (0.6 − 1, 0.6 − 0) = (−0.4, 0.6)입니다.',
      'eᵀHe = e₁² + e₂² + 2 × 0.9 × e₁e₂ = 0.16 + 0.36 + 1.8 × (−0.24) = 0.52 − 0.432 = 0.088입니다.',
      '가장 가까운 (1, 1)은 0.608, (0, 0)은 1.368입니다. 두 입력이 늘 같이 움직이므로 출력은 w₁ + w₂에 거의 좌우되는데, (1, 0)은 합 1로 원래 합 1.2에 가깝고 (1, 1)은 합 2로 멉니다.',
      '가중치를 하나씩 보면 손해인데 출력으로 보면 이득인 선택이 있다는 것이 GPTQ, AdaRound 같은 방법의 출발점입니다.',
    ] },
    'q4-upd': { q: '가중치 두 개 w = (0.3, 0.5), H⁻¹ = [[2, −1], [−1, 2]]입니다. w₁을 0으로 양자화했을 때 OBS 식으로 갱신한 w₂는 얼마인가요?', type: 'num', answer: 0.65, tol: 1e-9, near: [[0.35, '부호를 확인하세요. δ = 0.3, [H⁻¹]₂₁ = −1이므로 빼는 값이 음수입니다.'], [0.8, 'δ를 [H⁻¹]₁₁ = 2로 나누세요.']], hint: 'w₂ ← w₂ − δ / [H⁻¹]₁₁ × [H⁻¹]₂₁', sol: [
      '0.65',
      'δ = w₁ − quant(w₁) = 0.3 − 0 = 0.3입니다.',
      'w₂ ← w₂ − (δ / [H⁻¹]₁₁) × [H⁻¹]₂₁ = 0.5 − (0.3 / 2) × (−1) = 0.5 + 0.15 = 0.65입니다.',
      'H⁻¹의 비대각이 음수라는 것은 H의 비대각이 양수, 곧 두 입력이 같은 방향으로 움직인다는 뜻입니다. w₁을 0.3만큼 줄였으니 같이 움직이는 w₂를 늘려 출력을 보전합니다.',
      '늘어나는 오차는 δ² / [H⁻¹]₁₁ = 0.09 / 2 = 0.045입니다. OBQ는 이 값이 가장 작은 가중치부터 양자화합니다.',
    ] },
    'q4-order': { q: 'GPTQ에서 H의 대각이 큰 열부터 양자화하면 결과가 좋아지는 이유로 가장 알맞은 것은 무엇인가요?', choices: [
      ['출력에 크게 영향을 주는 열을 일찍 정해야, 그 오차를 갚아 줄 남은 열이 많기 때문', true],
      ['대각이 큰 열은 반올림 오차가 0이기 때문', false, '반올림 오차는 열의 크기와 관계없이 생깁니다.'],
      ['뒤쪽 열은 양자화하지 않기 때문', false, '모든 열을 양자화합니다.'],
      ['계산량이 줄기 때문', false, '순서를 바꿔도 계산량은 같습니다.'],
    ], sol: [
      '중요한 열을 먼저, 갚아 줄 열이 많을 때',
      'H의 대각 Hₖₖ는 입력 채널 k의 크기(제곱 평균)입니다. 이 채널의 가중치 오차는 출력에 크게 번집니다.',
      'GPTQ는 고정한 열의 오차를 아직 고정하지 않은 열이 갚습니다. 마지막 열들은 갚아 줄 열이 거의 없으므로 반올림 오차가 그대로 남습니다.',
      '그래서 큰 열을 앞에 두면 중요한 오차는 보상받고, 보상받지 못하는 뒤쪽에는 덜 중요한 열이 옵니다. 실습에서 4비트 오차가 0.104에서 0.074로 줄었습니다. 격자 관점에서는 Babai 알고리즘의 기저 순서를 바꾸는 것과 같습니다.',
    ] },
    'q4-awq': { q: 'AWQ에서 입력 채널 k의 가중치에 s > 1을 곱하고 입력을 s로 나누면 그 채널의 양자화 오차가 줄어드는 이유는 무엇인가요?', choices: [
      ['행의 scale은 거의 그대로인데 그 채널의 반올림 오차는 나중에 s로 나뉘기 때문', true],
      ['s를 곱하면 그 채널이 16비트로 저장되기 때문', false, '모든 가중치가 같은 비트로 저장됩니다.'],
      ['입력을 s로 나누면 활성값의 이상치가 사라지기 때문', false, 'AWQ는 가중치만 양자화합니다. 활성값은 16비트입니다.'],
      ['s가 크면 클수록 항상 좋기 때문', false, 's가 너무 크면 그 채널이 행 최댓값이 되어 scale이 커지고 다른 채널이 나빠집니다.'],
    ], sol: [
      'scale은 그대로, 그 채널의 오차만 1/s배',
      '양자화된 가중치는 Q(w·s) = w·s + ε이고, ε의 크기는 행의 scale로 정해집니다. 한 채널만 키우면 그 채널이 행 최댓값이 되지 않는 한 scale은 변하지 않습니다.',
      '출력에서는 (w·s + ε)·(x / s) = w·x + ε·x / s이므로, 그 채널의 오차 기여가 1/s배가 됩니다.',
      '큰 활성값이 들어오는 채널일수록 오차가 출력에 크게 번지므로 그 채널을 키우는 것이 이득입니다. 그러나 s가 너무 크면 scale이 커져 다른 채널이 손해를 보므로 α로 균형을 찾습니다.',
    ] },
    'q4-1': { q: 'GPTQ의 층별 목표를 격자 문제로 보면, 암호학의 어떤 문제와 같은 꼴인가요?', choices: [
      ['최근접 벡터 문제(CVP): 주어진 점에 가장 가까운 격자점 찾기', true],
      ['이산 로그 문제', false, '군에서의 지수를 찾는 문제로, 격자와는 다릅니다.'],
      ['소인수분해', false, 'RSA의 바탕이 되는 문제입니다.'],
      ['최단 벡터 문제(SVP)만', false, 'SVP는 원점 말고 가장 짧은 격자 벡터를 찾는 문제입니다. 목표점이 있는 문제는 CVP입니다.'],
    ], sol: [
      'CVP',
      'ŵ가 s·ℤᵈ의 점이면 Xŵ는 X의 열을 기저로 하는 격자의 점입니다.',
      '‖Xw − Xŵ‖²를 최소로 하는 것은 목표점 Xw에 가장 가까운 격자점을 찾는 것, 곧 CVP입니다.',
      'CVP는 일반적으로 어려운 문제라서 정확히 풀지 않고 근사합니다. RTN은 가장 단순한 근사(좌표마다 반올림)이고, GPTQ는 Babai의 최근접 평면 근사입니다. 격자 암호의 공격 도구인 기저 축소와 열거(enumeration)가 더 나은 근사를 줄 수 있다는 점이 연구 주제가 됩니다(9강).',
    ] },
    'q4-code': { q: 'lesson4_solution.py의 마지막 줄에서 GPTQ의 가중치 오차(0.31)가 RTN(0.13)보다 큰데도 출력 오차는 더 작습니다. 그 이유로 가장 알맞은 것은 무엇인가요?', choices: [
      ['GPTQ는 가중치를 원래 값에 가깝게 하는 것이 아니라 보정 데이터에서 출력이 같도록 가중치를 옮기기 때문', true],
      ['GPTQ는 비트를 더 많이 쓰기 때문', false, '둘 다 같은 비트, 같은 scale입니다.'],
      ['측정 오류다', false, '여러 번 돌려도 같은 경향입니다.'],
      ['RTN이 시험 데이터에 과적합했기 때문', false, 'RTN은 데이터를 쓰지 않습니다.'],
    ], sol: [
      '목표가 가중치가 아니라 출력이라서',
      'GPTQ는 한 열의 반올림 오차를 뒤 열이 갚도록 뒤 열을 원래 값에서 일부러 옮깁니다. 그러니 가중치 하나하나는 원래 값에서 더 멀어집니다.',
      '그 대신 H의 방향, 곧 실제 입력이 자주 오는 방향에서는 오차가 작아집니다. 출력은 그 방향으로만 가중치를 보므로 출력 오차가 줍니다.',
      '주의할 점도 있습니다. 보정 데이터와 다른 입력에서는 이 보상이 덜 맞을 수 있습니다. 그래서 보정 데이터의 종류와 양이 결과에 영향을 주고, 시험은 보정에 쓰지 않은 데이터로 해야 합니다(실습 코드도 그렇게 나눴습니다).',
    ] },
  });
})();
