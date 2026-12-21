---
title: "Deriving a Bowed-String Waveguide from the Telegrapher's Equation"
date: 2026-12-08
excerpt: "An ideal bowed string is a transmission line whose wave variables scatter at a nonlinear friction junction. This note derives the traveling-wave form from the lossless Telegrapher system and writes the resulting digital waveguide in Faust."
---

A violin string looks like a mechanical object. Electrically it is a transmission line. The same first-order hyperbolic system that Kelvin wrote for a telegraph cable governs transverse waves on a string, and the digital waveguide is that system after sampling along characteristics. The bow is not an oscillator glued onto the string. It is a nonlinear scattering junction inserted into the line.

## The continuum as a Telegrapher system

Let $y(x,t)$ be transverse displacement, $\mu$ linear density, and $T$ tension. Newton's law on a slice gives the wave equation

$$
\mu \frac{\partial^2 y}{\partial t^2} = T \frac{\partial^2 y}{\partial x^2}.
$$

Introduce the transverse velocity $v = \partial y / \partial t$ and the shear force $F = -T \partial y / \partial x$. The second-order equation splits into the lossless Telegrapher pair

$$
\frac{\partial F}{\partial x} = -\mu \frac{\partial v}{\partial t}, \qquad
\frac{\partial v}{\partial x} = -\frac{1}{T} \frac{\partial F}{\partial t}.
$$

The electrical dictionary is exact: $F$ plays the role of voltage, $v$ the role of current, $\mu$ the role of inductance per unit length, and $1/T$ the role of capacitance per unit length. Wave speed and characteristic impedance follow at once:

$$
c = \frac{1}{\sqrt{\mu \cdot (1/T)}} = \sqrt{\frac{T}{\mu}}, \qquad
Z_0 = \sqrt{\frac{\mu}{1/T}} = \sqrt{\mu T}.
$$

$Z_0$ has units of mechanical ohms. A wave of force $F^+$ traveling to the right carries velocity $v^+ = F^+ / Z_0$; a left-going force wave $F^-$ carries $v^- = -F^- / Z_0$.

## Traveling waves

Because the system is linear and lossless, every solution is a superposition of two rigid profiles:

$$
F(x,t) = F^+(t - x/c) + F^-(t + x/c),
$$

$$
v(x,t) = \frac{1}{Z_0}\Bigl(F^+(t - x/c) - F^-(t + x/c)\Bigr).
$$

The inverse map is the scattering form used at every junction:

$$
F^\pm = \frac{1}{2}\bigl(F \pm Z_0 v\bigr).
$$

D'Alembert's formula is this statement written back in displacement. The digital waveguide never stores $y$. It stores the sampled traveling waves $F^+$ and $F^-$, because those variables translate by one sample per time step.

## Sampling along characteristics

Fix a sample rate $f_s$. A one-way trip of length $L$ occupies

$$
N = \frac{f_s L}{c} = \frac{f_s}{f_0}
$$

samples, where $f_0 = c/L$ is the fundamental of the ideal string with two rigid ends. In a bidirectional waveguide the round trip is two delay lines of $N/2$ samples if the observation point sits at the midpoint, or two complementary delays $\beta N$ and $(1-\beta)N$ if a bow divides the string at fraction $\beta$.

Each delay is a pure shift. All of the physics that is not a shift — loss, dispersion, the bow — lives in lumped filters and junctions between the delays. That separation is why the model stays cheap enough to run at audio rate.

A rigid nut or bridge imposes $v = 0$, hence $F^- = -F^+$ at that end: an inverting reflection. Real terminations leak a little energy, so the reflection is a mild low-pass with DC gain slightly less than one:

$$
\rho(\omega) \approx -g\, H_{\text{loss}}(\omega), \qquad 0 < g < 1.
$$

The loop gain of the round trip sets the decay time. Dispersion, if needed, is a cascade of first-order allpass filters; for a first instrument the loss filter is enough.

## The bow as a nonlinear scatterer

Place the bow at $x = \beta L$. Incoming waves from the nut side and the bridge side sum to a string velocity $v_s$. If the bow hair moves at $v_b$, the differential velocity is

$$
\Delta v = v_b - v_s.
$$

Friction injects a force $f(\Delta v)$ that loads both halves of the string. For a linearized junction the outgoing waves are the incoming waves plus a share of that force. The share is set by $Z_0$: each half-string presents impedance $Z_0$, the two halves in parallel present $Z_0/2$, and the velocity injected by a force $f$ is $f / (2 Z_0)$ in the usual normalization where delay lines carry velocity waves.

The constitutive law $f(\Delta v)$ is the only strongly nonlinear element. At small $|\Delta v|$ the hair sticks and the force is whatever is required to keep $\Delta v \approx 0$, up to a static limit set by bow force. Past that limit the hair slips and the kinetic friction falls. A compact table used since McIntyre, Woodhouse, and Schumacher is

$$
\rho(\Delta v) = \min\bigl(1,\, \bigl(|a\,\Delta v| + b\bigr)^{-4}\bigr), \qquad
f = \Delta v \cdot \rho(\Delta v) \cdot F_b,
$$

with $a \approx 5$, $b \approx 0.75$, and $F_b$ the bow force. When the table saturates, the junction is nearly a velocity constraint: the string is dragged with the bow. When the table collapses, the junction opens and a Helmholtz corner is released.

Helmholtz motion is the periodic regime in which one slip pulse circulates. During most of the period the bow sticks and the corner travels the length of the string; once per period the corner arrives at the bow, the differential velocity jumps, and the hair slips. The waveguide produces that regime when bow velocity, bow force, and bow position lie inside a narrow wedge of parameter space. Outside the wedge the same equations chatter, raucously or not at all. There is no separate "Helmholtz oscillator." There is only the line, the terminations, and the table.

## Faust realization

The listing below is a complete Faust instrument. Two delay lines meet at the bow. Velocity waves are the state. The nut and bridge invert and lose a little high-frequency energy. The bow table is the McIntyre curve. Output is taken at the bridge, then DC-blocked.

```faust
declare name "bowed-waveguide";
import("stdfaust.lib");

freq     = hslider("freq [unit:Hz]", 196, 80, 800, 0.01);
beta     = hslider("bow position", 0.123, 0.05, 0.4, 0.001);
bowVel   = hslider("bow velocity", 0.16, 0, 1, 0.001);
bowForce = hslider("bow force", 0.38, 0, 1, 0.001);
loss     = 0.994;

n        = ma.SR / freq;
nNut     = max(2.0, beta * n);
nBridge  = max(2.0, (1.0 - beta) * n);

bowTable(dv) = min(1.0, pow(abs(dv * 5.0) + 0.75, -4.0));
bow(dv)      = dv * bowTable(dv) * bowForce;

// One-pole loss in the bridge reflection.
bridgeReflect(x) = -loss * (0.72 * x + 0.28 * x');

// Velocity-wave junction. Incoming waves arrive from the two delays;
// friction is injected equally into both outgoing waves.
junction(nutIn, bridgeIn) = nutOut, bridgeOut
with {
    vString  = nutIn + bridgeIn;
    friction = bow(bowVel - vString);
    nutOut   = bridgeIn + friction;
    bridgeOut = nutIn + friction;
};

nutDelay(x)    = x : de.fdelay(4096, nNut - 1)    : *( -0.995 );
bridgeDelay(x) = x : de.fdelay(4096, nBridge - 1) : bridgeReflect;

waveguide = (_, _) : (nutDelay, bridgeDelay) : junction ~ (_, _) ;

process = waveguide : !, _ : fi.dcblocker;
```

`de.fdelay` supplies the fractional length required for tuning. The recursive `~` ties each delay output back through the junction, which is the discrete Telegrapher step: shift, reflect, scatter. Changing `beta` moves the bow without rewriting the string. Changing `bowForce` and `bowVel` walks the instrument into and out of Helmholtz motion.

## What the derivation buys

Once the string is a sampled transmission line, every later refinement has a place to sit. A finite-width bow is a short distributed friction, not a new instrument. Torsional waves are a second waveguide coupled at the bow. Body modes are a reflectance measured at the bridge and realized as an IIR filter. None of those additions repeal the Telegrapher derivation; they only replace an ideal reflection or an ideal point junction with a measured one.

The recording, when it comes, is a solution of this system at a chosen $(f_0, \beta, v_b, F_b)$. The score is the parameter path.
