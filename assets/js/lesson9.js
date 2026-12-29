(() => {
  const { hex, rand, nib, SBOX, INV, miniMix, miniKeys, miniEncrypt, impossibleOut, entersCore, randomPermutation, aesTables } = Ciphers;
  const four = (v) => [0, 1, 2, 3].map((i) => nib(v, i));
  const xor = (a, b) => a.map((v, i) => v ^ b[i]);
  // 2x2 상태. 화면은 행 순서이므로 c0, c2, c1, c3으로 놓는다
  const mini = (d, cls = () => '') => el('div', { class: 'state mini' }, [0, 2, 1, 3].map((i) => el('i', { class: cls(i) || (d[i] ? 'on' : ''), 'aria-label': `c${i} 차분 ${hex(d[i])}` }, hex(d[i]))));

  /* Feistel 5라운드 */
  {
    const box = lab('lab-feistel', 'F가 일대일일 때와 아닐 때 비교하기');
    const { S } = aesTables();
    const FS = [(r, k) => S[r ^ k], (r, k) => S[r ^ k] & 0x3F]; // 뒤의 것은 두 비트를 버려 일대일이 아니다
    let mode = 0, keys, found = null;
    const alpha = bitField('α', 8, 0x4B, () => { found = null; draw(); }), res = el('div'), msg = el('div', { class: 'result', 'aria-live': 'polite' });
    const run = (l, r) => { const out = [[l, r]]; for (const k of keys) { [l, r] = [r, l ^ FS[mode](r, k)]; out.push([l, r]); } return out; };
    const fresh = () => { keys = Array.from({ length: 5 }, () => rand(256)); found = null; };
    function draw() {
      const a = alpha.get();
      const [l, r] = found?.example || [rand(256), rand(256)], x = run(l, r), y = run(l ^ a, r), d = x.map((s, i) => xor(s, y[i]));
      res.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['라운드', 'F의 입력 차분', 'F의 출력 차분', '라운드 뒤 (L, R) 차분'].map((t) => el('th', {}, t))),
        keys.map((_, i) => { const din = d[i][1], dout = d[i][0] ^ d[i + 1][1], o = i === 4 ? [d[5][1], d[5][0]] : d[i + 1]; return el('tr', {}, [String(i + 1), hex(din, 2), hex(dout, 2), `(${hex(o[0], 2)}, ${hex(o[1], 2)})`].map((t, c) => el('td', { class: `m${i === 2 && (c === 1 || c === 2) ? ' hotc' : ''}` }, t))); }))));
      msg.innerHTML = found ? `차분 (${hex(a, 2)}, 00)인 평문 쌍 32,768개를 모두 넣었습니다. 암호문 차분이 다시 (${hex(a, 2)}, 00)인 쌍은 <b>${found.count}개</b>입니다.${found.count ? ' 위 표는 그중 하나입니다. 3라운드에서 입력 차분이 0이 아닌데 출력 차분이 0입니다.' : ''}`
        : '무작위 쌍 하나의 차분입니다. 모든 쌍을 넣어 (α, 0)이 다시 나오는지 확인해 보세요.';
    }
    box.append(chips(['F가 일대일', 'F가 일대일이 아님'], 0, (m) => { mode = m; found = null; draw(); }).node, alpha.node, res, msg, el('div', { class: 'row' }, button('모든 쌍 넣어 보기', () => {
      const a = alpha.get(); if (!a) { msg.textContent = 'α는 0이 아니어야 합니다.'; return; }
      let count = 0, example = null;
      for (let l = 0; l < 256; l++) if (l < (l ^ a)) for (let r = 0; r < 256; r++) { const x = run(l, r)[5], y = run(l ^ a, r)[5]; if ((x[1] ^ y[1]) === a && x[0] === y[0]) { count++; example ||= [l, r]; } }
      found = { count, example }; draw();
    }), button('새 키', () => { fresh(); draw(); }, true)), el('p', { class: 'hint' }, 'L과 R이 8비트인 연습용 암호입니다. DES의 F가 아닙니다.'));
    fresh(); draw();
  }

  /* 필요한 쌍의 수 */
  {
    const box = lab('lab-count', '쌍의 수와 남는 틀린 키');
    let g = 8, a = 3, T = 64;
    const res = el('div', { 'aria-live': 'polite' });
    const slideT = el('div');
    const left = (t) => g * Math.log(2) + Math.log1p(-(2 ** -a)) * t; // 자연로그
    const need = () => Math.floor(g * Math.log(2) / -Math.log1p(-(2 ** -a))) + 1;
    function draw() {
      const e = left(T) / Math.log(2);
      res.replaceChildren(stats([['1보다 작아지는 쌍의 수', v2(need()), 'keyc'], [`T = ${T < 1e6 ? T.toLocaleString() : `2^${Math.log2(T).toFixed(1)}`}일 때 남는 키`, e > -7 && e < 14 ? (2 ** e).toFixed(e < 4 ? 2 : 0) : log2(2 ** e), 'hotc'], ['ln N / p로 어림한 값', v2(g * Math.log(2) * 2 ** a)]]));
    }
    const v2 = (v) => (v < 1e6 ? Math.round(v).toLocaleString() : log2(v));
    const remake = () => { T = Math.min(T, 2 * need()); const m = 2 * need(), u = Math.max(1, Math.floor(m / 200)); slideT.replaceChildren(slider('쌍의 수 T', 0, Math.ceil(m / u), Math.round(T / u), (v) => { T = v * u; draw(); }, (v) => (v * u < 1e6 ? (v * u).toLocaleString() : log2(v * u)))); draw(); };
    box.append(slider('후보 키의 수 N<sub>S</sub>', 4, 40, g, (v) => { g = v; T = need(); remake(); }, (v) => `2<sup>${v}</sup>`), slider('지워질 확률 p', 1, 32, a, (v) => { a = v; T = need(); remake(); }, (v) => `2<sup>−${v}</sup>`), slideT, res, el('p', { class: 'hint', html: '처음 값은 Mini-AES 5라운드 공격입니다. 후보 키 2<sup>32</sup>개, p = 2<sup>−32</sup>로 바꾸면 도전 문제의 상황이 됩니다.' }));
    remake();
  }

  /* 가운데서 어긋나기 */
  {
    const box = lab('lab-miss', '앞에서 두 라운드, 뒤에서 두 라운드');
    let pos = 0, diag = 0;
    const res = el('div'), msg = el('div', { class: 'result', 'aria-live': 'polite' });
    const forward = (p, k) => { const s = [p]; let x = xor(p, k[0]); for (let r = 1; r <= 2; r++) { x = miniMix([SBOX[x[0]], SBOX[x[3]], SBOX[x[2]], SBOX[x[1]]]); s.push(x); x = xor(x, k[r]); } return s; };
    // MixColumn 행렬은 두 번 곱하면 원래대로 돌아온다
    const backward = (c, k) => { let x = xor(c, k[4]), y = [INV[x[0]], INV[x[3]], INV[x[2]], INV[x[1]]]; const s = [c, y]; x = miniMix(xor(y, k[3])); y = [INV[x[0]], INV[x[3]], INV[x[2]], INV[x[1]]]; s.push(y); return s; };
    function draw() {
      const k = miniKeys(4), p = four(rand(65536)), q = p.slice(), c = four(rand(65536)), e = c.slice(), cells = diag ? [1, 2] : [0, 3], zero = diag ? [0, 3] : [1, 2];
      q[pos] ^= 1 + rand(15); cells.forEach((i) => { e[i] ^= 1 + rand(15); });
      const f = forward(p, k).map((s, i, all) => xor(s, forward(q, k)[i])), b = backward(c, k).map((s, i) => xor(s, backward(e, k)[i]));
      const cell = (n, d, cls) => el('div', {}, el('b', {}, n), mini(d, cls));
      res.replaceChildren(el('div', { class: 'cols' },
        el('div', {}, el('p', {}, '앞에서 따라간 차분'), el('div', { class: 'steps' }, cell('평문', f[0]), cell('1라운드 뒤', f[1]), cell('2라운드 뒤', f[2]))),
        el('div', {}, el('p', {}, '뒤에서 되돌린 차분'), el('div', { class: 'steps' }, cell('2라운드 뒤', b[2], (i) => (zero.includes(i) ? 'badb' : '')), cell('3라운드 뒤', b[1]), cell('암호문', b[0])))));
      msg.innerHTML = `앞에서 오면 2라운드 뒤 네 니블의 차분이 <b>모두 0이 아닙니다</b>. 뒤에서 오면 c${zero.join(', c')}의 차분이 <b>0이어야 합니다</b>. 두 조건이 맞을 수 없으므로 이 평문 차분에서 이 암호문 차분은 나오지 않습니다.`;
    }
    box.append(chips(['평문 c0만 다름', 'c1', 'c2', 'c3'], 0, (i) => { pos = i; draw(); }, 'hot').node, chips(['암호문은 대각선만 다름', '반대각선만 다름'], 0, (i) => { diag = i; draw(); }).node, res, msg, el('div', { class: 'row' }, button('새 키와 새 값', draw)), el('p', { class: 'hint' }, '왼쪽과 오른쪽은 서로 다른 두 쌍입니다. 값을 바꿔도 0이 아닌 자리와 0인 자리는 그대로입니다.'));
    draw();
  }

  /* 전수 검사 */
  {
    const box = lab('lab-exhaust', '모든 평문 쌍 넣어 보기');
    const res = el('div', { 'aria-live': 'polite' });
    const count = (f) => {
      const t = Uint16Array.from({ length: 65536 }, (_, x) => f(x)); let hit = 0;
      for (let s = 0; s < 16; s += 4) for (let x = 0; x < 65536; x++) for (let d = 1; d < 16; d++) { const y = x ^ (d << s); if (x < y) { const c = t[x] ^ t[y]; if (!(c & 0x0FF0) || !(c & 0xF00F)) hit++; } }
      return hit;
    };
    const run = () => {
      const k = miniKeys(4), a = count((x) => miniEncrypt(four(x), k).reduce((o, v) => (o << 4) | v, 0)), b = count(randomPermutation().enc);
      res.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['상자 안', '1,966,080쌍 중 나온 횟수', '예상'].map((t) => el('th', {}, t))), [['4라운드 Mini-AES', a, '0'], ['무작위 치환', b, '약 15,360']].map(([n, v, e]) => el('tr', {}, el('td', {}, n), el('td', { class: 'm' }, v.toLocaleString()), el('td', { class: 'm' }, e))))));
    };
    box.append(el('p', { class: 'hint' }, '니블 하나만 다른 쌍을 모두 암호화해, 차분이 대각선이나 반대각선에만 있는 암호문 쌍을 셉니다.'), el('div', { class: 'row' }, button('새 키로 모두 세기', run)), res);
  }

  /* 5라운드 공격 */
  {
    const box = lab('lab-attack', '틀린 키 지우기: K₀의 c0, c3');
    let k, pairs, used, alive, last;
    const grid = el('div', { class: 'scroll' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const fresh = () => {
      k = miniKeys(5); pairs = []; used = 0; last = null; alive = Array.from({ length: 256 }, () => true);
      for (let i = 0; i < 8192; i++) { const p = four(rand(65536)), q = [p[0] ^ (1 + rand(15)), p[1], p[2], p[3] ^ (1 + rand(15))]; if (impossibleOut(miniEncrypt(p, k), miniEncrypt(q, k))) pairs.push([p, q]); }
    };
    function use(n) {
      const before = alive.slice();
      for (; n > 0 && used < pairs.length; n--, used++) { const [p, q] = pairs[used]; alive = alive.map((a, c) => a && !entersCore(p, q, c >> 4, c & 15)); }
      last = before.map((a, c) => a && !alive[c]); draw();
    }
    function draw() {
      const n = alive.filter(Boolean).length, truth = (k[0][0] << 4) | k[0][3];
      grid.replaceChildren(el('table', { class: 'grid tight', 'aria-label': `남은 후보 ${n}개` }, el('tr', {}, el('th', {}, ''), Array.from({ length: 16 }, (_, c) => el('th', {}, hex(c)))), Array.from({ length: 16 }, (_, r) => el('tr', {}, el('th', {}, hex(r)), Array.from({ length: 16 }, (_, c) => { const i = r * 16 + c; return el('td', { class: alive[i] ? (n === 1 ? 'alive ans' : 'alive') : last?.[i] ? 'gone' : '' }, alive[i] ? 'O' : ''); })))));
      res.innerHTML = `평문 쌍 8,192개 중 ${pairs.length}개가 걸러졌고, 그중 <b>${used}개</b>를 썼습니다.<br>남은 후보 <b class="keyc">${n}개</b> · 예상 256 × (7/8)<sup>${used}</sup> ≈ ${(256 * 0.875 ** used).toFixed(used > 30 ? 2 : 0)}${n === 1 ? `<br>남은 키 <b class="mono okc">(${hex(truth >> 4)}, ${hex(truth & 15)})</b>는 실제 키와 같습니다.` : used === pairs.length ? '<br>쌍을 모두 썼습니다. 틀린 키가 운 좋게 살아남았습니다.' : ''}`;
    }
    box.append(el('p', { class: 'hint' }, '행은 c0, 열은 c3의 후보입니다. 주황색은 방금 지운 후보입니다.'), el('div', { class: 'row' }, button('쌍 1개 쓰기', () => use(1)), button('쌍 8개 쓰기', () => use(8)), button('모두 쓰기', () => use(1e9), true), button('새 키', () => { fresh(); draw(); }, true)), res, grid);
    fresh(); draw();
  }

  mountQuizzes({
    'l9-filter': { q: '암호문 차분이 대각선에만 있거나 반대각선에만 있을 확률은 대략 얼마인가요? 암호문 차분이 무작위라고 보고 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -7, near: [[-8, '한쪽 경우의 확률입니다. 두 경우를 더하세요.'], [-16, '두 경우는 곱하지 않고 더합니다.'], [-4, '니블 두 개가 0이어야 합니다.']], hint: '한쪽 경우는 니블 두 개, 8비트가 0이어야 합니다.', sol: [
      '2⁻⁷',
      '암호문 차분은 니블 c0, c1, c2, c3으로 되어 있습니다. 대각선(c0, c3)에만 있다는 말은 c1과 c2의 차분이 0이라는 뜻입니다.',
      '4비트 니블 하나가 우연히 0일 확률은 1/16 = 2⁻⁴입니다. 두 개가 모두 0일 확률은 2⁻⁴ × 2⁻⁴ = 2⁻⁸입니다.',
      '반대각선(c1, c2)에만 있을 때는 c0과 c3이 0이어야 하고, 확률은 똑같이 2⁻⁸입니다.',
      '둘 중 어느 쪽이든 되므로 더합니다. 2⁻⁸ + 2⁻⁸ = 2 × 2⁻⁸ = 2⁻⁷입니다. “그리고”는 곱하고 “또는”은 더한다고 기억하면 됩니다.',
      '평문 쌍이 2¹³개면 2¹³ × 2⁻⁷ = 2⁶ = 64쌍이 남습니다.',
    ] },
    'l9-data': { q: '평문 쌍을 2¹⁴개로 늘리면 걸러지고 남는 쌍은 평균 몇 개인가요?', type: 'num', answer: 128, near: [[64, '2¹³쌍일 때의 값입니다.']], hint: '확률은 2⁻⁷입니다.', sol: [
      '128',
      '쌍 하나가 걸러지고 남을 확률은 앞 문제에서 구한 2⁻⁷ = 1/128입니다.',
      '평균 개수는 (쌍의 수) × (확률)입니다. 2¹⁴ × 2⁻⁷에서 지수를 더하면 2⁷ = 128개입니다.',
      '2¹³쌍일 때 64개였으니, 쌍을 두 배로 늘리면 남는 쌍도 두 배가 됩니다.',
    ] },
    'l9-1': { q: '후보 키가 256개이고 p = 1/8일 때, 남는 틀린 키의 기댓값이 1보다 작으려면 걸러진 쌍이 적어도 몇 개 필요한가요?', type: 'num', answer: 42, near: [[41, '256 × (7/8)⁴¹ ≈ 1.07입니다. 아직 1보다 큽니다.'], [45, 'ln 256 / p로 어림한 값입니다. (7/8)<sup>T</sup>로 정확히 계산해 보세요.'], [44, 'ln 256 / p로 어림한 값입니다. (7/8)<sup>T</sup>로 정확히 계산해 보세요.']], hint: '256 × (7/8)<sup>T</sup> &lt; 1을 푸세요. ln 256 ≈ 5.55, ln(8/7) ≈ 0.134입니다.', sol: [
      '42',
      '틀린 키 하나는 쌍 하나에서 1/8의 확률로 지워지고 7/8의 확률로 살아남습니다.',
      '쌍 T개를 모두 견뎌야 하므로 살아남을 확률은 (7/8)ᵀ입니다. 후보가 256개면 남는 틀린 키는 약 256 × (7/8)ᵀ개입니다.',
      '이 값이 1보다 작아지는 T를 찾습니다. 256 × (7/8)ᵀ &lt; 1을 바꾸면 (8/7)ᵀ &gt; 256입니다. 8/7을 몇 번 곱해야 256을 넘는지 묻는 식입니다.',
      '“몇 번 곱해야 하는가”는 로그로 구합니다. T &gt; ln 256 ÷ ln(8/7) ≈ 5.545 ÷ 0.1335 ≈ 41.5입니다.',
      '쌍의 수는 정수이므로 42입니다. 검산하면 T = 41일 때 약 1.07개, T = 42일 때 약 0.94개입니다.',
    ] },
    'l9-2': { q: '불가능 차분 공격에서 올바른 키가 절대 지워지지 않는 이유는 무엇인가요?', choices: [['올바른 키로 계산한 값은 실제 내부 상태이고, 실제로는 확률 0인 차분이 나올 수 없기 때문', true], ['올바른 키는 기대한 차분을 가장 자주 만들기 때문', false, '차분 공격의 설명입니다. 여기서는 나오면 안 되는 차분을 봅니다.'], ['걸러진 쌍의 수가 충분히 많기 때문', false, '쌍의 수는 틀린 키가 얼마나 남는지만 정합니다.'], ['틀린 키가 지워질 확률이 1이기 때문', false, 'Mini-AES에서 그 확률은 쌍마다 약 1/8입니다.']], sol: [
      '올바른 키로 계산한 값은 실제 내부 상태이고, 실제로는 확률 0인 차분이 나올 수 없기 때문',
      '이 공격은 “이 키로 계산했더니 불가능한 차분이 나왔다”면 그 키를 지웁니다.',
      '올바른 키로 계산하면 암호가 실제로 거쳐 간 값이 나옵니다. 실제로 일어난 일은 불가능한 일일 수 없습니다. 그래서 올바른 키에서는 그 차분이 한 번도 나오지 않습니다.',
      '틀린 키로 계산한 값은 실제로 없었던 값입니다. 무작위처럼 보이므로 불가능한 차분과 우연히 겹칠 수 있습니다. 그때 지워집니다.',
      '쌍의 수는 틀린 키가 얼마나 빨리 지워지는지만 정합니다. 올바른 키가 남는 것은 쌍의 수와 상관없습니다.',
    ] },
    'l9-3': { q: 'Feistel의 5라운드 불가능 차분을 DES에 그대로 쓸 수 있나요?', choices: [['쓸 수 없다. DES의 F는 서로 다른 입력이 같은 출력을 낼 수 있기 때문', true], ['쓸 수 있다. DES도 Feistel 구조이기 때문', false, '구조만으로는 부족합니다. 모순이 생기는 3라운드의 F를 보세요.'], ['쓸 수 없다. DES는 16라운드이기 때문', false, '5라운드로 줄인 DES를 생각해도 이 논리는 성립하지 않습니다.'], ['쓸 수 있다. S-box가 비선형이기 때문', false, '비선형인 것과 일대일인 것은 다릅니다.']], sol: [
      '쓸 수 없다. DES의 F는 서로 다른 입력이 같은 출력을 낼 수 있기 때문',
      '5라운드 불가능 차분의 모순은 3라운드에서 생깁니다. 앞에서 따라가면 F의 입력 차분이 0이 아니고, 뒤에서 따라가면 F의 출력 차분이 0이어야 합니다.',
      'F가 일대일이면 서로 다른 입력은 서로 다른 출력을 냅니다. 입력 차분이 0이 아닌데 출력 차분이 0일 수 없으므로 모순입니다. 앞의 두 라운드에서 차분이 0이 아니라고 말할 때도 이 성질을 썼습니다.',
      'DES의 S-box는 6비트를 받아 4비트를 냅니다. 입력은 64가지인데 출력은 16가지뿐이라 서로 다른 입력이 같은 출력을 낼 수밖에 없습니다. F 전체에서도 서로 다른 입력이 같은 출력을 내는 경우가 있습니다.',
      '그래서 입력 차분이 0이 아니어도 출력 차분이 0이 될 수 있습니다. 모순이 사라지므로 이 차분은 불가능하다고 말할 수 없습니다.',
    ] },
    'l9-4': { q: 'AES 5라운드 공격에서 후보 키가 2³²개이고 p = 2⁻³²라고 합시다. 필요한 쌍의 수를 2<sup>x</sup>로 어림할 때 x는 얼마인가요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 36.47, tol: 0.13, near: [[32, '틀린 키 하나를 지우는 데 드는 쌍의 수입니다. ln N<sub>S</sub>를 곱하세요.'], [37, 'log₂가 아니라 자연로그 ln을 써야 합니다.'], [64, '곱하는 것은 2³²가 아니라 ln 2³² ≈ 22.2입니다.']], hint: 'T ≈ ln N<sub>S</sub> / p이고 ln 2³² ≈ 22.2입니다.', sol: [
      '약 36.5',
      '본문의 어림식은 T ≈ ln N<sub>S</sub> ÷ p입니다. N<sub>S</sub>는 후보 키의 수, p는 틀린 키가 쌍 하나에서 지워질 확률입니다.',
      'ln 2³²를 구합니다. 로그에서 지수는 앞으로 나오므로 32 × ln 2 ≈ 32 × 0.693 ≈ 22.2입니다.',
      'p = 2⁻³²로 나누는 것은 2³²를 곱하는 것과 같습니다. T ≈ 22.2 × 2³²입니다.',
      '22.2를 2의 거듭제곱으로 바꿉니다. 2⁴ = 16과 2⁵ = 32 사이이고, log₂ 22.2 ≈ 4.5입니다.',
      '지수를 더하면 2⁴·⁵ × 2³² = 2³⁶·⁵입니다. x는 약 36.5입니다.',
    ] },
    'l9-code': { q: '완성한 코드의 [2]에서 평문 쌍 2¹³개 중 걸러진 쌍은 몇 개인가요?', type: 'num', answer: 63, near: [[64, '예상값입니다. 실제로 실행한 결과를 적으세요.']], hint: 'c1, c2가 모두 0이거나 c0, c3이 모두 0인 암호문 차분만 남깁니다.', sol: [
      '63',
      '평문 쌍 2¹³ = 8,192개를 암호화하고 암호문 차분을 봅니다.',
      'c1과 c2가 모두 0이거나, c0과 c3이 모두 0인 쌍만 남깁니다.',
      '이론으로는 8192 ÷ 128 = 64쌍을 예상합니다. 실제로 실행하면 63쌍이 남습니다. 무작위로 뽑은 결과라 예상과 조금 다를 수 있습니다.',
      '이 63쌍으로 키 후보 256개를 지우면 정답 (2, 7)만 남습니다.',
    ] },
  });

  mountDrill($('#drill'), 'l9', {
    '차분 거르기': () => { const kind = rand(3), z = kind ? (kind === 1 ? [1, 2] : [0, 3]) : [rand(4)], d = [0, 1, 2, 3].map((i) => (z.includes(i) ? 0 : 1 + rand(15))); return { q: `암호문 차분 (c0, c1, c2, c3)이 <b class="mono">(${d.map((v) => hex(v)).join(', ')})</b>입니다. 공격에 쓸 쌍이면 1, 버릴 쌍이면 0을 적으세요.`, type: 'num', answer: kind ? 1 : 0, sol: kind ? `차분이 ${kind === 1 ? '대각선(c0, c3)' : '반대각선(c1, c2)'}에만 있으므로 남깁니다.` : '차분이 대각선이나 반대각선에만 있지 않으므로 버립니다.' }; },
    '남는 키': () => { const a = 1 + rand(3), t = 1 + rand(3), g = a * t + 1 + rand(3), v = (2 ** a - 1) ** t * 2 ** (g - a * t); return { q: `후보가 <b>${2 ** g}개</b>이고 쌍마다 확률 <b>1/${2 ** a}</b>로 지워집니다. 쌍 <b>${t}개</b>를 쓰면 평균 몇 개가 남나요?`, type: 'num', answer: v, sol: `쌍 하나마다 ${2 ** a - 1}/${2 ** a}의 확률로 살아남습니다. 쌍이 ${t}개면 ${2 ** g} × (${2 ** a - 1}/${2 ** a})<sup>${t}</sup> = ${v}개입니다.` }; },
  });
})();
