(() => {
  const { rng, gauss, fix } = QZ;

  /* 형식 비교 */
  {
    const box = lab('lab-fmt', '형식마다 표현 가능한 값과 정규분포 오차 (블록 64개, absmax scale)');
    const e4m3 = (() => { const v = [0]; for (let m = 1; m < 8; m++) v.push((m / 8) * 2 ** -6); for (let e = -6; e <= 8; e++) for (let m = 0; m < 8; m++) { if (e === 8 && m === 7) continue; v.push((1 + m / 8) * 2 ** e); } return v.map((x) => x / 448); })();
    const NF4P = [0, 0.0795838, 0.1609372, 0.2461229, 0.3379293, 0.4407274, 0.5626374, 0.7229776, 1];
    const NF4N = [0.091054, 0.1847815, 0.2844535, 0.3949336, 0.5250928, 0.696214, 1];
    const fmts = [
      ['INT4', Array.from({ length: 8 }, (_, k) => k / 7), null, 4],
      ['FP4 E2M1', [0, 0.5, 1, 1.5, 2, 3, 4, 6].map((x) => x / 6), null, 4],
      ['NF4', NF4P, NF4N, 4],
      ['INT8', Array.from({ length: 128 }, (_, k) => k / 127), null, 8],
      ['FP8 E4M3', e4m3, null, 8],
    ];
    const r = rng(7), data = Array.from({ length: 64 * 300 }, () => gauss(r));
    let f = 0;
    const view = el('div'), out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const errOf = ([, pos, neg]) => {
      const grid = [...pos, ...(neg || pos).map((x) => -x)].sort((a, b) => a - b);
      let e = 0;
      for (let i = 0; i < data.length; i += 64) {
        const blk = data.slice(i, i + 64), s = QZ.maxAbs(blk);
        for (const x of blk) { const y = s * QZ.nearest(grid, x / s); e += (x - y) ** 2; }
      }
      return e / data.length;
    };
    const errs = fmts.map(errOf);
    const draw = () => {
      const [name, pos, neg, bits] = fmts[f];
      const vals = [...new Set([...pos, ...(neg || pos).map((x) => -x)])];
      view.replaceChildren(el('div', { class: 'numline' }, vals.map((v) => el('i', { class: v === 0 ? 'zero' : '', style: `left:${50 + 50 * v}%` })),
        el('span', { style: 'left:0%' }, '−max'), el('span', { style: 'left:50%' }, '0'), el('span', { style: 'left:100%' }, '+max')));
      out.replaceChildren(el('div', { class: 'bars', style: '--name:6.5em' }, fmts.map(([n], i) => el('div', { class: i === f ? 'hot' : '' }, el('span', {}, n), el('span', { class: 'track' }, el('i', { style: `width:${(100 * Math.log10(errs[i] / 1e-6)) / Math.log10(0.02 / 1e-6)}%` })), el('span', { class: 'mono' }, errs[i].toExponential(1))))));
      res.innerHTML = `${name}: 서로 다른 값 ${vals.length}개(${bits}비트). 정규분포 값의 MSE <b class="mono">${errs[f].toExponential(2)}</b>. 막대는 로그 눈금입니다.${name === 'FP8 E4M3' ? ' 값이 0 근처에 몰려 있어 작은 값은 정밀하지만, 큰 값 근처는 INT8보다 거칩니다.' : ''}`;
    };
    box.append(chips(fmts.map(([n]) => n), f, (i) => { f = i; draw(); }).node, view, out, res);
    draw();
  }

  /* 루프라인 */
  {
    const box = lab('lab-roof', '배치 크기에 따른 토큰당 시간 (가상의 GPU, 8192 × 8192 층 하나)');
    let bw = 4, pk = 1000;
    const D2 = 8192 * 8192;
    const fm = [['BF16', 2, 1, 'soft'], ['W4A16', 0.5, 1, 'line'], ['W8A8', 1, 2, 'ok'], ['W4A4', 0.5, 4, 'hot']];
    const view = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const t = (b, [, B, mul]) => Math.max((D2 * B) / (bw * 1e12), (2 * b * D2) / (pk * mul * 1e12)) / b * 1e6; // 토큰당 µs
    const draw = () => {
      const xs = []; for (let k = 0; k <= 11; k += 0.25) xs.push(k);
      const series = fm.map((m) => ({ pts: xs.map((k) => [k, t(2 ** k, m)]), cls: m[3] }));
      const ys = series.flatMap((s) => s.pts.map((p) => p[1]));
      view.replaceChildren(el('p', { class: 'legend' }, fm.map(([n, , , c]) => el('span', {}, el('i', { style: `background:var(${{ soft: '--wire', line: '--key', ok: '--ok', hot: '--hot-fill' }[c]})` }), n))),
        plot({ h: 260, xr: [0, 11], yr: [Math.min(...ys) * 0.8, Math.max(...ys) * 1.2], logy: true, xticks: [0, 2, 4, 6, 8, 10], xfmt: (k) => String(2 ** k), series, xlab: '배치 크기 b (로그 눈금)', ylab: '토큰당 시간 µs (로그 눈금)' }));
      const cross = (B, mul) => (pk * mul * B) / (2 * bw);
      res.innerHTML = `연산에 막히기 시작하는 배치: BF16 약 <b>${Math.round(cross(2, 1))}</b>, W4A16 약 <b>${Math.round(cross(0.5, 1))}</b>, W8A8 약 <b>${Math.round(cross(1, 2))}</b>, W4A4 약 <b>${Math.round(cross(0.5, 4))}</b>. 배치가 그보다 크면 W4A16은 BF16과 같은 속도가 됩니다.`;
    };
    box.append(slider('메모리 대역폭 (TB/s)', 1, 10, bw, (v) => { bw = v; draw(); }), slider('16비트 연산 속도 (TFLOPS)', 100, 2500, pk, (v) => { pk = v; draw(); }), view, res,
      el('p', { class: 'hint' }, 'W4A16과 W4A4는 배치가 작을 때 선이 겹칩니다(읽는 양이 같음). 8비트 연산은 16비트의 2배, 4비트는 4배 빠르다고 가정했습니다. 실제 GPU마다 비율이 다르고, 4비트 값을 푸는 비용과 커널 효율은 넣지 않았습니다.'));
    draw();
  }

  /* KV 캐시 크기 */
  {
    const box = lab('lab-kv', 'KV 캐시 크기 계산기');
    let L = 32, H = 8, hd = 1, ctx = 128, bt = 1, bi = 0;
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const bitsL = [16, 8, 4, 2];
    const draw = () => {
      const dim = [64, 128, 256][hd], per = 2 * L * H * dim * (bitsL[bi] / 8), tot = per * ctx * 1024 * bt;
      out.replaceChildren(stats([['토큰 하나', per >= 1024 ? `${fix(per / 1024, 1)} KiB` : `${per} B`], ['전체', `${fix(tot / 2 ** 30, 2)} GiB`], ['16비트보다', bi ? `${16 / bitsL[bi]}배 작음` : '같음']]));
      res.textContent = `층 ${L}개 × KV 헤드 ${H}개 × 헤드 차원 ${dim} × 키와 값 2 × ${bitsL[bi]}비트, 문맥 ${ctx}K 토큰, 동시 요청 ${bt}개. 기본값은 Llama-3.1-8B의 구조입니다.`;
    };
    box.append(slider('층 수', 8, 128, L, (v) => { L = v; draw(); }), slider('KV 헤드 수', 1, 64, H, (v) => { H = v; draw(); }),
      chips(['헤드 차원 64', '128', '256'], hd, (i) => { hd = i; draw(); }).node,
      slider('문맥 (천 토큰)', 1, 1024, ctx, (v) => { ctx = v; draw(); }, (v) => `${v}K`), slider('동시 요청', 1, 64, bt, (v) => { bt = v; draw(); }),
      chips(['16비트', '8비트', '4비트', '2비트'], bi, (i) => { bi = i; draw(); }).node, out, res);
    draw();
  }

  mountQuizzes({
    'q7-e4m3': { q: 'FP4 E2M1로 나타낼 수 있는 가장 큰 양수는 얼마인가요? (지수 2비트, 바이어스 1, 가수 1비트, 무한대와 NaN 없음)', type: 'num', answer: 6, near: [[3, '지수가 가장 큰 경우(2²)를 생각하세요.'], [7, '가수가 1비트라 1.5배가 최대입니다.']], hint: '1.1(이진) × 2^(3 − 1)', sol: [
      '6',
      '지수 비트가 11(=3)일 때 실제 지수는 3 − 1 = 2이고, 가수 비트 1이면 1.1(이진) = 1.5입니다.',
      '1.5 × 2² = 6입니다. FP4는 무한대와 NaN을 두지 않아 가장 큰 지수도 일반 수에 씁니다.',
      '양수 전체는 0, 0.5(지수 0의 비정규 수), 1, 1.5, 2, 3, 4, 6입니다. 블록 scale을 곱해 실제 범위를 맞추므로 최댓값 6 자체는 중요하지 않고, 값들의 상대 간격이 중요합니다.',
    ] },
    'q7-bits': { q: 'MXFP4는 원소 32개가 8비트 scale 하나를 함께 씁니다. 값 하나당 실제 비트는 얼마인가요?', type: 'num', answer: 4.25, tol: 1e-9, near: [[4.5, 'NVFP4(블록 16)의 값입니다.']], hint: '4 + 8 / 32', sol: [
      '4.25비트',
      '원소 4비트에 scale 8비트를 32개가 나눠 써서 8 / 32 = 0.25비트가 더해집니다.',
      'NVFP4는 블록이 16이라 4 + 8 / 16 = 4.5비트이고, 텐서 전체의 FP32 scale은 무시할 만큼 작습니다.',
      'NVFP4가 0.25비트를 더 쓰고 오차를 줄였으니, 3강에서처럼 “같은 실제 비트에서 누가 나은가”를 따지려면 MXFP4 쪽에 비트를 조금 더 준 설정과도 비교해야 공정합니다.',
    ] },
    'q7-roof': { q: '대역폭 4 TB/s, 16비트 연산 1,000 TFLOPS인 GPU에서 W4A16 층(가중치 0.5바이트, 계산은 16비트)은 배치 b가 약 얼마를 넘으면 연산에 막히나요?', type: 'num', answer: 62.5, tol: 2, near: [[250, 'BF16(가중치 2바이트)의 값입니다.'], [125, '가중치가 0.5바이트입니다.']], hint: 'd² × 0.5 / (4 × 10¹²) = 2bd² / 10¹⁵를 b에 대해 푸세요.', sol: [
      '약 62',
      '메모리 시간은 d² × 0.5 / (4 × 10¹²), 연산 시간은 2bd² / 10¹⁵입니다.',
      '둘이 같아지는 b는 b = 10¹⁵ × 0.5 / (2 × 4 × 10¹²) = 62.5입니다.',
      'BF16이라면 가중치가 2바이트라서 b = 250까지 메모리에 막혀 있습니다. W4A16은 메모리 시간을 4분의 1로 줄였지만 연산은 그대로라서, 배치 62.5를 넘으면 BF16과 같은 속도가 됩니다. 큰 배치의 서비스에서 W8A8이 유리해지는 이유입니다.',
    ] },
    'q7-kv': { q: 'Llama-3.1-8B(32층, KV 헤드 8개, 헤드 차원 128)의 BF16 KV 캐시는 문맥 131,072토큰(128K)에서 몇 GiB인가요? (1 GiB = 2³⁰바이트, 요청 1개)', type: 'num', answer: 16, tol: 0.01, near: [[8, '키와 값 둘 다 저장합니다.'], [17.18, 'GiB(2³⁰)로 답하세요. 17.18은 GB(10⁹)입니다.']], hint: '토큰 하나 = 2 × 32 × 8 × 128 × 2바이트', sol: [
      '16 GiB',
      '토큰 하나에 2(키, 값) × 32(층) × 8(헤드) × 128(차원) × 2바이트 = 131,072바이트 = 128 KiB입니다.',
      '131,072토큰이면 131,072 × 131,072바이트 = 2³⁴바이트 = 16 GiB입니다.',
      '가중치(약 16 GB)와 같은 크기입니다. 2비트로 줄이면 2 GiB가 되어 같은 GPU에서 요청을 훨씬 많이 받을 수 있습니다.',
    ] },
    'q7-kivi': { q: 'KIVI가 키(K)는 채널별, 값(V)은 토큰별로 양자화하는 이유로 가장 알맞은 것은 무엇인가요?', choices: [
      ['키에는 특정 채널에 늘 큰 값이 나타나 채널별 scale이 그 채널만 따로 다룰 수 있고, 값에는 그런 채널 패턴이 없어 토큰별이 낫기 때문', true],
      ['키는 행렬곱에 쓰이지 않기 때문', false, '키는 질의와 곱해져 어텐션 점수를 만듭니다.'],
      ['채널별이 항상 토큰별보다 낫기 때문', false, '값에서는 토큰별이 낫습니다.'],
      ['메모리를 줄이려고', false, '두 방식의 메모리는 거의 같습니다.'],
    ], sol: [
      '분포의 모양이 달라서',
      'KIVI는 실제 LLM에서 키 캐시의 몇몇 채널이 모든 토큰에서 크다는 것을 관찰했습니다. 3강의 활성값 이상치와 같은 모양입니다.',
      '토큰별 scale이면 그 큰 채널이 모든 토큰의 scale을 키워 나머지 채널을 뭉갭니다. 채널별 scale이면 큰 채널은 큰 scale, 작은 채널은 작은 scale을 가집니다.',
      'KV 캐시는 저장했다가 역양자화해 쓰므로 3강의 “합 밖으로 꺼낼 수 있어야 한다”는 제약이 덜 중요합니다. 그래서 채널별 scale을 쓸 수 있습니다. 채널별 scale은 여러 토큰이 모여야 정할 수 있어서, 최근 토큰은 16비트로 두었다가 묶어서 양자화합니다.',
    ] },
    'q7-1': { q: '격자 간격이 1이고 x = 2.3입니다. 확률적 반올림에서 3으로 올릴 확률은 얼마인가요?', type: 'num', answer: 0.3, tol: 1e-9, near: [[0.7, '내릴 확률입니다.'], [0, '가장 가까운 값(2)으로만 보내는 것은 보통의 반올림입니다.']], hint: '기댓값이 정확히 2.3이 되어야 합니다.', sol: [
      '0.3',
      '2로 갈 확률을 p, 3으로 갈 확률을 1 − p라 하면 기댓값은 2p + 3(1 − p) = 3 − p입니다.',
      '이것이 2.3이 되려면 p = 0.7, 곧 올릴 확률은 0.3입니다. 일반적으로 x가 a와 a + 1 사이면 올릴 확률은 x − a입니다.',
      '보통의 반올림은 2.3을 늘 2로 보내므로 갱신 0.3이 매번 사라집니다. 작은 기울기 갱신이 쌓여야 하는 학습에서는 이 편향이 치명적이라 확률적 반올림을 씁니다.',
    ] },
    'q7-code': { q: 'lesson7_solution.py [2]에서 꼬리가 두꺼운 분포(t, 자유도 3)의 상대 MSE는 MXFP4가 NVFP4의 약 몇 배인가요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 2.8, tol: 0.1, near: [[1.5, '정규분포의 비율입니다.']], hint: '0.0224 / 0.0080', sol: [
      '약 2.8배',
      '0.0224 / 0.0080 = 2.8입니다. 정규분포에서는 0.0139 / 0.0091 ≈ 1.5배였습니다.',
      '꼬리가 두꺼우면 블록 안에 큰 값이 하나 섞일 확률이 높습니다. 블록이 32개면 그 큰 값이 더 많은 값의 scale을 망칩니다.',
      '또 MXFP4는 scale이 2의 거듭제곱이라 블록 최댓값이 격자 끝(6)에 정확히 맞지 않습니다. 비교용 “scale 정확, 블록 16”(0.0076)과 NVFP4(0.0080)의 차이가 작은 것을 보면, NVFP4의 FP8 scale은 거의 정확한 scale만큼 좋습니다.',
    ] },
  });
})();
