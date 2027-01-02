"""SPECK-32/64 구현. 정수 하나나 numpy 배열(uint32) 모두 받는다.

신경망 암호 분석 분야의 speck.py와 같은 파일이다. 6강과 9강의 실습이 쓴다.
"""
import numpy as np

WORD = 16
MASK = 0xFFFF
ALPHA, BETA = 7, 2  # 회전 상수


def rol(x, r):
    return ((x << r) | (x >> (WORD - r))) & MASK


def ror(x, r):
    return ((x >> r) | (x << (WORD - r))) & MASK


def enc_round(l, r, k):
    """한 라운드 암호화: L ← ((L ⋙ 7) ⊞ R) ⊕ k, R ← (R ⋘ 2) ⊕ L"""
    l = ((ror(l, ALPHA) + r) & MASK) ^ k
    r = rol(r, BETA) ^ l
    return l, r


def dec_round(l, r, k):
    """한 라운드 복호화. enc_round를 거꾸로 따라간다."""
    r = ror(r ^ l, BETA)
    l = rol(((l ^ k) - r) & MASK, ALPHA)
    return l, r


def expand_key(key, rounds):
    """key = (k3, k2, k1, k0) 네 워드. 라운드 키 rounds개를 만든다.

    키 스케줄은 라운드 함수에 라운드 번호 i를 키로 넣은 것과 같다.
    """
    ks = [key[3]]
    l = [key[2], key[1], key[0]]
    for i in range(rounds - 1):
        new_l, new_k = enc_round(l[i % 3], ks[i], i)
        l[i % 3] = new_l
        ks.append(new_k)
    return ks


def encrypt(l, r, ks):
    for k in ks:
        l, r = enc_round(l, r, k)
    return l, r


def decrypt(l, r, ks):
    for k in reversed(ks):
        l, r = dec_round(l, r, k)
    return l, r


def random_keys(n, rng):
    """무작위 키 n개. 워드 네 개의 배열 묶음"""
    return tuple(rng.integers(0, 1 << 16, n, dtype=np.uint32) for _ in range(4))


def to_bits(words):
    """워드 목록 [w0, w1, ...] (각각 길이 n 배열) → (n, 워드 수, 16) 비트 배열. 최상위 비트가 앞"""
    w = np.stack([np.asarray(x, dtype=np.uint32) for x in words])
    shifts = np.arange(WORD - 1, -1, -1, dtype=np.uint32)
    bits = (w[:, :, None] >> shifts) & 1
    return bits.transpose(1, 0, 2).astype(np.float32)


if __name__ == "__main__":
    # 설계 문서의 시험 벡터
    ks = expand_key((0x1918, 0x1110, 0x0908, 0x0100), 22)
    c = encrypt(0x6574, 0x694C, ks)
    print("암호문:", [hex(v) for v in c], "(a868, 42f2가 나와야 한다)")
    print("복호화:", [hex(v) for v in decrypt(*c, ks)])
