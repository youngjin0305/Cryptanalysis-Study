"""6강 실습: 5라운드 SPECK 신경망 구별자의 가중치를 적은 비트로 줄인다. PTQ와 QAT(STE + LSQ)를 비교한다.

[1] 실수 구별자 (distinguisher.py가 처음에 학습해 nd5.pt로 저장)
[2] PTQ: 가중치를 출력 채널별 scale로 반올림만 한다 (8, 4, 3, 2비트, 삼진)
    대칭 2비트는 정수 −1, 0, 1만 쓰므로 삼진과 같고, scale의 시작값만 다르다
[3] QAT: 양자화한 가중치로 순전파하고, STE로 기울기를 흘려 2 에포크 미세조정한다. scale도 LSQ로 학습한다
실행: python lesson6_practice.py   (numpy, torch, speck.py, distinguisher.py 필요. 처음에는 구별자 학습까지 CPU에서 3분쯤)

풀이는 lesson6_solution.py에 있다.
"""
import copy

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

import distinguisher as D


def round_ste(x):
    """순전파는 반올림, 역전파는 기울기 1 (Straight-Through Estimator)"""
    # TODO 1: 값은 x.round()와 같고, 기울기는 x에서 그대로 흐르게 한다. 힌트: .detach()로 기울기를 끊는다
    raise NotImplementedError("TODO 1")


def grad_scale(s, g):
    """값은 s 그대로, 기울기만 g배 (LSQ가 scale의 학습 속도를 맞추는 방법)"""
    return (s - s * g).detach() + s * g


class QuantWeight(nn.Module):
    """nn.Conv1d나 nn.Linear를 감싸 가중치를 양자화해서 쓴다. 출력 채널마다 학습하는 scale s"""

    def __init__(self, layer, qmax):
        super().__init__()
        self.layer, self.qmax = layer, qmax
        w = layer.weight.detach().flatten(1)
        init = 1.4 * w.abs().mean(1) if qmax == 1 else w.abs().amax(1) / qmax  # 삼진은 TWN 방식으로 시작
        self.s = nn.Parameter(init.view(-1, *[1] * (layer.weight.dim() - 1)))

    def qweight(self):
        w = self.layer.weight
        s = grad_scale(self.s, 1 / np.sqrt(w[0].numel() * self.qmax))
        # TODO 2: w / s를 [−qmax, qmax]로 자르고, round_ste로 반올림한 뒤 s를 곱한다
        raise NotImplementedError("TODO 2")

    def forward(self, x):
        w = self.qweight()
        if isinstance(self.layer, nn.Conv1d):
            return F.conv1d(x, w, self.layer.bias, padding=self.layer.padding)
        return F.linear(x, w, self.layer.bias)


def wrap(net, qmax):
    """net 안의 모든 Conv1d, Linear를 QuantWeight로 바꾼 사본"""
    net = copy.deepcopy(net)
    for name, m in list(net.named_modules()):
        for child_name, child in list(m.named_children()):
            if isinstance(child, (nn.Conv1d, nn.Linear)):
                setattr(m, child_name, QuantWeight(child, qmax))
    return net


def qmax_of(bits):
    return 1 if bits == "삼진" else 2 ** (bits - 1) - 1


def label(bits):
    return "삼진 " if bits == "삼진" else f"{bits}비트"


def main():
    torch.manual_seed(6)
    rng = np.random.default_rng(6)
    net = D.load()
    Xt, yt = D.make_data(200_000, 5, rng)                   # 시험 데이터
    print(f"[1] 실수 구별자 정확도 {D.accuracy(net, Xt, yt):.4f}")

    print("[2] PTQ (가중치만, 반올림만)")
    for bits in [8, 4, 3, 2, "삼진"]:
        print(f"    {label(bits)}: {D.accuracy(wrap(net, qmax_of(bits)), Xt, yt):.4f}")

    print("[3] QAT (2 에포크 미세조정, 학습 데이터 50만 개)")
    X, y = D.make_data(500_000, 5, rng)
    for bits in [3, 2, "삼진"]:
        qnet = wrap(net, qmax_of(bits))
        D.fit(qnet, X, y, epochs=2, lr=1e-3, log=lambda *_: None)
        zero = np.mean([float((m.qweight() == 0).float().mean()) for m in qnet.modules() if isinstance(m, QuantWeight)])
        print(f"    {label(bits)}: {D.accuracy(qnet, Xt, yt):.4f}   0이 된 가중치 비율(층 평균) {zero:.1%}")


if __name__ == "__main__":
    main()
