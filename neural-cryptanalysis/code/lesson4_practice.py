"""4강 실습: 신경망 구별자를 제대로 평가한다.

[1] 시험 데이터로 정확도, TPR, TNR과 그 오차 범위
[2] 여러 쌍의 점수를 로그 오즈로 더하면 정확도가 얼마나 오르나
[3] Real differences 실험: 차분이 같은 쌍끼리도 구별하나
실행: python3 lesson4_practice.py   (numpy, torch, speck.py, neural.py 필요)

풀이는 lesson4_solution.py에 있다.
"""
import numpy as np

import neural
from speck import encrypt, expand_key, random_keys, to_bits


def rates(z, y):
    """정확도, TPR(Real을 Real이라 한 비율), TNR(Random을 Random이라 한 비율)"""
    # TODO 1: 0.5보다 크면 Real로 판정하고 정확도, TPR, TNR을 돌려준다.
    raise NotImplementedError("TODO 1")


def combined_accuracy(net, rounds, k, trials, rng):
    """같은 키로 만든 k쌍의 로그 오즈를 더해 Real/Random을 판정한 정확도"""
    correct = 0
    for label in (1, 0):
        X, _ = real_or_random(trials * k, rounds, rng, label, same_key_groups=k)
        z = np.clip(neural.predict(net, X), 1e-6, 1 - 1e-6)
        # TODO 2: z를 로그 오즈 log2(z / (1 − z))로 바꾸고, k개씩 묶어 더해 s에 넣는다.
        raise NotImplementedError("TODO 2")
        correct += ((s > 0) == bool(label)).sum()
    return correct / (2 * trials)


def real_or_random(n, rounds, rng, label, same_key_groups=1):
    """모두 Real(label=1)이거나 모두 Random(label=0)인 쌍 n개. same_key_groups개씩 같은 키"""
    keys = [np.repeat(k[: n // same_key_groups], same_key_groups) for k in random_keys(n, rng)]
    ks = expand_key(keys, rounds)
    p0l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    if label:
        p1l, p1r = p0l ^ neural.DIFF[0], p0r ^ neural.DIFF[1]
    else:
        p1l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
        p1r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    c0, c1 = encrypt(p0l, p0r, ks), encrypt(p1l, p1r, ks)
    return to_bits([c0[0], c0[1], c1[0], c1[1]]), np.full(n, label)


def real_differences_data(n, rounds, rng):
    """Random 쪽도 Real 쌍이지만 두 암호문에 같은 무작위 값 M을 XOR한다. 차분은 그대로다"""
    X, y = neural.make_data(n, rounds, rng)
    ks = expand_key(random_keys(n, rng), rounds)
    p0l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    c0 = encrypt(p0l, p0r, ks)
    c1 = encrypt(p0l ^ neural.DIFF[0], p0r ^ neural.DIFF[1], ks)
    ml = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    mr = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    masked = y == 0
    # TODO 3: 레이블이 0인 자리만 두 암호문 c0, c1에 같은 마스크 (ml, mr)을 XOR한다.
    raise NotImplementedError("TODO 3")
    return to_bits([c0[0], c0[1], c1[0], c1[1]]), y


def main():
    rng = np.random.default_rng(4)
    rounds = 5
    net = neural.load(rounds)

    print("[1] 시험 데이터 100만 개")
    X, y = neural.make_data(1_000_000, rounds, rng)
    acc, tpr, tnr = rates(neural.predict(net, X), y)
    err = 2 * np.sqrt(acc * (1 - acc) / len(y))   # 정규 근사로 구한 약 95% 오차 범위
    print(f"    정확도 {acc:.4f} ± {err:.4f}, TPR {tpr:.4f}, TNR {tnr:.4f}")

    print("[2] k쌍의 로그 오즈를 더한 판정")
    for k in (1, 2, 4, 8):
        print(f"    k = {k}: 정확도 {combined_accuracy(net, rounds, k, 20000, rng):.4f}")

    print("[3] Real differences 실험 (N5를 이 데이터로 더 학습한다)")
    Xr, yr = real_differences_data(2_000_000, rounds, rng)
    Xv, yv = real_differences_data(200_000, rounds, rng)
    net2 = neural.load(rounds)   # 처음부터 학습하면 오래 걸린다. 이미 학습한 N5에서 출발한다
    neural.fit(net2, Xr, yr, Xv, yv, epochs=4)
    print(f"    차분만 보는 구별자라면 0.5. 신경망: {neural.accuracy(net2, Xv, yv):.4f}")


if __name__ == "__main__":
    main()
