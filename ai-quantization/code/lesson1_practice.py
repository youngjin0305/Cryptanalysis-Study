"""1강 실습: 양자화가 줄이는 비용을 수로 계산한다.

[1] 모델 크기: 파라미터 수 × 비트 수
[2] 한 토큰을 만드는 시간의 하한: 가중치를 메모리에서 한 번 읽는 시간
[3] 16비트 부동소수점의 비트를 뜯어보기 (FP16, BF16)
실행: python lesson1_practice.py   (numpy만 필요. 1초 안에 끝남)

풀이는 lesson1_solution.py에 있다.
"""
import warnings

import numpy as np

warnings.filterwarnings("ignore", "overflow")  # [3]에서 일부러 넘치게 한다

GB = 1e9


def model_bytes(params, bits):
    # TODO 1: 파라미터 params개를 각각 bits비트로 저장할 때의 바이트 수
    raise NotImplementedError("TODO 1")


def tokens_per_sec(params, bits, bandwidth_gbs):
    """배치 1에서 토큰 하나를 만들려면 가중치 전체를 한 번 읽어야 한다. 그 시간의 역수가 상한"""
    # TODO 2: 1초에 bandwidth_gbs × 10⁹ 바이트를 읽을 수 있다. 토큰 하나에 가중치 전체를 한 번 읽는다
    raise NotImplementedError("TODO 2")


def fp16_fields(x):
    u = int(np.array(x, dtype=np.float16).view(np.uint16))  # FP16의 비트를 정수로 읽는다
    # TODO 3: 맨 위 1비트가 부호, 다음 5비트가 지수, 아래 10비트가 가수다. 세 값을 돌려준다
    raise NotImplementedError("TODO 3")


def bf16_fields(x):
    # BF16은 FP32의 위쪽 16비트다. 여기서는 반올림하지 않고 잘라 낸다
    u = int(np.array(x, dtype=np.float32).view(np.uint32)) >> 16
    return u >> 15, (u >> 7) & 0xFF, u & 0x7F


def main():
    print("[1] 가중치 크기 (GB)")
    sizes = {"8B": 8e9, "70B": 70e9, "405B": 405e9}
    fmts = {"FP32": 32, "BF16": 16, "INT8": 8, "INT4": 4}
    print("    모델  " + "".join(f"{k:>9}" for k in fmts))
    for name, p in sizes.items():
        print(f"    {name:>5} " + "".join(f"{model_bytes(p, b) / GB:9.1f}" for b in fmts.values()))

    print("[2] 대역폭 1,000 GB/s에서 8B 모델이 1초에 만드는 토큰 수의 상한 (배치 1)")
    for k, b in fmts.items():
        print(f"    {k:>5}: {tokens_per_sec(8e9, b, 1000):6.1f} 토큰/초")

    print("[3] FP16과 BF16의 비트 (부호, 지수, 가수)")
    for x in [1.0, 0.1, 65504.0, 1000.0]:
        s, e, m = fp16_fields(x)
        t, f, n = bf16_fields(x)
        print(f"    {x:>8}: FP16 ({s}, {e:05b}, {m:010b}) = {float(np.float16(x))!r:<16}"
              f" BF16 ({t}, {f:08b}, {n:07b})")
    print("    FP16 최댓값:", float(np.finfo(np.float16).max), " 1000 근처 간격:", float(np.spacing(np.float16(1000))))
    print("    FP16로 70000을 나타내면:", float(np.float16(70000)), "(넘쳐서 무한대)")


if __name__ == "__main__":
    main()
