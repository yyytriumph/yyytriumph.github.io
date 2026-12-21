---
title: "Why Granular Synthesis Is Entropy in Audio Form"
date: 2026-12-15
excerpt: "A grain cloud is a marked point process whose onset law sets how much uncertainty a listener inherits per second. Poisson arrivals maximize that uncertainty for a fixed rate, which is why asynchronous granulation sounds like noise taking shape."
---

Granular synthesis is usually introduced as a pile of short windows. That description is operational and incomplete. A grain stream is a marked point process: a set of onset times $t_i$, each carrying a mark $\theta_i$ that holds duration, center frequency, amplitude, pan, and window shape. The sound is the superposition

$$
s(t) = \sum_i a_i\, w\biggl(\frac{t - t_i}{d_i}\biggr) \sin\bigl(2\pi f_i (t - t_i) + \phi_i\bigr),
$$

or the same sum with a sampled waveform inside each window. What the ear reports as "grainy," "pulsed," or "noisy" is the statistics of $\{t_i\}$ and $\{\theta_i\}$, not the existence of windows.

## Entropy of a grain alphabet

Suppose each mark is drawn from a finite alphabet, or from a quantized continuous range. If mark value $k$ occurs with probability $p_k$, the Shannon entropy of one grain is

$$
H(\theta) = -\sum_k p_k \log p_k.
$$

$H$ is zero when every grain is identical. It is maximal, $\log K$, when $K$ admissible marks are equiprobable. Synchronous granulation with fixed pitch and duration sits near $H = 0$: the stream is a pitched tone or a buzz, depending on the grain rate. Spraying pitch, duration, and amplitude independently raises $H$ and the cloud loses a single pitch without yet becoming white.

Entropy here is not a metaphor for "complexity." It is the number of bits required to name the next grain, and therefore a lower bound on how unpredictable the local spectrum is.

## Onsets as a point process

The onset sequence is a point process $N(t)$ on the line. Two regimes matter.

**Periodic onsets.** $t_i = i / \lambda$. Interarrival variance is zero. The entropy rate of the onset process is zero: given one onset, the rest are determined. Overlap-add of identical grains at rate $\lambda$ reconstructs a pulse train whose spectrum is a line spectrum. This is pitch, not cloud.

**Poisson onsets.** Grains arrive independently at mean rate $\lambda$. The count in a window of length $T$ is Poisson,

$$
P\bigl(N(T) = k\bigr) = \frac{(\lambda T)^k e^{-\lambda T}}{k!},
$$

and the waiting time $\Delta t$ between successive grains is exponential,

$$
p(\Delta t) = \lambda e^{-\lambda \Delta t}, \qquad \Delta t \ge 0.
$$

The differential entropy of that waiting time, in nats, is

$$
h(\Delta t) = 1 - \ln \lambda.
$$

Among all continuous distributions on $[0,\infty)$ with a fixed mean $1/\lambda$, the exponential uniquely maximizes differential entropy. Poisson onsets are therefore the most uncertain clock available at a given grain density. Asynchronous granular synthesis is the audio implementation of that maximum.

The entropy of the Poisson count itself grows like $\tfrac12 \log(\lambda T)$ for large $\lambda T$. Lengthening the listening window, or raising the grain rate, both increase the number of onset configurations consistent with the mean. That is the quantitative content of "the cloud got thicker."

## From pulse train to noise

Let $d$ be grain duration and $\lambda$ the mean rate. The overlap factor $\lambda d$ decides the texture.

- $\lambda d \ll 1$: isolated grains. The process is a sparse point process; entropy lives in the waiting times, and silence is part of the code.
- $\lambda d \approx 1$: edges chatter. Periodicity is already broken if onsets are Poisson, but individual windows are still audible.
- $\lambda d \gg 1$: many grains overlap. By the central limit theorem the sum tends toward a Gaussian process whose power spectrum is shaped by the grain window and the mark distribution. The onset clock has been integrated away.

Spectral entropy makes the last step audible as a number. Take a short-time magnitude spectrum $|S(f)|$, normalize it to a probability mass $q(f) = |S(f)|^2 / \sum |S|^2$, and compute

$$
H_{\text{spec}} = -\sum_f q(f) \log q(f).
$$

A periodic grain train has low $H_{\text{spec}}$: energy sits on harmonic lines. A Poisson cloud of the same grains has higher $H_{\text{spec}}$: the lines smear into a band whose width is set by the window transform. Raising mark entropy $H(\theta)$ raises $H_{\text{spec}}$ further, until the cloud approaches the entropy of filtered noise.

Granular synthesis is therefore a controllable path from a line spectrum to a continuous spectrum. The control is not a "texture" knob. It is the entropy rate of the marked point process.

## A Poisson grain clock

The scheduler is a handful of lines. Draw a uniform variate, invert the exponential CDF, and emit a grain after that wait. Marks are drawn independently if the cloud is memoryless.

```c
/* Poisson grain clock. lambda = mean grains per second. */
float poisson_wait(float lambda) {
    float u = (rand() + 1.0f) / (RAND_MAX + 2.0f); /* (0,1) */
    return -logf(u) / lambda;                      /* Exp(lambda) */
}

void render_cloud(float *out, int n, float sr, float lambda) {
    float t_next = poisson_wait(lambda);
    float t = 0.0f;
    for (int i = 0; i < n; i++) {
        t += 1.0f / sr;
        if (t >= t_next) {
            Grain g = draw_mark();          /* duration, freq, amp, window */
            spawn_grain(g);                 /* overlap-add into a voice pool */
            t_next += poisson_wait(lambda); /* next independent arrival */
        }
        out[i] = mix_voices();
    }
}
```

`draw_mark` is where $H(\theta)$ is chosen. Holding every field fixed yields a Poisson pulse of identical grains: onset entropy high, mark entropy zero. Randomizing frequency over an octave at uniform density adds one bit per grain if two bins are used, $\log_2 K$ if $K$ bins are used. The overlap-add itself is ordinary DSP; the information sits in the clock and the mark law.

A Faust sketch of the same clock uses a recursive counter against an exponential wait, then triggers a windowed oscillator. The language changes; the process does not.

## Why this is the right description

Calling a cloud "random" hides the design choice. Periodic, Poisson, and clustered (Neyman–Scott, or a self-exciting Hawkes stream) are different onset laws with different entropy rates. Uniform, Gaussian, and heavy-tailed mark laws are different $H(\theta)$. Window length sets how quickly onset entropy is converted into spectral entropy.

Once those quantities are written down, a granular instrument is no longer a preset. It is a point process with a measured entropy rate, rendered by overlap-add. The ear has been doing that measurement all along.
