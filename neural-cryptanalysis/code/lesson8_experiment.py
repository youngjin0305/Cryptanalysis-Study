"""8강: 논문에 넣을 실험의 뼈대.

예시 질문: "5라운드 SPECK-32/64에서 입력 차분 (0040, 0000)이 (0020, 0000)보다 좋은 구별자를 만드는가?"
지켜야 할 것
  1. 학습, 검증, 시험 데이터를 따로 만든다. 시험 데이터는 마지막에 한 번만 쓴다.
  2. 시드를 바꿔 여러 번 학습하고 평균과 표준편차를 적는다.
  3. 0.5와의 차이, 두 설정의 차이가 우연인지 확인한다.
  4. 설정과 결과를 파일로 남긴다.
실행: python3 lesson8_experiment.py   (numpy, torch, speck.py, neural.py 필요. CPU에서 2분쯤)
"""
import json
import math
import time

import numpy as np
import torch

import neural

CONFIG = {
    "cipher": "SPECK-32/64", "rounds": 5,
    "diffs": {"A": [0x0040, 0x0000], "B": [0x0020, 0x0000]},
    "seeds": [0, 1, 2], "n_train": 500_000, "n_val": 100_000, "n_test": 1_000_000, "epochs": 3,
}


def z_vs_half(acc, n):
    """정확도가 0.5와 다른지: z = (acc − 0.5) / √(0.25 / n)"""
    return (acc - 0.5) / math.sqrt(0.25 / n)


def main():
    c = CONFIG
    results = {}
    for name, diff in c["diffs"].items():
        accs = []
        for seed in c["seeds"]:
            rng = np.random.default_rng(1000 * seed + 7)
            torch.manual_seed(seed)
            X, y = neural.make_data(c["n_train"], c["rounds"], rng, diff)
            Xv, yv = neural.make_data(c["n_val"], c["rounds"], rng, diff)
            net = neural.fit(neural.GohrNet(), X, y, Xv, yv, c["epochs"], log=lambda s: None)
            test_rng = np.random.default_rng(999_000 + seed)        # 시험 데이터는 따로 만든 난수로
            Xt, yt = neural.make_data(c["n_test"], c["rounds"], test_rng, diff)
            accs.append(neural.accuracy(net, Xt, yt))
        m, s = float(np.mean(accs)), float(np.std(accs, ddof=1))
        results[name] = {"diff": [f"{d:04x}" for d in diff], "test_acc": accs, "mean": m, "std": s,
                         "z_vs_0.5": z_vs_half(min(accs), c["n_test"])}
        print(f"차분 {name} ({diff[0]:04x}, {diff[1]:04x}): 시험 정확도 {m:.4f} ± {s:.4f}  (시드 {len(accs)}개)")
    a, b = results["A"], results["B"]
    # 두 설정의 평균 차이를 시드 사이의 흔들림과 비교한다(Welch t 통계량)
    t = (a["mean"] - b["mean"]) / math.sqrt(a["std"] ** 2 / 3 + b["std"] ** 2 / 3 + 1e-12)
    print(f"A − B = {a['mean'] - b['mean']:+.4f}, t = {t:.1f}")
    out = {"config": c, "results": results, "torch": torch.__version__, "time": time.strftime("%Y-%m-%d %H:%M")}
    with open("lesson8_results.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("설정과 결과를 lesson8_results.json에 저장했습니다.")


if __name__ == "__main__":
    main()
