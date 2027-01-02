(() => {
  const { hx, fix, gauss, pop } = NC;

  /* 슬롯머신 */
  {
    const box = lab('lab-bandit', '슬롯머신 10대, 하나만 좋은 기계');
    let alpha = 1.4, T = 2000;
    const probs = [0.55, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3];
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const run = (policy) => {
      const n = Array(10).fill(0), s = Array(10).fill(0); let regret = 0;
      for (let t = 1; t <= T; t++) {
        let a;
        if (t <= 10) a = t - 1;
        else if (policy === 0) a = (t - 1) % 10;
        else if (policy === 1) a = s.map((v, i) => v / n[i]).reduce((b, v, i, arr) => (v > arr[b] ? i : b), 0);
        else a = s.map((v, i) => v / n[i] + alpha * Math.sqrt(Math.log(t) / n[i])).reduce((b, v, i, arr) => (v > arr[b] ? i : b), 0);
        n[a]++; s[a] += Math.random() < probs[a] ? 1 : 0; regret += probs[0] - probs[a];
      }
      return { n, regret };
    };
    const draw = () => {
      const names = ['균등 탐색', '활용만(탐욕)', 'UCB'], avg = [0, 0, 0], last = [];
      for (let p = 0; p < 3; p++) { for (let r = 0; r < 20; r++) { const o = run(p); avg[p] += o.regret / 20; if (r === 0) last[p] = o.n; } }
      out.replaceChildren(bars(names.map((nm, i) => [nm, avg[i], i === 2]), Math.max(...avg), (v) => v.toFixed(0)));
      res.innerHTML = `${T.toLocaleString()}번 당기기를 20번 반복한 평균 누적 후회입니다. 작을수록 좋습니다.<br>UCB 한 번의 실행에서 기계별로 당긴 횟수: <span class="mono">${last[2].join(', ')}</span> (첫 번째가 좋은 기계)<br>활용만 하는 전략은 초반에 좋은 기계가 운 나쁘게 낮은 보상을 주면 끝까지 돌아오지 않습니다.`;
    };
    out.style.setProperty('--name', '7.2em');
    box.append(slider('UCB의 α', 1, 40, 14, (v) => { alpha = v / 10; draw(); }, (v) => fix(v / 10, 1)), slider('당기는 횟수', 200, 5000, T, (v) => { T = v; draw(); }), out, el('div', { class: 'row' }, button('다시 실행', draw, true)), res);
    draw();
  }

  /* 9비트 키로 줄인 BayesianKeySearch */
  {
    const box = lab('lab-bayes', 'BayesianKeySearch (키 9비트로 줄인 모형)');
    const K = 512, N = 8, L = 4, SD = 0.04, mu = NC_PROFILE;
    let truth, tried, best, rounds;
    const grid = el('div', { class: 'keys-grid', role: 'img' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const observe = (k) => mu[k ^ truth] + SD * gauss();
    const run = () => {
      truth = (Math.random() * K) | 0; tried = new Map(); rounds = [];
      let cand = Array.from({ length: N }, () => (Math.random() * K) | 0);
      for (let it = 0; it < L; it++) {
        cand.forEach((k) => { if (!tried.has(k)) tried.set(k, observe(k)); });
        rounds.push(cand.slice());
        const lam = Array.from({ length: K }, (_, k) => [...tried].reduce((s, [ki, mi]) => s + ((mi - mu[ki ^ k]) / SD) ** 2, 0));
        cand = lam.map((v, k) => [v, k]).sort((a, b) => a[0] - b[0]).slice(0, N).map((x) => x[1]);
      }
      best = [...tried].reduce((b, x) => (x[1] > b[1] ? x : b))[0];
    };
    const draw = () => {
      grid.replaceChildren(...Array.from({ length: K }, (_, k) => el('i', { class: `${tried.has(k) ? 'in' : ''}${k === truth ? ' truth' : ''}${k === best ? ' best' : ''}`, title: hx(k, 3) })));
      grid.setAttribute('aria-label', `키 512개 중 ${tried.size}개를 시험함`);
      const d = best ^ truth;
      res.innerHTML = `실제 키 <b class="mono">${hx(truth, 3)}</b>, 응답이 가장 높았던 키 <b class="mono">${hx(best, 3)}</b> (다른 비트 ${pop(d)}개)<br>신경망으로 시험한 키 <b>${tried.size}개</b> / 512개. 반복마다 고른 후보: ${rounds.map((r) => `<span class="mono">${r.map((k) => hx(k, 3)).slice(0, 4).join(' ')} …</span>`).join(' → ')}`;
    };
    box.append(el('p', { class: 'hint' }, '응답 표는 5강에서 잰 실제 값(δ = 0~511)이고, 관찰에는 표준편차 0.04의 잡음을 넣었습니다. 한 번에 후보 8개, 4번 반복합니다.'),
      grid, el('div', { class: 'legend' }, el('span', {}, el('i', { style: 'background:var(--key-soft);box-shadow:inset 0 0 0 1px var(--key)' }), '시험한 키'), el('span', {}, el('i', { style: 'background:var(--hot-fill)' }), '실제 키'), el('span', {}, el('i', { style: 'box-shadow:inset 0 0 0 3px var(--ok)' }), '가장 높은 응답')),
      el('div', { class: 'row' }, button('새 키로 실행', () => { run(); draw(); })), res);
    run(); draw();
  }

  mountQuizzes({
    'n6-ucb': { q: 'n<sub>cts</sub> = 64(α = 8), 반복 j = 16(log₂ j = 4)입니다. 다음 중 UCB가 고르는 structure는 무엇인가요?<table><tr><th>structure</th><th>최고 점수 w</th><th>방문 수</th></tr><tr><td>A</td><td class="m">3.0</td><td class="m">4</td></tr><tr><td>B</td><td class="m">6.0</td><td class="m">8</td></tr><tr><td>C</td><td class="m">−1.0</td><td class="m">1</td></tr></table>', choices: [['C', true], ['A', false, 'A의 우선순위는 3 + 8 × √(4/4) = 11입니다. 다른 것도 계산해 보세요.'], ['B', false, '점수는 가장 높지만 이미 8번 봤습니다. 보너스를 더해 비교하세요.']], sol: [
      'C',
      '우선순위는 w + α√(log₂ j / n)입니다. α = 8, log₂ j = 4입니다.',
      'A: 3 + 8 × √(4 / 4) = 3 + 8 = 11.',
      'B: 6 + 8 × √(4 / 8) = 6 + 8 × 0.707 ≈ 11.66.',
      'C: −1 + 8 × √(4 / 1) = −1 + 16 = 15. 가장 큽니다.',
      'C는 점수가 낮지만 한 번밖에 안 봤습니다. 맞는 structure도 처음에 운 나쁘게 낮은 점수를 받을 수 있으므로 UCB는 한 번 더 확인합니다. 다시 낮게 나오면 보너스가 줄어 뒤로 밀립니다.',
    ] },
    'n6-ucb2': { q: '위 문제에서 B를 한 번 더 방문해 방문 수가 9가 되고 최고 점수는 그대로 6.0입니다. j = 16, α = 8일 때 B의 우선순위는 얼마인가요? 소수 둘째 자리까지 답하세요.', type: 'num', answer: 11.333, tol: 0.011, near: [[11.66, '방문 수를 9로 바꾸세요.']], hint: '√(4/9) = 2/3', sol: [
      '약 11.33',
      '보너스는 8 × √(4 / 9) = 8 × 2/3 ≈ 5.33입니다.',
      '우선순위는 6 + 5.33 = 11.33입니다. 8번 방문했을 때의 11.66보다 줄었습니다.',
      '같은 structure를 볼수록 보너스가 줄어 다른 structure에 기회가 갑니다. 대신 점수가 정말 높으면 보너스 없이도 앞섭니다. 맞는 structure에서는 w가 20 이상으로 올라가므로 계속 선택됩니다.',
    ] },
    'n6-lambda': { q: '후보 두 개를 관찰했습니다. 가설 키 k에 대해 첫 후보의 관찰값 0.8, 기대값 0.7, 표준편차 0.1이고, 둘째 후보의 관찰값 0.3, 기대값 0.5, 표준편차 0.1입니다. λ<sub>k</sub>는 얼마인가요?', type: 'num', answer: 5, tol: 0.001, near: [[0.05, '표준편차의 제곱으로 나누세요.'], [3, '차이를 제곱하세요.'], [1, '둘째 항도 더하세요.']], hint: '((0.8 − 0.7)/0.1)² + ((0.3 − 0.5)/0.1)²', sol: [
      '5',
      '첫째 항: (0.8 − 0.7)² / 0.1² = 0.01 / 0.01 = 1. 관찰이 기대에서 표준편차 1배만큼 벗어났습니다.',
      '둘째 항: (0.3 − 0.5)² / 0.1² = 0.04 / 0.01 = 4. 표준편차 2배만큼 벗어났습니다.',
      'λ<sub>k</sub> = 1 + 4 = 5입니다.',
      '다른 가설 키 k′에서 기대값이 0.75, 0.35라면 λ = 0.25 + 0.25 = 0.5로 더 작습니다. 그러면 k′가 더 그럴듯한 실제 키입니다. 이 계산은 표만 찾아보면 되므로 2¹⁶개 키 모두에 해도 빠릅니다.',
    ] },
    'n6-verify': { q: '16비트 키에서 해밍 거리 3 이내의 키는 자기 자신을 포함해 모두 몇 개인가요?', type: 'num', answer: 697, near: [[137, '거리 2 이내입니다. 3비트 차이를 더하세요.'], [560, '정확히 3비트 차이인 키만 셌습니다.']], hint: '1 + C(16,1) + C(16,2) + C(16,3)', sol: [
      '697',
      '거리 0은 1개, 거리 1은 16개 중 하나를 뒤집으므로 16개입니다.',
      '거리 2는 16개 중 2개를 고르므로 16 × 15 / 2 = 120개입니다.',
      '거리 3은 16 × 15 × 14 / 6 = 560개입니다.',
      '합은 1 + 16 + 120 + 560 = 697입니다. 거리 2까지(137개)로 줄인 것은 대부분의 오차가 1~2비트이고, 3으로 늘리면 비용이 5배가 되기 때문입니다.',
    ] },
    'n6-1': { q: '개선된 공격의 시간 복잡도를 “SPECK 암호화 횟수”로 환산할 때 주의할 점으로 가장 알맞은 것은 무엇인가요?', choices: [['신경망 호출의 비용과 하드웨어(CPU, GPU)에 따라 환산 값이 크게 달라지므로, 환산 방법과 성공 확률을 함께 밝혀야 한다', true], ['신경망 호출은 암호화 한 번과 비용이 같다', false, '신경망 호출이 수백~수천 배 비쌉니다.'], ['데이터 복잡도만 보고하면 된다', false, '시간 복잡도가 이 공격의 핵심 주장입니다.'], ['성공 확률은 보고하지 않아도 된다', false, '성공률 52%와 100%는 같은 시간이라도 의미가 다릅니다.']], sol: [
      '환산 방법과 성공 확률을 함께 밝힌다',
      '고전적 공격은 필요한 암호화 횟수를 세어 복잡도를 냅니다. 신경망 공격은 주된 비용이 신경망 호출이므로 바로 비교할 수 없습니다.',
      'Gohr는 공격의 실행 시간을 재고 같은 시간 동안 할 수 있는 SPECK 암호화 횟수로 바꿨습니다. 이 값은 구현과 하드웨어에 따라 달라집니다. 신경망에는 GPU가 유리하고 SPECK 전수 조사에는 잘 만든 CPU 코드가 유리합니다.',
      '그래서 이후 Zhang, Wang, Wang(2024)은 CPU와 GPU의 예측 속도 차이와 성공률까지 반영하는 식으로 다시 계산했습니다. 논문을 읽을 때 복잡도를 어떻게 셌는지 먼저 확인하세요.',
    ] },
    'n6-2': { q: 'BayesianKeySearch에서 n = 32, l = 5이고 structure가 64쌍입니다. 1단계에서 structure 하나에 하는 신경망 호출은 몇 번인가요?', type: 'num', answer: 10240, near: [[160, '시험하는 키의 수입니다. 키마다 64쌍을 넣습니다.'], [4194304, '2¹⁶개 키를 모두 시험할 때의 값입니다.']], hint: '키 160개 × 64쌍', sol: [
      '10,240번',
      '시험하는 키는 n × l = 32 × 5 = 160개입니다.',
      '키마다 structure의 64쌍을 되돌려 신경망에 넣으므로 160 × 64 = 10,240번입니다.',
      '모든 키를 시험하면 2¹⁶ × 64 = 4,194,304번이므로 약 410분의 1입니다. λ 계산(2¹⁶개 키 × 반복)은 표 조회라 신경망 호출보다 훨씬 쌉니다.',
    ] },
    'n6-code': { q: '풀이 코드의 결과에서 보정 후에도 실제 키와의 XOR이 8000, 4000, 2000으로 남은 시도가 있습니다. 무엇을 뜻하나요?', choices: [['실패가 아니라, 5강에서 본 것처럼 한 라운드로는 정할 수 없는 위쪽 비트가 남은 것이다. 다음 라운드 키를 찾을 때 함께 정한다', true], ['BayesianKeySearch가 잘못 구현되었다', false, '아래 13비트는 모두 맞았습니다. 잘못된 구현이라면 아래쪽 비트도 틀립니다.'], ['VerifierSearch의 거리를 3으로 늘리면 고쳐진다', false, '위쪽 비트가 달라도 응답이 같아서, 주변을 더 봐도 고를 근거가 없습니다.']], sol: [
      '한 라운드로는 정할 수 없는 위쪽 비트가 남은 것',
      '8000, 4000, 2000은 각각 비트 15, 14, 13 하나만 다른 것입니다.',
      '5강의 틀린 키 응답에서 이 비트들이 틀린 키는 올바른 키와 응답이 거의 같았습니다. 그래서 어떤 탐색 방법으로도 이 단계에서는 구별할 수 없습니다.',
      'Gohr의 공격에서는 이 후보들을 모두 2단계로 넘기고, 끝에서 두 번째 라운드 키를 찾을 때 점수 차이로 정합니다. 2단계에서는 틀린 위쪽 비트가 한 라운드 더 퍼져 차분을 바꾸기 때문입니다.',
    ] },
  });
})();
