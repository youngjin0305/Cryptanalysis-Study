"""9강 실험: 양자화한 신경망 구별자가 얼마나 정확도를 잃는지, 그 차이가 우연이 아닌지 확인한다.

연구 실험의 뼈대다. CONFIG만 바꾸면 다른 비트, 다른 라운드로 같은 실험을 할 수 있다.
- 시험 데이터는 학습에 쓰지 않은 새 데이터 10⁶개
- 실수 모형과 양자화 모형이 같은 시험 데이터에서 맞고 틀린 것을 짝지어 비교한다(짝지은 z 검정)
- 비용은 곱셈-덧셈 수 × 가중치 비트 × 활성값 비트(BOPs)로 센다
- 설정과 결과를 JSON으로 남긴다
실행: python lesson9_experiment.py   (numpy, torch, speck.py, distinguisher.py, lesson6_solution.py 필요. CPU에서 2분쯤)
"""
import json
import time

import numpy as np
import torch
import torch.nn as nn

import distinguisher as D
from lesson6_solution import qmax_of, wrap

CONFIG = {"rounds": 5, "bits": [8, 6, 4, 3], "act_bits": 32, "n_test": 1_000_000, "seed": 9}


def macs(net):
    """Conv1d와 Linear의 곱셈-덧셈 수 (입력 하나당)"""
    total = 0
    for m in net.modules():
        if isinstance(m, nn.Conv1d):
            total += m.weight.numel() * 16                   # 길이 16인 입력의 모든 자리에 적용
        elif isinstance(m, nn.Linear):
            total += m.weight.numel()
    return total


@torch.no_grad()
def correct(net, X, y, batch=1 << 16):
    net.eval()
    return torch.cat([((net(X[i:i + batch]) > 0).float() == y[i:i + batch]) for i in range(0, len(X), batch)]).numpy()


def main():
    t0 = time.time()
    torch.manual_seed(CONFIG["seed"])
    net = D.load(CONFIG["rounds"])
    X, y = D.make_data(CONFIG["n_test"], CONFIG["rounds"], np.random.default_rng(CONFIG["seed"]))
    base = correct(net, X, y)
    n_mac = macs(net)
    rows = [{"bits": 32, "acc": float(base.mean()), "bops": n_mac * 32 * CONFIG["act_bits"]}]
    print(f"실수 모형: 정확도 {base.mean():.4f}, 곱셈-덧셈 {n_mac:,}회")
    for b in CONFIG["bits"]:
        c = correct(wrap(net, qmax_of(b)), X, y)
        d = base.astype(float) - c                           # 짝지은 차이: 1, 0, −1
        z = d.mean() / (d.std(ddof=1) / np.sqrt(len(d))) if d.std() > 0 else 0.0
        row = {"bits": b, "acc": float(c.mean()), "drop": float(d.mean()), "z": float(z),
               "bops": n_mac * b * CONFIG["act_bits"]}
        rows.append(row)
        print(f"  {b}비트: 정확도 {row['acc']:.4f}, 손실 {100 * row['drop']:.2f}%p, z = {z:.1f}, BOPs 비율 {b / 32:.3f}")
    out = {"config": CONFIG, "results": rows, "seconds": round(time.time() - t0, 1)}
    with open("lesson9_result.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("결과를 lesson9_result.json에 저장했습니다.")


if __name__ == "__main__":
    main()
