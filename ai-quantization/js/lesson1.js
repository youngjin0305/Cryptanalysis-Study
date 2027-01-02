(() => {
  const { fix } = QZ;
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  const bitsOf = (x) => { f32[0] = x; return u32[0]; };
  // FP32 → FP16 (가장 가까운 값, 같으면 짝수 쪽)
  const toHalf = (x) => {
    const b = bitsOf(x), sign = (b >>> 16) & 0x8000, ex = (b >>> 23) & 0xff;
    let e = ex - 127 + 15, m = b & 0x7fffff;
    if (ex === 255) return sign | 0x7c00 | (m ? 0x200 : 0);
    if (e >= 31) return sign | 0x7c00;
    if (e <= 0) {
      if (e < -10) return sign;
      m |= 0x800000; const sh = 14 - e; let h = m >>> sh; const rem = m & ((1 << sh) - 1), half = 1 << (sh - 1);
      if (rem > half || (rem === half && (h & 1))) h++;
      return sign | h;
    }
    let h = (e << 10) | (m >>> 13); const rem = m & 0x1fff;
    if (rem > 0x1000 || (rem === 0x1000 && (h & 1))) h++;
    return sign | h;
  };
  const fromHalf = (h) => {
    const s = h & 0x8000 ? -1 : 1, e = (h >>> 10) & 31, m = h & 1023;
    if (e === 0) return s * m * 2 ** -24;
    if (e === 31) return m ? NaN : s * Infinity;
    return s * (1 + m / 1024) * 2 ** (e - 15);
  };
  const toBf16 = (x) => { const b = bitsOf(x); return ((b + 0x7fff + ((b >>> 16) & 1)) >>> 16) & 0xffff; };
  const fromBf16 = (h) => { u32[0] = h << 16; return f32[0]; };
  const cells = (v, n, e) => el('span', { class: 'bitcells' }, Array.from({ length: n }, (_, i) => {
    const bit = (v >>> (n - 1 - i)) & 1;
    return el('i', { class: `${i === 0 ? 's' : i <= e ? 'e' : 'm'}${bit ? ' on' : ''}` }, String(bit));
  }));

  /* 비트 들여다보기 */
  {
    const box = lab('lab-bits', '수 하나를 세 형식으로');
    const input = el('input', { type: 'text', value: '0.1', 'aria-label': '수', spellcheck: 'false' });
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const show = (v) => (Number.isFinite(v) ? (Math.abs(v) >= 1e6 || (v !== 0 && Math.abs(v) < 1e-4) ? v.toExponential(6) : String(+v.toPrecision(10))) : String(v));
    const draw = () => {
      const x = Number(input.value);
      if (!Number.isFinite(x)) { res.textContent = '수를 적어 주세요. 예: 0.1, 1000, 70000'; return; }
      const h = toHalf(x), b = toBf16(x);
      f32[0] = x; const v32 = f32[0];
      out.replaceChildren(
        el('div', { class: 'wordrow' }, el('span', {}, 'FP32'), cells(bitsOf(x), 32, 8), el('span', { class: 'mono' }, show(v32))),
        el('div', { class: 'wordrow' }, el('span', {}, 'FP16'), cells(h, 16, 5), el('span', { class: 'mono' }, show(fromHalf(h)))),
        el('div', { class: 'wordrow' }, el('span', {}, 'BF16'), cells(b, 16, 8), el('span', { class: 'mono' }, show(fromBf16(b)))));
      const eh = Math.abs(fromHalf(h) - x), eb = Math.abs(fromBf16(b) - x);
      res.innerHTML = `저장되는 값과의 차이: FP16 <b class="mono">${show(eh)}</b>, BF16 <b class="mono">${show(eb)}</b>.${Number.isFinite(fromHalf(h)) ? '' : ' FP16은 65,504보다 큰 수를 나타내지 못해 무한대가 됩니다.'}`;
    };
    input.addEventListener('input', draw);
    box.append(el('div', { class: 'row' }, el('label', { class: 'field' }, '수', input), ...['0.1', '1000', '70000', '0.0001'].map((v) => button(v, () => { input.value = v; draw(); }, true))),
      el('p', { class: 'legend' }, el('span', {}, el('i', { style: 'background:var(--hot-soft)' }), '부호'), el('span', {}, el('i', { style: 'background:var(--key-soft)' }), '지수'), el('span', {}, el('i', { style: 'background:var(--ok-soft)' }), '가수')),
      out, res);
    draw();
  }

  /* 모델 크기와 속도 상한 */
  {
    const box = lab('lab-mem', '모델 크기와 생성 속도 상한');
    const fmts = [['FP32', 32], ['BF16', 16], ['INT8', 8], ['INT4', 4], ['INT3', 3], ['INT2', 2]];
    let p = 8, f = 1, bw = 1000;
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const gb = (p * 1e9 * fmts[f][1]) / 8 / 1e9;
      out.replaceChildren(stats([['가중치 크기', `${gb.toFixed(1)} GB`], ['토큰/초 상한 (배치 1)', fix(bw / gb, 1)], ['BF16 대비 속도', `${fix(16 / fmts[f][1], 2)}배`]]));
      const fit = [[24, '24 GB(개인용 그래픽카드)'], [80, '80 GB(데이터센터 GPU 한 장)']].filter(([c]) => gb <= c).map(([, n]) => n);
      res.textContent = fit.length ? `가중치만 따지면 ${fit[0]}에 들어갑니다. 실제로는 KV 캐시와 실행 버퍼가 더 필요합니다.` : '80 GB GPU 한 장에도 들어가지 않습니다. 여러 장에 나눠 실어야 합니다.';
    };
    const tabs = chips(fmts.map(([n]) => n), f, (i) => { f = i; draw(); });
    box.append(slider('파라미터 수 (십억)', 1, 405, p, (v) => { p = v; draw(); }, (v) => `${v}B`), tabs.node,
      slider('메모리 대역폭 (GB/s)', 100, 8000, bw, (v) => { bw = v; draw(); }, (v) => v.toLocaleString()), out, res,
      el('p', { class: 'hint' }, '대역폭 예: 개인용 그래픽카드 약 1,000 GB/s, 데이터센터 GPU 약 3,000~8,000 GB/s, 노트북 CPU 약 100 GB/s.'));
    draw();
  }

  /* 에너지 */
  {
    const box = lab('lab-energy', '연산 한 번의 에너지 (pJ, 45 nm, Horowitz 2014)');
    const rows = [['INT8 덧셈', 0.03], ['INT32 덧셈', 0.1], ['FP32 덧셈', 0.9], ['INT8 곱셈', 0.2], ['INT32 곱셈', 3.1], ['FP32 곱셈', 3.7], ['SRAM 32비트 읽기', 5], ['DRAM 32비트 읽기', 640, true]];
    let log = true;
    const view = el('div');
    const draw = () => {
      const f = log ? (v) => Math.log10(v * 100) : (v) => v, max = f(640);
      view.replaceChildren(el('div', { class: 'bars', style: '--name:9.5em' }, rows.map(([n, v, hot]) => el('div', { class: hot ? 'hot' : '' }, el('span', {}, n), el('span', { class: 'track' }, el('i', { style: `width:${(100 * f(v)) / max}%` })), el('span', { class: 'mono' }, String(v))))));
    };
    box.append(chips(['로그 눈금', '그대로'], 0, (i) => { log = !i; draw(); }).node, view,
      el('p', { class: 'hint' }, '그대로 보면 DRAM 읽기 말고는 막대가 거의 보이지 않습니다. 그것이 요점입니다.'));
    draw();
  }

  mountQuizzes({
    'q1-fp': { q: 'BF16은 가수가 7비트입니다. 1과 2 사이에서 BF16이 나타낼 수 있는 이웃한 두 값의 간격은 얼마인가요? 소수로 답하세요.', type: 'num', answer: 0.0078125, tol: 1e-7, near: [[0.0009765625, 'FP16(가수 10비트)의 간격입니다.'], [0.0078, '정확히 2⁻⁷입니다.']], hint: '1과 2 사이는 1.가수 × 2⁰ 꼴입니다.', sol: [
      '2⁻⁷ = 0.0078125',
      '1 이상 2 미만의 수는 지수 부분이 2⁰이고, 값은 1.m₁m₂…m₇(이진수)입니다.',
      '가수의 마지막 비트 m₇ 하나가 바뀌면 값은 2⁻⁷만큼 바뀝니다. 그래서 이 구간의 간격은 2⁻⁷ = 0.0078125입니다.',
      '값이 2~4 구간으로 가면 지수가 하나 커져 간격도 2⁻⁶으로 두 배가 됩니다. 부동소수점은 값에 비례하는 상대 오차를 가지고, 정수는 값과 무관한 절대 오차를 가진다는 차이가 여기서 나옵니다.',
    ] },
    'q1-mem': { q: '700억(70B) 파라미터 모델을 INT4로 저장하면 가중치가 몇 GB인가요? (1 GB = 10⁹바이트, scale 같은 부가 정보는 빼고)', type: 'num', answer: 35, tol: 0.01, near: [[280, 'INT4는 4비트, 즉 0.5바이트입니다.'], [140, 'BF16일 때의 크기입니다.'], [70, 'INT8일 때의 크기입니다.']], hint: '파라미터 하나가 0.5바이트입니다.', sol: [
      '35 GB',
      '4비트는 0.5바이트입니다.',
      '70 × 10⁹ × 0.5 = 35 × 10⁹바이트 = 35 GB입니다.',
      'BF16이면 140 GB로 80 GB GPU 두 장이 필요하지만 INT4는 한 장에 들어갑니다. 장비 수가 줄면 장비 사이의 통신도 없어져 속도도 좋아집니다.',
    ] },
    'q1-tok': { q: '메모리 대역폭이 3,350 GB/s인 GPU에서 INT4로 저장한 70B 모델(35 GB)을 배치 1로 실행합니다. 1초에 만들 수 있는 토큰 수의 상한은 약 몇 개인가요? 정수로 답하세요.', type: 'num', answer: 95.7, tol: 1.5, near: [[23.9, '140 GB, 곧 BF16일 때의 값입니다.']], hint: '토큰 하나에 가중치 35 GB를 한 번 읽습니다.', sol: [
      '약 96개',
      '배치 1에서 토큰 하나를 만들려면 모든 가중치를 한 번 읽어야 합니다. 35 GB입니다.',
      '1초에 3,350 GB를 읽을 수 있으므로 3,350 / 35 ≈ 95.7번, 곧 약 96토큰이 상한입니다.',
      '실제 속도는 KV 캐시 읽기, 커널 효율, 4비트 값을 풀어 곱하는 비용 때문에 이보다 낮습니다. 그래도 같은 GPU에서 BF16(약 24토큰/초)보다 4배 가까이 빠를 수 있다는 것이 W4A16의 근거입니다.',
    ] },
    'q1-energy': { q: 'DRAM에서 32비트를 읽는 에너지는 INT8 덧셈의 약 몇 배인가요? 표의 값으로 계산하세요.', type: 'num', answer: 21333, tol: 400, near: [[173, 'FP32 곱셈과 비교한 값입니다.']], hint: '640 / 0.03', sol: [
      '약 21,000배',
      '640 pJ / 0.03 pJ ≈ 21,333입니다.',
      'FP32 곱셈(3.7 pJ)과 비교해도 약 170배입니다. 연산을 싸게 만드는 것보다 데이터를 덜 옮기는 것이 에너지에 훨씬 큰 영향을 줍니다.',
      '그래서 에너지 관점에서도 가중치를 작게 저장하는 것(메모리 전송 감소)이 저비트 연산기(연산 비용 감소)만큼, 또는 그보다 중요합니다.',
    ] },
    'q1-1': { q: 'W4A16 설정에 대한 설명으로 맞는 것은 무엇인가요?', choices: [
      ['가중치를 4비트로 저장하고, 곱하기 직전에 16비트로 되돌려 16비트로 계산한다', true],
      ['가중치와 활성값 모두 4비트 정수로 곱한다', false, '그것은 W4A4입니다.'],
      ['연산이 4비트라서 배치가 클 때 가장 빠르다', false, '연산은 16비트입니다. 배치가 크면 연산에 막히므로 W4A16의 이득이 줄어듭니다.'],
      ['가중치 4비트, 활성값 16비트라서 메모리 전송량은 BF16과 같다', false, '가중치를 읽는 양이 4분의 1로 줍니다.'],
    ], sol: [
      '4비트 저장, 16비트 계산',
      'W 뒤의 4는 가중치의 저장 비트, A 뒤의 16은 활성값의 비트입니다. 활성값이 16비트이므로 곱셈도 16비트로 해야 합니다.',
      '그래서 연산 자체는 빨라지지 않습니다. 빨라지는 것은 메모리에서 가중치를 읽는 시간입니다.',
      '배치 1로 글을 생성하는 것처럼 메모리에 막힌 상황에서 이득이 크고, 배치가 커서 연산에 막히면 이득이 작아집니다.',
    ] },
    'q1-2': { q: '같은 GPU, 같은 W4A16 모델에서 동시에 처리하는 요청을 1개에서 64개로 늘렸습니다. 어떤 일이 일어날 가능성이 가장 큰가요?', choices: [
      ['가중치 한 번 읽을 때 64번 계산하므로 연산에 막히기 시작하고, 4비트 저장으로 얻은 속도 이득이 줄어든다', true],
      ['요청마다 가중치를 따로 읽으므로 64배 느려진다', false, '묶어서 처리하면 가중치는 한 번만 읽습니다.'],
      ['4비트 이득이 64배로 커진다', false, '읽는 양은 그대로인데 계산만 늘어납니다.'],
      ['아무 변화가 없다', false, '연산 강도(바이트당 연산 수)가 64배가 됩니다.'],
    ], sol: [
      '연산에 막혀 W4A16의 이득이 준다',
      '요청 64개를 한 번에 처리하면 가중치 하나를 읽어 64번 곱합니다. 읽는 양은 같고 계산은 64배입니다.',
      '어느 순간부터는 메모리보다 계산 장치가 병목이 됩니다. 이때 W4A16은 16비트로 계산하므로 BF16 모델과 속도 차이가 작아지고, 4비트 값을 푸는 비용 때문에 오히려 느려질 수도 있습니다.',
      '이런 상황에서는 활성값까지 8비트로 줄여 8비트 연산기를 쓰는 W8A8이 유리합니다. 실제 측정에서도 배치가 작으면 W4A16, 크면 W8A8이 빠르다는 결과가 보고되었습니다(Kurtic 등, 2024).',
    ] },
    'q1-code': { q: 'lesson1_solution.py의 [3]에서 FP16으로 저장한 0.1은 실제로 어떤 값인가요? 출력에 나온 그대로 답하세요.', type: 'num', answer: 0.0999755859375, tol: 1e-12, near: [[0.1, '0.1은 이진수로 끝나지 않아 정확히 저장할 수 없습니다.']], sol: [
      '0.0999755859375',
      '0.1은 이진수로 0.000110011001100…처럼 끝없이 이어집니다. FP16은 가수 10비트만 남기므로 가장 가까운 값으로 반올림됩니다.',
      '0.1은 2⁻⁴ × 1.6이므로 지수는 −4(바이어스 15를 더해 11 = 01011), 가수는 0.6을 10비트로 나타낸 1001100110입니다.',
      '그 값은 2⁻⁴ × (1 + 614/1024) = 0.0999755859375입니다. 오차는 약 2.4 × 10⁻⁵로 상대 오차 0.02%입니다. 이미 16비트로 학습하는 모델은 이 정도 반올림을 견디고 있다는 뜻이기도 합니다.',
    ] },
  });
})();
