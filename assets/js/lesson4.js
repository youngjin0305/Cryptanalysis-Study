(() => {
  const { hex, rand, DES_ROWS, DES_S, DES_DDT, desRow, desCol, keyCandidates } = Ciphers;
  const h2 = (v) => hex(v, 2);
  const se = (star = '') => el('span', { html: `S<sub>E</sub>${star}` });
  const bin = (v, w) => v.toString(2).padStart(w, '0');
  const keyGrid = (set, label) => el('div', { class: 'keys', role: 'img', 'aria-label': `${label}: ${[...set].map(h2).join(', ')}` }, Array.from({ length: 64 }, (_, k) => el('i', { class: set.has(k) ? 'in' : '' }, h2(k))));

  /* Feistel */
  {
    const box = lab('lab-feistel', '작은 Feistel 구조로 암호화하고 되돌리기');
    const KEYS = [0x3C, 0xA5, 0x71];
    const F = (r, k) => (((r ^ k) * (r ^ k)) >> 2) & 0xFF; // 역함수가 없는 아무 함수
    const l = bitField('L₀', 8, 0x4B, () => draw()), r = bitField('R₀', 8, 0x92, () => draw()), res = el('div');
    function draw() {
      const enc = [[l.get(), r.get()]];
      KEYS.forEach((k) => { const [a, b] = enc[enc.length - 1]; enc.push([b, a ^ F(b, k)]); });
      const dec = [enc[3]];
      [...KEYS].reverse().forEach((k) => { const [a, b] = dec[dec.length - 1]; dec.push([b ^ F(a, k), a]); });
      const table = (title, head, rows) => el('div', {}, el('b', {}, title), el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, head.map((t) => el('th', {}, t))), rows.map((c) => el('tr', {}, c.map((t) => el('td', { class: 'm' }, t)))))));
      res.replaceChildren(el('div', { class: 'cols' },
        table('암호화', ['라운드', 'L', 'R', 'F(R, K)'], enc.map(([a, b], i) => [String(i), h2(a), h2(b), i < 3 ? h2(F(b, KEYS[i])) : '']) ),
        table('복호화', ['라운드', 'L', 'R', 'F(L, K)'], dec.map(([a, b], i) => [String(3 - i), h2(a), h2(b), i < 3 ? h2(F(a, KEYS[2 - i])) : '']) )));
      const same = Array.from({ length: 256 }, (_, x) => x).filter((x) => F(x, KEYS[0]) === F(r.get(), KEYS[0])).length;
      res.append(el('p', {}, `1라운드에서 F의 값 ${h2(F(r.get(), KEYS[0]))}을 만드는 입력은 ${same}개라 F만 거꾸로 풀 수는 없습니다. 그래도 복호화하면 처음 값 ${h2(l.get())}, ${h2(r.get())}으로 돌아옵니다.`));
    }
    box.append(el('p', { class: 'hint' }, '8비트 L, R과 고정된 키 세 개를 쓰는 연습용 구조입니다. DES의 F가 아닙니다.'), l.node, r.node, res);
    draw();
  }

  /* 확장 E */
  {
    const box = lab('lab-e', '확장 E: 비트가 어느 S-box로 가는지 보기');
    let sel = 4;
    const top = el('div', { class: 'bits', style: 'margin-bottom:14px' }), bottom = el('div', { class: 'cols', style: 'grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:10px 18px' }), msg = el('p', { 'aria-live': 'polite' });
    function draw(focus) {
      top.replaceChildren(...Array.from({ length: 8 }, (_, i) => el('span', { class: 'nib' }, Array.from({ length: 4 }, (_, j) => { const b = 4 * i + j + 1; return el('button', { type: 'button', class: 'bit', 'aria-pressed': b === sel, 'aria-label': `R의 ${b}번째 비트`, onclick: () => { sel = b; draw(true); } }, String(b)); }))));
      if (focus) $('[aria-pressed=true]', top).focus({ preventScroll: true });
      const hit = [];
      bottom.replaceChildren(...Array.from({ length: 8 }, (_, i) => {
        const bits = Array.from({ length: 6 }, (_, j) => (4 * i + j - 1 + 32) % 32 + 1);
        if (bits.includes(sel)) hit.push(`S${i + 1}`);
        return el('div', {}, el('span', { class: 'mono' }, `S${i + 1} `), el('span', { class: 'bits view', style: 'display:inline-flex;gap:2px' }, bits.map((b) => el('i', { class: b === sel ? 'on keyc' : '' }, String(b)))));
      }));
      msg.textContent = `${sel}번째 비트는 ${hit.join('과 ')}에 들어갑니다.${hit.length === 2 ? ' 니블의 가장자리 비트라 두 번 쓰입니다.' : ''}`;
    }
    box.append(el('p', { class: 'hint' }, 'R의 비트 번호를 눌러 보세요. 아래는 각 S-box가 받는 비트 번호 6개입니다.'), top, bottom, msg);
    draw();
  }

  /* S-box 표 */
  {
    const box = lab('lab-sbox', 'S-box 표 읽기');
    let i = 0;
    const f = bitField('입력', 6, 0x37, () => draw(), 6), table = el('div', { class: 'scroll' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const chips = el('div', { class: 'chips' }, DES_S.map((_, n) => el('button', { type: 'button', 'aria-pressed': n === 0, onclick: (e) => { i = n; [...chips.children].forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); draw(); } }, `S${n + 1}`)));
    function draw() {
      const x = f.get(), r = desRow(x), c = desCol(x), b = bin(x, 6);
      table.replaceChildren(el('table', { class: 'grid' }, el('tr', {}, el('th', {}, ''), Array.from({ length: 16 }, (_, k) => el('th', { class: k === c ? 'colsel' : '' }, String(k)))),
        DES_ROWS[i].map((row, k) => el('tr', {}, el('th', { class: k === r ? 'rowsel' : '' }, String(k)), [...row].map((v, m) => el('td', { class: k === r && m === c ? 'sel' : '', style: k === r || m === c ? 'background:var(--key-soft)' : null }, v))))));
      res.innerHTML = `<span class="mono"><b class="keyc">${b[0]}</b>${b.slice(1, 5)}<b class="keyc">${b[5]}</b></span>: 바깥쪽 ${b[0]}${b[5]} = ${r}행, 가운데 ${b.slice(1, 5)} = ${c}열. <b class="mono">S${i + 1}(${h2(x)}) = ${hex(DES_S[i][x])}</b>`;
    }
    box.append(chips, f.node, table, res);
    draw();
  }

  /* DDT 한 행 */
  {
    const box = lab('lab-ddt', 'DES S-box의 DDT 한 행 보기');
    let i = 0, dx = 0x34, dy = 4;
    const chart = el('div'), res = el('div', { class: 'result', 'aria-live': 'polite' }), info = el('p', { class: 'hint' });
    const chips = el('div', { class: 'chips' }, DES_S.map((_, n) => el('button', { type: 'button', 'aria-pressed': n === 0, onclick: (e) => { i = n; [...chips.children].forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); draw(); } }, `S${n + 1}`)));
    const out = hexSelect('출력 차분', 16, dy, (v) => { dy = v; draw(); });
    chart.addEventListener('click', (e) => { const d = e.target.closest('[data-pick]'); if (d) { dy = Number(d.dataset.pick); out.set(dy); draw(); } });
    function draw() {
      const row = DES_DDT[i][dx], b = bars(row.map((v, k) => [hex(k), v, k === dy]), dx ? 16 : 64, String);
      [...b.children].forEach((n, k) => n.setAttribute('data-pick', k));
      chart.replaceChildren(b);
      const xs = DES_S[i].map((_, x) => x).filter((x) => (DES_S[i][x] ^ DES_S[i][x ^ dx]) === dy);
      res.innerHTML = `<b class="mono">S${i + 1}: ${h2(dx)} → ${hex(dy)}</b>, 64번 중 ${row[dy]}번<br>${xs.length ? `가능한 입력: <span class="mono">${xs.map(h2).join(', ')}</span>` : '이 조합은 나오지 않습니다.'}`;
      const all = DES_DDT[i].flat();
      info.textContent = `S${i + 1} 전체 표에서 값이 0인 칸은 ${pct(all.filter((v) => !v).length / all.length)}입니다.`;
    }
    box.append(chips, el('div', { class: 'row' }, hexSelect('입력 차분', 64, dx, (v) => { dx = v; draw(); }, 2).node, out.node), chart, el('div', { style: 'height:12px' }), res, info);
    draw();
  }

  /* 관찰을 더해 가며 교집합 */
  {
    const box = lab('lab-narrow', '관찰을 더해 S1의 키 후보 좁히기');
    const A = [0x01, 0x35, 0xD], B = [0x21, 0x15, 0x3];
    let obs = [A];
    const list = el('div'), grid = el('div'), msg = el('p', { class: 'q-msg no', role: 'status' }), sum = el('p', { 'aria-live': 'polite' });
    const e1 = hexSelect(se(), 64, 0x21, () => {}, 2), e2 = hexSelect(se('*'), 64, 0x15, () => {}, 2), d = hexSelect('출력 차분', 16, 3, () => {});
    const val = (f) => Number($('select', f.node).value);
    function draw() {
      let set = new Set(Array.from({ length: 64 }, (_, k) => k));
      const rows = obs.map(([a, b, y]) => { const c = keyCandidates(0, a, b, y); set = new Set(c.filter((k) => set.has(k))); return el('tr', {}, [`${h2(a)}, ${h2(b)}`, h2(a ^ b), hex(y), c.length > 12 ? `${c.length}개` : c.map(h2).join(', ') || '없음'].map((t) => el('td', { class: 'm' }, t))); });
      list.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['S<sub>E</sub>, S<sub>E</sub>*', '입력 차분', '출력 차분', '키 후보'].map((t) => el('th', { html: t }))), rows)));
      grid.replaceChildren(keyGrid(set, '남은 키 후보'));
      sum.innerHTML = set.size ? `모든 관찰을 만족하는 키는 <b class="keyc">${set.size}개</b>${set.size <= 12 ? `: <span class="mono">${[...set].map(h2).join(', ')}</span>` : ''}입니다.` : '모든 관찰을 만족하는 키가 없습니다. 서로 다른 키에서 나온 관찰이 섞인 것입니다.';
    }
    box.append(el('div', { class: 'row' }, e1.node, e2.node, d.node, el('button', { type: 'button', onclick: () => {
      const o = [val(e1), val(e2), val(d)];
      msg.textContent = DES_DDT[0][o[0] ^ o[1]][o[2]] ? '' : `S1에서 ${h2(o[0] ^ o[1])} → ${hex(o[2])}는 나오지 않는 조합입니다.`;
      if (!msg.textContent) { obs.push(o); draw(); }
    } }, '관찰 추가')), msg, list, grid, sum, el('div', { class: 'row' },
      el('button', { type: 'button', class: 'ghost', onclick: () => { obs = [A, B]; msg.textContent = ''; draw(); } }, '본문의 두 관찰'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { obs = [A]; msg.textContent = ''; draw(); } }, '처음부터')));
    draw();
  }

  /* 같은 차분만 쓰면 두 개가 남는다 */
  {
    const box = lab('lab-two', '같은 입력 차분과 다른 입력 차분 비교하기');
    let key = 0x17, set, same = 0, other = 0;
    const grid = el('div'), sum = el('p', { 'aria-live': 'polite' });
    const start = () => { set = new Set(Array.from({ length: 64 }, (_, k) => k)); same = other = 0; draw(); };
    function add(dx) { const e = rand(64), y = DES_S[0][e ^ key] ^ DES_S[0][e ^ dx ^ key]; set = new Set(keyCandidates(0, e, e ^ dx, y).filter((k) => set.has(k))); dx === 0x34 ? same++ : other++; draw(); }
    function draw() {
      const k = [...set];
      grid.replaceChildren(keyGrid(set, '남은 키 후보'));
      sum.innerHTML = `입력 차분 34인 관찰 ${same}개, 다른 차분의 관찰 ${other}개. 남은 후보 <b class="keyc">${k.length}개</b>${k.length <= 8 ? `: <span class="mono">${k.map(h2).join(', ')}</span>` : ''}${k.length === 2 ? `, 두 후보의 차분은 <b class="mono">${h2(k[0] ^ k[1])}</b>` : ''}`;
    }
    box.append(el('p', { class: 'hint' }, '정해진 키로 무작위 관찰을 만들어 냅니다. 먼저 입력 차분 34만 여러 번 추가해 보세요.'), el('div', { class: 'row' },
      el('button', { type: 'button', onclick: () => add(0x34) }, '차분 34인 관찰 추가'),
      el('button', { type: 'button', onclick: () => { let d; do d = 1 + rand(63); while (d === 0x34); add(d); } }, '다른 차분의 관찰 추가'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { key = rand(64); start(); } }, '새 키로 다시')), grid, sum);
    start();
  }

  /* 48비트 복구 */
  {
    const box = lab('lab-full', '라운드 키 48비트 복구하기');
    let key, sets, n;
    const res = el('div', { 'aria-live': 'polite' }), rate = el('p', { role: 'status' });
    const fresh = () => { key = Array.from({ length: 8 }, () => rand(64)); sets = key.map(() => Array.from({ length: 64 }, (_, k) => k)); n = 0; };
    // R과 R*를 뽑아 E를 지난 뒤, S-box마다 출력 차분과 맞는 키만 남긴다
    const observe = () => { const a = Ciphers.desE(rand(2 ** 32)), b = Ciphers.desE(rand(2 ** 32)); sets = sets.map((s, i) => { const y = DES_S[i][a[i] ^ key[i]] ^ DES_S[i][b[i] ^ key[i]], c = new Set(keyCandidates(i, a[i], b[i], y)); return s.filter((k) => c.has(k)); }); n++; };
    const solved = () => sets.every((s) => s.length === 1);
    function draw() {
      res.replaceChildren(el('p', {}, `관찰 ${n}개`), bars(sets.map((s, i) => [`S${i + 1}`, s.length, s.length === 1]), 64, (v) => (v === 1 ? '확정' : `${v}개`)),
        el('p', { style: 'margin-top:10px', html: solved() ? `찾은 라운드 키 <b class="mono okc">${sets.map((s) => h2(s[0])).join(' ')}</b> (6비트씩). 실제 키와 ${sets.every((s, i) => s[0] === key[i]) ? '같습니다' : '다릅니다'}.` : `남은 조합은 ${sets.reduce((p, s) => p * s.length, 1).toLocaleString()}개입니다.` }));
    }
    box.append(el('div', { class: 'row' }, el('button', { type: 'button', onclick: () => { if (!solved()) observe(); draw(); } }, '관찰 추가'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { fresh(); draw(); } }, '새 키'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { const used = []; for (let t = 0; t < 400; t++) { fresh(); while (!solved()) observe(); used.push(n); } fresh(); draw(); rate.textContent = `무작위 키 400개: 평균 ${(used.reduce((a, b) => a + b) / 400).toFixed(2)}개, 4개 이하로 끝난 경우 ${pct(used.filter((u) => u <= 4).length / 400, 0)}`; } }, '키 400개로 반복하기')), res, rate);
    fresh(); draw();
  }

  const s1 = (k, a, b) => DES_S[0][a ^ k] ^ DES_S[0][b ^ k];
  mountQuizzes({
    'l4-si': { q: 'S<sub>E</sub> = 2B이고 S-box에 실제로 들어간 값 S<sub>I</sub>가 14라면 키 S<sub>K</sub>는 얼마인가요?', type: 'hex', answer: 0x3F, near: [[0x17, 'XOR입니다. 빼기가 아닙니다.']], hint: '2B = 101011, 14 = 010100입니다.', sol: [
      '3F',
      'S-box에 들어간 값은 S<sub>I</sub> = S<sub>E</sub> ⊕ S<sub>K</sub>입니다.',
      '양쪽에 S<sub>E</sub>를 XOR하면 오른쪽의 S<sub>E</sub>가 두 번 나와 사라집니다. 그래서 S<sub>K</sub> = S<sub>I</sub> ⊕ S<sub>E</sub>입니다.',
      '6비트로 적어 XOR합니다.<span class="calc">  01 0100   (14)\n⊕ 10 1011   (2B)\n= 11 1111   (3F)</span>',
    ] },
    'l4-1': { q: 'S1에 0C를 넣은 출력은 무엇인가요? 16진수 한 자리로 답하세요.', type: 'hex', answer: 0xB, near: [[0x11, '값은 맞지만 10진수입니다. 16진수로 적어 주세요.'], [5, '행과 열을 확인하세요. 바깥쪽 두 비트가 행입니다.']], hint: '0C = 001100입니다. 바깥쪽 두 비트와 가운데 네 비트로 나누세요.', sol: [
      'B',
      '0C를 6비트로 적으면 001100입니다. 0 = 00, C = 1100입니다.',
      '바깥쪽 두 비트(첫째와 여섯째)가 행입니다. <b>0</b>0110<b>0</b>에서 0과 0이므로 00, 0행입니다.',
      '가운데 네 비트가 열입니다. 0<b>0110</b>0에서 0110 = 6이므로 6열입니다.',
      'S1 표의 0행은 14, 4, 13, 1, 2, 15, 11, …입니다. 열은 0부터 세므로 6열은 일곱 번째 값인 11입니다. 16진수로 B입니다.',
    ] },
    'l4-2': { q: '두 입력의 차분이 0인 관찰에서는 키에 대해 무엇을 알 수 있나요?', choices: [['아무것도 알 수 없다', true], ['후보가 4개로 줄어든다', false, '입력 차분이 0이면 출력 차분은 키와 상관없이 0입니다.'], ['키가 하나로 정해진다', false, '모든 키가 같은 결과를 냅니다.'], ['후보가 절반으로 줄어든다', false, '틀린 키를 하나도 지울 수 없습니다.']], sol: [
      '아무것도 알 수 없다',
      '입력 차분이 0이면 두 입력 S<sub>E</sub>가 같습니다.',
      '어떤 키 k를 더해도 S-box에 들어가는 두 값은 같고, 나오는 값도 같습니다. 그래서 출력 차분은 k와 상관없이 0입니다.',
      '키를 지우려면 “이 키였다면 다른 결과가 나왔을 것”이라고 말할 수 있어야 합니다. 여기서는 모든 키가 같은 결과를 내므로 후보 64개가 모두 남습니다.',
    ] },
    'l4-3': { q: 'S1의 S<sub>E</sub>가 01과 35이고 출력 차분이 4였다면 키 후보는 무엇인가요? 모두 적으세요.', type: 'set', answer: '12, 26', near: [['13, 27', 'S<sub>I</sub>의 값입니다. S<sub>E</sub>를 XOR해야 키가 됩니다.'], ['12', '하나 더 있습니다.'], ['26', '하나 더 있습니다.']], hint: '<a href="#lab-ddt">DDT 한 행 보기</a>에서 34 → 4를 만드는 입력을 찾은 뒤 01을 XOR하세요.', sol: [
      '12, 26',
      '입력 차분을 구합니다. 01 ⊕ 35 = 34입니다. 키를 더해도 차분은 변하지 않으므로 S-box에 들어간 차분도 34입니다.',
      'S1의 DDT에서 입력 차분 34가 출력 차분 4를 만드는 입력은 13과 27뿐입니다. 실제로 S1(13) = 6, S1(27) = 2이고 6 ⊕ 2 = 4입니다.',
      'S<sub>E</sub> = 01이 S-box 안에서 13이 되었거나 27이 되었습니다. 어느 쪽인지는 모르므로 둘 다 후보로 둡니다.<table><tr><th>S<sub>I</sub></th><th>S<sub>K</sub> = S<sub>I</sub> ⊕ 01</th></tr><tr><td class="m">13</td><td class="m">12</td></tr><tr><td class="m">27</td><td class="m">26</td></tr></table>',
      '확인해 봅니다. 키가 12이면 01은 13으로, 35는 27로 들어갑니다. 키가 26이면 01은 27로, 35는 13으로 들어갑니다. 순서만 바뀌었으니 출력 차분은 둘 다 4입니다.',
    ] },
    'l4-pair': { q: 'S1에서 {17, 23} 중 진짜 키가 17이라고 합시다. 두 후보를 구별하는 S<sub>E</sub> 쌍을 하나 찾아 두 값을 쉼표로 구분해 적으세요.', type: 'set', check: (v) => {
      const p = v.split(',').map(Number);
      if (p.length !== 2 || p.some((x) => x > 63)) return '00부터 3F 사이의 서로 다른 두 값을 적어 주세요.';
      const [a, b] = p, x = s1(0x17, a, b), y = s1(0x23, a, b);
      if (x !== y) return true;
      return `키 17과 23이 모두 출력 차분 ${hex(x)}를 만들어 구별되지 않습니다.${(a ^ b) === 0x34 ? ' 입력 차분이 34이면 항상 그렇습니다.' : ' 다른 쌍을 시험해 보세요.'}`;
    }, hint: '입력 차분이 34가 아닌 쌍을 시험해 보세요.', sol: [
      '예: 00, 01 (답은 여러 개입니다)',
      '입력 차분이 34이면 구별할 수 없습니다. 17 ⊕ 23 = 34라서, 키를 17에서 23으로 바꿔도 S-box에 들어가는 두 값이 자리만 바꾸기 때문입니다.',
      '그래서 차분이 34가 아닌 쌍을 고릅니다. 00과 01로 해 봅니다. 두 키가 만드는 출력 차분을 각각 계산합니다.<table><tr><th>키</th><th>S-box에 들어가는 값</th><th>출력</th><th>출력 차분</th></tr><tr><td class="m">17</td><td class="m">17, 16</td><td class="m">B, C</td><td class="m">7</td></tr><tr><td class="m">23</td><td class="m">23, 22</td><td class="m">C, 1</td><td class="m">D</td></tr></table>',
      '진짜 키가 17이면 관찰되는 출력 차분은 7입니다. 키 23이라면 D가 나와야 하므로 23을 지울 수 있습니다.',
      '두 키가 만드는 출력 차분이 다르기만 하면 어떤 쌍이든 정답입니다.',
    ] },
    'l4-code': { q: '완성한 코드의 [3]에서 찾은 48비트 키는 무엇인가요?', type: 'hex', answer: 0x4DA43C6DA5D7, hint: 'S-box마다 후보 집합을 교집합하고, 출력 차분은 p_inverse로 P를 되돌린 뒤 비교합니다.', sol: [
      '4DA43C6DA5D7',
      'F의 출력 차분은 P를 지난 값입니다. p_inverse로 P를 되돌리면 S-box 8개의 출력 차분을 4비트씩 읽을 수 있습니다.',
      'S-box마다 키 64개를 시험해, 관찰한 출력 차분을 만드는 키만 후보로 남깁니다.',
      '관찰이 여러 개면 옳은 키는 모든 관찰의 후보에 들어 있어야 합니다. 그래서 후보 집합의 교집합을 구합니다.',
      '이 코드에서는 관찰 3개로 8개 S-box의 후보가 모두 하나로 정해집니다.',
      '6비트 키 8개를 S1부터 차례로 이어 붙이면 48비트, 16진수로 4DA43C6DA5D7입니다.',
    ] },
  });

  mountDrill($('#drill'), 'l4', {
    'S-box 표 읽기': () => { const i = rand(8), x = rand(64), b = bin(x, 6); return { q: `<b class="mono">S${i + 1}(${h2(x)})</b>는? <a href="#lab-sbox">표 보기</a>`, type: 'hex', answer: DES_S[i][x], sol: `${h2(x)} = ${b}입니다. 바깥쪽 두 비트 ${b[0]}${b[5]} = ${desRow(x)}행, 가운데 네 비트 ${b.slice(1, 5)} = ${desCol(x)}열입니다. 그 칸의 값은 ${hex(DES_S[i][x])}입니다.` }; },
    '키 계산': () => { const e = rand(64), s = rand(64); return { q: `S<sub>E</sub> = <b class="mono">${h2(e)}</b>, S<sub>I</sub> = <b class="mono">${h2(s)}</b>이면 S<sub>K</sub>는?`, type: 'hex', answer: e ^ s, sol: `${h2(e)} ⊕ ${h2(s)} = ${h2(e ^ s)}` }; },
    '키 후보 구하기': () => {
      let a, b, y, c; do { a = rand(64); b = rand(64); y = rand(16); c = keyCandidates(0, a, b, y); } while (a === b || !c.length || c.length > 4);
      const xs = c.map((k) => h2(k ^ a)).sort().join(', '), ans = c.map(h2).join(', ');
      return { q: `S1의 S<sub>E</sub>가 <b class="mono">${h2(a)}</b>, <b class="mono">${h2(b)}</b>이고 출력 차분이 <b class="mono">${hex(y)}</b>입니다. 키 후보를 모두 적으세요. ${h2(a ^ b)} → ${hex(y)}를 만드는 S<sub>I</sub>는 ${xs}입니다.`, type: 'set', answer: ans, sol: `각각에 ${h2(a)}를 XOR하면 ${ans}입니다.` };
    },
  });
})();
