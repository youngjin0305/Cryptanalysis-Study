"""5강 실습: 출력을 바꾸지 않는 변환으로 활성값의 이상치를 다룬다.

[1] 그냥 W8A8, W4A4
[2] SmoothQuant: 입력 채널 j를 s_j로 나누고 가중치에 s_j를 곱한다
[3] 회전: X와 W에 같은 직교 행렬 Q를 곱한다 (하다마르, 무작위 직교)
실행: python lesson5_practice.py   (numpy, qlib.py 필요. 몇 초)

풀이는 lesson5_solution.py에 있다.
"""
import numpy as np

from qlib import fake_quant, make_layer, rel_err


def wa_quant(x, w, wb, ab):
    """활성값은 토큰별, 가중치는 출력 채널별 scale로 양자화해 곱한다"""
    return fake_quant(x, ab, axis=1) @ fake_quant(w, wb, axis=1).T


def smooth_scales(x_cal, w, alpha):
    """s_j = max|X_j|^α / max|W_j|^(1−α)"""
    # TODO 1: 입력 채널별 활성값 최댓값(x_cal의 axis=0)과 가중치 최댓값(w의 axis=0)으로 s를 만든다
    raise NotImplementedError("TODO 1")


def hadamard(n):
    """실베스터 방식. n은 2의 거듭제곱. HHᵀ = I가 되도록 √n으로 나눈다"""
    h = np.array([[1.0]])
    # TODO 2: 길이가 n이 될 때까지 h를 [[h, h], [h, −h]]로 키운다(np.block). 마지막에 √n으로 나눈다
    raise NotImplementedError("TODO 2")


def peak_ratio(x):
    """토큰마다 (최댓값 / 평균 절댓값)의 평균. 클수록 한 값이 범위를 독차지한다"""
    a = np.abs(x)
    return float(np.mean(a.max(axis=1) / a.mean(axis=1)))


def main():
    x_cal, x, w, _ = make_layer()
    y = x @ w.T
    print(f"활성값의 (최댓값 / 평균 절댓값): {peak_ratio(x):.1f}")
    print("[1] 변환 없음")
    for wb, ab in [(8, 8), (4, 8), (4, 4)]:
        print(f"    W{wb}A{ab}: {rel_err(y, wa_quant(x, w, wb, ab)):.4f}")

    print("[2] SmoothQuant")
    for a in [0.0, 0.25, 0.5, 0.75, 1.0]:
        s = smooth_scales(x_cal, w, a)
        xs, ws = x / s, w * s
        assert np.allclose(xs @ ws.T, y)                    # 변환만 해서는 출력이 그대로다
        print(f"    α = {a:.2f}: W8A8 {rel_err(y, wa_quant(xs, ws, 8, 8)):.4f}  W4A4 {rel_err(y, wa_quant(xs, ws, 4, 4)):.4f}"
              f"  활성값 비율 {peak_ratio(xs):5.1f}")

    print("[3] 회전")
    d = x.shape[1]
    rots = {"하다마르": hadamard(d), "무작위 직교": np.linalg.qr(np.random.default_rng(5).standard_normal((d, d)))[0]}
    for name, qm in rots.items():
        xr, wr = x @ qm, w @ qm
        assert np.allclose(xr @ wr.T, y)
        print(f"    {name}: W8A8 {rel_err(y, wa_quant(xr, wr, 8, 8)):.4f}  W4A4 {rel_err(y, wa_quant(xr, wr, 4, 4)):.4f}"
              f"  활성값 비율 {peak_ratio(xr):5.1f}")
    s = smooth_scales(x_cal, w, 0.5)
    xr, wr = (x / s) @ rots["하다마르"], (w * s) @ rots["하다마르"]
    print(f"    SmoothQuant(α=0.5) 뒤 하다마르: W4A4 {rel_err(y, wa_quant(xr, wr, 4, 4)):.4f}")


if __name__ == "__main__":
    main()
