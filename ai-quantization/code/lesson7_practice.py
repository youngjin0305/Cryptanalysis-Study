"""7강 실습: 4비트 수 형식과 블록 scale, KV 캐시 양자화.

[1] 4비트 값 16개를 어디에 둘까: INT4, FP4(E2M1), NF4
[2] 블록 scale: MXFP4(원소 32개, 2의 거듭제곱 scale)와 NVFP4(원소 16개, FP8 scale)
[3] KV 캐시 2비트: 키는 채널별, 값은 토큰별이 낫다 (KIVI)
실행: python lesson7_practice.py   (numpy만 필요. 10초쯤)

풀이는 lesson7_solution.py에 있다.
"""
from statistics import NormalDist

import numpy as np

INT4 = np.arange(-7, 8) / 7                                   # 대칭 INT4 (−8은 쓰지 않음)
E2M1 = np.array([0, .5, 1, 1.5, 2, 3, 4, 6])
FP4 = np.concatenate([-E2M1[1:][::-1], E2M1]) / 6            # FP4 E2M1, 최댓값 6을 1로 맞춤


def nf4_grid(offset=0.9677):
    """정규분포의 분위수에 값을 놓는다. 음수 7개, 0, 양수 8개 (QLoRA의 NF4)"""
    inv = NormalDist().inv_cdf
    pos = [inv(p) for p in np.linspace(offset, 0.5, 9)[:-1]]
    neg = [-inv(p) for p in np.linspace(offset, 0.5, 8)[:-1]]
    v = np.sort(np.array(pos + neg + [0.0]))
    return v / np.abs(v).max()


NF4 = nf4_grid()


def to_grid(x, grid):
    """각 값을 grid에서 가장 가까운 값으로"""
    # TODO 1: x의 각 원소와 grid의 모든 값의 거리를 구해(x[..., None] − grid) 가장 가까운 grid 값을 고른다
    raise NotImplementedError("TODO 1")


def block_quant(x, grid, block, scale_fn):
    """x를 block개씩 묶고, 묶음마다 scale을 정해 grid로 양자화한다. grid의 최댓값은 1"""
    b = x.reshape(-1, block)
    s = scale_fn(np.abs(b).max(axis=1, keepdims=True))
    return (to_grid(b / s, grid) * s).reshape(x.shape)


def e4m3(v):
    """양수 v를 FP8 E4M3로 반올림 (가수 3비트, 최솟값 지수 −6, 최댓값 448)"""
    e = np.clip(np.floor(np.log2(np.maximum(v, 2.0 ** -9))), -6, 8)
    step = 2.0 ** (e - 3)
    return np.minimum(np.round(v / step) * step, 448)


def mse(a, b):
    return float(np.mean((a - b) ** 2))


def main():
    rng = np.random.default_rng(7)
    g = rng.standard_normal(1 << 20)
    print("[1] 정규분포 값을 64개씩 묶어 absmax scale로 4비트 양자화한 MSE")
    for name, grid in [("INT4", INT4), ("FP4 E2M1", FP4), ("NF4", NF4)]:
        print(f"    {name:<9} {mse(g, block_quant(g, grid, 64, lambda m: m)):.5f}")

    print("[2] 블록 scale 형식 (FP4 E2M1 값)")
    heavy = rng.standard_t(3, 1 << 20)
    # TODO 2: 블록 최댓값 m보다 작지 않은 가장 작은 2의 거듭제곱을 scale로 쓴다(np.log2, np.ceil)
    mx = None
    if mx is None:
        raise NotImplementedError("TODO 2")
    nv = lambda m: e4m3(m)                                    # scale을 E4M3로 반올림
    for name, x in [("정규분포", g), ("꼬리가 두꺼운 분포(t, 자유도 3)", heavy)]:
        print(f"    {name}")
        for label, blk, fn, bits in [("MXFP4 (블록 32)", 32, mx, 4 + 8 / 32), ("NVFP4 (블록 16)", 16, nv, 4 + 8 / 16),
                                      ("FP4, scale 정확 (블록 16)", 16, lambda m: m, None)]:
            err = mse(x, block_quant(x, FP4, blk, fn)) / np.mean(x ** 2)
            print(f"      {label:<24} 상대 MSE {err:.4f}" + (f"  값 하나당 {bits}비트" if bits else ""))

    print("[3] KV 캐시 2비트: 토큰 512개, 채널 64개. 키에는 늘 큰 채널 4개가 있다")
    t, d = 512, 64
    k = rng.standard_normal((t, d))
    k[:, [3, 17, 40, 51]] *= 12
    v = rng.standard_normal((t, d))
    qv = rng.standard_normal((32, d))                         # 질의 32개
    scores = qv @ k.T / np.sqrt(d)

    def asym2(x, axis):
        # TODO 3: axis를 따라 최솟값 lo와 최댓값 hi를 구하고, [lo, hi]를 2비트(값 4개)로 나눈 격자에 반올림한다
        raise NotImplementedError("TODO 3")

    for name, axis in [("토큰별", 1), ("채널별", 0)]:
        ks, vs = asym2(k, axis), asym2(v, axis)
        se = np.linalg.norm(scores - qv @ ks.T / np.sqrt(d)) / np.linalg.norm(scores)
        print(f"    {name}: 키 → 점수 오차 {se:.3f}   값 오차 {np.linalg.norm(v - vs) / np.linalg.norm(v):.3f}")


if __name__ == "__main__":
    main()
