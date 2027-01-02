"""4강 실습: 학습 후 양자화(PTQ). 가장 가까운 값으로 반올림(RTN)과 GPTQ, AWQ를 비교한다.

[1] RTN: 가중치마다 가장 가까운 격자점
[2] GPTQ: 한 열씩 양자화하고, 생긴 오차를 아직 양자화하지 않은 열이 갚게 한다
[3] 열 순서 바꾸기: 헤시안 대각이 큰 열부터
[4] AWQ: 활성값이 큰 입력 채널의 가중치를 키워서 양자화한다
실행: python lesson4_practice.py   (numpy, qlib.py 필요. 10초쯤)

풀이는 lesson4_solution.py에 있다.
"""
import numpy as np

from qlib import make_layer, rel_err


def row_scale(w, bits):
    """출력 채널(행)마다 scale 하나. 원래 가중치로 정하고 GPTQ 도중에는 바꾸지 않는다"""
    return np.abs(w).max(axis=1, keepdims=True) / (2 ** (bits - 1) - 1)


def q(w, s, bits):
    m = 2 ** (bits - 1) - 1
    return np.clip(np.round(w / s), -m, m) * s


def rtn(w, bits):
    return q(w, row_scale(w, bits), bits)


def gptq(w, x_cal, bits, order=None, damp=0.01):
    """w: (출력, 입력), x_cal: (n, 입력). 층 출력 오차 ||X Wᵀ − X Ŵᵀ||²를 줄인다"""
    w = w.copy()
    h = x_cal.T @ x_cal                                   # 헤시안 (2를 빼도 결과는 같다)
    h += damp * np.mean(np.diag(h)) * np.eye(len(h))      # 역행렬이 안정하도록 대각을 조금 키운다
    if order is not None:                                 # 열 순서를 바꿨다가 마지막에 되돌린다
        w, h = w[:, order], h[np.ix_(order, order)]
    s = row_scale(w, bits)
    u = np.linalg.cholesky(np.linalg.inv(h)).T            # H⁻¹ = Uᵀ U, U는 위삼각
    wq = np.zeros_like(w)
    for i in range(w.shape[1]):
        # TODO 1: i번째 열을 q(...)로 양자화해 wq[:, i]에 넣는다
        # TODO 2: 오차 (w[:, i] − wq[:, i])를 u[i, i]로 나눈 err를 구한다
        # TODO 3: 남은 열 w[:, i+1:]에서 err와 u[i, i+1:]의 외적을 뺀다
        raise NotImplementedError("TODO 1~3")
    if order is not None:
        wq = wq[:, np.argsort(order)]
    return wq


def awq(w, x_cal, bits, grid=21):
    """입력 채널 j의 scale s_j = (평균 |x_j|)^α. W·diag(s)를 양자화하고 X·diag(1/s)를 곱한다"""
    mag = np.abs(x_cal).mean(axis=0)
    y = x_cal @ w.T
    best = (np.inf, None, None)
    for a in np.linspace(0, 1, grid):
        sc = mag ** a
        sc /= np.sqrt(sc.max() * sc.min())
        # TODO 4: 가중치의 입력 채널(열)에 sc를 곱해 rtn으로 양자화하고, 다시 sc로 나눠 wq를 만든다
        raise NotImplementedError("TODO 4")
        e = rel_err(y, x_cal @ wq.T)
        if e < best[0]:
            best = (e, a, wq)
    return best[2], best[1]


def main():
    x_cal, x_test, w, _ = make_layer()
    y = x_test @ w.T
    print("시험 데이터에서 잰 출력 상대 오차 (가중치만 양자화, 출력 채널별 scale)")
    print("    방법            4비트    3비트")
    res = {}
    for name, f in [("RTN", lambda b: rtn(w, b)),
                    ("GPTQ", lambda b: gptq(w, x_cal, b)),
                    ("GPTQ, 큰 열 먼저", lambda b: gptq(w, x_cal, b, order=np.argsort(-np.diag(x_cal.T @ x_cal)))),
                    ("AWQ", lambda b: awq(w, x_cal, b)[0])]:
        res[name] = [rel_err(y, x_test @ f(b).T) for b in (4, 3)]
        print(f"    {name:<14} {res[name][0]:.4f}   {res[name][1]:.4f}")
    print(f"    AWQ가 고른 α: 4비트 {awq(w, x_cal, 4)[1]:.2f}, 3비트 {awq(w, x_cal, 3)[1]:.2f}")
    wq = gptq(w, x_cal, 4)
    print(f"[확인] GPTQ는 가중치 자체의 오차가 RTN보다 큰데도 출력 오차는 작다: "
          f"가중치 오차 RTN {rel_err(w, rtn(w, 4)):.4f}, GPTQ {rel_err(w, wq):.4f}")


if __name__ == "__main__":
    main()
