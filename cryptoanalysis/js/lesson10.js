(() => {
  const { hex, rand, encrypt, decrypt, beforeRound3, twoRoundSquare, randomPermutation } = Ciphers;
  const h4 = (v) => hex(v, 4);
  const newKeys = () => Array.from({ length: 5 }, () => rand(65536));
  const throwOne = (k, alpha, delta) => {
    const P = [rand(65536)]; P[1] = P[0] ^ alpha;
    const C = [encrypt(P[0], k), encrypt(P[1], k)]; C[2] = C[0] ^ delta; C[3] = C[1] ^ delta;
    P[2] = decrypt(C[2], k); P[3] = decrypt(C[3], k);
    return { P, C, X: P.map((p) => beforeRound3(p, k)), back: (P[2] ^ P[3]) === alpha };
  };

  /* 부메랑 그림 */
  {
    const A = 0x0B00, D = 0x0060, box = lab('lab-boomerang', '부메랑 던져 보기');
    let k = newKeys(), q = throwOne(k, A, D), step = 0, note = '';
    const fig = el('div', { class: 'scroll' }), msg = el('div', { class: 'result', 'aria-live': 'polite' });
    const next = button('다음 단계', () => { note = ''; if (step === 4) { q = throwOne(k, A, D); step = 0; } else step++; draw(); });
    // 화면 순서는 P2, P1, P3, P4. P1과 P3, P2와 P4가 각각 δ로 이어진다
    const COL = { 1: 76, 0: 212, 2: 348, 3: 484 };
    function draw() {
      const { P, X, C, back } = q, b1 = X[0] ^ X[1], b2 = X[2] ^ X[3], g1 = X[0] ^ X[2], g2 = X[1] ^ X[3], fits = g1 === g2;
      const shown = (i, row) => (i < 2 ? step >= 1 : row === 2 ? step >= 2 : step >= (row === 1 ? 3 : 4)) || (row === 0 && i < 2);
      const node = (i, row, name, v) => svg('g', { class: shown(i, row) ? '' : 'wait' }, svg('rect', { x: COL[i] - 40, y: 34 + row * 112, width: 80, height: 32, rx: 4 }), svg('text', { x: COL[i], y: 55 + row * 112 }, h4(v)), svg('text', { x: COL[i] + (i % 3 ? -48 : 48), y: 30 + row * 112, class: 'dim' }, name));
      const flat = (i, j, row, v, on) => { const y = 50 + row * 112, a = Math.min(COL[i], COL[j]) + 42, c = Math.max(COL[i], COL[j]) - 42; return svg('g', { class: on ? '' : 'wait' }, svg('line', { x1: a, x2: c, y1: y, y2: y, class: 'd1' }), svg('text', { x: (a + c) / 2, y: y - 8, class: 't1' }, h4(v))); };
      const arc = (i, j, row, v, depth, on) => { const y = 66 + row * 112, a = COL[i], c = COL[j]; return svg('g', { class: on ? '' : 'wait' }, svg('path', { d: `M${a} ${y + 3} V${y + depth} H${c} V${y + 3}`, class: 'd2' }), svg('text', { x: (a + c) / 2, y: y + depth - 5, class: 't2' }, h4(v))); };
      fig.replaceChildren(svg('svg', { viewBox: '0 0 560 338', class: 'quartet', role: 'img', 'aria-label': `부메랑 사중쌍. ${step}단계` },
        [0, 1, 2, 3].flatMap((i) => [0, 1].map((r) => svg('line', { x1: COL[i], x2: COL[i], y1: 66 + r * 112, y2: 146 + r * 112, class: shown(i, 1) ? '' : 'wait' }))),
        flat(1, 0, 0, P[0] ^ P[1], true), flat(1, 0, 1, b1, step >= 1), flat(2, 3, 1, b2, step >= 3), flat(2, 3, 0, P[2] ^ P[3], step >= 4),
        arc(0, 2, 2, D, 18, step >= 2), arc(1, 3, 2, D, 42, step >= 2), arc(0, 2, 1, g1, 18, step >= 3), arc(1, 3, 1, g2, 42, step >= 3),
        [0, 1, 2, 3].flatMap((i) => [node(i, 0, `P${i + 1}`, P[i]), node(i, 1, `X${i + 1}`, X[i]), node(i, 2, `C${i + 1}`, C[i])])));
      msg.innerHTML = note + [
        `차분이 α = 0B00인 평문 P1, P2를 골랐습니다.`,
        `암호화했습니다. E0을 지난 뒤 차분은 β = <b class="hotc">${h4(b1)}</b>입니다.`,
        `두 암호문에 δ = 0060을 XOR해 C3, C4를 만들었습니다.`,
        `E1만 되돌렸습니다. 파란 두 차분은 <b class="keyc">${h4(g1)}</b>, <b class="keyc">${h4(g2)}</b>로 ${fits ? '같습니다. 그래서 X3 ⊕ X4도 β와 같습니다.' : '다릅니다. 그래서 X3 ⊕ X4가 β와 다릅니다.'}`,
        `끝까지 되돌렸습니다. P3 ⊕ P4 = ${h4(P[2] ^ P[3])}. ${back ? `<b class="okc">α와 같습니다. 부메랑이 돌아왔습니다.</b>${fits ? '' : ' 가운데 차분이 β와 다른데도 돌아온 경우입니다.'}` : 'α가 아니므로 돌아오지 않았습니다.'}`][step];
      next.textContent = step === 4 ? '새 부메랑' : '다음 단계';
    }
    box.append(el('p', { class: 'hint' }, '주황색은 옆으로 이은 α, β 쪽 차분이고 파란 점선은 γ, δ 쪽 차분입니다.'), fig, msg, el('div', { class: 'row' }, next, button('돌아올 때까지 던지기', () => { let n = 0; do { q = throwOne(k, A, D); n++; } while (!q.back && n < 20000); step = 4; note = `${n.toLocaleString()}번째 부메랑입니다. `; draw(); }, true), button('새 키', () => { k = newKeys(); q = throwOne(k, A, D); step = 0; note = ''; draw(); }, true)));
    draw();
  }

  /* 비용 비교 */
  {
    const box = lab('lab-cost', '부메랑과 증폭 부메랑의 데이터 비교');
    let n = 16, a = 4;
    const res = el('div', { 'aria-live': 'polite' }), two = el('div');
    const e = (v) => `2<sup>${String(v).replace('-', '−')}</sup>`;
    function draw() {
      const ok = 2 * a < n;
      res.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['', '계산', '값'].map((t) => el('th', {}, t))),
        [['부메랑이 돌아올 확률', '(pq)²', e(-2 * a)], ['무작위 치환에서 돌아올 확률', '2<sup>−n</sup>', e(-n)], ['부메랑에 필요한 평문 쌍', '2 · (pq)⁻²', e(2 * a + 1)], ['증폭 부메랑에 필요한 평문 쌍', '2<sup>n/2</sup> / (pq)', e(n / 2 + a)], ['차분이 α인 서로 다른 평문 쌍의 수', '2<sup>n−1</sup>', e(n - 1)]].map((r) => el('tr', {}, r.map((t, i) => el('td', { html: t, class: i === 2 ? 'm' : null })))))),
        el('p', { html: ok ? `<b class="okc">구별할 수 있습니다.</b> pq = ${e(-a)}가 2<sup>−n/2</sup> = ${e(-n / 2)}보다 큽니다.` : `<b class="hotc">구별할 수 없습니다.</b> pq = ${e(-a)}가 2<sup>−n/2</sup> = ${e(-n / 2)}보다 크지 않습니다.` }));
    }
    const slide = () => { a = Math.min(a, n / 2 + 4); two.replaceChildren(slider('pq', 1, n / 2 + 4, a, (v) => { a = v; draw(); }, (v) => `2<sup>−${v}</sup>`)); draw(); };
    box.append(chips(['n = 16', 'n = 64', 'n = 128'], 0, (i) => { n = [16, 64, 128][i]; a = [4, 20, 50][i]; slide(); }).node, two, res);
    slide();
  }

  // 순서가 뒤바뀐 경우까지 사중쌍을 센다
  const quartets = (f, alpha, delta, m) => {
    const seen = new Map(), list = [], key = (a, b) => a * 65536 + b;
    for (let i = 0; i < m; i++) { const x = rand(65536), a = f(x), b = f(x ^ alpha); list.push([a, b]); seen.set(key(a, b), (seen.get(key(a, b)) || 0) + 1); }
    let n = 0;
    for (const [a, b] of list) n += (seen.get(key(a ^ delta, b ^ delta)) || 0) + (seen.get(key(b ^ delta, a ^ delta)) || 0);
    return n / 2;
  };

  /* 렉탱글 */
  {
    const box = lab('lab-rectangle', '선택 평문만으로 사중쌍 세기');
    let e = 13;
    const res = el('div', { 'aria-live': 'polite' });
    const pq = twoRoundSquare(0x0B00) * twoRoundSquare(0x0060, true);
    const run = () => {
      const m = 2 ** e, T = 20, spn = Array.from({ length: T }, () => { const k = newKeys(); return quartets((x) => encrypt(x, k), 0x0B00, 0x0060, m); }), rnd = Array.from({ length: T }, () => quartets(randomPermutation().enc, 0x0B00, 0x0060, m));
      const sum = (l) => l.reduce((a, b) => a + b, 0) / T;
      res.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['상자 안', '20번 실험의 평균', '예상', '2개 이상 나온 횟수'].map((t) => el('th', {}, t))),
        [['SPN', spn, m * m / 65536 * pq], ['무작위 치환', rnd, m * m / 2 ** 32]].map(([n, l, x]) => el('tr', {}, [n, sum(l).toFixed(1), x.toFixed(2), `${l.filter((v) => v >= 2).length}/20`].map((t, i) => el('td', { class: i ? 'm' : null }, t)))))));
    };
    box.append(slider('평문 쌍의 수', 10, 14, e, (v) => { e = v; }, (v) => (2 ** v).toLocaleString()), el('div', { class: 'row' }, button('실험하기', run)), res, el('p', { class: 'hint' }, 'α = 0B00, δ = 0060입니다. 복호화는 쓰지 않습니다. 실험마다 키를 새로 고릅니다. 같은 쌍이 두 번 뽑히면 사중쌍이 겹쳐 세어질 수 있습니다.'));
  }

  /* 돌아온 비율 */
  {
    const box = lab('lab-rate', '부메랑이 돌아온 비율 재기');
    const AS = [0x0B00, 0x00B0, 0x0020], DS = [0x0060, 0x0600, 0x0006];
    let a = 0, d = 0, rows = [];
    const res = el('div', { 'aria-live': 'polite' });
    const draw = () => res.replaceChildren(rows.length ? el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['상자 안', 'α', 'δ', '4만 번 중', '잰 비율', '예상'].map((t) => el('th', {}, t))), rows.map((r) => el('tr', {}, r.map((t, i) => el('td', { class: i ? 'm' : null, html: t })))))) : el('p', {}, '아직 잰 결과가 없습니다.'));
    const run = (random) => {
      const A = AS[a], D = DS[d], N = 40000, k = newKeys(), f = random ? randomPermutation() : { enc: (x) => encrypt(x, k), dec: (c) => decrypt(c, k) };
      let hit = 0;
      for (let i = 0; i < N; i++) { const x = rand(65536); if ((f.dec(f.enc(x) ^ D) ^ f.dec(f.enc(x ^ A) ^ D)) === A) hit++; }
      rows.unshift([random ? '무작위 치환' : 'SPN', h4(A), h4(D), hit.toLocaleString(), log2(hit / N), random ? '2<sup>−16</sup>' : log2(twoRoundSquare(A) * twoRoundSquare(D, true))]);
      rows = rows.slice(0, 8); draw();
    };
    box.append(el('p', {}, 'α'), chips(AS.map(h4), 0, (i) => { a = i; }, 'hot').node, el('p', {}, 'δ'), chips(DS.map(h4), 0, (i) => { d = i; }).node, el('div', { class: 'row' }, button('새 키로 재기', () => run(false)), button('무작위 치환으로 재기', () => run(true), true)), res);
    draw();
  }

  mountQuizzes({
    'l10-path': { q: 'p = 2⁻³이고 q = 2⁻²이면 부메랑이 돌아올 확률은 얼마인가요? 네 사건이 독립이라고 보고 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -10, near: [[-5, 'pq입니다. E0과 E1을 각각 두 번씩 지납니다.'], [-6, 'p²입니다. q²도 곱하세요.'], [-12, 'pq = 2⁻⁵이고 제곱하면 지수가 두 배입니다.']], hint: '(pq)²을 계산하세요.', sol: [
      '2⁻¹⁰',
      '부메랑이 돌아오려면 네 가지가 모두 성공해야 합니다.<table><tr><th>지나는 곳</th><th>확률</th></tr><tr><td class="m">E0을 앞으로 (P1, P2)</td><td class="m">p = 2⁻³</td></tr><tr><td class="m">E1을 거꾸로 (C1, C3)</td><td class="m">q = 2⁻²</td></tr><tr><td class="m">E1을 거꾸로 (C2, C4)</td><td class="m">q = 2⁻²</td></tr><tr><td class="m">E0을 거꾸로 (X3, X4)</td><td class="m">p = 2⁻³</td></tr></table>',
      '모두 일어나야 하므로 곱합니다. p × q × q × p = (pq)²입니다.',
      '2의 거듭제곱을 곱하면 지수를 더합니다. −3 − 2 − 2 − 3 = −10이므로 2⁻¹⁰입니다.',
    ] },
    'l10-1': { q: 'n = 16이고 p = q = 1/16이면 부메랑으로 구별할 수 있나요?', choices: [['구별할 수 없다. (pq)²이 무작위 치환의 2⁻¹⁶과 같다', true], ['구별할 수 있다. pq가 2⁻¹⁶보다 크다', false, '비교할 값은 pq와 2⁻ⁿ이 아니라 (pq)²과 2⁻ⁿ입니다.'], ['구별할 수 있다. p와 q가 각각 2⁻⁸보다 크다', false, 'p와 q를 곱한 값이 2⁻⁸보다 커야 합니다.'], ['구별할 수 없다. (pq)²이 2⁻³²이다', false, 'pq = 2⁻⁸이므로 (pq)² = 2⁻¹⁶입니다.']], sol: [
      '구별할 수 없다. (pq)²이 무작위 치환의 2⁻¹⁶과 같다',
      '부메랑이 돌아올 확률 (pq)²을 구합니다. 1/16 = 2⁻⁴이므로 pq = 2⁻⁴ × 2⁻⁴ = 2⁻⁸이고, 제곱하면 2⁻¹⁶입니다.',
      '무작위 치환에서도 돌아온 평문의 차분이 우연히 α일 수 있습니다. 블록이 16비트이므로 그 확률은 2⁻¹⁶입니다.',
      '두 확률이 같습니다. 상자 안에 암호가 있든 무작위 치환이 있든 같은 비율로 돌아오므로, 결과를 아무리 모아도 둘을 구별할 수 없습니다.',
      '구별하려면 (pq)²이 2⁻¹⁶보다 커야 합니다. 곧 pq가 2⁻⁸보다 커야 합니다.',
    ] },
    'l10-2': { q: 'pq = 2⁻⁴일 때 부메랑 공격에 필요한 평문 쌍은 몇 개인가요?', type: 'num', answer: 512, near: [[256, '돌아오는 부메랑이 평균 1개인 수입니다. N = 2 · (pq)⁻²입니다.'], [32, 'pq를 제곱해야 합니다.']], hint: 'N = 2 · (pq)⁻²입니다.', sol: [
      '512',
      '부메랑 하나가 돌아올 확률은 (pq)²입니다. pq = 2⁻⁴이므로 (2⁻⁴)² = 2⁻⁸ = 1/256입니다.',
      '256쌍을 던지면 평균 1개가 돌아옵니다. 본문의 공격은 평균 2개를 기대하도록 두 배를 씁니다.',
      '2 × 256 = 512쌍입니다. 식 N = 2 · (pq)⁻²에서 (pq)⁻²은 1을 (pq)²으로 나눈 값, 곧 256입니다.',
    ] },
    'l10-3': { q: '증폭 부메랑과 렉탱글 공격은 복호화 없이 되는 대신 무엇을 치르나요?', choices: [['가운데 차분이 우연히 맞아야 해서 데이터가 훨씬 많이 든다', true], ['p와 q가 2<sup>−n/2</sup>보다 각각 커야 한다', false, '조건은 부메랑과 같이 곱 pq에 대한 것입니다.'], ['β와 γ가 같아야 한다', false, 'β와 γ는 여전히 관계가 없어도 됩니다.'], ['키를 미리 알아야 한다', false, '선택 평문만 있으면 됩니다.']], sol: [
      '가운데 차분이 우연히 맞아야 해서 데이터가 훨씬 많이 든다',
      '부메랑에서는 암호문에 δ를 XOR하고 복호화해서 가운데 차분 γ를 만들었습니다. 공격자가 복호화를 시킬 수 있어야 합니다.',
      '복호화를 쓸 수 없으면 가운데 차분을 만들어 낼 수 없습니다. 평문 쌍을 많이 암호화해 두고, 두 쌍 사이의 가운데 차분이 우연히 γ가 되기를 기다립니다.',
      '블록이 n비트면 우연히 맞을 확률은 약 2<sup>−n</sup>이고, 두 쌍을 짝짓는 방법이 두 가지라 2<sup>1−n</sup>입니다. 아주 작은 확률입니다.',
      '이 우연을 기다리는 만큼 평문 쌍이 많이 필요합니다. 선택 평문만으로 되는 대신 데이터를 더 치르는 셈입니다.',
    ] },
    'l10-random': { q: 'n = 16인 무작위 치환에 부메랑을 40,000번 던지면 평균 몇 번 돌아오나요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 0.61, tol: 0.03, near: [[1.6, '나누는 순서를 확인하세요. 40,000 / 65,536입니다.'], [0, '0번일 때가 많지만 평균은 0이 아닙니다.']], hint: '한 번에 돌아올 확률은 2⁻¹⁶입니다.', sol: [
      '약 0.6',
      '무작위 치환에서는 돌아온 평문의 차분이 고르게 나옵니다. 16비트 차분은 2¹⁶ = 65,536가지이므로 정확히 α일 확률은 1/65,536입니다.',
      '40,000번 던지면 평균은 (횟수) × (확률)입니다. 40,000 ÷ 65,536 ≈ 0.61번입니다.',
      '횟수는 0, 1, 2처럼 정수로 나오지만 평균은 소수일 수 있습니다. 실험을 많이 되풀이해 평균을 내면 0.6쯤 된다는 뜻입니다. 한 번의 실험에서 0번이 나와도 이상하지 않습니다.',
    ] },
    'l10-4': { q: '두 암호문의 차분이 δ일 때 X1 ⊕ X3 = γ가 성립할 수 있는 이유는 무엇인가요?', choices: [['E1의 차분 γ → δ를 거꾸로 보면 δ → γ이고, 복호화가 확률 q로 이 길을 따르기 때문', true], ['E0의 차분 α → β가 확률 p로 성립하기 때문', false, 'E0은 X1과 X2를 잇습니다. X1과 X3은 암호문 쪽에서 이어집니다.'], ['β와 γ가 같은 차분이기 때문', false, 'β와 γ는 관계가 없어도 됩니다.'], ['XOR하면 라운드 키가 사라지기 때문', false, '키가 사라지는 것만으로 S-box를 지난 차분이 정해지지는 않습니다.']], sol: [
      'E1의 차분 γ → δ를 거꾸로 지나기 때문',
      'X1과 X3은 암호문 C1과 C3을 E1로 복호화한 값입니다. X는 E0과 E1 사이의 값입니다.',
      '공격자가 C3 = C1 ⊕ δ로 만들었으므로 C1 ⊕ C3 = δ입니다. 여기까지는 확률 1입니다.',
      'E1에는 앞으로 갈 때 γ → δ인 차분이 확률 q로 있습니다. 같은 길을 거꾸로 가면 δ → γ이고, 복호화할 때 확률 q로 이 길을 따릅니다. 그러면 X1 ⊕ X3 = γ입니다.',
      '(C2, C4)도 같은 방법으로 X2 ⊕ X4 = γ가 됩니다.',
      '엄밀하게는 뒤로 갈 때와 앞으로 갈 때의 확률이 키마다 다를 수 있지만, 무작위 키에서 평균을 내면 같습니다.',
    ] },
    'l10-code': { q: '완성한 코드의 [2]에서 SPN의 사중쌍은 몇 개 나왔나요?', type: 'num', answer: 3, near: [[6, '같은 사중쌍을 두 번 셌습니다. 2로 나누세요.'], [4, '예상값입니다. 실제로 실행한 결과를 적으세요.']], hint: '순서를 바꾼 경우도 세고, 마지막에 2로 나눕니다.', sol: [
      '3',
      '평문 쌍 m = 2¹³개를 암호화한 뒤, 두 쌍을 골라 암호문 차분이 δ로 맞는지 봅니다. 맞으면 사중쌍 하나입니다.',
      '본문의 식 m² · 2⁻ⁿ · (p̂q̂)²으로 예상값을 구합니다. m² = 2²⁶, 2⁻ⁿ = 2⁻¹⁶, (p̂q̂)²은 약 2⁻⁸입니다.',
      '지수를 더하면 26 − 16 − 8 = 2이므로 2² = 4개를 예상합니다.',
      '실제로 실행하면 3개가 나옵니다. 적은 수를 셀 때는 우연에 따라 이 정도 차이가 납니다.',
      '코드는 (쌍 1, 쌍 2)와 (쌍 2, 쌍 1)을 모두 찾으므로 마지막에 2로 나눕니다. 무작위 치환에서는 0개입니다.',
    ] },
  });

  mountDrill($('#drill'), 'l10', {
    '돌아올 확률': () => { const p = 1 + rand(10), q = 1 + rand(10); return { q: `p = <b>2<sup>−${p}</sup></b>, q = <b>2<sup>−${q}</sup></b>이면 (pq)²은? 2의 거듭제곱으로 답하세요.`, type: 'pow2', answer: -2 * (p + q), sol: `지수는 −2 × (${p} + ${q}) = −${2 * (p + q)}입니다.` }; },
    '필요한 쌍': () => { const a = 1 + rand(5); return { q: `pq = <b>2<sup>−${a}</sup></b>이면 부메랑에 필요한 평문 쌍 N = 2 · (pq)⁻²은 몇 개인가요?`, type: 'num', answer: 2 ** (2 * a + 1), sol: `(pq)² = 2<sup>−${2 * a}</sup>이므로 (pq)⁻² = 2<sup>${2 * a}</sup> = ${4 ** a}입니다. 여기에 2를 곱하면 ${2 ** (2 * a + 1)}쌍입니다.` }; },
    '가운데 차분': () => { const x = rand(65536), b = 1 + rand(65535), g = rand(65536); return { q: `X1 = <b class="mono">${h4(x)}</b>이고 X1 ⊕ X2 = <b class="mono">${h4(b)}</b>, X1 ⊕ X3 = X2 ⊕ X4 = <b class="mono">${h4(g)}</b>입니다. X3 ⊕ X4는?`, type: 'hex', answer: b, sol: `${h4(g)} ⊕ ${h4(b)} ⊕ ${h4(g)} = ${h4(b)}. γ가 두 번 나와 사라집니다.` }; },
  });
})();
