/* 암호 계산 부품. 화면과 관련된 코드는 없다. code/ 폴더의 파이썬 실습 코드와 같은 규칙을 쓴다. */
const Ciphers = (() => {
  const hex = (v, w = 1) => (v >>> 0).toString(16).toUpperCase().padStart(w, '0');
  const popcount = (v) => { let n = 0; for (v >>>= 0; v; v &= v - 1) n++; return n; };
  const rand = (n) => Math.floor(Math.random() * n);

  /* ---------- 1강, 2강: 16비트 4라운드 SPN ---------- */
  const SBOX = [0xE, 4, 0xD, 1, 2, 0xF, 0xB, 8, 3, 0xA, 6, 0xC, 5, 9, 0, 7];
  const INV = SBOX.map((_, v) => SBOX.indexOf(v));

  // table[a][b] = S(x) ^ S(x ^ a) === b 인 x의 개수
  function makeDdt(sbox, outSize) {
    const n = sbox.length;
    const t = Array.from({ length: n }, () => new Array(outSize).fill(0));
    for (let a = 0; a < n; a++) for (let x = 0; x < n; x++) t[a][sbox[x] ^ sbox[x ^ a]]++;
    return t;
  }
  const DDT = makeDdt(SBOX, 16);

  // 상태의 니블. i = 0이 맨 왼쪽(1번 S-box)
  const nib = (v, i) => (v >> (12 - 4 * i)) & 15;
  const sub = (v) => (SBOX[v >> 12 & 15] << 12) | (SBOX[v >> 8 & 15] << 8) | (SBOX[v >> 4 & 15] << 4) | SBOX[v & 15];
  function perm(v) {
    let out = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out |= ((v >> (15 - (4 * i + j))) & 1) << (15 - (4 * j + i));
    return out;
  }
  let round = null; // S-box와 P를 합친 표. 실험을 빠르게 하려고 처음 쓸 때 만든다.
  function roundTable() {
    if (!round) { round = new Uint16Array(65536); for (let x = 0; x < 65536; x++) round[x] = perm(sub(x)); }
    return round;
  }
  const roundKeys = (master) => [16, 12, 8, 4, 0].map((s) => (master >>> s) & 0xFFFF);
  function beforeLastSbox(x, k) {
    const t = roundTable();
    return t[t[t[x ^ k[0]] ^ k[1]] ^ k[2]] ^ k[3];
  }
  const encrypt = (x, k) => sub(beforeLastSbox(x, k)) ^ k[4];

  const passesFilter = (y1, y2) => ((y1 ^ y2) & 0xF0F0) === 0;
  // 암호문 니블 a, b를 후보 키로 되돌렸을 때 차분이 target이 되는 키
  const votes = (a, b, target = 6) => {
    const out = [];
    for (let k = 0; k < 16; k++) if ((INV[a ^ k] ^ INV[b ^ k]) === target) out.push(k);
    return out;
  };
  function attack(keys, n, inputDiff = 0x0B00) {
    const count = new Uint16Array(256);
    const used = new Set();
    let passed = 0;
    while (used.size < n) {
      const x = rand(65536);
      if (used.has(x)) continue;
      used.add(x);
      const y1 = encrypt(x, keys), y2 = encrypt(x ^ inputDiff, keys);
      if (!passesFilter(y1, y2)) continue;
      passed++;
      const g1 = votes(nib(y1, 1), nib(y2, 1)), g2 = votes(nib(y1, 3), nib(y2, 3));
      for (const a of g1) for (const b of g2) count[a << 4 | b]++;
    }
    return { count, passed };
  }

  /* ---------- 3강: AES ---------- */
  const xtime = (a) => ((a << 1) ^ (a & 0x80 ? 0x11B : 0)) & 0xFF;
  function gmul(a, b) { let r = 0; for (; b; b >>= 1, a = xtime(a)) if (b & 1) r ^= a; return r; }
  const MIX = [[2, 3, 1, 1], [1, 2, 3, 1], [1, 1, 2, 3], [3, 1, 1, 2]];
  const mixColumn = (col) => MIX.map((row) => row.reduce((v, m, i) => v ^ gmul(col[i], m), 0));
  // 활성 패턴은 길이 16의 배열. r행 c열은 r + 4c번 칸
  const shiftRows = (p) => { const q = new Array(16).fill(0); for (let i = 0; i < 16; i++) { const r = i % 4, c = i >> 2; q[r + 4 * ((c - r + 4) % 4)] = p[i]; } return q; };

  /* ---------- 4강: DES ---------- */
  // DES_ROWS[i][행]은 16열을 16진수로 이은 문자열. 행 = 바깥쪽 두 비트, 열 = 가운데 네 비트
  const DES_ROWS = [
    ['E4D12FB83A6C5907', '0F74E2D1A6CB9538', '41E8D62BFC973A50', 'FC8249175B3EA06D'],
    ['F18E6B34972DC05A', '3D47F28EC01A69B5', '0E7BA4D158C6932F', 'D8A13F42B67C05E9'],
    ['A09E63F51DC7B428', 'D709346A285ECBF1', 'D6498F30B12C5AE7', '1AD069874FE3B52C'],
    ['7DE3069A1285BC4F', 'D8B56F03472C1AE9', 'A690CB7DF13E5284', '3F06A1D8945BC72E'],
    ['2C417AB6853FD0E9', 'EB2C47D150FA3986', '421BAD78F9C5630E', 'B8C71E2D6F09A453'],
    ['C1AF92680D34E75B', 'AF427C9561DE0B38', '9EF528C3704A1DB6', '432C95FABE17608D'],
    ['4B2EF08D3C975A61', 'D0B7491AE35C2F86', '14BDC37EAF680592', '6BD814A7950FE23C'],
    ['D2846FB1A93E50C7', '1FD8A374C56B0E92', '7B419CE206ADF358', '21E74A8DFC90356B'],
  ];
  const DES_P = [16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25];
  const desRow = (x) => ((x >> 4) & 2) | (x & 1);
  const desCol = (x) => (x >> 1) & 15;
  const DES_S = DES_ROWS.map((rows) => Array.from({ length: 64 }, (_, x) => parseInt(rows[desRow(x)][desCol(x)], 16)));
  const DES_DDT = DES_S.map((s) => makeDdt(s, 16));
  const desP = (v) => DES_P.reduce((out, t) => ((out << 1) | ((v >>> (32 - t)) & 1)) >>> 0, 0);
  // 확장 E: 32비트에서 S-box 8개의 6비트 입력을 꺼낸다. i = 0이 S1
  const desE = (r) => Array.from({ length: 8 }, (_, i) => {
    let v = 0;
    for (let j = -1; j < 5; j++) v = (v << 1) | ((r >>> (31 - ((4 * i + j + 32) % 32))) & 1);
    return v;
  });
  // keys는 6비트 키 8개의 배열
  const desF = (r, keys) => desP(desE(r).reduce((v, e, i) => ((v << 4) | DES_S[i][e ^ keys[i]]) >>> 0, 0));
  const keyCandidates = (i, e1, e2, dy) => {
    const out = [];
    for (let k = 0; k < 64; k++) if ((DES_S[i][e1 ^ k] ^ DES_S[i][e2 ^ k]) === dy) out.push(k);
    return out;
  };
  /* ---------- 6강: S-box만 다른 16비트 SPN. 마지막 라운드에도 P가 있다 ---------- */
  const SBOX6 = [6, 4, 0xC, 5, 0, 7, 2, 0xE, 1, 0xF, 3, 0xD, 8, 0xA, 9, 0xB];
  const INV6 = SBOX6.map((_, v) => SBOX6.indexOf(v));
  const DDT6 = makeDdt(SBOX6, 16);
  let round6 = null;
  function encrypt6(x, keys) {
    if (!round6) round6 = Uint16Array.from({ length: 65536 }, (_, v) => perm([0, 1, 2, 3].reduce((o, i) => (o << 4) | SBOX6[nib(v, i)], 0)));
    for (let r = 0; r < keys.length - 1; r++) x = round6[x ^ keys[r]];
    return x ^ keys[keys.length - 1];
  }
  // 니블 마스크 m 안의 모든 차분이 S-box를 지나 만들 수 있는 비트
  const maskOut = (ddt, m) => { let o = 0; for (let d = 1; d < 16; d++) if (!(d & ~m)) ddt[d].forEach((c, b) => { if (c) o |= b; }); return o; };
  const spread6 = (mask) => perm([0, 1, 2, 3].reduce((o, i) => (o << 4) | maskOut(DDT6, nib(mask, i)), 0));
  // 마지막 키를 P로 되돌린 값의 니블별 후보. 되돌린 차분의 두 번째 비트(값 4)가 1이면 지운다
  const lastKeyCandidates6 = (pairs, sets = [0, 1, 2, 3].map(() => Array.from({ length: 16 }, (_, k) => k))) => {
    for (const [c1, c2] of pairs) {
      const a = perm(c1), b = perm(c2);
      sets = sets.map((s, i) => s.filter((k) => !((INV6[nib(a, i) ^ k] ^ INV6[nib(b, i) ^ k]) & 4)));
    }
    return sets;
  };
  // 구조 하나(3번 니블만 다른 평문 16개)에서 k0가 맞을 때 S-box 뒤 차분이 2인 쌍 8개
  const structurePairs = (k0) => { const out = []; for (let x = 0; x < 16; x++) { const y = INV6[SBOX6[x ^ k0] ^ 2] ^ k0; if (x < y) out.push([x, y]); } return out; };

  /* ---------- 7강, 8강: AES. 상태는 r행 c열이 r + 4c번인 바이트 16개, 라운드 키는 무작위 ---------- */
  let aesBox = null;
  function aesTables() {
    if (!aesBox) {
      const S = new Uint8Array(256), I = new Uint8Array(256), inv = new Uint8Array(256);
      // 3을 거듭제곱하면 0이 아닌 255개 값이 모두 나온다. 이를 이용해 역원을 구한다
      const pow = [1]; for (let i = 1; i < 255; i++) pow.push(xtime(pow[i - 1]) ^ pow[i - 1]);
      pow.forEach((v, i) => { inv[v] = pow[(255 - i) % 255]; });
      for (let x = 0; x < 256; x++) { const v = inv[x]; let y = 0x63; for (let i = 0; i < 5; i++) y ^= ((v << i) | (v >> (8 - i))) & 0xFF; S[x] = y; I[y] = x; }
      aesBox = { S, I };
    }
    return aesBox;
  }
  const mixColumns = (s) => [0, 4, 8, 12].flatMap((c) => mixColumn(s.slice(c, c + 4)));
  const randomBytes = () => Array.from({ length: 16 }, () => rand(256));
  const aesKeys = (rounds) => Array.from({ length: rounds + 1 }, randomBytes);
  // 단계마다 onStep(이름, 상태)를 부른다. 마지막 라운드에는 MixColumns가 없다
  function aesEncrypt(p, keys, onStep = () => {}) {
    const { S } = aesTables(), last = keys.length - 1;
    const add = (s, k) => s.map((v, i) => v ^ k[i]);
    let s = add(p, keys[0]); onStep('키 덧셈 0', s);
    for (let r = 1; r <= last; r++) {
      s = s.map((v) => S[v]); onStep(`${r}R SubBytes`, s);
      s = shiftRows(s); onStep(`${r}R ShiftRows`, s);
      if (r !== last) { s = mixColumns(s); onStep(`${r}R MixColumns`, s); }
      s = add(s, keys[r]); onStep(`${r}R 키 덧셈`, s);
    }
    return s;
  }
  const diagonal = (i) => [0, 1, 2, 3].map((r) => r + 4 * ((i + r) % 4));
  const antiDiagonal = (i) => [0, 1, 2, 3].map((r) => r + 4 * ((i - r + 4) % 4));

  /* ---------- 9강: Mini-AES. 상태는 니블 [c0, c1, c2, c3], 행렬로는 [[c0, c2], [c1, c3]] ---------- */
  const gmul4 = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 16) a ^= 0x13; } return r; };
  const M2 = SBOX.map((_, x) => gmul4(x, 2)), M3 = SBOX.map((_, x) => gmul4(x, 3));
  const miniMix = ([a, b, c, d]) => [M3[a] ^ M2[b], M2[a] ^ M3[b], M3[c] ^ M2[d], M2[c] ^ M3[d]];
  const miniKeys = (rounds) => Array.from({ length: rounds + 1 }, () => [0, 0, 0, 0].map(() => rand(16)));
  function miniEncrypt(p, keys) {
    const last = keys.length - 1;
    let s = p.map((v, i) => v ^ keys[0][i]);
    for (let r = 1; r <= last; r++) {
      s = [SBOX[s[0]], SBOX[s[3]], SBOX[s[2]], SBOX[s[1]]];
      if (r !== last) s = miniMix(s);
      s = s.map((v, i) => v ^ keys[r][i]);
    }
    return s;
  }
  const impossibleOut = (a, b) => (a[1] === b[1] && a[2] === b[2]) || (a[0] === b[0] && a[3] === b[3]);
  const entersCore = (p1, p2, k0, k3) => {
    const a = SBOX[p1[0] ^ k0] ^ SBOX[p2[0] ^ k0], b = SBOX[p1[3] ^ k3] ^ SBOX[p2[3] ^ k3];
    return (M3[a] === M2[b]) !== (M2[a] === M3[b]);
  };

  /* ---------- 10강: 1강 SPN의 복호화와 두 라운드 차분 ---------- */
  let inverse = null;
  function decrypt(c, k) {
    if (!inverse) {
      const t = roundTable(), back = new Uint16Array(65536), isub = new Uint16Array(65536);
      for (let x = 0; x < 65536; x++) { back[t[x]] = x; isub[sub(x)] = x; }
      inverse = { back, isub };
    }
    const { back, isub } = inverse;
    return back[back[back[isub[c ^ k[4]] ^ k[3]] ^ k[2]] ^ k[1]] ^ k[0];
  }
  const beforeRound3 = (x, k) => { const t = roundTable(); return t[t[x ^ k[0]] ^ k[1]]; };
  // S-box 층 두 개를 지나는 모든 차분의 확률 제곱합. back이면 뒤에서 거꾸로 간다
  function twoRoundSquare(diff, back = false) {
    const p = (a, b) => (back ? DDT[b][a] : DDT[a][b]) / 16;
    const layer = (d) => [0, 1, 2, 3].reduce((L, i) => L.flatMap(([v, q]) => { const M = []; for (let b = 0; b < 16; b++) { const c = p(nib(d, i), b); if (c) M.push([(v << 4) | b, q * c]); } return M; }), [[0, 1]]);
    const sum = new Map();
    for (const [v, q] of layer(diff)) for (const [w, u] of layer(perm(v))) sum.set(w, (sum.get(w) || 0) + q * u);
    let s = 0; for (const q of sum.values()) s += q * q;
    return s;
  }
  function randomPermutation() {
    const f = Uint16Array.from({ length: 65536 }, (_, i) => i), g = new Uint16Array(65536);
    for (let i = 65535; i > 0; i--) { const j = rand(i + 1), t = f[i]; f[i] = f[j]; f[j] = t; }
    f.forEach((y, x) => { g[y] = x; });
    return { enc: (x) => f[x], dec: (y) => g[y] };
  }
  const poisson = (mean, below) => { let t = Math.exp(-mean), s = 0; for (let k = 0; k < below; k++) { s += t; t *= mean / (k + 1); } return s; };

  return { hex, popcount, rand, SBOX, INV, makeDdt, DDT, nib, sub, perm, roundKeys, beforeLastSbox, encrypt, passesFilter, votes, attack, xtime, gmul, MIX, mixColumn, shiftRows,
    DES_ROWS, DES_S, DES_DDT, desRow, desCol, desP, desE, desF, keyCandidates,
    SBOX6, INV6, DDT6, encrypt6, maskOut, spread6, lastKeyCandidates6, structurePairs,
    aesTables, mixColumns, randomBytes, aesKeys, aesEncrypt, diagonal, antiDiagonal,
    miniMix, miniKeys, miniEncrypt, impossibleOut, entersCore,
    decrypt, beforeRound3, twoRoundSquare, randomPermutation, poisson };
})();
if (typeof module !== 'undefined') module.exports = Ciphers;
