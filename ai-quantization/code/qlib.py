"""양자화 실습의 공용 부품. numpy만 있으면 된다.

2강에서 직접 만드는 quantize, dequantize를 정리해 둔 파일이다. 3강부터 불러 쓴다.
"""
import numpy as np


def sym_quant(x, bits, axis=None, clip=1.0):
    """대칭 균일 양자화. 정수 q와 scale s를 돌려준다. x ≈ s * q

    axis=None이면 텐서 전체가 scale 하나를 쓰고, axis를 주면 그 축을 따라 최댓값을 구해
    나머지 축마다 scale을 따로 둔다(예: 가중치 (출력, 입력)에서 axis=1이면 출력 채널별 scale).
    """
    qmax = 2 ** (bits - 1) - 1
    m = np.max(np.abs(x), axis=axis, keepdims=axis is not None)
    s = np.maximum(clip * m, 1e-12) / qmax
    q = np.clip(np.round(x / s), -qmax, qmax)
    return q, s


def fake_quant(x, bits, axis=None, clip=1.0):
    """양자화했다가 곧바로 실수로 되돌린 값. 정확도를 잴 때 쓴다"""
    q, s = sym_quant(x, bits, axis, clip)
    return q * s


def group_quant(w, bits, group):
    """가중치 (출력, 입력)의 입력 축을 group개씩 잘라 묶음마다 scale을 둔다"""
    out, d = w.shape
    g = w.reshape(out, d // group, group)
    return fake_quant(g, bits, axis=2).reshape(out, d)


def rel_err(y, y_hat):
    """상대 오차 ||y − ŷ|| / ||y||"""
    return float(np.linalg.norm(y - y_hat) / np.linalg.norm(y))


def make_layer(d=256, d_out=256, n=4096, outliers=4, scale=30.0, seed=0):
    """LLM 한 층을 흉내 낸 입력 X (n, d)와 가중치 W (d_out, d).

    - 입력 채널끼리 상관이 있다(실제 활성값처럼). 그래서 GPTQ가 쓸 정보가 생긴다.
    - 몇몇 채널은 다른 채널보다 scale배 크다. LLM 활성값의 이상치 채널을 흉내 낸 것이다.
    앞쪽 절반은 보정용, 뒤쪽 절반은 시험용으로 쓴다.
    """
    rng = np.random.default_rng(seed)
    mix = rng.standard_normal((d, d)) / np.sqrt(d)
    mix = mix @ np.diag(np.linspace(1.0, 0.2, d)) @ rng.standard_normal((d, d)) / np.sqrt(d) + 0.6 * np.eye(d)
    x = rng.standard_normal((n, d)) @ mix
    x /= x.std(axis=0)
    idx = rng.choice(d, outliers, replace=False)
    x[:, idx] *= scale
    w = rng.standard_normal((d_out, d)) / np.sqrt(d)
    return x[: n // 2], x[n // 2:], w, idx
