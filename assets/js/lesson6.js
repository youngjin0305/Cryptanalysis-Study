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
    'l6-mask': { q: '입력 차분 2에서 나올 수 있는 출력 1, 2, 9, A를 마스크 하나로 적으면 무엇인가요?', type: 'hex', answer: 0xB, near: [[0xA, '1과 9 때문에 마지막 비트도 1일 수 있습니다.'], [0xF, '두 번째 비트는 항상 0입니다.'], [4, '4는 항상 0인 자리입니다. 1일 수 있는 자리를 적으세요.']], hint: '네 값을 모두 OR하세요.', sol: '0001, 0010, 1001, 1010을 OR하면 1011 = B입니다.' },
    'l6-struct': { q: '구조를 3개 쓰면 평문은 48개입니다. K<sub>0</sub> 후보 하나마다 쓸 수 있는 쌍은 몇 개인가요?', type: 'num', answer: 24, near: [[48, '평문 수입니다. 쌍의 수를 구하세요.'], [8, '구조 하나일 때의 값입니다.']], hint: '구조 하나에 8쌍입니다.', sol: '구조마다 8쌍이므로 3 × 8 = 24쌍입니다. 후보 16개 모두 같은 평문 48개를 씁니다.' },
    'l6-1': { q: '시작 차분이 0200이면 2라운드 뒤의 마스크는 무엇인가요?', type: 'hex', answer: 0xBBBB, near: [[0x4044, '1라운드 뒤의 마스크입니다. 한 라운드 더 가세요.'], [0xFFFF, '3라운드 뒤의 마스크입니다.']], hint: '1라운드 뒤는 4044입니다. 입력 차분 4가 만들 수 있는 출력을 살펴보세요.', sol: '0200 → 4044 → BBBB → FFFF입니다. 0020에서 시작할 때보다 한 라운드 먼저 BBBB가 되고, 3라운드 뒤에는 예측이 사라집니다. 1라운드 뒤 차분이 4의 자리에 놓이고, 입력 차분 4는 네 비트를 모두 바꿀 수 있기 때문입니다.' },
    'l6-2': { q: '틀린 후보 15개가 쌍마다 절반씩 지워진다고 합시다. 남는 틀린 후보의 {기댓값}이 0.1보다 작으려면 쌍이 적어도 몇 개 필요한가요?'.replace('{기댓값}', '기댓값'), type: 'num', answer: 8, near: [[7, '15/128은 약 0.117입니다. 아직 0.1보다 큽니다.'], [150, '2의 거듭제곱이 150을 넘는 지수를 구하세요.']], hint: '쌍이 N개면 남는 개수는 15 × (1/2)<sup>N</sup>입니다.', sol: '15 × (1/2)<sup>N</sup> &lt; 0.1이면 2<sup>N</sup> &gt; 150입니다. 2⁷ = 128, 2⁸ = 256이므로 8개입니다.' },
    'l6-3': { q: '올바른 키가 절대 지워지지 않는 이유는 무엇인가요?', choices: [['올바른 키로 되돌린 차분은 실제 차분이고, 그 비트는 확률 1로 0이기 때문', true], ['올바른 키가 표를 가장 많이 받기 때문', false, '이 공격은 표를 세지 않습니다.'], ['틀린 키가 쌍마다 절반씩 지워지기 때문', false, '틀린 키에 대한 설명입니다.'], ['P가 선형이라 키가 XOR에서 사라지기 때문', false, '니블을 따로 추측할 수 있는 이유입니다.']], sol: '올바른 키로 되돌린 차분은 암호 안에서 실제로 생긴 차분입니다. 실제 차분은 확률 1로 두 번째 비트가 0입니다.' },
    'l6-4': { q: '0이 아닌 시작 차분 65,535개 중, 3라운드 뒤에도 항상 0인 비트가 남는 것은 몇 개인가요?', type: 'num', answer: 15, near: [[1, '0020 말고도 더 있습니다.'], [4, '니블 하나 안에서 가능한 차분을 모두 세어 보세요.'], [60, '니블이 네 개라도 위치에 따라 결과가 다릅니다.']], hint: 'spread 함수를 모든 차분에 돌려 보거나, <a href="#lab-spread">위 도구</a>에서 니블 하나만 바꿔 보세요.', sol: '0010부터 00F0까지 15개입니다. 3번 니블에만 차분이 있으면 1라운드 뒤 모든 활성 니블의 차분이 2가 되기 때문입니다.' },
    'l6-code': { q: '완성한 코드의 [3]에서 평문 48개로 찾은 K<sub>0</sub>의 3번 니블은 무엇인가요?', type: 'hex', answer: 2, near: [[0, '평문 16개일 때 함께 남았던 틀린 후보입니다.']], hint: '모든 니블에 마지막 키 후보가 하나 이상 남는 k0만 결과에 넣습니다.', sol: '2입니다. 평문 16개에서는 0과 2가 남고, 32개부터 2만 남습니다.' },
  });

  mountDrill($('#drill'), 'l6', {
    '마스크 한 라운드': () => { const m = 1 + rand(15), i = rand(4), d = m << (12 - 4 * i), s = maskOut(DDT6, m); return { q: `마스크 <b class="mono">${hex(d, 4)}</b>는 한 라운드 뒤 무엇이 되나요? 이 니블의 S-box 출력 마스크는 ${hex(s)}(${bin(s)})입니다.`, type: 'hex', answer: spread6(d), sol: `출력 마스크 ${bin(s)}의 j번째 비트는 j번 니블의 ${i + 1}번째 비트로 갑니다. 답은 ${hex(spread6(d), 4)}입니다.` }; },
    '후보 지우기': () => { const a = rand(16), b = rand(16), k = rand(16), d = INV6[a ^ k] ^ INV6[b ^ k]; return { q: `P로 되돌린 암호문 니블이 <b class="mono">${hex(a)}</b>, <b class="mono">${hex(b)}</b>입니다. 후보 <b class="mono">${hex(k)}</b>로 되돌린 S-box 입력 차분은? <span class="mono">S⁻¹(${hex(a ^ k)}) = ${hex(INV6[a ^ k])}, S⁻¹(${hex(b ^ k)}) = ${hex(INV6[b ^ k])}</span>`, type: 'hex', answer: d, sol: `${hex(INV6[a ^ k])} ⊕ ${hex(INV6[b ^ k])} = ${hex(d)} = ${bin(d)}. 두 번째 비트가 ${d & 4 ? '1이므로 이 후보를 지웁니다.' : '0이므로 이 후보는 남습니다.'}` }; },
  });
})();
