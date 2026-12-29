(() => {
  const { hex, rand, nib, perm, popcount, DDT6, INV6, SBOX6, encrypt6, maskOut, spread6, lastKeyCandidates6, structurePairs } = Ciphers;
  const bin = (v) => v.toString(2).padStart(4, '0');
  const keys = (rounds) => Array.from({ length: rounds + 1 }, () => rand(65536));
  const pair = (k) => { const x = rand(65536); return [encrypt6(x, k), encrypt6(x ^ 0x20, k)]; };

  /* DDT 한 행과 항상 0인 비트 */
  {
    const box = lab('lab-ddt6', '입력 차분마다 항상 0인 비트 찾기');
    const chart = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' });
    function draw(dx) {
      const row = DDT6[dx], out = maskOut(DDT6, dx);
      chart.replaceChildren(bars(row.map((c, b) => [`${hex(b)} ${bin(b)}`, c, c > 0]).filter((r) => r[1]), 16, (v) => `${v}/16`));
      chart.firstChild.style.setProperty('--name', '5em');
      const zero = [0, 1, 2, 3].filter((i) => !((out >> (3 - i)) & 1));
      res.innerHTML = `입력 차분 <b class="mono">${hex(dx)}</b>에서 나올 수 있는 출력 ${row.filter(Boolean).length}개. ${zero.length ? `<b>${zero.map((i) => `${i + 1}번째 비트`).join(', ')}가 항상 0입니다.</b>` : '항상 0인 비트가 없습니다.'}`;
    }
    box.append(el('p', { class: 'hint' }, '입력 차분을 바꿔 가며 항상 0인 비트가 있는 행을 찾아보세요.'),
      chips(Array.from({ length: 15 }, (_, i) => hex(i + 1)), 1, (i) => draw(i + 1), 'hot').node, chart, el('div', { style: 'height:12px' }), res);
    draw(2);
  }

  /* 특성, 차분, 부정 차분의 확률 재기 */
  {
    const box = lab('lab-sum', '무작위 쌍으로 세 확률 비교하기');
    const res = el('div', { 'aria-live': 'polite' });
    function run() {
      const N = 50000; let trail = 0, diff = 0, trunc = 0;
      for (let i = 0; i < N; i++) {
        const k = keys(4), x = rand(65536);
        const d = [1, 2, 3, 4].map((r) => encrypt6(x, k.slice(0, r + 1)) ^ encrypt6(x ^ 0x20, k.slice(0, r + 1)));
        if (d.every((v) => v === 0x20)) trail++;
        if (d[3] === 0x20) diff++;
        if (!(d[2] & 0x4444)) trunc++;
      }
      res.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['', '계산', `${N.toLocaleString()}쌍에서 잰 값`].map((t) => el('th', {}, t))),
        [['특성: 4라운드 모두 0020', 81 / 4096, trail], ['차분: 4라운드 뒤 0020', 81 / 1024, diff], ['부정 차분: 3라운드 뒤 BBBB 안', 1, trunc]].map(([n, p, c]) => el('tr', {}, el('td', {}, n), el('td', { class: 'm' }, pct(p, 2)), el('td', { class: 'm' }, pct(c / N, 2)))))));
    }
    box.append(el('div', { class: 'row' }, button('다시 재기', run)), res);
    run();
  }

  /* 마스크 퍼짐 */
  {
    const box = lab('lab-spread', '시작 차분을 바꿔 퍼지는 모양 보기');
    const out = el('div', { class: 'masks' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    let freq = null;
    const start = bitField('시작 차분', 16, 0x20, () => { freq = null; draw(); });
    function draw() {
      const list = [start.get()];
      for (let r = 0; r < 4; r++) list.push(spread6(list[r]));
      out.replaceChildren(...list.map((m, r) => el('div', { class: 'mask-row' }, el('span', {}, r ? `${r}라운드 뒤` : '시작'),
        el('div', { class: 'bits view' }, [0, 1, 2, 3].map((n) => el('span', { class: 'nib' }, [0, 1, 2, 3].map((j) => {
          const b = 15 - 4 * n - j, on = (m >> b) & 1, f = freq && freq[r][b];
          return el('i', { class: on ? 'on' : '', style: on && freq ? `--f:${Math.round(100 * f)}%` : null, title: freq ? `차분이 1인 비율 ${pct(f, 0)}` : null }, r ? (on ? '*' : '0') : String(on));
        })))), el('b', { class: 'mono' }, hex(m, 4)))));
      const last = list.map((m, r) => (m !== 0xFFFF ? r : 0)).reduce((a, b) => Math.max(a, b), 0);
      res.innerHTML = !start.get() ? '차분이 0이면 끝까지 0입니다. 한 비트 이상 켜 보세요.' : last < 1 ? '1라운드 뒤부터 예측할 수 있는 비트가 없습니다.'
        : `<b>${last}라운드</b> 뒤까지 예측할 수 있습니다. 그때 항상 0인 비트는 ${16 - popcount(list[last])}개입니다.`;
    }
    const measure = () => {
      const N = 4000, d = start.get();
      freq = [0, 1, 2, 3, 4].map(() => new Array(16).fill(0));
      for (let i = 0; i < N; i++) { const k = keys(4), x = rand(65536); for (let r = 0; r < 5; r++) { const v = r ? encrypt6(x, k.slice(0, r + 1)) ^ encrypt6(x ^ d, k.slice(0, r + 1)) : d; for (let b = 0; b < 16; b++) freq[r][b] += ((v >> b) & 1) / N; } }
      draw();
    };
    box.append(start.node, out, res, el('div', { class: 'row' }, button('실제 쌍 4,000개로 확인', measure), button('0020으로', () => { start.set(0x20); freq = null; draw(); }, true)),
      el('p', { class: 'hint' }, '확인을 누르면 차분이 1이었던 비율만큼 색이 진해집니다. 0이라고 적힌 칸은 한 번도 1이 되지 않습니다.'));
    draw();
  }

  /* 니블 4개 x 후보 16개 */
  const eraseGrid = (sets, truth) => el('div', { class: 'scroll' }, el('table', { class: 'grid' }, el('tr', {}, el('th', {}, ''), Array.from({ length: 16 }, (_, k) => el('th', {}, hex(k)))),
    sets.map((s, i) => el('tr', {}, el('th', { style: 'padding-right:8px' }, `니블 ${i + 1}`), Array.from({ length: 16 }, (_, k) => el('td', { class: s.includes(k) ? (s.length === 1 && truth[i] === k ? 'alive ans' : 'alive') : 'dead' }, s.includes(k) ? hex(k) : '×'))))));

  /* 4라운드 공격 */
  {
    const box = lab('lab-erase', '틀린 키 후보 지우기');
    let k, sets, n, last;
    const res = el('div', { 'aria-live': 'polite' }), rate = el('p', { role: 'status' });
    const truth = () => [0, 1, 2, 3].map((i) => nib(perm(k[4]), i));
    const fresh = () => { k = keys(4); sets = undefined; n = 0; last = null; sets = lastKeyCandidates6([]); };
    function add(m) { for (let i = 0; i < m; i++) { last = pair(k); sets = lastKeyCandidates6([last], sets); n++; } draw(); }
    function draw() {
      const done = sets.every((s) => s.length === 1);
      res.replaceChildren(el('p', {}, `평문 쌍 ${n}개${last ? ` · 마지막 암호문 쌍 ${hex(last[0], 4)}, ${hex(last[1], 4)}` : ''}`), eraseGrid(sets, truth()),
        el('p', { html: done ? `P(k)가 정해졌습니다. P를 한 번 더 적용하면 마지막 키는 <b class="mono okc">${hex(perm(sets.reduce((o, s) => (o << 4) | s[0], 0)), 4)}</b>입니다. 실제 키 ${hex(k[4], 4)}와 같습니다.` : `남은 조합 ${sets.reduce((p, s) => p * s.length, 1).toLocaleString()}개` }));
    }
    let m = 16;
    box.append(el('div', { class: 'row' }, button('쌍 1개 추가', () => add(1)), button('쌍 8개 추가', () => add(8)), button('새 키', () => { fresh(); draw(); }, true)), res,
      slider('쌍의 수', 4, 64, m, (v) => { m = v; }, (v) => `${v}쌍`),
      el('div', { class: 'row' }, button('무작위 키 500개로 성공률 재기', () => {
        let win = 0;
        for (let t = 0; t < 500; t++) { const q = keys(4); if (lastKeyCandidates6(Array.from({ length: m }, () => pair(q))).every((s) => s.length === 1)) win++; }
        rate.textContent = `쌍 ${m}개: 16비트가 모두 정해진 비율 ${pct(win / 500, 0)}`;
      }, true)), rate);
    fresh(); draw();
  }

  /* 구조 */
  {
    const box = lab('lab-structure', '평문 16개를 후보마다 다시 짝짓기');
    const grid = el('div', { class: 'pairs' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    let k0 = 0, sel = 0;
    function draw() {
      const ps = structurePairs(k0);
      grid.replaceChildren(...ps.map(([a, b], i) => el('button', { type: 'button', 'aria-pressed': i === sel, onclick: () => { sel = i; draw(); $('[aria-pressed=true]', grid).focus({ preventScroll: true }); } }, `${hex(a)} · ${hex(b)}`)));
      const [a, b] = ps[sel], x = SBOX6[a ^ k0], y = SBOX6[b ^ k0];
      res.innerHTML = `<span class="mono">S(${hex(a)} ⊕ ${hex(k0)}) = ${hex(x)}, S(${hex(b)} ⊕ ${hex(k0)}) = ${hex(y)}</span>, 차분은 <b class="mono">${hex(x ^ y)}</b>입니다. 평문의 3번 니블 차분은 ${hex(a ^ b)}입니다.`;
    }
    box.append(el('p', { class: 'hint', html: 'K<sub>0</sub> 후보를 바꾸면 짝이 달라집니다. 평문 16개는 그대로입니다. 짝을 누르면 계산이 나옵니다.' }),
      chips(Array.from({ length: 16 }, (_, i) => hex(i)), 0, (i) => { k0 = i; draw(); }).node, grid, res);
    draw();
  }

  /* 5라운드 공격 */
  {
    const box = lab('lab-five', '구조로 5라운드 공격하기');
    let k, st;
    const res = el('div', { 'aria-live': 'polite' });
    const fresh = () => { k = keys(5); st = []; };
    const add = () => { const base = rand(65536) & 0xFF0F; st.push(Array.from({ length: 16 }, (_, v) => encrypt6(base | (v << 4), k))); };
    function draw() {
      const left = Array.from({ length: 16 }, (_, c) => { const s = lastKeyCandidates6(st.flatMap((t) => structurePairs(c).map(([a, b]) => [t[a], t[b]]))); return s.every((q) => q.length) ? s.reduce((p, q) => p * q.length, 1) : 0; });
      const alive = left.map((v, c) => (v ? c : -1)).filter((c) => c >= 0), t = nib(k[0], 2);
      res.replaceChildren(el('p', {}, `평문 ${16 * st.length}개`), el('div', { class: 'scroll' }, el('table', { class: 'grid wide' }, el('tr', {}, el('th', { style: 'padding-right:8px', html: 'K<sub>0</sub>' }), left.map((_, c) => el('th', {}, hex(c)))),
        el('tr', {}, el('th', { style: 'padding-right:8px' }, '남음'), left.map((v, c) => el('td', { class: v ? (alive.length === 1 ? 'alive ans' : 'alive') : 'dead' }, v ? 'O' : '×'))))),
        el('p', { html: alive.length === 1 ? `K<sub>0</sub>의 3번 니블은 <b class="mono okc">${hex(alive[0])}</b>입니다. 실제 값 ${hex(t)}와 같습니다. 이때 남은 마지막 키는 ${left[alive[0]].toLocaleString()}개입니다.` : `남은 K<sub>0</sub> 후보 ${alive.length}개` }));
    }
    box.append(el('p', { class: 'hint' }, '후보마다 마지막 키도 함께 지워 봅니다. 어느 니블이든 남은 키가 하나도 없으면 그 후보는 틀렸습니다.'),
      el('div', { class: 'row' }, button('평문 16개 추가', () => { if (st.length < 8) add(); draw(); }), button('새 키', () => { fresh(); draw(); }, true)), res);
    fresh(); draw();
  }

  mountQuizzes({
    'l6-mask': { q: '입력 차분 2에서 나올 수 있는 출력 1, 2, 9, A를 마스크 하나로 적으면 무엇인가요?', type: 'hex', answer: 0xB, near: [[0xA, '1과 9 때문에 마지막 비트도 1일 수 있습니다.'], [0xF, '두 번째 비트는 항상 0입니다.'], [4, '4는 항상 0인 자리입니다. 1일 수 있는 자리를 적으세요.']], hint: '네 값을 모두 OR하세요.', sol: [
      'B',
      '마스크는 각 비트가 1이 될 수 있는지를 적은 값입니다. 한 번이라도 1이 나오는 자리는 1, 항상 0인 자리는 0으로 적습니다.',
      '네 출력을 비트로 적고 세로로 봅니다.<span class="calc">1 = 0001\n2 = 0010\n9 = 1001\nA = 1010</span>',
      '첫째 자리는 9와 A에서 1입니다. 둘째 자리는 모두 0입니다. 셋째 자리는 2와 A에서 1, 넷째 자리는 1과 9에서 1입니다.',
      '1인 자리를 적으면 1011 = 8 + 2 + 1 = 11, 16진수로 B입니다. 이렇게 한 번이라도 1이면 1로 만드는 계산이 OR입니다.',
    ] },
    'l6-struct': { q: '구조를 3개 쓰면 평문은 48개입니다. K<sub>0</sub> 후보 하나마다 쓸 수 있는 쌍은 몇 개인가요?', type: 'num', answer: 24, near: [[48, '평문 수입니다. 쌍의 수를 구하세요.'], [8, '구조 하나일 때의 값입니다.']], hint: '구조 하나에 8쌍입니다.', sol: [
      '24',
      '구조 하나는 평문 16개이고, 3번 니블만 0부터 F까지 모두 다릅니다.',
      'K<sub>0</sub> 후보 하나를 정하면 16개 평문이 둘씩 짝지어져 8쌍이 됩니다. 후보가 달라지면 짝이 바뀔 뿐, 쌍의 수는 항상 8입니다.',
      '구조가 3개면 구조마다 8쌍이므로 3 × 8 = 24쌍입니다.',
      '후보 16개가 모두 같은 평문 48개를 다시 씁니다. 후보마다 평문을 따로 만들면 48 × 16 = 768개가 필요했을 것입니다.',
    ] },
    'l6-1': { q: '시작 차분이 0200이면 2라운드 뒤의 마스크는 무엇인가요?', type: 'hex', answer: 0xBBBB, near: [[0x4044, '1라운드 뒤의 마스크입니다. 한 라운드 더 가세요.'], [0xFFFF, '3라운드 뒤의 마스크입니다.']], hint: '1라운드 뒤는 4044입니다. 입력 차분 4가 만들 수 있는 출력을 살펴보세요.', sol: [
      'BBBB',
      '<b>1라운드 S-box.</b> 0200에서는 2번 S-box에만 차분 2가 들어갑니다. 출력은 1, 2, 9, A 중 하나이므로 마스크는 B = 1011입니다. 1, 3, 4번째 비트가 1일 수 있습니다.',
      '<b>1라운드 P.</b> 2번 S-box의 j번째 비트는 j번 니블의 2번째 비트로 갑니다. 그래서 1, 3, 4번 니블의 2번째 비트(값 4)가 켜질 수 있습니다. 마스크는 4044입니다.',
      '<b>2라운드 S-box.</b> 이제 1, 3, 4번 S-box에 차분 4가 들어갈 수 있습니다. DDT의 4행에서 나오는 출력 3, 5, 6, 9, A, B, E를 모두 OR하면 F입니다. 네 비트가 모두 1일 수 있습니다.',
      '<b>2라운드 P.</b> 1, 3, 4번 S-box의 비트는 모든 니블의 1, 3, 4번째 비트로 갑니다. 2번 S-box는 차분이 없어서 모든 니블의 2번째 비트만 0입니다. 니블마다 1011 = B이므로 BBBB입니다.',
    ] },
    'l6-2': { q: '틀린 후보 15개가 쌍마다 절반씩 지워진다고 합시다. 남는 틀린 후보의 {기댓값}이 0.1보다 작으려면 쌍이 적어도 몇 개 필요한가요?'.replace('{기댓값}', '기댓값'), type: 'num', answer: 8, near: [[7, '15/128은 약 0.117입니다. 아직 0.1보다 큽니다.'], [150, '2의 거듭제곱이 150을 넘는 지수를 구하세요.']], hint: '쌍이 N개면 남는 개수는 15 × (1/2)<sup>N</sup>입니다.', sol: [
      '8',
      '틀린 후보는 쌍 하나를 지날 때마다 절반이 남습니다. 15개가 7.5개, 3.75개로 줄어듭니다. N쌍을 지나면 평균 15 × (1/2)ᴺ = 15/2ᴺ개입니다.',
      '이 값이 0.1보다 작아야 합니다. 15/2ᴺ &lt; 0.1의 양쪽에 2ᴺ을 곱하고 0.1로 나누면 2ᴺ &gt; 150입니다.',
      '2의 거듭제곱을 차례로 보면 2⁷ = 128은 모자라고 2⁸ = 256이 처음으로 150을 넘습니다.',
      '검산하면 7쌍일 때 15/128 ≈ 0.117, 8쌍일 때 15/256 ≈ 0.059입니다. 답은 8쌍입니다.',
    ] },
    'l6-3': { q: '올바른 키가 절대 지워지지 않는 이유는 무엇인가요?', choices: [['올바른 키로 되돌린 차분은 실제 차분이고, 그 비트는 확률 1로 0이기 때문', true], ['올바른 키가 표를 가장 많이 받기 때문', false, '이 공격은 표를 세지 않습니다.'], ['틀린 키가 쌍마다 절반씩 지워지기 때문', false, '틀린 키에 대한 설명입니다.'], ['P가 선형이라 키가 XOR에서 사라지기 때문', false, '니블을 따로 추측할 수 있는 이유입니다.']], sol: [
      '올바른 키로 되돌린 차분은 실제 차분이고, 그 비트는 확률 1로 0이기 때문',
      '이 공격에서 후보를 지우는 조건은 “되돌린 차분의 두 번째 비트가 1”입니다.',
      '올바른 키로 되돌리면 암호 안에서 실제로 지나간 값이 그대로 나옵니다. 그래서 되돌린 차분도 실제 차분입니다.',
      '3라운드 뒤의 실제 차분은 모든 니블의 두 번째 비트가 항상 0입니다. 확률이 1이므로 예외가 없습니다. 올바른 키는 지우는 조건에 걸릴 일이 없습니다.',
      '틀린 키로 되돌린 값은 실제 값이 아니라서 그 비트가 절반쯤 1이 됩니다. 쌍을 늘리면 언젠가 지워집니다.',
    ] },
    'l6-4': { q: '0이 아닌 시작 차분 65,535개 중, 3라운드 뒤에도 항상 0인 비트가 남는 것은 몇 개인가요?', type: 'num', answer: 15, near: [[1, '0020 말고도 더 있습니다.'], [4, '니블 하나 안에서 가능한 차분을 모두 세어 보세요.'], [60, '니블이 네 개라도 위치에 따라 결과가 다릅니다.']], hint: 'spread 함수를 모든 차분에 돌려 보거나, <a href="#lab-spread">위 도구</a>에서 니블 하나만 바꿔 보세요.', sol: [
      '15',
      '한 니블에만 차분을 넣고 위치에 따라 어떻게 되는지 봅니다. i번 S-box에서 나온 비트는 다음 라운드에서 모두 니블의 i번째 비트로 갑니다.',
      '<b>3번 니블에 넣으면</b> 1라운드 뒤 켜질 수 있는 비트는 모두 니블의 3번째 비트, 값으로 2입니다. 시작 차분이 무엇이었든 다음 S-box에는 차분 2가 들어갑니다.',
      '차분 2의 출력은 두 번째 비트가 항상 0입니다. 그래서 2라운드 뒤에는 2번 S-box에 차분이 가지 않고, 3라운드 뒤에는 모든 니블의 두 번째 비트가 0으로 남습니다.',
      '<b>다른 니블에 넣으면</b> 1라운드 뒤 차분이 8, 4, 1 자리에 놓입니다. 이 차분들은 네 비트를 모두 바꿀 수 있어서 3라운드 뒤에는 항상 0인 비트가 남지 않습니다. 여러 니블에 넣은 경우도 65,535개를 모두 돌려 보면 남는 것이 없습니다.',
      '3번 니블의 0이 아닌 값은 1부터 F까지이므로 답은 15개입니다. 0010, 0020, …, 00F0입니다.',
    ] },
    'l6-code': { q: '완성한 코드의 [3]에서 평문 48개로 찾은 K<sub>0</sub>의 3번 니블은 무엇인가요?', type: 'hex', answer: 2, near: [[0, '평문 16개일 때 함께 남았던 틀린 후보입니다.']], hint: '모든 니블에 마지막 키 후보가 하나 이상 남는 k0만 결과에 넣습니다.', sol: [
      '2',
      '코드는 K<sub>0</sub>의 3번 니블 후보 16개마다, 그 후보가 맞다고 가정하고 평문을 짝짓습니다. 그런 다음 마지막 키 후보를 지워 봅니다.',
      'K<sub>0</sub> 후보가 틀리면 시작 차분이 맞지 않아 0이어야 할 비트가 1로 나오고, 마지막 키 후보가 모두 지워집니다. 남는 키가 하나도 없는 니블이 생기면 그 K<sub>0</sub> 후보를 버립니다.',
      '평문 16개에서는 0과 2가 남습니다. 0은 데이터가 적어 우연히 살아남은 틀린 후보입니다.',
      '평문이 32개가 되면 0도 지워지고 2만 남습니다. 48개에서도 2입니다.',
    ] },
  });

  mountDrill($('#drill'), 'l6', {
    '마스크 한 라운드': () => { const m = 1 + rand(15), i = rand(4), d = m << (12 - 4 * i), s = maskOut(DDT6, m); return { q: `마스크 <b class="mono">${hex(d, 4)}</b>는 한 라운드 뒤 무엇이 되나요? 이 니블의 S-box 출력 마스크는 ${hex(s)}(${bin(s)})입니다.`, type: 'hex', answer: spread6(d), sol: `출력 마스크 ${bin(s)}의 j번째 비트는 j번 니블의 ${i + 1}번째 비트로 갑니다. 답은 ${hex(spread6(d), 4)}입니다.` }; },
    '후보 지우기': () => { const a = rand(16), b = rand(16), k = rand(16), d = INV6[a ^ k] ^ INV6[b ^ k]; return { q: `P로 되돌린 암호문 니블이 <b class="mono">${hex(a)}</b>, <b class="mono">${hex(b)}</b>입니다. 후보 <b class="mono">${hex(k)}</b>로 되돌린 S-box 입력 차분은? <span class="mono">S⁻¹(${hex(a ^ k)}) = ${hex(INV6[a ^ k])}, S⁻¹(${hex(b ^ k)}) = ${hex(INV6[b ^ k])}</span>`, type: 'hex', answer: d, sol: `${hex(INV6[a ^ k])} ⊕ ${hex(INV6[b ^ k])} = ${hex(d)} = ${bin(d)}. 두 번째 비트가 ${d & 4 ? '1이므로 이 후보를 지웁니다.' : '0이므로 이 후보는 남습니다.'}` }; },
  });
})();
