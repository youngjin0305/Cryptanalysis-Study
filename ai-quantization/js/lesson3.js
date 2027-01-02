(() => {
  const { rng, gauss, fix, maxAbs } = QZ;

  /* 활성값 행렬과 세분도 */
  {
    const box = lab('lab-heat', '이상치가 있는 활성값을 양자화하기 (토큰 12개 × 채널 24개)');
    const T = 12, C = 24, r = rng(3), OUT = [5, 17];
    let big = 30, bits = 8, mode = 0;
    const base = Array.from({ length: T }, () => Array.from({ length: C }, () => gauss(r)));
    const view = el('div'), out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const X = base.map((row) => row.map((v, j) => (OUT.includes(j) ? v * big : v)));
      const m = 2 ** (bits - 1) - 1;
      const sOf = (i, j) => (mode === 0 ? maxAbs(X.flat()) : mode === 1 ? maxAbs(X[i]) : maxAbs(X.map((row) => row[j]))) / m;
      const Q = X.map((row, i) => row.map((v, j) => { const s = sOf(i, j); return s * Math.max(-m, Math.min(m, Math.round(v / s))); }));
      let zero = 0, cnt = 0, e = 0, n2 = 0;
      X.forEach((row, i) => row.forEach((v, j) => { e += (v - Q[i][j]) ** 2; n2 += v * v; if (!OUT.includes(j)) { cnt++; if (Q[i][j] === 0) zero++; } }));
      const amax = maxAbs(base.flat());
      view.replaceChildren(el('div', { class: 'heat', style: `grid-template-columns:repeat(${C}, minmax(0, 1fr))` }, Q.flatMap((row) => row.map((v, j) => {
        const a = OUT.includes(j) ? 1 : Math.min(1, Math.abs(v) / amax);
        return el('i', { class: OUT.includes(j) ? 'hot' : '', style: `opacity:${v === 0 ? 0.06 : 0.25 + 0.75 * a}`, title: fix(v, 3) });
      }))), el('div', { class: 'heat-cap' }, el('span', {}, '양자화한 뒤의 값. 흐린 칸은 0이 된 값, 주황은 이상치 채널'), el('span', {}, '가로: 채널, 세로: 토큰')));
      out.replaceChildren(stats([['평범한 값 중 0이 된 비율', `${fix((100 * zero) / cnt, 1)}%`, zero / cnt > 0.2 ? 'bad' : ''], ['상대 오차', fix(Math.sqrt(e / n2), 4)], ['scale 개수', String(mode === 0 ? 1 : mode === 1 ? T : C)]]));
      res.textContent = mode === 2 ? '채널별 scale은 가장 정확하지만, 입력 채널마다 scale이 달라 행렬곱의 합 밖으로 꺼낼 수 없습니다.' : mode === 1 ? '토큰별 scale도 이상치 채널이 모든 토큰에 있으므로 크게 나아지지 않습니다.' : '텐서 전체의 최댓값이 이상치이므로 s가 커져 평범한 값이 0으로 뭉개집니다.';
    };
    box.append(chips(['텐서별', '토큰별', '채널별'], mode, (i) => { mode = i; draw(); }).node,
      slider('이상치 크기 (배)', 1, 100, big, (v) => { big = v; draw(); }), slider('비트', 2, 8, bits, (v) => { bits = v; draw(); }), view, out, res);
    draw();
  }

  /* 그룹 크기와 실제 비트 */
  {
    const box = lab('lab-group', '그룹 크기와 실제 비트 (가중치 256 × 256, 꼬리가 두꺼운 분포)');
    const r = rng(8), D = 256, t3 = () => gauss(r) / Math.sqrt((gauss(r) ** 2 + gauss(r) ** 2 + gauss(r) ** 2) / 3);
    const W = Array.from({ length: 64 }, () => Array.from({ length: D }, t3));
    const sizes = [256, 128, 64, 32, 16];
    let bits = 4, sb = 16;
    const view = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const err = (b, g) => {
      let e = 0, n = 0; const m = 2 ** (b - 1) - 1;
      for (const row of W) for (let k = 0; k < D; k += g) {
        const part = row.slice(k, k + g), s = maxAbs(part) / m;
        for (const v of part) { e += (v - s * Math.max(-m, Math.min(m, Math.round(v / s)))) ** 2; n += v * v; }
      }
      return e / n;
    };
    const draw = () => {
      const series = [3, 4, 5].map((b) => ({ b, pts: sizes.map((g) => [b + sb / g, err(b, g)]) }));
      view.replaceChildren(el('p', { class: 'legend' }, series.map((s, i) => el('span', {}, el('i', { style: `background:${['var(--hot-fill)', 'var(--key)', 'var(--ok)'][i]}` }), `${s.b}비트, 그룹 256 → 16`))),
        plot({ h: 230, xr: [2.9, 6.1], yr: [2e-4, 0.2], logy: true, xticks: [3, 3.5, 4, 4.5, 5, 5.5, 6], yticks: [0.001, 0.01, 0.1], series: series.flatMap((s, i) => { const c = ['hot', 'line', 'ok'][i]; return [{ pts: s.pts, cls: c }, { pts: s.pts, dots: true, cls: c }]; }), xlab: '값 하나당 실제 비트', ylab: '상대 MSE (로그 눈금)' }));
      const a = err(4, 32), b = err(5, 256);
      res.innerHTML = `같은 점 위의 선은 그룹을 256, 128, 64, 32, 16으로 줄인 것입니다. 4비트 그룹 32(${fix(4 + sb / 32, 3)}비트)의 오차 <b>${fix(a, 5)}</b>, 5비트 그룹 256(${fix(5 + sb / 256, 3)}비트)의 오차 <b>${fix(b, 5)}</b>.`;
    };
    box.append(slider('scale의 비트', 8, 32, sb, (v) => { sb = v; draw(); }), view, res,
      el('p', { class: 'hint' }, '같은 실제 비트에서 더 아래에 있는 점이 더 좋은 선택입니다. scale 비트를 바꾸면 작은 그룹의 비용이 어떻게 변하는지 보세요.'));
    draw();
  }

  mountQuizzes({
    'q3-chan': { q: 'Y = X Wᵀ를 정수 행렬곱으로 계산하면서 정확도를 높이려고 합니다. 합 밖으로 꺼낼 수 있는 scale만 고르면 어느 조합인가요?', choices: [
      ['활성값은 토큰별, 가중치는 출력 채널별', true],
      ['활성값은 입력 채널별, 가중치는 출력 채널별', false, '입력 채널은 합을 도는 첨자 k입니다.'],
      ['활성값은 토큰별, 가중치는 입력 채널별', false, '가중치의 입력 채널도 k입니다.'],
      ['어떤 조합이든 상관없다', false, 'Σₖ 안에서 k에 따라 바뀌는 scale은 꺼낼 수 없습니다.'],
    ], sol: [
      '토큰별 활성값, 출력 채널별 가중치',
      'Yᵢⱼ = Σₖ Xᵢₖ Wⱼₖ입니다. Xᵢₖ ≈ aᵢ·qᵢₖ(토큰 i마다 scale aᵢ), Wⱼₖ ≈ bⱼ·rⱼₖ(출력 채널 j마다 scale bⱼ)이면 Yᵢⱼ ≈ aᵢbⱼ Σₖ qᵢₖrⱼₖ로 scale이 합 밖에 나옵니다.',
      'scale이 k에 따라 달라지면 Σₖ aₖqᵢₖ… 꼴이 되어 정수 합 하나로 계산할 수 없습니다.',
      '활성값의 이상치는 채널(k) 방향에 있어서 정작 필요한 채널별 scale을 못 씁니다. 이 모순을 푸는 것이 5강의 SmoothQuant입니다.',
    ] },
    'q3-out': { q: '한 토큰의 활성값 중 이상치 하나가 63.5이고 나머지는 −2~2 사이입니다. 이 토큰을 8비트 대칭(정수 −127~127, scale = 최댓값 / 127)으로 양자화하면 scale은 얼마인가요?', type: 'num', answer: 0.5, tol: 1e-6, near: [[0.0157, '최댓값이 2가 아니라 63.5입니다.']], hint: '63.5 / 127', sol: [
      '0.5',
      's = 63.5 / 127 = 0.5입니다.',
      '−2~2 사이의 값은 정수 −4~4, 곧 9개 값으로만 표현됩니다. 8비트인데도 평범한 값에게는 3비트 남짓밖에 남지 않은 셈입니다.',
      '절댓값이 0.25보다 작은 값은 모두 0이 됩니다. 이상치가 없었다면 s = 2 / 127 ≈ 0.016으로 30배 정밀했을 것입니다.',
    ] },
    'q3-bits': { q: '4비트 비대칭 그룹 양자화에서 그룹 크기 64, scale은 16비트, zero-point는 4비트로 저장합니다. 값 하나당 실제 비트는 얼마인가요?', type: 'num', answer: 4.3125, tol: 1e-6, near: [[4.25, 'zero-point 4비트도 더하세요.'], [4.0625, 'scale과 zero-point를 모두 64로 나눕니다.']], hint: '4 + (16 + 4) / 64', sol: [
      '4.3125비트',
      '그룹 하나에는 값 64개의 4비트 정수, scale 16비트, zero-point 4비트가 있습니다.',
      '부가 정보는 그룹당 20비트이고, 값 64개가 나눠 가지므로 20 / 64 = 0.3125비트입니다.',
      '합치면 4.3125비트입니다. 8B 모델이라면 INT4 4 GB가 아니라 약 4.31 GB입니다. 그룹 크기를 32로 줄이면 4.625비트가 됩니다.',
    ] },
    'q3-kv': { q: '챗봇 서비스에서 활성값을 정적 양자화했더니, 보정 데이터와 다른 종류의 입력(예: 긴 코드)에서 정확도가 크게 떨어졌습니다. 가장 그럴듯한 원인은 무엇인가요?', choices: [
      ['보정 데이터로 고정한 범위보다 큰 활성값이 나와 잘렸다', true],
      ['가중치가 입력마다 바뀌었다', false, '가중치는 고정입니다.'],
      ['동적 양자화보다 비트가 적었다', false, '비트 수는 같을 수 있습니다. 차이는 scale을 정하는 시점입니다.'],
      ['정적 양자화는 행렬곱을 할 수 없다', false, '정적 양자화도 정수 행렬곱을 합니다.'],
    ], sol: [
      '고정된 범위를 벗어나 클리핑되었다',
      '정적 양자화는 보정 데이터에서 잰 범위로 scale을 고정합니다. 입력 분포가 바뀌면 활성값이 그 범위를 넘을 수 있습니다.',
      '넘은 값은 잘려서 오차가 크고, 이상치 채널처럼 중요한 값일수록 피해가 큽니다.',
      '해결책은 보정 데이터를 실제 입력처럼 다양하게 만들거나, 토큰별 동적 양자화를 쓰거나, 5강의 변환으로 범위 자체를 좁히는 것입니다.',
    ] },
    'q3-1': { q: '80억(8B) 파라미터 모델을 4비트, 그룹 128, 16비트 scale(zero-point 없음)로 저장하면 가중치가 몇 GB인가요? (1 GB = 10⁹바이트)', type: 'num', answer: 4.125, tol: 0.002, near: [[4, 'scale의 비용을 더하세요.']], hint: '값 하나당 4 + 16/128비트', sol: [
      '4.125 GB',
      '값 하나당 4 + 16 / 128 = 4.125비트입니다.',
      '8 × 10⁹ × 4.125 / 8 = 4.125 × 10⁹바이트 = 4.125 GB입니다.',
      '그룹 양자화의 부가 정보는 작아 보여도, 3비트나 2비트로 내려가면 비율이 커집니다. 2비트 그룹 32에 16비트 scale이면 2.5비트로 25%가 부가 정보입니다.',
    ] },
    'q3-2': { q: 'LLM.int8()이 정확도 문제는 풀었지만 이후 연구가 다른 방법을 찾은 주된 이유는 무엇인가요?', choices: [
      ['실행 중에 이상치 채널을 골라 16비트와 8비트로 나눠 계산하는 일이 불규칙해서 속도 이득이 작았기 때문', true],
      ['이상치 채널을 16비트로 두면 정확도가 떨어지기 때문', false, '오히려 정확도를 지키려고 16비트로 둡니다.'],
      ['가중치를 양자화하지 못하기 때문', false, '가중치도 8비트로 양자화합니다.'],
      ['메모리가 16비트 모델보다 커지기 때문', false, '이상치 채널은 아주 적어 메모리는 거의 절반이 됩니다.'],
    ], sol: [
      '불규칙한 혼합 계산 때문에 느리다',
      '이상치 채널은 입력마다 확인해야 하고, 행렬을 두 조각으로 나눠 서로 다른 정밀도로 곱한 뒤 더해야 합니다.',
      'GPU는 크고 규칙적인 행렬곱에서 빠르므로, 이런 분기는 저비트 연산의 이득을 깎습니다. 발표 당시 측정에서도 큰 모델이 아니면 16비트보다 느린 경우가 있었습니다.',
      '그래서 “이상치를 따로 처리”하는 대신 “이상치가 없도록 분포를 바꾸기”(SmoothQuant, 회전)가 다음 흐름이 되었습니다.',
    ] },
    'q3-code': { q: 'lesson3_solution.py [1]의 결과에서 그룹 32는 출력 채널별보다 오차가 작습니다. 그룹 32의 값 하나당 실제 비트는 얼마인가요?', type: 'num', answer: 4.5, tol: 1e-6, near: [[4.0625, '출력 채널별의 값입니다.']], hint: '4 + 16 / 32', sol: [
      '4.5비트',
      '16비트 scale 하나를 값 32개가 함께 쓰므로 16 / 32 = 0.5비트가 더해집니다.',
      '오차는 0.128에서 0.094로 줄었지만, 비트도 4.06에서 4.5로 늘었습니다.',
      '공정한 비교라면 “출력 채널별 4.5비트”와 견줘야 하는데, 정수 비트는 4.5를 만들 수 없으니 그룹과 비트 수를 함께 바꿔 가며 실제 비트 대 오차 곡선을 그리는 것이 좋습니다. 위 실습 도구가 그 곡선입니다.',
    ] },
  });
})();
