"""Tổng hợp âm thanh thông báo cho KOTES bằng code (không dùng bản ghi của ai, không vướng bản quyền).

Chạy: python3 scripts/gen-sounds.py   (cần numpy)
Ra:   apps/mobile/assets/sounds/<id>.wav  (đóng vào app iOS/Android)
      public/sounds/<id>.wav              (nghe thử trên web)

WAV PCM 16-bit mono 22,05 kHz, dưới 5 giây (iOS giới hạn âm thanh thông báo 30 giây).
Tên file chỉ có chữ thường, số và gạch dưới vì Android dùng làm tên tài nguyên.
"""
from pathlib import Path
import wave

import numpy as np

SR = 22050
ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)  # cố định để chạy lại ra đúng file cũ


def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def partials(freq, spec, sec, start_phase=0.0):
    """spec: [(tỉ lệ tần số, biên độ, thời gian tắt dần tính bằng giây)]."""
    t = t_axis(sec)
    out = np.zeros_like(t)
    for ratio, amp, decay in spec:
        out += amp * np.sin(2 * np.pi * freq * ratio * t + start_phase) * np.exp(-t / decay)
    return out


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def place(buf, sound, at):
    i = int(at * SR)
    n = min(len(sound), len(buf) - i)
    buf[i : i + n] += sound[:n]


def dc_block(x, r=0.995):
    """Bỏ thành phần một chiều (lệch nền) để loa không bị "phụt"."""
    y = np.zeros_like(x)
    prev_x = prev_y = 0.0
    for i, v in enumerate(x):
        prev_y = v - prev_x + r * prev_y
        prev_x = v
        y[i] = prev_y
    return y


def finish(x, fade=0.25):
    x = dc_block(x - np.mean(x))
    n = int(fade * SR)
    x[-n:] *= np.linspace(1, 0, n) ** 2
    attack = int(0.004 * SR)
    x[:attack] *= np.linspace(0, 1, attack)
    # Cân độ to cho các tiếng nghe đều nhau, nhưng đỉnh không quá -1 dBFS.
    rms = np.sqrt(np.mean(x**2))
    return x * min(0.89 / np.max(np.abs(x)), 0.2 / rms)


def chuong_chua():
    """Chuông chùa: các bội âm không điều hòa của chuông đồng, ngân dài, hơi rung do hai tần số sát nhau."""
    # Loa điện thoại gần như câm dưới ~300 Hz: đặt âm chính ở 392 Hz, giữ bội âm cao đủ dày.
    f = 392.0
    spec = [(0.5, 0.45, 3.2), (1.0, 1.0, 2.6), (1.004, 0.5, 2.6), (1.19, 0.55, 1.8), (1.5, 0.4, 1.4),
            (2.0, 0.45, 1.0), (2.52, 0.3, 0.7), (3.01, 0.2, 0.5), (4.1, 0.12, 0.3)]
    x = partials(f, spec, 4.2)
    strike = lowpass(rng.standard_normal(int(0.03 * SR)), 2500) * np.exp(-t_axis(0.03) / 0.008)
    place(x, strike * 0.6, 0)
    return finish(x, 0.6)


def chieng():
    """Chiêng: âm trầm phồng lên rồi tỏa, có ánh kim do các bội âm đập vào nhau."""
    f = 247.0
    t = t_axis(4.2)
    swell = 1 - np.exp(-t / 0.06)
    spec = [(1.0, 0.45, 2.8), (1.007, 0.35, 2.8), (1.52, 0.8, 1.8), (2.03, 0.6, 1.4), (2.38, 0.45, 1.0),
            (3.17, 0.3, 0.7), (4.42, 0.18, 0.45)]
    x = partials(f, spec, 4.2) * swell
    mallet = lowpass(rng.standard_normal(int(0.05 * SR)), 900) * np.exp(-t_axis(0.05) / 0.015)
    place(x, mallet * 0.8, 0)
    return finish(x, 0.7)


def mo_go():
    """Mõ gỗ: ba tiếng gõ khô, ngắn, tiếng sau nhẹ hơn."""
    x = np.zeros(int(SR * 1.3))
    knock_t = t_axis(0.25)
    for k, (at, amp) in enumerate([(0.0, 1.0), (0.32, 0.85), (0.64, 0.7)]):
        tone = (np.sin(2 * np.pi * 640 * knock_t) * np.exp(-knock_t / 0.045)
                + 0.35 * np.sin(2 * np.pi * 1480 * knock_t) * np.exp(-knock_t / 0.02))
        click = lowpass(rng.standard_normal(len(knock_t)), 3000) * np.exp(-knock_t / 0.004) * 0.5
        place(x, amp * (tone + click), at)
    return finish(x, 0.15)


def chuong_gio():
    """Chuông gió: vài thanh kim loại cao chạm nhau theo gió, thang ngũ cung."""
    notes = [1046.5, 1174.7, 1318.5, 1568.0, 1760.0, 2093.0]
    x = np.zeros(int(SR * 3.2))
    at = 0.0
    for _ in range(9):
        f = rng.choice(notes)
        spec = [(1.0, 1.0, 1.1), (2.76, 0.4, 0.5), (5.4, 0.15, 0.2)]
        place(x, partials(f, spec, 1.6) * rng.uniform(0.5, 1.0), at)
        at += rng.uniform(0.12, 0.3)
    return finish(x, 0.6)


def pluck(freq, sec, bend_to=None, decay=0.996):
    """Dây gảy (Karplus–Strong). bend_to: nhấn nhá cuối nốt như đàn tranh."""
    n = int(SR * sec)
    period = SR / freq
    buf = rng.uniform(-1, 1, int(period) + 2)
    buf -= buf.mean()
    out = np.zeros(n)
    pos = 0.0
    for i in range(n):
        p = period
        if bend_to and i > n * 0.35:
            k = min(1.0, (i - n * 0.35) / (n * 0.25))
            p = SR / (freq + (bend_to - freq) * k)
        L = len(buf)
        j = int(pos) % L
        nxt = (j + 1) % L
        out[i] = buf[j]
        buf[j] = decay * 0.5 * (buf[j] + buf[nxt])
        pos += 1
        if pos >= p:
            pos -= p
    return out


def dan_tranh():
    """Đàn tranh: câu ngắn theo ngũ cung (Hò–Xự–Xang–Xê–Cống), nốt cuối nhấn lên."""
    phrase = [(523.3, 0.0, None), (587.3, 0.22, None), (698.5, 0.44, None), (784.0, 0.66, None),
              (880.0, 0.95, 932.3)]
    x = np.zeros(int(SR * 3.0))
    for f, at, bend in phrase:
        place(x, pluck(f, 2.0 if bend else 1.2, bend) * (1.0 if bend else 0.8), at)
    return finish(x, 0.5)


def sao_truc():
    """Sáo trúc: ba nốt có rung hơi và tiếng gió."""
    x = np.zeros(int(SR * 2.8))
    for f, at, dur in [(587.3, 0.0, 0.55), (698.5, 0.55, 0.45), (880.0, 1.0, 1.6)]:
        t = t_axis(dur)
        vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.4, 0, 1)
        phase = 2 * np.pi * np.cumsum(f * vib) / SR
        tone = np.sin(phase) + 0.25 * np.sin(2 * phase) + 0.08 * np.sin(3 * phase)
        breath = lowpass(rng.standard_normal(len(t)), 2200) * 0.08
        env = np.clip(t / 0.07, 0, 1) * np.clip((dur - t) / 0.12, 0, 1)
        place(x, (tone + breath) * env, at)
    return finish(x, 0.3)


SOUNDS = {
    "chuong_chua": chuong_chua,
    "chieng": chieng,
    "mo_go": mo_go,
    "chuong_gio": chuong_gio,
    "dan_tranh": dan_tranh,
    "sao_truc": sao_truc,
}


def write(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    data = (x * 32767).astype("<i2").tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data)


for name, fn in SOUNDS.items():
    x = fn()
    for d in (ROOT / "apps/mobile/assets/sounds", ROOT / "public/sounds"):
        write(d / f"{name}.wav", x)
    print(f"{name}: {len(x) / SR:.1f}s")
