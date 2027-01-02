"""5강 실습: 5라운드 구별자 N5로 6라운드 SPECK의 마지막 라운드 키를 찾는다.

[1] 같은 키로 암호화한 Real 쌍 m개를 준비한다.
[2] 마지막 라운드 키 후보 2^16개마다 한 라운드를 되돌리고 N5 점수(로그 오즈의 합)를 낸다.
[3] 틀린 키 응답(wrong key response profile)을 재서 profile5.npy에 저장한다. 6강에서 쓴다.
실행: python3 lesson5_practice.py

풀이는 lesson5_solution.py에 있다.
"""
import numpy as np

import neural
from speck import dec_round, encrypt, expand_key, to_bits

ROUNDS = 6  # 공격하는 라운드 수. 구별자는 ROUNDS - 1 라운드


def make_pairs(m, key, rng):
    """같은 키로 암호화한 Real 암호문 쌍 m개"""
    ks = expand_key(key, ROUNDS)
    p0l = rng.integers(0, 1 << 16, m, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, m, dtype=np.uint32)
    c0 = encrypt(p0l, p0r, ks)
    c1 = encrypt(p0l ^ neural.DIFF[0], p0r ^ neural.DIFF[1], ks)
    return c0, c1, ks[-1]


def score_all_keys(net, c0, c1):
    """키 후보 k마다 V_k = Σ log2(Z / (1 − Z))"""
    m = len(c0[0])
    k = np.repeat(np.arange(1 << 16, dtype=np.uint32), m)      # 후보마다 m번
    a = dec_round(np.tile(c0[0], 1 << 16), np.tile(c0[1], 1 << 16), k)
    b = dec_round(np.tile(c1[0], 1 << 16), np.tile(c1[1], 1 << 16), k)
    # TODO 1: 되돌린 쌍 (a, b)를 to_bits로 바꿔 신경망 점수 z를 구하고,
    #         후보마다 m개의 로그 오즈를 더한 배열(길이 2^16)을 돌려준다. z는 0과 1에서 조금 떼어 놓는다.
    raise NotImplementedError("TODO 1")


def wrong_key_profile(net, rng, samples=128):
    """δ마다, 실제 키 대신 k ⊕ δ로 되돌렸을 때 N5 응답의 평균과 표준편차"""
    n = samples
    key = tuple(rng.integers(0, 1 << 16, n, dtype=np.uint32) for _ in range(4))
    c0, c1, k_last = make_pairs(n, key, rng)
    d = np.repeat(np.arange(1 << 16, dtype=np.uint32), n)
    # TODO 2: 실제 마지막 키 k_last 대신 쓸 키 kk = k_last ⊕ δ를 만든다. 모양은 d와 같아야 한다.
    raise NotImplementedError("TODO 2")
    a = dec_round(np.tile(c0[0], 1 << 16), np.tile(c0[1], 1 << 16), kk)
    b = dec_round(np.tile(c1[0], 1 << 16), np.tile(c1[1], 1 << 16), kk)
    z = neural.predict(net, to_bits([a[0], a[1], b[0], b[1]])).reshape(1 << 16, n)
    return z.mean(1), z.std(1)


def main():
    rng = np.random.default_rng(5)
    net = neural.load(ROUNDS - 1)
    key = tuple(int(v) for v in rng.integers(0, 1 << 16, 4))
    for m in (1, 4, 16):
        c0, c1, k_last = make_pairs(m, key, rng)
        v = score_all_keys(net, c0, c1)
        order = np.argsort(-v)
        rank = int(np.where(order == k_last)[0][0]) + 1
        top = ", ".join(f"{int(x):04x}(차이 {bin(int(x) ^ k_last).count('1')}비트)" for x in order[:3])
        print(f"[m = {m:2d}] 실제 키 {k_last:04x}의 순위 {rank}, 점수 {v[k_last]:.1f} / 상위 3개: {top}")

    print("틀린 키 응답을 재는 중...")
    mu, sd = wrong_key_profile(net, rng)
    np.save("profile5.npy", np.stack([mu, sd]))
    print(f"δ = 0의 평균 응답 {mu[0]:.3f}, δ ≠ 0의 중앙값 {np.median(mu[1:]):.3f}")
    high = [int(d) for d in np.argsort(-mu) if d != 0][:5]
    print("δ = 0을 빼고 응답이 큰 δ:", ", ".join(f"{d:04x}({mu[d]:.3f})" for d in high))


if __name__ == "__main__":
    main()
