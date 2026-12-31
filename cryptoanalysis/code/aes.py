"""실습용 AES 부품 (7강, 8강에서 같이 쓴다)

상태는 바이트 16개의 리스트이고, 표준 AES처럼 열 단위로 적는다.
state[4 * c + r] = r행 c열의 바이트

라운드 키는 키 스케줄 대신 서로 독립인 무작위 128비트로 둔다.
7강과 8강에서 쓰는 성질은 키 스케줄과 상관없이 성립하기 때문이다.
"""
import random


def gmul(a, b):
    """GF(2^8)의 곱셈. 덧셈은 XOR이고, 8비트를 넘치면 0x11B를 XOR한다."""
    r = 0
    while b:
        if b & 1:
            r ^= a
        a <<= 1
        if a & 0x100:
            a ^= 0x11B
        b >>= 1
    return r


def _make_sbox():
    box = []
    for x in range(256):
        inv = next((y for y in range(1, 256) if gmul(x, y) == 1), 0)
        v = 0x63
        for i in range(5):
            v ^= ((inv << i) | (inv >> (8 - i))) & 0xFF
        box.append(v)
    return box


SBOX = _make_sbox()
INV_SBOX = [SBOX.index(v) for v in range(256)]
MUL2 = [gmul(x, 2) for x in range(256)]
MUL3 = [gmul(x, 3) for x in range(256)]


def pos(r, c):
    return 4 * c + r


def sub_bytes(s):
    return [SBOX[b] for b in s]


def shift_rows(s):
    """r행을 왼쪽으로 r칸 민다."""
    return [s[pos(r, (c + r) % 4)] for c in range(4) for r in range(4)]


def mix_columns(s):
    out = []
    for c in range(4):
        a0, a1, a2, a3 = s[4 * c:4 * c + 4]
        out += [MUL2[a0] ^ MUL3[a1] ^ a2 ^ a3,
                a0 ^ MUL2[a1] ^ MUL3[a2] ^ a3,
                a0 ^ a1 ^ MUL2[a2] ^ MUL3[a3],
                MUL3[a0] ^ a1 ^ a2 ^ MUL2[a3]]
    return out


def add_key(s, k):
    return [a ^ b for a, b in zip(s, k)]


def random_keys(rounds, rng):
    return [[rng.randrange(256) for _ in range(16)] for _ in range(rounds + 1)]


def encrypt(p, keys):
    """len(keys) - 1 라운드 AES. 마지막 라운드의 MixColumns는 뺀다."""
    s = add_key(p, keys[0])
    last = len(keys) - 1
    for r in range(1, last + 1):
        s = shift_rows(sub_bytes(s))
        if r != last:
            s = mix_columns(s)
        s = add_key(s, keys[r])
    return s


def diagonal(i):
    """i번째 대각선 (0부터 센다): (0, i), (1, i+1), (2, i+2), (3, i+3)"""
    return [pos(r, (i + r) % 4) for r in range(4)]


def anti_diagonal(i):
    """i번째 반대각선 (0부터 센다): (0, i), (1, i-1), (2, i-2), (3, i-3)"""
    return [pos(r, (i - r) % 4) for r in range(4)]


if __name__ == "__main__":
    # FIPS-197 부록 C.1의 SubBytes, ShiftRows, MixColumns 확인
    s = bytes.fromhex("00102030405060708090a0b0c0d0e0f0")
    print(bytes(mix_columns(shift_rows(sub_bytes(list(s))))).hex())
