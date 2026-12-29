(() => {
  const { hex, rand, shiftRows, diagonal, antiDiagonal, aesKeys, aesEncrypt, randomBytes, poisson } = Ciphers;
  const ORDER = ['첫', '두', '세', '네'];
  const at = (i) => `(${i % 4}, ${i >> 2})`;
  const where = (list) => [...list].sort((a, b) => a % 4 - b % 4).map(at).join(', ');
  const same = (a, b, cells) => cells.every((i) => a[i] === b[i]);

  /* 대각선과 ShiftRows */
  {
    const box = lab('lab-diagonal', 'ShiftRows가 옮기는 모양');
    let kind = 0, i = 0;
    const res = el('div'), msg = el('p', { 'aria-live': 'polite' });
    function draw() {
      const set = kind ? [0, 1, 2, 3].map((r) => r + 4 * i) : diagonal(i), to = kind ? antiDiagonal(i) : [0, 1, 2, 3].map((r) => r + 4 * i);
      const before = Array.from({ length: 16 }, (_, k) => k), after = shiftRows(before);
      const grid = (s) => aesState((k) => [`${s[k] % 4},${s[k] >> 2}`, set.includes(s[k]) ? 'on' : '']);
      res.replaceChildren(el('div', { class: 'aes' }, el('div', {}, el('b', {}, 'ShiftRows 전'), grid(before)), el('div', {}, el('b', {}, 'ShiftRows 뒤'), grid(after))));
      msg.textContent = `${ORDER[i]} 번째 ${kind ? '열' : '대각선'}이 ${ORDER[i]} 번째 ${kind ? '반대각선' : '열'}으로 갔습니다. 새 자리: ${where(to)}`;
    }
    box.append(chips(['대각선 고르기', '열 고르기'], 0, (v) => { kind = v; draw(); }).node, chips(ORDER.map((o) => `${o} 번째`), 0, (v) => { i = v; draw(); }).node, res, msg, el('p', { class: 'hint' }, '칸에 적힌 숫자는 그 바이트가 처음 있던 (행, 열)입니다.'));
    draw();
  }

  /* 실제 AES의 차분을 단계마다 보기 */
  {
    const box = lab('lab-rounds', '실제 AES에서 차분 따라가기');
    let active = new Set([0]), rounds = 2, steps, tries = 1;
    const res = el('div', { class: 'steps' }), msg = el('div', { class: 'result', 'aria-live': 'polite' });
    function roll() {
      const k = aesKeys(rounds), p = randomBytes(), q = p.map((v, i) => (active.has(i) ? v ^ (1 + rand(255)) : v)), a = [], b = [];
      aesEncrypt(p, k, (n, s) => a.push([n, s])); aesEncrypt(q, k, (n, s) => b.push([n, s]));
      steps = [['평문', p.map((v, i) => v ^ q[i])], ...a.map(([n, s], i) => [n, s.map((v, j) => v ^ b[i][1][j])]).filter(([n]) => !n.includes('키') && !n.includes('SubBytes'))];
    }
    const zeros = () => [0, 1, 2, 3].filter((i) => antiDiagonal(i).every((c) => !steps[steps.length - 1][1][c]));
    function draw() {
      res.replaceChildren(...steps.map(([n, d], i) => el('div', {}, el('b', {}, i === steps.length - 1 ? `${n} (암호문)` : n), aesState((c) => [d[c] ? hex(d[c], 2) : '', d[c] ? 'on' : '', d[c] ? `차분 ${hex(d[c], 2)}` : '차분 0'], i ? null : (c) => { active.has(c) ? active.delete(c) : active.add(c); if (!active.size) active.add(c); tries = 1; roll(); draw(); }))));
      const z = zeros();
      msg.innerHTML = `암호문에서 차분이 0인 바이트 ${steps[steps.length - 1][1].filter((v) => !v).length}개. ${z.length ? `<b>${z.map((i) => `${ORDER[i]} 번째`).join(', ')} 반대각선이 모두 0입니다.</b>` : '모두 0인 반대각선은 없습니다.'}${tries > 1 ? ` ${tries}번째 쌍에서 나왔습니다.` : ''}`;
    }
    const preset = (r, cells) => { rounds = r; active = new Set(cells); tries = 1; roll(); draw(); };
    box.append(chips(['2라운드, 첫 바이트', '3라운드, 첫 번째 대각선'], 0, (v) => (v ? preset(3, diagonal(0)) : preset(2, [0]))).node, res, msg,
      el('div', { class: 'row' }, button('새 쌍과 새 키', () => { tries = 1; roll(); draw(); }), button('반대각선 하나가 0인 쌍 찾기', () => { tries = 0; do { roll(); tries++; } while (!zeros().length && tries < 5000); draw(); }, true)),
      el('p', { class: 'hint' }, '칸의 값은 두 텍스트의 차분입니다. 평문 칸을 누르면 차분을 줄 자리를 바꿀 수 있습니다. SubBytes와 키 덧셈은 활성인 자리를 바꾸지 않으므로 그리지 않았습니다.'));
    roll(); draw();
  }

  // 대각선만 다른 평문 n개의 암호문에서 두 번째 반대각선이 같은 쌍을 센다
  const collisions = (n, isAes, rounds, cells, watch) => {
    const k = aesKeys(rounds), base = randomBytes(), seen = new Set(), out = [];
    while (out.length < n) {
      const p = base.slice(); cells.forEach((c) => { p[c] = rand(256); });
      if (seen.has(p.join())) continue;
      seen.add(p.join()); out.push(isAes ? aesEncrypt(p, k) : randomBytes());
    }
    let hit = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (same(out[i], out[j], watch)) hit++;
    return hit;
  };

  /* 상자 맞히기 */
  {
    const box = lab('lab-game', '상자 안에 무엇이 있는지 맞히기');
    let rounds = 2, truth, used, right = 0, total = 0, answered;
    const log = el('div', { class: 'result', 'aria-live': 'polite' }), ask = el('div', { class: 'row' }), guess = el('div', { class: 'row' }), score = el('p', { role: 'status' });
    const outside = Array.from({ length: 16 }, (_, i) => i).filter((i) => !antiDiagonal(0).includes(i));
    function fresh() { truth = rand(2) === 1; used = false; answered = false; log.textContent = '새 상자를 받았습니다. 평문을 넣고 결과를 보세요.'; draw(); }
    function query(n) {
      const h = rounds === 2 ? collisions(n, truth, 2, [0], outside) : collisions(n, truth, 3, diagonal(0), antiDiagonal(1));
      used = true; log.innerHTML = `평문 ${n}개, ${(n * (n - 1) / 2).toLocaleString()}쌍 중 ${rounds === 2 ? '12바이트가 모두 같은' : '두 번째 반대각선이 같은'} 쌍: <b>${h}개</b>`; draw();
    }
    function pick(v) {
      answered = true; total++; if (v === truth) right++;
      log.innerHTML = `${v === truth ? '<b class="okc">맞았습니다.</b>' : '<b class="hotc">틀렸습니다.</b>'} 상자 안에는 ${truth ? `${rounds}라운드 AES` : '무작위 치환'}가 있었습니다.`.replace('치환가', '치환이'); draw();
    }
    function draw() {
      ask.replaceChildren(...(answered ? [button('다음 상자', fresh)] : (rounds === 2 ? [2] : [10, 30, 60]).map((n) => button(`평문 ${n}개 넣기`, () => query(n)))));
      guess.replaceChildren(button('AES라고 답하기', () => pick(true), true), button('무작위 치환이라고 답하기', () => pick(false), true));
      guess.hidden = !used || answered;
      score.textContent = total ? `${total}번 중 ${right}번 맞힘` : '';
    }
    box.append(chips(['2라운드 상자', '3라운드 상자'], 0, (v) => { rounds = v + 2; right = total = 0; fresh(); }).node, el('p', { class: 'hint' }, '상자마다 AES와 무작위 치환을 반반의 확률로 고릅니다. 3라운드 상자는 평문 수를 바꿔 가며 판단해 보세요.'), log, ask, guess, score);
    fresh();
  }

  /* N과 기댓값 */
  {
    const box = lab('lab-expect', '평문 수에 따라 얼마나 맞히는지');
    let n = 50;
    const res = el('div'), msg = el('p', { role: 'status' });
    function draw() {
      const m = n * (n - 1) / 2;
      res.replaceChildren(stats([['쌍의 수', m.toLocaleString()], ['AES 기댓값', (m / 256).toFixed(1), 'hotc'], ['무작위 기댓값', log2(m / 2 ** 32)], ['AES를 맞힐 확률', pct(1 - poisson(m / 256, 2), 1), 'keyc']]));
    }
    box.append(slider('평문 수 N', 5, 90, n, (v) => { n = v; msg.textContent = ''; draw(); }), res, el('p', { class: 'hint' }, '맞힐 확률은 조건을 만족하는 쌍이 2개 이상 나올 확률을 근사한 값입니다.'),
      el('div', { class: 'row' }, button('AES 상자 200개로 확인', () => { let w = 0; for (let i = 0; i < 200; i++) if (collisions(n, true, 3, diagonal(0), antiDiagonal(1)) >= 2) w++; msg.textContent = `평문 ${n}개: 200개 중 ${w}개를 AES라고 맞혔습니다 (${pct(w / 200, 0)}).`; })), msg);
    draw();
  }

  mountQuizzes({
    'l7-cells': { q: '평문의 한 바이트만 다를 때, 2라운드 암호문에서 확률 1로 같은 바이트는 몇 개인가요?', type: 'num', answer: 12, near: [[4, '다를 수 있는 바이트의 수입니다.'], [15, '평문에서 같은 바이트의 수입니다.']], sol: [
      '12',
      '1라운드에서 활성 바이트 하나가 MixColumns를 지나면 그 열의 네 바이트가 모두 활성이 됩니다. 다른 세 열은 그대로 0입니다.',
      '2라운드의 SubBytes는 활성 위치를 바꾸지 않습니다. ShiftRows는 이 열의 네 바이트를 서로 다른 열로 흩어 반대각선 하나로 만듭니다.',
      '마지막 라운드에는 MixColumns가 없으므로 더 퍼지지 않습니다. 다를 수 있는 바이트는 반대각선의 4개입니다.',
      '전체 16바이트에서 4개를 빼면 12개가 항상 같습니다.',
    ] },
    'l7-random': { q: '무작위 치환에서 정해진 12바이트가 모두 같을 확률은 얼마인가요? 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -96, near: [[-12, '바이트 하나가 같을 확률은 2⁻⁸입니다.'], [-32, '4바이트일 때의 값입니다.'], [-128, '16바이트일 때의 값입니다.']], hint: '바이트 하나가 같을 확률은 2⁻⁸입니다.', sol: [
      '2⁻⁹⁶',
      '무작위 치환의 암호문 두 개에서 한 바이트는 256가지 값을 고르게 가진다고 볼 수 있습니다. 두 값이 우연히 같을 확률은 1/256 = 2⁻⁸입니다.',
      '12바이트가 모두 같아야 합니다. 바이트마다 따로 일어나는 일로 보고 확률을 12번 곱합니다.',
      '(2⁻⁸)¹²에서 지수끼리 곱하면 −8 × 12 = −96입니다. 답은 2⁻⁹⁶입니다.',
      '사실상 일어나지 않는 일입니다. 그래서 한 쌍에서 12바이트가 같으면 거의 확실히 2라운드 AES입니다.',
    ] },
    'l7-1': { q: '2라운드에서 평문의 (1, 0) 바이트만 다르면 암호문은 어느 자리에서 다를 수 있나요?', choices: [['(0, 3), (1, 2), (2, 1), (3, 0)', true], ['(0, 0), (1, 3), (2, 2), (3, 1)', false, '평문의 (0, 0)이 다를 때입니다. 1라운드 ShiftRows가 (1, 0)을 어느 열로 보내는지 보세요.'], ['(0, 1), (1, 0), (2, 3), (3, 2)', false, 'ShiftRows는 왼쪽으로 밉니다. (1, 0)은 마지막 열로 갑니다.'], ['(0, 3), (1, 0), (2, 1), (3, 2)', false, '대각선입니다. 열은 ShiftRows를 지나 반대각선이 됩니다.']], sol: [
      '(0, 3), (1, 2), (2, 1), (3, 0)',
      '자리는 (행, 열)이고 0부터 셉니다. ShiftRows는 r행을 왼쪽으로 r칸 밉니다.',
      '<b>1라운드 ShiftRows.</b> (1, 0)은 1행이므로 왼쪽으로 1칸 밀립니다. 0열에서 왼쪽으로 가면 반대편 끝인 3열로 돌아갑니다. 자리는 (1, 3)입니다.',
      '<b>1라운드 MixColumns.</b> 3열에 활성 바이트가 하나 있으므로 3열의 네 바이트가 모두 활성이 됩니다.',
      '<b>2라운드 ShiftRows.</b> 3열의 바이트들이 행마다 다른 만큼 밀립니다.<table><tr><th>행</th><th>밀리는 칸</th><th>열의 변화</th></tr><tr><td class="m">0</td><td class="m">0</td><td class="m">3 → 3</td></tr><tr><td class="m">1</td><td class="m">1</td><td class="m">3 → 2</td></tr><tr><td class="m">2</td><td class="m">2</td><td class="m">3 → 1</td></tr><tr><td class="m">3</td><td class="m">3</td><td class="m">3 → 0</td></tr></table>',
      '다를 수 있는 자리는 (0, 3), (1, 2), (2, 1), (3, 0)입니다.',
    ] },
    'l7-2': { q: '평문을 N = 60개 쓰면 3라운드 AES에서 조건을 만족하는 쌍의 기댓값은 얼마인가요? 소수 첫째 자리까지 답하세요.', type: 'num', answer: 6.91, tol: 0.06, near: [[1770, '쌍의 수입니다. 확률을 곱하세요.'], [14.06, '쌍의 수는 N × N이 아니라 N(N − 1)/2입니다.'], [7.03, '쌍의 수는 N(N − 1)/2입니다.']], hint: '쌍은 60 × 59 / 2개입니다.', sol: [
      '약 6.9',
      '쌍의 수를 셉니다. 60개에서 두 개를 고르고 순서를 구별하지 않으므로 60 × 59 ÷ 2 = 1,770쌍입니다.',
      '쌍 하나가 조건을 만족할 확률은 2⁻⁸ = 1/256입니다.',
      '기댓값은 (쌍의 수) × (확률)입니다. 1,770 ÷ 256 ≈ 6.91이므로 6.9입니다.',
      '무작위 치환이라면 한 쌍의 확률이 2⁻³²라서 기댓값이 거의 0입니다. 평균 6.9개와 0개는 쉽게 구별됩니다.',
    ] },
    'l7-3': { q: '3라운드에서 네 반대각선 중 어느 하나라도 같으면 된다고 조건을 느슨하게 하면 확률은 대략 얼마인가요? 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -6, near: [[-8, '반대각선 하나를 정했을 때의 확률입니다.'], [-10, '조건이 느슨해졌으니 확률은 커져야 합니다.'], [-32, '네 사건이 모두 일어날 확률이 아닙니다.']], hint: '1라운드 뒤 첫 열의 네 바이트 중 하나가 0이면 됩니다.', sol: [
      '2⁻⁶',
      '본문에서 반대각선 하나가 같을 확률은, 1라운드 뒤 첫 열의 특정한 바이트 하나가 0일 확률과 같았습니다. 약 1/256 = 2⁻⁸입니다.',
      '반대각선 네 개는 첫 열의 네 바이트와 하나씩 짝이 됩니다. “어느 하나라도 같으면”은 “네 바이트 중 어느 하나라도 0이면”과 같은 말입니다.',
      '이런 사건이 네 가지이고 각각 드물게 일어납니다. 두 개가 동시에 일어나는 일은 훨씬 더 드물어서, 확률을 그냥 더해도 거의 맞습니다. 4 × 2⁻⁸입니다.',
      '4 = 2²이므로 2² × 2⁻⁸ = 2⁻⁶입니다. 조건이 느슨해진 만큼 확률이 4배로 커졌습니다.',
    ] },
    'l7-4': { q: '3라운드 부정 차분에서 암호문의 첫 번째 반대각선이 0이 되려면, 1라운드 MixColumns 출력의 어느 바이트가 0이어야 하나요?', choices: [['(0, 0)', true], ['(1, 0)', false, '그 바이트는 2라운드 ShiftRows에서 마지막 열로 갑니다.'], ['(2, 0)', false, '그 바이트는 2라운드 ShiftRows에서 세 번째 열로 갑니다.'], ['(3, 0)', false, '두 번째 반대각선이 0이 되는 조건입니다.']], sol: [
      '(0, 0)',
      '암호문에서 거꾸로 따라갑니다. 첫 번째 반대각선은 3라운드 ShiftRows가 맨 왼쪽 열을 흩어 놓은 자리입니다. 그래서 2라운드 뒤의 맨 왼쪽 열이 0이어야 합니다.',
      'MixColumns는 거꾸로 풀 수 있는 일대일 대응입니다. 나온 열이 0이면 들어간 열도 0입니다. 2라운드 MixColumns 입력의 맨 왼쪽 열도 0이어야 합니다.',
      '2라운드 ShiftRows 전에 그 네 바이트는 첫 번째 대각선 (0, 0), (1, 1), (2, 2), (3, 3)에 있었습니다.',
      '1라운드 뒤에는 맨 왼쪽 열만 활성일 수 있습니다. 대각선 네 자리 중 그 열에 있는 것은 (0, 0)뿐이고, 나머지 세 자리는 이미 0입니다.',
      '따라서 (0, 0)만 0이면 조건이 만족됩니다.',
    ] },
    'l7-code': { q: '완성한 코드의 [2]에서 두 번째 반대각선이 같았던 쌍은 796,000쌍 중 몇 쌍인가요?', type: 'num', answer: 3006, hint: '네 자리를 모두 비교해야 합니다. 쌍은 순서를 무시하고 한 번씩만 셉니다.', sol: [
      '3006',
      '대각선만 다른 평문들에서 두 개씩 골라 쌍을 만듭니다. 같은 쌍을 순서만 바꿔 두 번 세지 않습니다.',
      '쌍마다 암호문의 두 번째 반대각선 네 자리를 비교하고, 네 자리가 모두 같을 때만 셉니다.',
      '실행하면 796,000쌍 중 3,006쌍입니다.',
      '이론으로는 796,000 ÷ 256 ≈ 3,109쌍을 예상합니다. 실제 비율은 3,006 ÷ 796,000 ≈ 0.00378 = 2⁻⁸·⁰⁵로 2⁻⁸과 거의 같습니다.',
    ] },
  });

  mountDrill($('#drill'), 'l7', {
    'ShiftRows 뒤의 열': () => { const r = 1 + rand(3), c = rand(4), a = (c - r + 4) % 4; return { q: `<b>(${r}, ${c})</b>에 있는 바이트는 ShiftRows를 지나 몇 번 열로 가나요? 0부터 3으로 답하세요.`, type: 'num', answer: a, sol: `${r}행은 왼쪽으로 ${r}칸 밀리므로 (${c} − ${r}) mod 4 = ${a}번 열입니다.` }; },
    '쌍의 수': () => { const n = 10 + 5 * rand(20); return { q: `평문 <b>${n}개</b>에서 두 개를 고르는 쌍은 몇 개인가요?`, type: 'num', answer: n * (n - 1) / 2, sol: `${n} × ${n - 1} / 2 = ${(n * (n - 1) / 2).toLocaleString()}` }; },
    '같을 확률': () => { const b = 1 + rand(12); return { q: `무작위 치환에서 정해진 바이트 <b>${b}개</b>가 모두 같을 확률은? 2의 거듭제곱으로 답하세요.`, type: 'pow2', answer: -8 * b, sol: `(2⁻⁸)<sup>${b}</sup> = 2<sup>−${8 * b}</sup>` }; },
  });
})();
