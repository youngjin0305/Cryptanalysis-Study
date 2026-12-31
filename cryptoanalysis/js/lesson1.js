(() => {
  const { hex, SBOX, DDT, perm, rand } = Ciphers;

  $('[data-sbox]').append(el('table', { class: 'grid' },
    el('tr', {}, el('th', {}, 'z'), SBOX.map((_, i) => el('th', {}, hex(i)))),
    el('tr', {}, el('th', {}, 'S(z)'), SBOX.map((v) => el('td', {}, hex(v))))));

  /* 키가 지워지는 것 보기 */
  {
    const box = lab('lab-cancel', '키를 바꿔도 차분은 그대로인지 확인하기');
    const view = el('div', { class: 'result' });
    const line = (name, v, cls) => el('div', { class: 'bitfield' }, el('span', { class: 'bf-label', html: name }), bitView(v, 16, cls), el('output', { class: 'mono' }, hex(v, 4)));
    const draw = () => {
      const a = x.get() ^ k.get(), b = xs.get() ^ k.get();
      view.replaceChildren(line('x ⊕ K', a), line('x* ⊕ K', b), line('두 값의 차분', a ^ b, 'diff'), line('x ⊕ x*', x.get() ^ xs.get(), 'diff'));
    };
    const x = bitField('x', 16, 0x3A51, () => draw()), xs = bitField('x*', 16, 0x3151, () => draw()), k = bitField('K', 16, 0x94D6, () => draw());
    box.append(x.node, xs.node, k.node, el('div', { class: 'row' },
      el('button', { type: 'button', onclick: () => { k.set(rand(65536)); draw(); } }, '키 무작위로 바꾸기'),
      el('span', { class: 'hint' }, '비트를 눌러서 직접 바꿀 수도 있습니다.')), view);
    draw();
  }

  /* DDT 한 행을 직접 세기 */
  {
    const box = lab('lab-count', 'DDT의 한 행 세어 보기');
    let a = 0xB, n = 0, timer = 0;
    const work = el('div', { class: 'result', 'aria-live': 'polite' }), chart = el('div');
    const step = el('button', { type: 'button', onclick: () => { stop(); next(); } }, '다음 x');
    const all = el('button', { type: 'button', class: 'ghost', onclick: () => { stop(); if (n === 16) n = 0; timer = setInterval(next, 160); } }, '끝까지 세기');
    const stop = () => { clearInterval(timer); timer = 0; };
    function next() { if (n === 16) { if (timer) return stop(); n = 0; } n++; if (n === 16) stop(); draw(); }
    function draw() {
      const c = new Array(16).fill(0);
      for (let x = 0; x < n; x++) c[SBOX[x] ^ SBOX[x ^ a]]++;
      const x = n - 1, d = n ? SBOX[x] ^ SBOX[x ^ a] : -1;
      work.innerHTML = n ? `x = ${hex(x)}, x ⊕ ${hex(a)} = ${hex(x ^ a)}<br><span class="mono">S(${hex(x)}) ⊕ S(${hex(x ^ a)}) = ${hex(SBOX[x])} ⊕ ${hex(SBOX[x ^ a])} = <b class="hotc">${hex(d)}</b></span>` : `x = 0부터 F까지 S(x) ⊕ S(x ⊕ ${hex(a)})를 셉니다.<br>&nbsp;`;
      chart.replaceChildren(bars(c.map((v, i) => [hex(i), v, i === d]), 16, (v) => `${v}번`));
      step.textContent = n === 16 ? '처음부터' : '다음 x';
    }
    box.append(el('div', { class: 'row' }, hexSelect('입력 차분', 16, a, (v) => { stop(); a = v; n = 0; draw(); }).node, step, all), work, chart);
    draw();
  }

  /* DDT 전체 */
  {
    const box = lab('lab-ddt', '예제 S-box의 DDT');
    let sel = [0xB, 2];
    const table = el('table', { class: 'grid' }), info = el('div', { class: 'result', 'aria-live': 'polite' });
    const ia = hexSelect('입력 차분', 16, 0xB, (v) => { sel[0] = v; draw(); }), ib = hexSelect('출력 차분', 16, 2, (v) => { sel[1] = v; draw(); });
    table.addEventListener('click', (e) => { const t = e.target.closest('td'); if (!t) return; sel = [Number(t.dataset.a), Number(t.dataset.b)]; ia.set(sel[0]); ib.set(sel[1]); draw(); });
    function draw() {
      const [a, b] = sel, c = DDT[a][b];
      table.replaceChildren(el('tr', {}, el('th', {}, ''), DDT.map((_, j) => el('th', { class: j === b ? 'colsel' : '' }, hex(j)))),
        ...DDT.map((r, i) => el('tr', {}, el('th', { class: i === a ? 'rowsel' : '' }, hex(i)), r.map((v, j) =>
          el('td', { class: `can${v ? '' : ' zero'}${i === a && j === b ? ' sel' : ''}`, 'data-a': i, 'data-b': j, style: v ? `background:color-mix(in srgb, var(--hot-fill) ${Math.min(85, 8 + v * 9)}%, var(--panel))` : null }, String(v))))));
      const xs = SBOX.map((_, x) => x).filter((x) => (SBOX[x] ^ SBOX[x ^ a]) === b);
      info.innerHTML = `<b class="mono">${hex(a)} → ${hex(b)}</b>: ${c}번, 확률 ${c}/16 = ${c / 16}<br>${c ? `이 차분을 만드는 x: <span class="mono">${xs.map((x) => hex(x)).join(', ')}</span>` : '이 조합은 나오지 않습니다.'}`;
    }
    box.append(el('p', { class: 'hint' }, '행은 입력 차분, 열은 출력 차분입니다. 칸을 누르면 그 차분을 만드는 x를 볼 수 있습니다. 빈칸은 0입니다.'), el('div', { class: 'row' }, ia.node, ib.node), el('div', { class: 'scroll' }, table), info);
    draw();
  }

  /* 경로 만들기 */
  {
    const box = lab('lab-trail', '차분 경로 만들기');
    let { input, picks } = Trail.lecture(), sel = [0, 1];
    const wrap = el('div', { class: 'trail-wrap' }), panel = el('div'), sum = el('div', { class: 'stats', 'aria-live': 'polite' });
    const inputs = (t) => [...t.rounds.map((r) => r.in), t.end];
    function draw(focus) {
      let t = Trail.run(input, picks);
      if (!Ciphers.nib(inputs(t)[sel[0]], sel[1])) { // 고른 S-box가 비활성이 되면 활성인 곳으로 옮긴다
        sel = [0, 1];
        outer: for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if (Ciphers.nib(t.rounds[r].in, i)) { sel = [r, i]; break outer; }
      }
      t = Trail.draw(input, picks, { selected: sel, onBit: (b) => { input ^= 1 << (15 - b); draw(`[data-bit="${b}"]`); }, onBox: (r, i) => { sel = [r, i]; draw(`[data-box="${r}${i}"]`); } });
      wrap.replaceChildren(t.node);
      if (focus) $(focus, wrap)?.focus({ preventScroll: true });
      const [r, i] = sel, a = Ciphers.nib(t.rounds[r].in, i);
      panel.replaceChildren(...(a ? [
        el('p', { html: `<b>${r + 1}라운드 ${i + 1}번 S-box</b>, 입력 차분 <b class="mono">${hex(a)}</b>. 출력 차분을 고르세요.` }),
        el('div', { class: 'chips hot' }, DDT[a].map((c, b) => [c, b]).filter(([c]) => c).sort((p, q) => q[0] - p[0]).map(([c, b]) =>
          el('button', { type: 'button', class: 'mono', 'aria-pressed': picks[r][i] === b, onclick: () => { picks[r][i] = b; draw(); panel.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } }, hex(b), el('small', {}, `${c}/16`)))),
      ] : [el('p', {}, '위쪽 입력 비트를 눌러 차분을 넣어 주세요.')]));
      const stat = (name, v) => el('div', {}, el('span', {}, name), el('b', { class: 'big' }, v));
      sum.replaceChildren(stat('시작 → 끝 차분', `${hex(input, 4)} → ${hex(t.end, 4)}`), stat('3라운드까지 활성 S-box', `${t.active}개`),
        stat('경로 확률', input ? (t.p >= 0.0001 ? t.p.toFixed(5) : t.p.toExponential(2)) : '1'), stat('27/1024와 비교', `${+(t.p / (27 / 1024)).toFixed(3)}배`));
    }
    box.append(el('p', { class: 'hint' }, '맨 위 비트로 시작 차분을 바꾸고, 주황색 S-box를 눌러 출력 차분을 고릅니다. 맨 아래 줄은 4라운드 S-box에 들어가는 차분입니다.'), wrap, panel, sum,
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'ghost', onclick: () => { ({ input, picks } = Trail.lecture()); sel = [0, 1]; draw(); } }, '본문의 경로로 되돌리기')));
    draw();
  }

  /* 실험 */
  {
    const box = lab('lab-sim', '실제로 암호화해서 세어 보기');
    let n = 0, hits = 0;
    const out = el('div', { 'aria-live': 'polite' });
    const draw = () => out.replaceChildren(el('p', {}, n ? `평문 쌍 ${n.toLocaleString()}개 중 ${hits.toLocaleString()}개가 0606에 도착했습니다.` : '아직 실행하지 않았습니다.'),
      bars([['계산', 27 / 1024], ['실험', n ? hits / n : 0, true], ['무작위', 1 / 65536]], 0.04, (v) => v.toFixed(5)));
    const add = (m) => {
      for (let i = 0; i < m; i++) {
        const k = [0, 0, 0, 0].map(() => rand(65536)), x = rand(65536);
        if ((Ciphers.beforeLastSbox(x, k) ^ Ciphers.beforeLastSbox(x ^ 0x0B00, k)) === 0x0606) hits++;
      }
      n += m; draw();
    };
    box.append(el('p', { class: 'hint' }, '쌍마다 라운드 키를 새로 뽑고, 입력 차분 0B00이 0606이 되는지 셉니다.'), el('div', { class: 'row' },
      [100, 1000, 200000].map((m) => el('button', { type: 'button', onclick: () => add(m) }, `${m.toLocaleString()}쌍 추가`)),
      el('button', { type: 'button', class: 'ghost', onclick: () => { n = hits = 0; draw(); } }, '처음부터')), out);
    draw();
  }

  mountQuizzes({
    'l1-xor': { q: 'A ⊕ 7은 얼마인가요? 16진수 한 자리로 답하세요.', type: 'hex', answer: 0xD, near: [[0x11, '더하기가 아니라 XOR입니다. 올림이 없습니다.'], [2, 'AND가 아니라 XOR입니다.'], [0xF, 'OR가 아니라 XOR입니다. 둘 다 1인 자리는 0이 됩니다.']], hint: 'A = 1010, 7 = 0111입니다.', sol: [
      'D',
      '16진수 한 자리를 비트 네 개로 바꿉니다. 자리의 값은 왼쪽부터 8, 4, 2, 1입니다. A는 10 = 8 + 2이므로 1010, 7 = 4 + 2 + 1이므로 0111입니다.',
      '같은 자리끼리 비교해 다르면 1, 같으면 0을 적습니다.<span class="calc">  1010   (A)\n⊕ 0111   (7)\n= 1101</span>',
      '다시 16진수로 바꿉니다. 1101 = 8 + 4 + 1 = 13이므로 D입니다.',
    ] },
    'l1-active': { q: '차분이 확률 1로 정해지지 않는 단계는 어디인가요?', choices: [
      ['키 덧셈', false, '같은 키가 두 번 XOR되어 지워지므로 차분은 그대로입니다.'], ['비트 치환 P', false, '비트의 자리만 옮기므로 차분도 정확히 따라 옮겨집니다.'],
      ['차분이 0인 S-box', false, '두 입력이 같으면 출력도 같으므로 차분은 항상 0입니다.'], ['차분이 0이 아닌 S-box', true]], sol: [
      '차분이 0이 아닌 S-box',
      '키 덧셈에서는 두 값에 같은 키가 더해집니다. (x ⊕ K) ⊕ (x* ⊕ K) = x ⊕ x*이므로 차분은 그대로입니다.',
      '비트 치환은 자리만 옮깁니다. 서로 다른 비트가 어디로 가는지 정해져 있으므로 차분도 정확히 정해집니다.',
      '차분이 0인 S-box에는 똑같은 값 두 개가 들어갑니다. 출력도 똑같으니 차분은 항상 0입니다.',
      '차분이 0이 아닌 S-box만 다릅니다. 예를 들어 입력 차분이 똑같이 B여도, x = 0이면 S(0) ⊕ S(B) = E ⊕ C = 2이고 x = 2이면 S(2) ⊕ S(9) = D ⊕ A = 7입니다. x를 모르면 어느 쪽인지 알 수 없어서 확률로만 말할 수 있습니다.',
    ] },
    'l1-1': { q: 'x = 3이고 입력 차분이 B일 때 출력 차분은 얼마인가요?', type: 'hex', answer: 2, near: [[8, 'x* = 8까지는 맞습니다. 이제 S(3) ⊕ S(8)을 계산하세요.'], [1, 'S(3)의 값입니다. S(x*)와 XOR해야 합니다.']], hint: '먼저 x* = x ⊕ B를 구합니다.', sol: [
      '2',
      '차분이 B라는 말은 x ⊕ x* = B라는 뜻입니다. 양쪽에 x를 XOR하면 x* = x ⊕ B가 됩니다.',
      'x = 3을 넣습니다.<span class="calc">  0011   (3)\n⊕ 1011   (B)\n= 1000   (8)</span> 따라서 x* = 8입니다.',
      '두 값을 각각 S-box 표에서 찾습니다. S(3) = 1, S(8) = 3입니다.',
      '두 출력을 XOR하면 출력 차분입니다. 0001 ⊕ 0011 = 0010이므로 2입니다.',
    ] },
    'l1-2': { q: '입력 차분 F에 가장 유리한 출력 차분이 나올 확률은 얼마인가요?', type: 'num', answer: 3 / 8, near: [[4, '가장 유리한 출력 차분은 4가 맞습니다. 그 확률을 적어 주세요.'], [6, '횟수입니다. 16으로 나누세요.'], [1 / 4, '두 번째로 큰 값입니다.']], hint: 'DDT의 F행에서 가장 큰 값을 찾고 16으로 나눕니다.', sol: [
      '3/8',
      'DDT의 F행에는 입력 차분이 F일 때 각 출력 차분이 몇 번 나오는지 적혀 있습니다. 0이 아닌 칸만 옮기면 다음과 같습니다.<table><tr><th>출력 차분</th><th>1</th><th>4</th><th>9</th><th>B</th><th>E</th></tr><tr><td class="m">횟수</td><td class="m">2</td><td class="m">6</td><td class="m">4</td><td class="m">2</td><td class="m">2</td></tr></table>',
      '가장 큰 값은 6이고, 그때의 출력 차분은 4입니다. 공격자에게는 가장 자주 나오는 차분이 가장 유리합니다.',
      '6은 확률이 아니라 횟수입니다. 가능한 입력 x가 모두 16개이므로 16으로 나눕니다. 6/16 = 3/8 = 0.375입니다.',
    ] },
    'l1-3': { q: 'S-box를 지난 뒤의 차분이 0500이면, P를 지난 다음 차분은 무엇인가요?', type: 'hex', answer: 0x0404, near: [[0x0500, 'P를 지나면 비트의 자리가 바뀝니다.'], [0x0202, '2번 S-box에서 나왔으므로 다음 S-box의 2번째 비트로 갑니다.']], hint: 'i번 S-box의 j번째 비트는 j번 S-box의 i번째 비트로 갑니다. 5 = 0101입니다.', sol: [
      '0404',
      '<b>어느 S-box에서 나온 차분인지 봅니다.</b> 0500의 네 자리는 왼쪽부터 1, 2, 3, 4번 S-box의 출력 차분입니다. 5가 두 번째 자리에 있으므로 2번 S-box만 0이 아닌 차분을 냈습니다.',
      '<b>5를 비트로 풀어 봅니다.</b> 5 = 0101입니다. 왼쪽부터 세면 2번째와 4번째 비트가 1입니다. 이 두 비트만 따라가면 됩니다. 0인 비트는 어디로 가도 0입니다.',
      '<b>P의 규칙을 적용합니다.</b> i번 S-box의 j번째 출력 비트는 다음 라운드 j번 S-box의 i번째 입력 비트로 갑니다. i와 j가 서로 자리를 바꾼다고 보면 됩니다. 지금은 i = 2입니다.<table><tr><th>나온 곳</th><th>간 곳</th></tr><tr><td class="m">2번 S-box의 2번째 비트</td><td class="m">2번 S-box의 2번째 비트</td></tr><tr><td class="m">2번 S-box의 4번째 비트</td><td class="m">4번 S-box의 2번째 비트</td></tr></table>',
      '<b>도착한 비트를 적습니다.</b> 2번과 4번 S-box에 각각 2번째 비트 하나가 켜졌습니다. 나머지 비트는 모두 0입니다.<table><tr><th>S-box</th><th>1번</th><th>2번</th><th>3번</th><th>4번</th></tr><tr><td class="m">비트</td><td class="m">0000</td><td class="m">0100</td><td class="m">0000</td><td class="m">0100</td></tr><tr><td class="m">16진수</td><td class="m">0</td><td class="m">4</td><td class="m">0</td><td class="m">4</td></tr></table>',
      '네 자리를 이어 쓰면 0404입니다. 2번째 비트가 2가 아니라 4인 이유는 비트 네 개의 값이 왼쪽부터 8, 4, 2, 1이기 때문입니다.',
    ] },
    'l1-4': { q: 'DDT의 모든 값이 짝수인 이유는 무엇인가요?', choices: [
      ['x와 x ⊕ a′가 항상 같은 출력 차분을 만들기 때문에', true], ['S-box가 일대일 대응이기 때문에', false, '일대일이 아닌 DES의 S-box도 DDT 값은 모두 짝수입니다.'],
      ['S-box의 입력이 16개로 짝수이기 때문에', false, '전체 합이 짝수여도 각 칸은 홀수일 수 있습니다.'], ['이 S-box가 특별히 그렇게 설계되었기 때문에', false, '어떤 S-box로 만들어도 짝수입니다.']],
      sol: [
      'x와 x ⊕ a′가 항상 같은 출력 차분을 만들기 때문',
      'DDT의 한 칸은 S(x) ⊕ S(x ⊕ a′)가 정해진 값이 되는 x의 개수입니다.',
      'x 대신 짝인 x ⊕ a′를 넣어 봅니다. (x ⊕ a′) ⊕ a′ = x이므로 식은 S(x ⊕ a′) ⊕ S(x)가 됩니다. 순서만 바뀌었고 XOR 결과는 같습니다.',
      '예를 들어 a′ = B이면 0의 짝은 B이고 B의 짝은 0입니다. 둘 다 S(0)과 S(B)를 XOR하므로 같은 칸에 함께 세어집니다.',
      'a′가 0이 아니면 x와 짝은 서로 다른 값입니다. 그래서 입력은 항상 두 개씩 세어지고, 모든 칸이 짝수가 됩니다.',
      'a′ = 0인 행은 출력 차분이 항상 0입니다. 값이 16 하나와 0뿐이라 역시 짝수입니다.',
    ] },
    'l1-trail': { q: '시작 차분이 0B00이 아니면서 3라운드 확률이 27/1024인 경로가 있습니다. 활성 S-box 하나로 시작하는 그 경로의 시작 차분은 무엇인가요? <a href="#lab-trail">차분 경로 만들기</a>에서 찾아보세요.', type: 'hex', answer: 0x00B0, near: [[0x0B00, '본문의 경로입니다. 다른 시작 차분을 찾으세요.'], [0x0F00, '이 시작 차분의 최선은 0.01978로 조금 모자랍니다.'], [0x00F0, '이 시작 차분의 최선은 0.01978로 조금 모자랍니다.']], hint: '확률 8/16인 B → 2를 1라운드에 그대로 쓰고, B를 다른 S-box에 넣어 보세요.', sol: [
      '00B0',
      '27/1024를 확률의 곱으로 나눠 봅니다. 본문의 경로는 8/16 × (6/16)³이었습니다. 같은 확률이 되려면 8/16 한 번과 6/16 세 번을 쓰면 됩니다.',
      '8/16은 DDT에서 B → 2뿐입니다. 활성 S-box 하나로 시작하면서 B를 본문과 다른 자리에 넣어 봅니다. 3번 S-box에 넣으면 시작 차분은 00B0입니다.',
      '라운드마다 S-box를 지나고 P로 자리를 옮깁니다.<table><tr><th>라운드</th><th>시작 차분</th><th>S-box</th><th>확률</th><th>P를 지난 뒤</th></tr><tr><td class="m">1</td><td class="m">00B0</td><td class="m">B → 2</td><td class="m">8/16</td><td class="m">0020</td></tr><tr><td class="m">2</td><td class="m">0020</td><td class="m">2 → 5</td><td class="m">6/16</td><td class="m">0202</td></tr><tr><td class="m">3</td><td class="m">0202</td><td class="m">2 → 5 두 번</td><td class="m">(6/16)²</td><td class="m">0505</td></tr></table>',
      '1라운드를 자세히 보면, 2 = 0010은 3번째 비트입니다. 3번 S-box의 3번째 비트는 3번 S-box의 3번째 비트로 가므로 다시 0020이 됩니다.',
      '모두 곱합니다. 8/16 × 6/16 × (6/16)² = 1/2 × 27/512 = 27/1024입니다.',
    ] },
    'l1-code': { q: 'lesson1_spn.py를 실행하면 [3]에서 200,000쌍 중 몇 쌍이 0606에 도착했다고 나오나요?', type: 'num', answer: 5339, hint: '터미널에서 python lesson1_spn.py를 실행하고 “차분 확률(실험)” 줄을 보세요.', sol: [
      '5339',
      '[3]은 차분이 0B00인 평문 쌍 200,000개를 실제로 암호화하고, 3라운드 뒤 차분이 0606인 쌍을 셉니다. “차분 확률(실험)” 줄의 개수가 5339입니다.',
      '비율로 바꾸면 5339 ÷ 200000 ≈ 0.0267입니다.',
      '손으로 구한 경로 확률은 27/1024 ≈ 0.0264입니다. 200,000쌍이면 평균 200000 × 0.0264 ≈ 5,273쌍을 예상합니다.',
      '예상과 실제가 거의 같습니다. 라운드 확률을 그냥 곱해도 된다는 가정이 이 예제에서는 잘 맞는다는 뜻입니다.',
    ] },
  });

  // 켜진 비트가 P를 지나 어디로 가는지 니블마다 적는다
  const pSteps = (v) => [0, 1, 2, 3].map((i) => {
    const n = (v >> (12 - 4 * i)) & 15, on = [1, 2, 3, 4].filter((j) => (n >> (4 - j)) & 1).join(', ');
    return n ? `<br>${i + 1}번 니블 ${hex(n)} = ${n.toString(2).padStart(4, '0')}: ${on}번째 비트가 각각 ${on}번 니블의 ${i + 1}번째 비트로 갑니다.` : '';
  }).join('');
  mountDrill($('#drill'), 'l1', {
    '출력 차분': () => { const a = 1 + rand(15), x = rand(16), d = SBOX[x] ^ SBOX[x ^ a]; return { q: `x = <b class="mono">${hex(x)}</b>, 입력 차분 <b class="mono">${hex(a)}</b>일 때 출력 차분은?`, type: 'hex', answer: d, sol: `x* = ${hex(x)} ⊕ ${hex(a)} = ${hex(x ^ a)}입니다. S(${hex(x)}) ⊕ S(${hex(x ^ a)}) = ${hex(SBOX[x])} ⊕ ${hex(SBOX[x ^ a])} = ${hex(d)}` }; },
    '비트 치환 P': () => { let v = 0; while (!v) v = [0, 0, 0, 0].reduce((s, _, i) => s | (rand(2) ? rand(16) << (4 * i) : 0), 0); return { q: `차분 <b class="mono">${hex(v, 4)}</b>가 P를 지나면?`, type: 'hex', answer: perm(v), sol: `${pSteps(v)}<br>도착한 비트를 모으면 ${hex(perm(v), 4)}입니다.` }; },
    '최대 확률': () => { const a = 1 + rand(15), m = Math.max(...DDT[a]); return { q: `입력 차분 <b class="mono">${hex(a)}</b>에서 가장 자주 나오는 출력 차분의 확률은?`, type: 'num', answer: m / 16, sol: `DDT의 ${hex(a)}행에서 가장 큰 값은 ${m}이고, 출력 차분 ${DDT[a].map((c, b) => (c === m ? hex(b) : '')).filter(Boolean).join(', ')}에서 나옵니다. 입력이 모두 16개이므로 확률은 ${m}/16입니다.` }; },
  });
})();
