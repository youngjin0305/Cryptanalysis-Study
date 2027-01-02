(() => {
  const { hx, enc, expand, r16, M, rol, ror } = NC;
  const readHex = (s) => { const t = s.trim().replace(/^0x/i, ''); return /^[0-9a-f]{1,4}$/i.test(t) ? parseInt(t, 16) : null; };
  const hexInput = (v, oninput, label) => { const i = el('input', { type: 'text', value: hx(v), size: 5, 'aria-label': label, spellcheck: 'false', oninput: () => { const x = readHex(i.value); i.style.borderColor = x === null ? 'var(--bad)' : ''; if (x !== null) oninput(x); } }); return i; };

  /* SPECK 한 라운드씩 */
  {
    const box = lab('lab-speck', 'SPECK-32/64 라운드별 값');
    const key = [0x1918, 0x1110, 0x0908, 0x0100];
    let p = [0x6574, 0x694c], n = 22;
    const out = el('div', { class: 'scroll' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const ks = expand(key, n);
      let s = p.slice();
      const rows = [el('tr', {}, el('td', {}, '평문'), el('td', {}, ''), el('td', { class: 'm' }, hx(s[0])), el('td', { class: 'm' }, hx(s[1])))];
      ks.forEach((k, i) => { s = enc(s[0], s[1], k); rows.push(el('tr', {}, el('td', {}, `${i + 1}라운드`), el('td', { class: 'm' }, hx(k)), el('td', { class: 'm' }, hx(s[0])), el('td', { class: 'm' }, hx(s[1])))); });
      out.replaceChildren(el('table', { class: 'trace' }, el('tr', {}, ['', '라운드 키', 'L', 'R'].map((t) => el('th', {}, t))), rows));
      const tv = n === 22 && s[0] === 0xa868 && s[1] === 0x42f2;
      res.innerHTML = `${n}라운드 암호문 <b class="mono">${hx(s[0])} ${hx(s[1])}</b>${tv ? ' · 시험 벡터와 같습니다.' : ''}`;
    };
    box.append(el('div', { class: 'row' }, el('span', {}, '키'), key.map((v, i) => hexInput(v, (x) => { key[i] = x; draw(); }, `키 워드 ${i + 1}`)), el('span', {}, '평문'), p.map((v, i) => hexInput(v, (x) => { p[i] = x; draw(); }, `평문 워드 ${i + 1}`))),
      slider('라운드 수', 1, 22, n, (v) => { n = v; draw(); }, (v) => `${v}`), res, out);
    draw();
  }

  /* 덧셈의 차분 분포 */
  const addDist = (dx, dy, N = 1 << 16) => {
    const c = new Map();
    for (let t = 0; t < N; t++) { const x = r16(), y = r16(), d = ((x + y) & M) ^ (((x ^ dx) + (y ^ dy)) & M); c.set(d, (c.get(d) || 0) + 1); }
    return [...c].sort((a, b) => b[1] - a[1]).map(([d, k]) => [d, k / N]);
  };
  {
    const box = lab('lab-add', 'z = x ⊞ y의 출력 차분 세기');
    let dx = 0x0001, dy = 0x0000;
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const d = addDist(dx, dy);
      out.replaceChildren(bars(d.slice(0, 6).map(([v, p], i) => [hx(v), p, i === 0]), 1, (v) => v.toFixed(3)));
      res.innerHTML = `무작위 (x, y) 65,536쌍으로 센 값입니다. 나온 출력 차분은 <b>${d.length}가지</b>이고 가장 흔한 것은 <b class="mono">${hx(d[0][0])}</b>(${d[0][1].toFixed(3)})입니다.`;
    };
    box.append(el('div', { class: 'row' }, el('label', { class: 'field' }, 'Δx', hexInput(dx, (v) => { dx = v; draw(); }, 'Δx')), el('label', { class: 'field' }, 'Δy', hexInput(dy, (v) => { dy = v; draw(); }, 'Δy')), button('다시 세기', draw, true)),
      el('div', { class: 'chips' }, [['0001', 0], ['0004', 0], ['8000', 0], ['8000', 0x8000], ['0003', 0]].map(([a, b]) => button(`(${a}, ${hx(b)})`, () => { dx = parseInt(a, 16); dy = b; box.querySelectorAll('.row input')[0].value = a; box.querySelectorAll('.row input')[1].value = hx(b); draw(); }, true))),
      out, res);
    out.style.setProperty('--name', '3.6em');
    draw();
  }

  /* 여러 라운드 뒤 차분 분포 */
  {
    const box = lab('lab-round', '몇 라운드 뒤의 차분 분포');
    let dl = 0x0040, dr = 0, n = 1;
    const out = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => {
      const N = 1 << 15, c = new Map();
      for (let t = 0; t < N; t++) {
        let a = [r16(), r16()], b = [a[0] ^ dl, a[1] ^ dr];
        for (let i = 0; i < n; i++) { const k = r16(); a = enc(a[0], a[1], k); b = enc(b[0], b[1], k); }
        const d = ((a[0] ^ b[0]) << 16 | (a[1] ^ b[1])) >>> 0;
        c.set(d, (c.get(d) || 0) + 1);
      }
      const top = [...c].sort((x, y) => y[1] - x[1]).slice(0, 5);
      out.replaceChildren(bars(top.map(([d, k], i) => [`${hx(d >>> 16)} ${hx(d & M)}`, k / N, i === 0]), 1, (v) => v.toFixed(3)));
      res.innerHTML = `무작위 평문과 독립인 라운드 키로 32,768쌍을 세었습니다. 서로 다른 출력 차분 <b>${c.size.toLocaleString()}가지</b>.`;
    };
    out.style.setProperty('--name', '7.4em');
    box.append(el('div', { class: 'row' }, el('label', { class: 'field' }, 'ΔL', hexInput(dl, (v) => { dl = v; draw(); }, 'ΔL')), el('label', { class: 'field' }, 'ΔR', hexInput(dr, (v) => { dr = v; draw(); }, 'ΔR'))),
      slider('라운드 수', 1, 5, n, (v) => { n = v; draw(); }), out, res,
      el('p', { class: 'hint' }, '(0211, 0a04)를 넣고 1라운드, 2라운드를 차례로 보세요. 5절의 고전적 차분입니다.'));
    draw();
  }

  mountQuizzes({
    'n2-round': { q: 'L = 0001, R = 0000, 라운드 키 k = 0000일 때 한 라운드 뒤의 L은 얼마인가요? 16진수로 답하세요.', type: 'hex', answer: 0x0200, near: [[0x0080, '왼쪽으로 7비트 회전했습니다. L은 오른쪽으로 회전합니다.'], [0x0004, 'R의 회전(⋘ 2)을 L에 적용했습니다.']], hint: '0001을 오른쪽으로 7비트 회전하면 맨 아래 비트가 맨 위쪽으로 넘어갑니다.', sol: [
      '0200',
      '먼저 L ⋙ 7을 구합니다. 0001은 비트 0만 1입니다. 오른쪽으로 7칸 밀면 비트 0은 밖으로 밀려나 반대쪽 끝부터 다시 들어옵니다. 비트 0 → 비트 (0 − 7) mod 16 = 비트 9입니다.<table><tr><th>값</th><th>2진수</th></tr><tr><td class="m">0001</td><td class="m">0000 0000 0000 0001</td></tr><tr><td class="m">0001 ⋙ 7</td><td class="m">0000 0010 0000 0000</td></tr></table>',
      '비트 9만 1인 값은 0200입니다.',
      'R = 0000을 더하면 그대로 0200, 키 0000을 XOR해도 0200입니다. 새 L = 0200입니다.',
      '새 R은 (R ⋘ 2) ⊕ 새 L = 0000 ⊕ 0200 = 0200입니다.',
    ] },
    'n2-add': { q: 'Δx = 0001, Δy = 0000일 때 x ⊞ y의 출력 차분이 0003일 확률은 얼마인가요?', type: 'num', answer: 0.25, tol: 0.001, near: [[0.5, '0001이 나올 확률입니다. 올림수가 한 칸 번져야 0003입니다.'], [0.125, '0007의 확률입니다.']], hint: '도구에 (0001, 0000)을 넣어 보세요.', sol: [
      '1/4',
      'x와 x′ = x ⊕ 0001은 값으로 1만큼 차이 납니다. 그래서 z = x + y와 z′ = x′ + y도 1만큼 차이 납니다.',
      'z의 비트 0은 무조건 바뀝니다. 비트 1도 바뀌려면 올림수(또는 내림수)가 비트 1로 넘어가야 합니다. 비트 2는 바뀌지 않아야 합니다.',
      '올림수가 넘어갈지 말지는 z의 비트 0 값에 달려 있고 반반입니다. 비트 1에서 한 번 더 멈출지도 반반입니다. 그래서 확률은 1/2 × 1/2 = 1/4입니다.',
      '일반적으로 0001에서 시작해 k비트가 연속으로 바뀌는 차분 2ᵏ − 1의 확률은 2⁻ᵏ입니다. 도구에서 0.5, 0.25, 0.125, …로 줄어드는 것을 볼 수 있습니다.',
    ] },
    'n2-msb': { q: 'Δx = 8000, Δy = 8000일 때 x ⊞ y의 출력 차분은 무엇이고, 그 확률은 1입니다. 출력 차분을 16진수로 답하세요.', type: 'hex', answer: 0, near: [[0x8000, '맨 위 비트가 두 번 바뀝니다.']], hint: '맨 위 비트를 뒤집는 것은 2¹⁵을 더하거나 빼는 것과 같습니다.', sol: [
      '0000',
      '16비트 값의 맨 위 비트(2¹⁵ 자리)를 뒤집으면, 그 비트가 0이었든 1이었든 값이 2¹⁵만큼 바뀝니다. 2¹⁶을 법으로 보면 +2¹⁵와 −2¹⁵는 같은 수입니다.',
      'x와 y를 둘 다 뒤집으면 합은 2¹⁵ + 2¹⁵ = 2¹⁶만큼 바뀝니다. 2¹⁶을 법으로 하면 0입니다.',
      '그래서 z′ = z이고 출력 차분은 0000입니다. 어떤 x, y에 대해서도 그렇습니다.',
      '맨 위 비트의 올림수는 밖으로 버려지므로 다른 비트에 영향을 줄 수 없습니다. SPECK의 차분 경로에서 8000이 자주 보이는 이유입니다.',
    ] },
    'n2-path': { q: '(8000, 8000)에서 한 라운드를 더 가면 가장 확률이 높은 차분은 (8100, 8102)입니다. 그 확률은 얼마인가요?', type: 'num', answer: 0.5, tol: 0.001, near: [[1, '덧셈의 입력 차분 중 0100은 맨 위 비트가 아닙니다.'], [0.25, '확률이 생기는 비트는 하나입니다.']], hint: 'ΔL ⋙ 7 = 0100이고 ΔR = 8000입니다. 덧셈에서 두 비트가 어떻게 되는지 보세요.', sol: [
      '1/2',
      '덧셈의 두 입력 차분은 ΔL ⋙ 7 = 8000 ⋙ 7 = 0100과 ΔR = 8000입니다.',
      '8000 부분은 맨 위 비트라 확률 1로 출력의 8000이 됩니다.',
      '0100 부분은 비트 8입니다. 출력의 비트 8만 바뀌고 올림수가 비트 9로 번지지 않을 확률이 1/2입니다. 그러면 덧셈의 출력 차분은 8100입니다.',
      '새 ΔL = 8100입니다. 새 ΔR = (8000 ⋘ 2) ⊕ 8100 = 0002 ⊕ 8100 = 8102입니다. 회전과 XOR은 확률 1이므로 전체 확률은 1/2입니다. 도구에서 (8000, 8000), 1라운드로 확인해 보세요.',
    ] },
    'n2-1': { q: '1-round free가 가능한 이유로 맞는 것은 무엇인가요?', choices: [['첫 라운드 키가 덧셈 뒤에 XOR되어, 1라운드 뒤의 차분이 키와 상관없이 평문만으로 정해지기 때문', true], ['첫 라운드 키가 0이기 때문', false, '키는 무작위입니다. 키가 무엇이든 성립하는 것이 핵심입니다.'], ['(0040, 0000)이 첫 라운드를 확률 1로 지나기 때문', false, '그것은 이 차분의 성질입니다. 1-round free는 어떤 목표 차분에도 씁니다.'], ['회전 연산이 선형이기 때문', false, '덧셈이 키보다 먼저 온다는 순서가 핵심입니다.']], sol: [
      '키 XOR이 덧셈 뒤에 있어서',
      '키 0으로 계산한 1라운드 출력을 (a, b)라고 하면 실제 출력은 (a ⊕ k₀, b ⊕ k₀)입니다. 덧셈이 키보다 먼저 있어 키가 덧셈에 끼어들지 않기 때문입니다.',
      '두 평문의 1라운드 뒤 차분은 (a ⊕ k₀) ⊕ (a′ ⊕ k₀) = a ⊕ a′입니다. 키가 사라졌습니다.',
      '그래서 공격자는 원하는 1라운드 뒤 값 (a, b)와 (a′, b′)를 먼저 정하고, 키 0으로 한 라운드를 거꾸로 계산해 평문을 만듭니다. 원하는 차분이 확률 1로 나옵니다.',
      '덧셈 앞에 키가 있는 구조였다면 이렇게 할 수 없습니다. 암호 설계의 작은 차이가 분석 라운드를 바꾸는 예입니다.',
    ] },
    'n2-cd': { q: '(0211, 0a04) → (2800, 0010) → (0040, 0000)의 확률은 2의 몇 제곱인가요?', type: 'pow2', answer: -6, near: [[-4, '첫 라운드만 곱했습니다.'], [-8, '두 확률은 더하지 말고 곱합니다. 지수는 더합니다.']], hint: '두 라운드의 확률 2⁻⁴와 2⁻²를 곱합니다.', sol: [
      '2⁻⁶',
      '라운드 키가 독립이라고 가정하면 라운드마다의 확률을 곱합니다.',
      '2⁻⁴ × 2⁻² = 2⁻⁽⁴⁺²⁾ = 2⁻⁶ = 1/64입니다.',
      '도구에 (0211, 0a04)를 넣으면 1라운드 뒤 (2800, 0010)이 약 0.0625 = 2⁻⁴로 가장 흔합니다. (2800, 0010)을 넣으면 1라운드 뒤 (0040, 0000)이 약 0.25 = 2⁻²입니다.',
      '무작위로 만든 평문 쌍 64개 중 평균 한 쌍만 구별자의 입력 차분에 도착합니다. 나머지 63쌍은 구별자에게 Random처럼 보입니다.',
    ] },
    'n2-code': { q: '완성한 코드의 [3]에서 (0211, 0a04)가 한 라운드 뒤 가장 많이 되는 차분의 왼쪽 워드(ΔL)는 무엇인가요?', type: 'hex', answer: 0x2800, hint: '5절의 표를 보세요. 코드는 그 확률을 직접 잽니다.', sol: [
      '2800',
      '코드는 무작위 값과 키로 2²⁰쌍을 만들어 한 라운드 뒤의 차분을 셉니다.',
      '가장 많은 것은 (2800, 0010)이고 비율은 약 0.0627 = 2⁻³·⁹⁹입니다. 이론값 2⁻⁴ = 0.0625와 거의 같습니다.',
      '측정값이 이론값과 조금 다른 것은 표본이 유한하기 때문입니다. 2²⁰쌍이면 표준편차는 √(0.0625 × 0.9375 / 2²⁰) ≈ 0.00024라서 0.0002 정도의 차이는 자연스럽습니다.',
    ] },
  });

  mountDrill($('#drill'), 'n2', {
    '회전': () => { const v = 1 << ((Math.random() * 16) | 0) | 1 << ((Math.random() * 16) | 0), right = Math.random() < 0.5, r = right ? 7 : 2, a = right ? ror(v, 7) : rol(v, 2); return { q: `<b class="mono">${hx(v)}</b> ${right ? '⋙ 7' : '⋘ 2'}는?`, type: 'hex', answer: a, sol: `${v.toString(2).padStart(16, '0')} → ${a.toString(2).padStart(16, '0')} = ${hx(a)}. 비트 i는 ${right ? `(i − ${r}) mod 16` : `(i + ${r}) mod 16`}으로 갑니다.` }; },
    '덧셈 차분 확률': () => { const i = (Math.random() * 10) | 0, j = (Math.random() * 4) | 0, dz = ((1 << (j + 1)) - 1) << i; return { q: `Δx = <b class="mono">${hx(1 << i)}</b>, Δy = 0000일 때 x ⊞ y의 출력 차분이 <b class="mono">${hx(dz)}</b>일 확률은 2의 몇 제곱?`, type: 'pow2', answer: -(j + 1), sol: `비트 ${i}부터 ${j + 1}비트가 연속으로 바뀝니다. 올림수가 ${j}칸 번지고 그다음에서 멈춰야 하므로 (1/2)<sup>${j + 1}</sup> = 2<sup>−${j + 1}</sup>.` }; },
  });
})();
