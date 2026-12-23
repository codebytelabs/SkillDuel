#!/usr/bin/env python3
"""
SkillDuel Custom Soundtrack Composer (124 BPM, D Dorian / D Minor)
Swiss Chrono-Lab Telemetry: mechanical chronograph ticks, tight 909/808 kick,
sidechained sub-bass + analog pluck arp, filtered noise risers, stereo widen,
and FFmpeg mastering into 192kbps MP3 + per-frame RMS envelope JSON (30fps).
"""

from __future__ import annotations

import json
import math
import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 44100
DURATION = 25.2
N = int(SR * DURATION)
BPM = 124.0
BEAT = 60.0 / BPM  # 0.483871s
BAR = BEAT * 4.0   # 1.935484s

# Exact scene cut timestamps matching brag-plan.md (snapped close to 124 BPM grid)
# Scene 1: 0.0 - 2.8s (Hook: Chronograph ticks + tension riser)
# Scene 2: 2.8 - 6.2s (Hero Entry: Kick & Sub Drop!)
# Scene 3: 6.2 - 11.2s (3 Live Arenas Fast-Cut Montage: Full groove + Modular Arp!)
# Scene 4: 11.2 - 14.4s (Anti-Cheat & 8s Ghost: Half-time breakdown + chrono ticks + riser)
# Scene 5: 14.4 - 18.6s (6 Division Badges -> Rank Card: Peak energy drop + bright fifths)
# Scene 6: 18.6 - 22.0s (B2B Radar & Use Cases: Sleek confident groove + lush chords)
# Scene 7: 22.0 - 25.0s (End Card Lockup: Big hit + resonant D9 chord tail)


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def lowpass_1pole(sig: np.ndarray, cutoff_hz: np.ndarray | float) -> np.ndarray:
    """Fast vectorized-friendly 1-pole IIR approximation via chunked filter."""
    out = np.empty_like(sig)
    rc = 1.0 / (2.0 * math.pi * np.clip(cutoff_hz, 40.0, SR * 0.42))
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    if np.ndim(alpha) == 0:
        a = float(alpha)
        y = 0.0
        for i in range(len(sig)):
            y += a * (sig[i] - y)
            out[i] = y
    else:
        y = 0.0
        for i in range(len(sig)):
            y += float(alpha[i]) * (sig[i] - y)
            out[i] = y
    return out


def add_mono(buf_l: np.ndarray, buf_r: np.ndarray, start_s: float, mono: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    idx = int(round(start_s * SR))
    if idx >= N or idx + len(mono) <= 0:
        return
    src_start = max(0, -idx)
    dst_start = max(0, idx)
    length = min(len(mono) - src_start, N - dst_start)
    if length <= 0:
        return
    chunk = mono[src_start : src_start + length] * gain
    gl = math.cos((pan + 1.0) * math.pi * 0.25)
    gr = math.sin((pan + 1.0) * math.pi * 0.25)
    buf_l[dst_start : dst_start + length] += chunk * gl
    buf_r[dst_start : dst_start + length] += chunk * gr


def synth_kick(dur: float = 0.28) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    # Pitch envelope 145 Hz -> 42 Hz
    freq = 42.0 + 105.0 * np.exp(-t * 34.0)
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 11.5)
    click = np.sin(2.0 * math.pi * 1800.0 * t) * np.exp(-t * 180.0) * 0.35
    sig = np.tanh((body + click) * 1.45)
    return sig


def synth_snare(rng: np.random.Generator, dur: float = 0.20) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    tone = np.sin(2.0 * math.pi * (195.0 - 40.0 * t / dur) * t) * np.exp(-t * 28.0)
    noise = rng.standard_normal(len(t))
    # High-passed crisp snap
    hp = noise - lowpass_1pole(noise, 1400.0)
    snap = hp * np.exp(-t * 22.0)
    return np.tanh((tone * 0.55 + snap * 0.72) * 1.2)


def synth_hat(rng: np.random.Generator, open_hat: bool = False) -> np.ndarray:
    dur = 0.18 if open_hat else 0.055
    t = np.arange(int(SR * dur)) / SR
    noise = rng.standard_normal(len(t))
    hp = noise - lowpass_1pole(noise, 6200.0)
    decay = 16.0 if open_hat else 78.0
    return hp * np.exp(-t * decay) * 0.42


def synth_chrono_tick(accent: bool = False) -> np.ndarray:
    dur = 0.032
    t = np.arange(int(SR * dur)) / SR
    f1 = 4400.0 if accent else 3300.0
    f2 = 6900.0 if accent else 5100.0
    sig = (0.65 * np.sin(2.0 * math.pi * f1 * t) + 0.35 * np.sin(2.0 * math.pi * f2 * t)) * np.exp(-t * 165.0)
    return sig * (0.48 if accent else 0.26)


def synth_bass_note(midi: float, dur: float, bright: float = 0.5) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    hz = midi_to_hz(midi)
    # Warm sub + slightly detuned saw harmonics
    sub = np.sin(2.0 * math.pi * hz * t)
    h2 = 0.45 * np.sin(2.0 * math.pi * hz * 2.0 * t + 0.1) * np.exp(-t * 4.0)
    h3 = 0.22 * np.sin(2.0 * math.pi * hz * 3.0 * t) * np.exp(-t * 7.5) * bright
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 2.4)
    fade_out = np.minimum(1.0, (dur - t) / 0.015)
    return np.tanh((sub * 0.85 + h2 + h3) * 1.15) * env * fade_out


def synth_pluck(midi: float, dur: float = 0.24, brightness: float = 1.0) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    hz = midi_to_hz(midi)
    # Teenage Engineering OP-1 crisp harmonic pluck
    sig = (
        0.55 * np.sin(2.0 * math.pi * hz * t)
        + 0.32 * np.sin(2.0 * math.pi * hz * 2.0 * t) * np.exp(-t * 9.0) * brightness
        + 0.18 * np.sin(2.0 * math.pi * hz * 3.0 * t) * np.exp(-t * 15.0) * brightness
        + 0.09 * np.sin(2.0 * math.pi * hz * 5.0 * t) * np.exp(-t * 24.0) * brightness
    )
    env = np.minimum(1.0, t / 0.003) * np.exp(-t * 11.5)
    return sig * env


def synth_pad_chord(midis: list[float], dur: float) -> tuple[np.ndarray, np.ndarray]:
    t = np.arange(int(SR * dur)) / SR
    l = np.zeros_like(t)
    r = np.zeros_like(t)
    for idx, m in enumerate(midis):
        hz = midi_to_hz(m)
        det = 0.0035 * (idx + 1)
        wave_l = np.sin(2.0 * math.pi * hz * (1.0 - det) * t) + 0.22 * np.sin(2.0 * math.pi * hz * 2.0 * t)
        wave_r = np.sin(2.0 * math.pi * hz * (1.0 + det) * t) + 0.22 * np.sin(2.0 * math.pi * hz * 2.0 * t)
        l += wave_l
        r += wave_r
    env = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.55)
    return (l / len(midis)) * env, (r / len(midis)) * env


def synth_riser(rng: np.random.Generator, dur: float) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    p = t / dur
    noise = rng.standard_normal(len(t))
    cutoffs = 250.0 + (p ** 2.3) * 5200.0
    filtered = lowpass_1pole(noise, cutoffs)
    sweep_tone = np.sin(2.0 * math.pi * np.cumsum(110.0 + 330.0 * (p ** 2.0)) / SR) * 0.28
    env = (p ** 1.8) * np.minimum(1.0, (dur - t) / 0.025)
    return (filtered * 0.55 + sweep_tone) * env


def main() -> None:
    rng = np.random.default_rng(20261223)
    buf_l = np.zeros(N, dtype=np.float64)
    buf_r = np.zeros(N, dtype=np.float64)
    sidechain = np.ones(N, dtype=np.float64)

    kick_sample = synth_kick()
    snare_sample = synth_snare(rng)
    hat_closed = synth_hat(rng, False)
    hat_open = synth_hat(rng, True)
    tick_soft = synth_chrono_tick(False)
    tick_accent = synth_chrono_tick(True)

    # 1. Mechanical Chronograph Ticks (Scene 1 tension 0.0-2.75s & Scene 4 anti-cheat 11.2-14.3s)
    step16 = BEAT / 4.0
    t_cur = 0.0
    step_i = 0
    while t_cur < 2.75:
        add_mono(buf_l, buf_r, t_cur, tick_accent if step_i % 4 == 0 else tick_soft, gain=0.65, pan=(-0.15 if step_i % 2 == 0 else 0.15))
        t_cur += step16
        step_i += 1

    t_cur = 11.2
    step_i = 0
    while t_cur < 14.3:
        add_mono(buf_l, buf_r, t_cur, tick_accent if step_i % 4 == 0 else tick_soft, gain=0.55, pan=(-0.22 if step_i % 2 == 0 else 0.22))
        t_cur += step16
        step_i += 1

    # 2. Risers into major drops (2.8s, 6.2s, 14.4s, 22.0s)
    add_mono(buf_l, buf_r, 0.9, synth_riser(rng, 1.9), gain=0.45, pan=0.0)
    add_mono(buf_l, buf_r, 5.2, synth_riser(rng, 1.0), gain=0.35, pan=0.0)
    add_mono(buf_l, buf_r, 12.8, synth_riser(rng, 1.6), gain=0.50, pan=0.0)
    add_mono(buf_l, buf_r, 21.0, synth_riser(rng, 1.0), gain=0.38, pan=0.0)

    # 3. Four-on-the-floor kick + snare + hi-hats + sidechain ducking
    # Active windows: 2.8-11.2s (Hero + Arenas), 14.4-22.0s (Badges + B2B), plus big downbeat at 22.0s
    kick_times = []
    # Align rhythm cleanly to 2.8s downbeat using 124 BPM grid
    for section_start, section_end, intense in [
        (2.8, 11.15, True),
        (14.4, 21.95, True),
    ]:
        bt = section_start
        b_idx = 0
        while bt < section_end:
            kick_times.append(bt)
            add_mono(buf_l, buf_r, bt, kick_sample, gain=0.78, pan=0.0)
            # Sidechain envelope duck on music stems
            k0 = int(bt * SR)
            sc_len = min(int(0.16 * SR), N - k0)
            if sc_len > 0:
                sc_t = np.arange(sc_len) / SR
                duck = 1.0 - 0.62 * np.exp(-sc_t * 22.0)
                sidechain[k0 : k0 + sc_len] = np.minimum(sidechain[k0 : k0 + sc_len], duck)

            # Snare on beats 1, 3 (i.e., 2 & 4 in 1-indexed)
            if b_idx % 2 == 1:
                add_mono(buf_l, buf_r, bt, snare_sample, gain=0.56, pan=0.04)

            # 16th hi-hat groove
            for sub in range(4):
                ht = bt + sub * step16
                if ht >= section_end:
                    break
                if sub == 2:
                    add_mono(buf_l, buf_r, ht, hat_open if (b_idx % 2 == 1 and intense) else hat_closed, gain=0.34, pan=0.18)
                elif sub in (1, 3):
                    add_mono(buf_l, buf_r, ht, hat_closed, gain=0.16 if sub == 1 else 0.24, pan=-0.16)
            bt += BEAT
            b_idx += 1

    # Impact downbeat kick at 22.0s End Card
    add_mono(buf_l, buf_r, 22.0, kick_sample, gain=0.88, pan=0.0)

    # 4. Music stems buffer (sidechained against kick)
    mus_l = np.zeros(N, dtype=np.float64)
    mus_r = np.zeros(N, dtype=np.float64)

    # Sub-bass progression in D Dorian: D2 (38), F2 (41), G2 (43), C2 (36)
    bass_notes = [
        (2.8, 38, 1.85), (4.73, 41, 1.40),
        (6.2, 38, 1.20), (7.45, 41, 1.15), (8.65, 43, 1.20), (9.90, 36, 1.25),
        (11.2, 38, 2.90),  # deep breakdown sub drone
        (14.4, 38, 1.00), (15.45, 41, 1.00), (16.50, 43, 1.00), (17.55, 45, 1.00),
        (18.6, 38, 1.65), (20.30, 43, 1.65),
        (22.0, 38, 2.95),  # final resolved D2 bass
    ]
    for st, midi, dur in bass_notes:
        b = synth_bass_note(midi, dur, bright=0.85 if st >= 6.2 else 0.45)
        add_mono(mus_l, mus_r, st, b, gain=0.46, pan=0.0)

    # 5. Modular OP-1 Stereo Pluck Arpeggio (D Dorian: D4=62, F4=65, A4=69, C5=72, D5=74, E5=76, A5=81)
    arp_pattern_main = [62, 69, 65, 72, 69, 74, 72, 69]
    arp_pattern_peak = [62, 74, 69, 76, 72, 77, 74, 81]

    for st_sec, end_sec, pat, gain, bright in [
        (2.8, 6.15, arp_pattern_main, 0.24, 0.8),
        (6.2, 11.15, arp_pattern_main, 0.34, 1.15),
        (14.4, 18.55, arp_pattern_peak, 0.38, 1.35),
        (18.6, 21.95, arp_pattern_main, 0.28, 0.95),
    ]:
        t_a = st_sec
        idx = 0
        while t_a < end_sec:
            note = pat[idx % len(pat)]
            pan = -0.35 if idx % 2 == 0 else 0.35
            pl = synth_pluck(note, dur=0.22, brightness=bright)
            add_mono(mus_l, mus_r, t_a, pl, gain=gain, pan=pan)
            # Subtle stereo 3/16 echo tap
            if t_a + step16 * 3 < end_sec:
                add_mono(mus_l, mus_r, t_a + step16 * 3, pl, gain=gain * 0.28, pan=-pan)
            t_a += BEAT / 2.0  # crisp 8th-note driving pulse
            idx += 1

    # 6. Lush Pad Chords for Hero, Peak Badges, B2B Radar & End Card D9 Resolution
    chords = [
        (2.8, 3.4, [50, 57, 62, 65], 0.18),      # Dm7
        (11.2, 3.2, [50, 57, 64, 69], 0.16),     # Dsus2 tension
        (14.4, 4.2, [50, 57, 62, 69, 76], 0.22), # Dm9 energetic lift
        (18.6, 3.4, [55, 62, 65, 69], 0.18),     # G9sus4 sleek B2B
        (22.0, 3.1, [50, 57, 62, 66, 69, 76], 0.26), # Dmaj9 triumphant resolution
    ]
    for st, dur, notes, g in chords:
        pl, pr = synth_pad_chord(notes, dur)
        i0 = int(st * SR)
        ln = min(len(pl), N - i0)
        if ln > 0:
            mus_l[i0 : i0 + ln] += pl[:ln] * g
            mus_r[i0 : i0 + ln] += pr[:ln] * g

    # Mix drums + sidechained music
    mix_l = buf_l + mus_l * sidechain
    mix_r = buf_r + mus_r * sidechain

    # Smooth tail fade-out on last 0.6s
    fade_n = int(0.6 * SR)
    fade = np.linspace(1.0, 0.0, fade_n)
    mix_l[-fade_n:] *= fade
    mix_r[-fade_n:] *= fade

    # Gentle soft-clip limiter & normalize to -1 dBFS
    peak = max(float(np.max(np.abs(mix_l))), float(np.max(np.abs(mix_r))), 1e-6)
    mix_l = np.tanh((mix_l / peak) * 1.15) * 0.89
    mix_r = np.tanh((mix_r / peak) * 1.15) * 0.89

    # Export per-frame RMS (30fps) for subtle audio-reactive visuals
    fps = 30
    total_frames = int(25.0 * fps)
    hop = SR // fps
    rms_frames = []
    mono_mix = 0.5 * (mix_l + mix_r)
    for f in range(total_frames):
        seg = mono_mix[f * hop : (f + 1) * hop]
        val = float(np.sqrt(np.mean(seg ** 2))) if len(seg) > 0 else 0.0
        rms_frames.append(round(min(1.0, val * 2.2), 4))

    rms_path = Path("brag-output/composition/assets/music/rms.json")
    rms_path.write_text(json.dumps({"bpm": BPM, "fps": fps, "rms": rms_frames}))

    wav_path = Path("brag-output/work/skillduel-chrono-124bpm.wav")
    mp3_path = Path("brag-output/composition/assets/music/skillduel-chrono-124bpm.mp3")
    interleaved = np.empty(N * 2, dtype=np.int16)
    interleaved[0::2] = np.clip(mix_l * 32767.0, -32768, 32767).astype(np.int16)
    interleaved[1::2] = np.clip(mix_r * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())

    # Master via FFmpeg: gentle warm low-shelf + crisp presence + EBU R128 loudness (-14 LUFS)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(wav_path),
            "-af",
            "equalizer=f=75:width_type=o:width=1.2:g=2.0,equalizer=f=3200:width_type=o:width=1.5:g=1.5,acompressor=threshold=-16dB:ratio=2.5:attack=8:release=90,loudnorm=I=-14:TP=-1.5:LRA=8",
            "-b:a",
            "192k",
            str(mp3_path),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # Remove intermediate WAV immediately to conserve disk space
    wav_path.unlink(missing_ok=True)
    print(f"CUSTOM_TRACK_READY: {mp3_path} ({mp3_path.stat().st_size // 1024} KB), rms frames={len(rms_frames)}")


if __name__ == "__main__":
    main()
