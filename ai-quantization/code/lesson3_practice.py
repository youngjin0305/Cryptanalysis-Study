"""3강 실습: scale을 나누는 단위(세분도)와 이상치 채널이 오차에 주는 영향.

[1] 가중치 4비트: 텐서 하나, 출력 채널별, 그룹별 scale
[2] 활성값 8비트: 이상치 채널이 있으면 텐서 하나의 scale이 평범한 채널을 뭉갠다
[3] LLM.int8(): 이상치 채널만 16비트로 따로 계산한다
실행: python lesson3_practice.py   (numpy, qlib.py 필요. 몇 초)

풀이는 lesson3_solution.py에 있다.
"""
import numpy as np

from qlib import fake_quant, group_quant, make_layer, rel_err


def int8_decomp(x, w, threshold):
    """값이 threshold를 넘는 입력 채널은 그대로 두고, 나머지만 8비트로 곱한다"""
    big = np.abs(x).max(axis=0) > threshold  # 이상치 채널이면 True
    # TODO 1: big인 채널끼리는 그대로 곱하고(y_big), 나머지 채널은 활성값을 토큰별(axis=1),
    #         가중치를 출력 채널별(axis=1)로 8비트 fake_quant한 뒤 곱한다(y_small).
    #         (y_big + y_small, 이상치 채널 수)를 돌려준다
    raise NotImplementedError("TODO 1")


def main():
    _, x, w, idx = make_layer()
    y = x @ w.T
    print(f"입력 {x.shape}, 가중치 {w.shape}, 이상치 채널 {sorted(idx.tolist())}")

    print("[1] 가중치만 4비트 (활성값은 그대로)")
    # TODO 2: 값 하나당 비트를 채운다. scale은 16비트이고, scale 하나를 값 몇 개가 함께 쓰는지 생각한다
    rows = [("텐서 하나", fake_quant(w, 4), None),
            ("출력 채널별", fake_quant(w, 4, axis=1), None),
            ("그룹 128", group_quant(w, 4, 128), None),
            ("그룹 32", group_quant(w, 4, 32), None)]
    if rows[0][2] is None:
        raise NotImplementedError("TODO 2")
    for name, wq, bits in rows:
        print(f"    {name:<8} 출력 오차 {rel_err(y, x @ wq.T):.4f}  값 하나당 비트 {bits:.3f}")

    print("[2] 활성값만 8비트 (가중치는 그대로)")
    normal = np.setdiff1d(np.arange(x.shape[1]), idx)
    for name, axis in [("텐서 하나", None), ("토큰별", 1), ("채널별", 0)]:
        xq = fake_quant(x, 8, axis=axis)
        zero = np.mean(xq[:, normal] == 0)
        print(f"    {name:<8} 출력 오차 {rel_err(y, xq @ w.T):.4f}  평범한 채널 값 중 0이 된 비율 {zero:.1%}")
    print("    (채널별 scale은 행렬곱 안에서 합칠 수 없어 실제로는 쓰기 어렵다. 본문 3절)")

    print("[3] W8A8 (둘 다 8비트, 가중치는 출력 채널별, 활성값은 토큰별)")
    y8 = fake_quant(x, 8, axis=1) @ fake_quant(w, 8, axis=1).T
    print(f"    그냥 8비트      출력 오차 {rel_err(y, y8):.4f}")
    y_mix, k = int8_decomp(x, w, threshold=6.0)
    print(f"    LLM.int8() 방식 출력 오차 {rel_err(y, y_mix):.4f}  (16비트로 남긴 채널 {k}개)")


if __name__ == "__main__":
    main()
