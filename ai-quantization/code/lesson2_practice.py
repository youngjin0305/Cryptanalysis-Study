"""2강 실습: 균일 양자화를 직접 만들고 오차를 잰다.

[1] 대칭, 비대칭 양자화 함수
[2] 비트를 하나 늘리면 신호 대 잡음비(SQNR)가 약 6 dB 오른다
[3] 0 이상인 값(ReLU 출력)에서는 비대칭이 낫다
[4] 클리핑 범위 찾기: 종 모양 분포에서는 최댓값보다 좁게 자르는 편이 낫다
실행: python lesson2_practice.py   (numpy만 필요. 몇 초)

풀이는 lesson2_solution.py에 있다.
"""
import numpy as np


def quant_sym(x, bits, clip_val):
    """[−clip_val, clip_val]을 정수 −(2^(b−1)−1) ~ 2^(b−1)−1에 놓는다. (정수, scale)"""
    qmax = 2 ** (bits - 1) - 1
    # TODO 1: scale s를 정하고, x / s를 반올림한 뒤 [−qmax, qmax]로 자른다
    raise NotImplementedError("TODO 1")


def quant_asym(x, bits, lo, hi):
    """[lo, hi]를 정수 0 ~ 2^b−1에 놓는다. 실수 0이 정확히 정수 z에 오도록 z를 반올림한다. (정수, scale, zero-point)"""
    n = 2 ** bits - 1
    # TODO 2: 범위 hi − lo를 n칸으로 나눠 s를 정하고, lo가 정수 0에 오도록 z를 정한다.
    #         q = round(x / s) + z를 [0, n]으로 자른다
    raise NotImplementedError("TODO 2")


def dq_sym(x, bits, clip_val):
    q, s = quant_sym(x, bits, clip_val)
    return q * s


def sqnr_db(x, x_hat):
    return 10 * np.log10(np.mean(x ** 2) / np.mean((x - x_hat) ** 2))


def main():
    rng = np.random.default_rng(2)
    print("[1] 작은 예: x = [-1.5, -0.2, 0, 0.4, 2.7], 4비트")
    x = np.array([-1.5, -0.2, 0.0, 0.4, 2.7])
    q, s = quant_sym(x, 4, np.abs(x).max())
    print(f"    대칭:   scale {s:.4f}, 정수 {q.astype(int)}, 복원 {np.round(q * s, 3)}")
    q, s, z = quant_asym(x, 4, x.min(), x.max())
    print(f"    비대칭: scale {s:.4f}, zero-point {int(z)}, 정수 {q.astype(int)}, 복원 {np.round((q - z) * s, 3)}")

    print("[2] 균등분포 U(−1, 1)의 SQNR")
    u = rng.uniform(-1, 1, 1_000_000)
    for b in [2, 4, 6, 8]:
        q, s = quant_sym(u, b, 1.0)
        print(f"    {b}비트: {sqnr_db(u, q * s):5.1f} dB")

    print("[3] ReLU 출력(반정규분포)을 4비트로")
    r = np.abs(rng.standard_normal(1_000_000))
    q, s = quant_sym(r, 4, r.max())
    print(f"    대칭   MSE {np.mean((r - q * s) ** 2):.5f}  (음수 쪽 정수 절반을 버린다)")
    q, s, z = quant_asym(r, 4, 0.0, r.max())
    print(f"    비대칭 MSE {np.mean((r - (q - z) * s) ** 2):.5f}")

    print("[4] 4비트 대칭 양자화에서 클리핑 값 c에 따른 MSE (표준편차 1)")
    data = {"정규분포": rng.standard_normal(200_000), "라플라스": rng.laplace(0, 1 / np.sqrt(2), 200_000)}
    for name, v in data.items():
        cs = np.linspace(0.5, np.abs(v).max(), 300)
        errs = [np.mean((v - dq_sym(v, 4, c)) ** 2) for c in cs]
        best = cs[int(np.argmin(errs))]
        full = errs[-1]
        print(f"    {name}: 최댓값 {np.abs(v).max():.2f}로 자르면 MSE {full:.4f}, 가장 좋은 c = {best:.2f}에서 MSE {min(errs):.4f}")


if __name__ == "__main__":
    main()
