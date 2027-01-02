(() => {
  const { rng, gauss, fix } = QZ;

  /* STE와 LSQ의 기울기 */
  {
    const box = lab('lab-ste', '양자화 함수와 역전파에서 쓰는 기울기 (s = 1)');
    let Q = 3, view = 0;
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const xs = []; for (let x = -Q - 2; x <= Q + 2 + 1e-9; x += 0.02) xs.push(+x.toFixed(3));
      const qf = (x) => Math.max(-Q, Math.min(Q, Math.round(x)));
      let series, yr, yl;
      if (view === 0) { series = [{ pts: xs.map((x) => [x, x]), cls: 'soft' }, { pts: xs.map((x) => [x, qf(x)]), cls: 'line' }]; yr = [-Q - 2, Q + 2]; yl = 'ŵ (파랑), w (회색)'; }
      else if (view === 1) { series = [{ pts: xs.map((x) => [x, Math.abs(x) <= Q ? 1 : 0]), cls: 'hot' }]; yr = [-0.2, 1.3]; yl = 'STE로 쓰는 ∂ŵ/∂w'; }
      else { series = [{ pts: xs.map((x) => [x, Math.abs(x) <= Q ? Math.round(x) - x : Math.sign(x) * Q]), cls: 'ok' }]; yr = [-Q - 0.5, Q + 0.5]; yl = 'LSQ의 ∂ŵ/∂s'; }
      out.replaceChildren(plot({ h: 240, xr: [-Q - 2, Q + 2], yr, xticks: Array.from({ length: 2 * Q + 5 }, (_, i) => i - Q - 2), yticks: view === 1 ? [0, 1] : [-Q, 0, Q], series, marks: [[-Q, 'mark'], [Q, 'mark']], xlab: 'w / s', ylab: yl }));
      res.textContent = ['계단 모양이라 실제 기울기는 거의 어디서나 0입니다. 주황 점선 바깥은 잘리는 구간입니다.', 'STE는 잘리지 않는 구간에서 기울기를 1로, 잘리는 구간에서 0으로 둡니다.', '범위 안에서는 반올림이 올림이었는지 내림이었는지에 따라 −0.5~0.5 사이의 톱니 모양, 잘린 곳에서는 ±Q입니다. 잘린 값이 많으면 s를 키우라는 신호가 강해집니다.'][view];
    };
    box.append(chips(['순전파: 양자화 함수', '역전파: STE', '역전파: scale 기울기'], view, (i) => { view = i; draw(); }).node,
      slider('Q (정수 범위 −Q~Q)', 1, 7, Q, (v) => { Q = v; draw(); }), out, res);
    draw();
  }

  /* 삼진화 문턱 */
  {
    const box = lab('lab-tern', '삼진 가중치의 문턱 정하기 (정규분포 가중치 2만 개)');
    const r = rng(6), dists = [Array.from({ length: 20000 }, () => gauss(r)), Array.from({ length: 20000 }, () => { const u = r() - 0.5; return -Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); })];
    let d = 0, t = 70;
    const out = el('div'), curve = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const tern = (w, k) => {
      const m = w.reduce((s, v) => s + Math.abs(v), 0) / w.length, th = k * m;
      const nz = w.filter((v) => Math.abs(v) > th), a = nz.length ? nz.reduce((s, v) => s + Math.abs(v), 0) / nz.length : 0; // 0이 아닌 값의 크기는 그 평균으로
      let e = 0, n = 0; for (const v of w) { const q = Math.abs(v) > th ? Math.sign(v) * a : 0; e += (v - q) ** 2; n += v * v; }
      return { zero: 1 - nz.length / w.length, err: e / n, a };
    };
    const draw = () => {
      const w = dists[d], cur = tern(w, t / 100);
      const pts = []; for (let k = 0; k <= 200; k += 5) pts.push([k / 100, tern(w, k / 100).err]);
      const best = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
      curve.replaceChildren(plot({ h: 210, xr: [0, 2], yr: [0, 1], xticks: [0, 0.5, 0.7, 1, 1.5, 2], yticks: [0, 0.25, 0.5, 0.75, 1], series: [{ pts }, { pts: [[t / 100, cur.err]], dots: true, cls: 'hot', r: 5 }], marks: [[best[0], 'mark2']], xlab: '문턱 (평균 |w|의 몇 배)', ylab: '상대 MSE' }));
      out.replaceChildren(stats([['0이 된 비율', `${fix(100 * cur.zero, 1)}%`], ['±1의 크기 α', fix(cur.a, 3)], ['상대 MSE', fix(cur.err, 3)]]));
      res.innerHTML = `이 분포에서 가장 좋은 문턱은 평균 |w|의 약 <b>${best[0]}배</b>입니다. ±1은 α배 해서 씁니다(α는 0이 아닌 값들의 평균 크기).`;
    };
    box.append(chips(['정규분포', '라플라스'], d, (i) => { d = i; draw(); }).node,
      slider('문턱 (평균 |w|의 배수)', 0, 200, t, (v) => { t = v; draw(); }, (v) => fix(v / 100, 2)), curve, out, res);
    draw();
  }

  mountQuizzes({
    'q6-ste': { q: '4비트 대칭(Q = 7), s = 0.1인 가중치 w = 0.93은 STE로 역전파할 때 기울기 ∂ŵ/∂w가 얼마인가요?', type: 'num', answer: 0, near: [[1, 'w / s = 9.3은 Q = 7보다 커서 잘립니다.']], hint: 'w / s가 [−7, 7] 안인지 보세요.', sol: [
      '0',
      'w / s = 0.93 / 0.1 = 9.3으로 범위 [−7, 7] 밖이라 7로 잘립니다. ŵ = 0.7입니다.',
      '잘린 구간에서 ŵ는 w를 조금 바꿔도 변하지 않으므로, STE도 기울기를 0으로 둡니다(clamp의 기울기).',
      '그래서 잘린 가중치는 손실이 움직이라고 해도 움직이지 않습니다. 이 값을 범위 안으로 들이려면 scale s가 커져야 하는데, 그 신호를 주는 것이 LSQ의 s 기울기(잘린 곳에서 ±Q)입니다.',
    ] },
    'q6-lsq': { q: 'Q = 7, s = 0.1, w = 0.37일 때 LSQ의 ∂ŵ/∂s는 얼마인가요?', type: 'num', answer: 0.3, tol: 1e-9, near: [[-0.3, 'round(w/s) − w/s = 4 − 3.7입니다.'], [7, '범위 안이므로 ±Q가 아닙니다.']], hint: 'w / s = 3.7', sol: [
      '0.3',
      'w / s = 3.7로 범위 안입니다. round(3.7) = 4입니다.',
      '∂ŵ/∂s = round(w/s) − w/s = 4 − 3.7 = 0.3입니다.',
      '뜻을 보면, ŵ = s × 4 = 0.4로 원래 0.37보다 큽니다. 손실이 ŵ를 줄이라고 하면(∂L/∂ŵ > 0) s의 기울기는 양수가 되어 s를 줄입니다. s를 줄이면 0.4가 원래 값에 가까워집니다. 수많은 가중치의 이런 신호를 합한 것이 s의 갱신 방향입니다.',
    ] },
    'q6-tern': { q: 'BitNet b1.58의 absmean 방식으로 w = (0.9, −0.05, 0.3, −0.6)을 삼진화합니다. γ = 평균 |w|로 나눈 뒤 반올림해 [−1, 1]로 자릅니다. 0이 되는 가중치는 몇 개인가요?', type: 'num', answer: 1, near: [[2, '0.3 / γ를 다시 계산해 보세요.'], [0, '−0.05 / γ는 0에 가깝습니다.']], hint: 'γ = (0.9 + 0.05 + 0.3 + 0.6) / 4', sol: [
      '1개',
      'γ = (0.9 + 0.05 + 0.3 + 0.6) / 4 = 1.85 / 4 = 0.4625입니다.',
      'w / γ = (1.946, −0.108, 0.649, −1.297)입니다.',
      '반올림하면 (2, 0, 1, −1)이고 [−1, 1]로 자르면 (1, 0, 1, −1)입니다. 0은 둘째 하나뿐입니다. 실제로 쓰는 값은 γ를 곱한 (0.4625, 0, 0.4625, −0.4625)입니다.',
      '반올림이 0으로 보내는 문턱은 0.5γ로, TWN이 권하는 0.7 × 평균 |w|보다 조금 낮습니다. QAT 중에 가중치가 이 문턱에 맞춰 움직이므로 정확한 문턱 값은 덜 중요해집니다.',
    ] },
    'q6-nf4': { q: 'NF4가 정규분포를 따르는 가중치에서 INT4보다 오차가 작은 이유는 무엇인가요?', choices: [
      ['값이 몰린 0 근처에 표현 가능한 값을 촘촘히, 드문 꼬리에 성기게 두어 값 하나하나가 같은 확률로 쓰이게 했기 때문', true],
      ['NF4는 실제로 5비트를 쓰기 때문', false, '16개 값, 4비트입니다.'],
      ['NF4는 scale이 필요 없기 때문', false, 'absmax scale을 씁니다.'],
      ['NF4는 0을 나타내지 않기 때문', false, 'NF4도 0을 정확히 나타냅니다.'],
    ], sol: [
      '분포에 맞춰 값을 배치했다',
      'INT4는 16개 값을 같은 간격으로 둡니다. 정규분포에서는 꼬리 쪽 값이 거의 쓰이지 않아 그 칸이 낭비되고, 0 근처는 너무 거칩니다.',
      'NF4는 정규분포의 분위수에 값을 두어 각 칸에 들어가는 가중치 수가 비슷하게 만듭니다. 정보 이론에서 말하는 “같은 확률로 쓰이는 부호”에 가까워집니다.',
      '가정이 맞을 때만 이득입니다. 회전으로 분포를 바꾼 뒤라면 분포가 달라지므로 어떤 형식이 좋은지 다시 따져야 합니다.',
    ] },
    'q6-vq': { q: '가중치 8개를 한 벡터로 묶고 코드북에 2¹⁶개의 벡터를 둡니다. 코드북 자체의 크기는 무시할 때 가중치 하나당 몇 비트인가요?', type: 'num', answer: 2, tol: 1e-9, near: [[16, '번호 하나(16비트)를 가중치 8개가 나눠 씁니다.']], hint: 'log₂K / d', sol: [
      '2비트',
      '코드북 번호 하나는 log₂ 2¹⁶ = 16비트입니다.',
      '그 번호가 가중치 8개를 나타내므로 16 / 8 = 2비트입니다.',
      '스칼라 2비트는 각 가중치에 값 4개만 허락하지만, 벡터 양자화는 8차원 공간에 점 65,536개를 마음대로 놓을 수 있어 같은 2비트에서 훨씬 정확합니다. 대신 2¹⁶ × 8개 값의 코드북을 저장하고 찾아야 합니다.',
    ] },
    'q6-1': { q: 'QLoRA로 650억(65B) 파라미터 모델의 원래 가중치를 4비트로 저장하면 가중치만 약 몇 GB인가요? (scale 같은 부가 정보는 빼고, 1 GB = 10⁹바이트)', type: 'num', answer: 32.5, tol: 0.2, near: [[130, 'BF16일 때입니다.'], [65, '8비트일 때입니다.']], hint: '65 × 10⁹ × 0.5바이트', sol: [
      '32.5 GB',
      '65 × 10⁹ × 0.5바이트 = 32.5 × 10⁹바이트 = 32.5 GB입니다.',
      '여기에 LoRA 행렬(원래의 1% 미만), 그 기울기와 옵티마이저 상태, 활성값이 더해집니다. 48 GB GPU 한 장에 들어가게 된 이유입니다.',
      'BF16으로 전체를 미세조정했다면 가중치 130 GB에 기울기와 Adam 상태까지 수백 GB가 필요했습니다.',
    ] },
    'q6-code': { q: 'lesson6_solution.py에서 2비트 PTQ의 정확도가 정확히 0.499, 곧 찍기와 같았습니다. 가장 그럴듯한 해석은 무엇인가요?', choices: [
      ['가중치 대부분이 0이 되거나 크게 바뀌어 신경망이 거의 한쪽 답만 내게 되었다', true],
      ['2비트는 원래 찍기만 할 수 있다', false, 'QAT를 하면 같은 2비트로 0.901이 나옵니다.'],
      ['시험 데이터가 잘못 만들어졌다', false, '같은 시험 데이터에서 실수 모형은 0.909입니다.'],
      ['SPECK이 안전해서다', false, '5라운드 구별자는 잘 동작합니다.'],
    ], sol: [
      '양자화로 신경망이 무너졌다',
      '대칭 2비트는 정수 −1, 0, 1만 씁니다. scale을 행 최댓값으로 정하면 최댓값의 절반보다 작은 가중치는 모두 0이 됩니다. 정규분포에 가까운 가중치에서는 대부분이 0입니다.',
      '그러면 신경망의 출력이 입력과 거의 무관해져 한쪽 레이블만 냅니다. 레이블이 반반이므로 정확도는 0.5 근처입니다.',
      'QAT는 이 상태를 피하도록 가중치와 scale을 함께 옮깁니다. 같은 2비트에서 0.901이 나온 것이 PTQ와 QAT의 차이를 보여 줍니다.',
    ] },
  });
})();
