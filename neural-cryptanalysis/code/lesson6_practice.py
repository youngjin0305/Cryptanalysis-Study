"""6강 실습: 키 후보를 모두 시험하지 않고 찾는다.

[1] UCB: 좋은 structure(팔)에 시도를 몰아주는 규칙을 모의실험한다.
[2] BayesianKeySearch: 틀린 키 응답표(profile5.npy)로 다음에 시험할 키를 고른다.
실행: python3 lesson6_practice.py   (먼저 lesson5_solution.py를 실행해 profile5.npy를 만든다)

풀이는 lesson6_solution.py에 있다.
"""
import numpy as np

import neural
from lesson5_solution import ROUNDS, make_pairs
from speck import dec_round, to_bits


def bandit(policy, probs, steps, rng, alpha=np.sqrt(2)):
    """팔 len(probs)개. 반환값: 누적 후회(regret)"""
    n = np.zeros(len(probs)); total = np.zeros(len(probs)); regret = 0.0
    for t in range(1, steps + 1):
        if policy == "균등" or t <= len(probs):
            a = (t - 1) % len(probs)
        else:
            # TODO 1: UCB 점수 (평균 보상) + alpha·√(ln t / n)이 가장 큰 팔을 a에 넣는다.
            raise NotImplementedError("TODO 1")
        reward = rng.random() < probs[a]
        n[a] += 1; total[a] += reward
        regret += max(probs) - probs[a]
    return regret


def mean_response(net, c0, c1, keys):
    """키 후보마다 m쌍을 한 라운드 되돌린 뒤 N5 응답의 평균"""
    m, K = len(c0[0]), len(keys)
    k = np.repeat(np.asarray(keys, dtype=np.uint32), m)
    a = dec_round(np.tile(c0[0], K), np.tile(c0[1], K), k)
    b = dec_round(np.tile(c1[0], K), np.tile(c1[1], K), k)
    return neural.predict(net, to_bits([a[0], a[1], b[0], b[1]])).reshape(K, m).mean(1)


def bayesian_key_search(net, c0, c1, mu, sd, rng, n=32, iters=5):
    all_k = np.arange(1 << 16, dtype=np.uint32)
    cand = rng.choice(1 << 16, n, replace=False).astype(np.uint32)
    tried, seen = [], []
    for _ in range(iters):
        r = mean_response(net, c0, c1, cand)
        tried.extend(cand.tolist()); seen.extend(r.tolist())
        # λ_k = Σ_i (m_i − μ[k_i ⊕ k])² / σ²[k_i ⊕ k] : 관측과 가장 잘 맞는 가설 키 k를 찾는다
        # TODO 2: 모든 가설 키 k(all_k)에 대해 λ_k = Σ (m_i − μ[k_i ⊕ k])² / σ[k_i ⊕ k]²를 lam에 구한다.
        raise NotImplementedError("TODO 2")
        cand = np.argsort(lam)[:n].astype(np.uint32)
    best = tried[int(np.argmax(seen))]
    return best, len(tried)


def verifier_search(net, c0, c1, key):
    """해밍 거리 2 이내의 키 137개를 모두 시험해 가장 좋은 것으로 옮긴다"""
    near = [key] + [key ^ (1 << i) for i in range(16)]
    near += [key ^ (1 << i) ^ (1 << j) for i in range(16) for j in range(i + 1, 16)]
    r = mean_response(net, c0, c1, near)
    return near[int(np.argmax(r))], len(near)


def main():
    rng = np.random.default_rng(6)
    print("[1] 팔 10개 중 하나만 보상 확률 0.55, 나머지 0.30. 5,000번 시도, 20번 평균")
    probs = [0.55] + [0.30] * 9
    for policy in ("균등", "UCB"):
        r = np.mean([bandit(policy, probs, 5000, rng) for _ in range(20)])
        print(f"    {policy}: 누적 후회 {r:.0f}")

    print("[2] BayesianKeySearch와 VerifierSearch (6라운드, 같은 키로 만든 Real 쌍 64개)")
    mu, sd = np.load("profile5.npy")
    net = neural.load(ROUNDS - 1)
    low = 0
    for trial in range(10):
        key = tuple(int(v) for v in rng.integers(0, 1 << 16, 4))
        c0, c1, k_last = make_pairs(64, key, rng)
        best, used = bayesian_key_search(net, c0, c1, mu, sd, rng)
        fixed, more = verifier_search(net, c0, c1, best)
        low += (fixed ^ k_last) & 0x1FFF == 0
        print(f"    시도 {trial + 1:2d}: 실제 키와의 XOR  베이지안 {best ^ k_last:04x} → 보정 후 {fixed ^ k_last:04x}  (시험한 후보 {used + more}개)")
    print(f"    아래 13비트를 맞힌 횟수 {low}/10. 전부 시험하면 후보 65,536개")


if __name__ == "__main__":
    main()
