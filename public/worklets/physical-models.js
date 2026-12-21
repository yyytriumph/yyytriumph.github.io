/* Live physical-model voices: waveguide, bowed string, modal bar, nonlinear string. */

function makeDelay(maxLen) {
  return {
    buf: new Float32Array(maxLen),
    i: 0,
    n: maxLen,
  };
}

function readDelay(line, delay) {
  let r = line.i - delay;
  while (r < 0) r += line.n;
  const i0 = r | 0;
  const frac = r - i0;
  const i1 = i0 + 1 === line.n ? 0 : i0 + 1;
  return line.buf[i0] + frac * (line.buf[i1] - line.buf[i0]);
}

function writeDelay(line, sample) {
  line.buf[line.i] = sample;
  line.i += 1;
  if (line.i === line.n) line.i = 0;
}

function WaveguideVoice(sr, freq) {
  this.sr = sr;
  const max = Math.ceil(sr / 40) + 8;
  this.fwd = makeDelay(max);
  this.bwd = makeDelay(max);
  this.delay = Math.max(2, sr / freq / 2);
  this.lp = 0;
  this.excite = Math.floor(sr * 0.014);
  this.age = 0;
  this.period = Math.floor(sr * 2.1);
}

WaveguideVoice.prototype.next = function () {
  if (this.age > this.period) {
    this.excite = Math.floor(this.sr * 0.014);
    this.age = 0;
  }
  const outF = readDelay(this.fwd, this.delay);
  const outB = readDelay(this.bwd, this.delay);
  this.lp = 0.45 * this.lp + 0.55 * outF;
  let exc = 0;
  if (this.excite > 0) {
    exc = (Math.random() * 2 - 1) * 0.55;
    this.excite -= 1;
  }
  writeDelay(this.fwd, -0.996 * outB);
  writeDelay(this.bwd, -0.994 * this.lp + exc);
  this.age += 1;
  return outF * 0.85;
};

function BowedVoice(sr, freq) {
  this.sr = sr;
  const max = Math.ceil(sr / 40) + 8;
  this.neck = makeDelay(max);
  this.bridge = makeDelay(max);
  this.beta = 0.123;
  const n = sr / freq;
  this.neckDelay = Math.max(2, this.beta * n);
  this.bridgeDelay = Math.max(2, (1 - this.beta) * n);
  this.bridgeLp = 0;
  this.dcx = 0;
  this.dcy = 0;
}

BowedVoice.prototype.bowTable = function (dv) {
  let s = Math.abs(dv * 5) + 0.75;
  s = s * s;
  s = s * s;
  return Math.min(1, 1 / s);
};

BowedVoice.prototype.next = function () {
  const nut = -0.995 * readDelay(this.neck, this.neckDelay);
  const bridgeRaw = readDelay(this.bridge, this.bridgeDelay);
  this.bridgeLp = 0.28 * this.bridgeLp + 0.72 * bridgeRaw;
  const bridge = -0.993 * this.bridgeLp;
  const vString = nut + bridge;
  const dv = 0.16 - vString;
  const friction = dv * this.bowTable(dv) * 0.38;
  writeDelay(this.neck, bridge + friction);
  writeDelay(this.bridge, nut + friction);
  const y = bridge - this.dcx + 0.995 * this.dcy;
  this.dcx = bridge;
  this.dcy = y;
  return y * 0.95;
};

function ModalVoice(sr, freq) {
  this.sr = sr;
  this.freq = freq;
  this.ratios = [1, 2.756, 5.404, 8.933, 13.34, 18.64];
  this.strike();
}

ModalVoice.prototype.strike = function () {
  this.amps = this.ratios.map(function (_, i) {
    return 0.62 / (1 + i * 0.65);
  });
  this.phases = this.ratios.map(function () {
    return 0;
  });
  this.taus = this.ratios.map(function (_, i) {
    return 1.55 / (1 + i * 0.5);
  });
  this.age = 0;
};

ModalVoice.prototype.next = function () {
  if (this.age > this.sr * 2.35) this.strike();
  let s = 0;
  for (let i = 0; i < this.ratios.length; i += 1) {
    const f = this.freq * this.ratios[i];
    if (f > this.sr * 0.45) break;
    const env = this.amps[i] * Math.exp(-this.age / (this.taus[i] * this.sr));
    s += env * Math.sin(this.phases[i]);
    this.phases[i] += (2 * Math.PI * f) / this.sr;
  }
  this.age += 1;
  return s * 0.32;
};

function NonlinearVoice(sr, freq) {
  this.sr = sr;
  this.line = makeDelay(Math.ceil(sr / 40) + 8);
  this.baseDelay = sr / freq;
  this.lp = 0;
  this.energy = 0;
  this.excite = Math.floor(sr * 0.012);
  this.age = 0;
}

NonlinearVoice.prototype.next = function () {
  if (this.age > this.sr * 2.2) {
    this.excite = Math.floor(this.sr * 0.012);
    this.age = 0;
  }
  const tension = 1 - 0.04 * Math.tanh(this.energy * 10);
  const delay = Math.max(2, this.baseDelay * tension);
  const y = readDelay(this.line, delay);
  this.lp = 0.5 * (y + this.lp);
  let x = 0.991 * this.lp;
  if (this.excite > 0) {
    x += (Math.random() * 2 - 1) * 0.62;
    this.excite -= 1;
  }
  writeDelay(this.line, x);
  this.energy = 0.994 * this.energy + 0.006 * y * y;
  this.age += 1;
  return y * 0.78;
};

function makeVoice(model, sr, freq) {
  if (model === 'waveguide') return new WaveguideVoice(sr, freq);
  if (model === 'modal') return new ModalVoice(sr, freq);
  if (model === 'nonlinear') return new NonlinearVoice(sr, freq);
  return new BowedVoice(sr, freq);
}

class PhysicalModelProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = options.processorOptions || {};
    this.voice = makeVoice(opts.model || 'bowed', sampleRate, opts.freq || 196);
    this.alive = true;
    this.gain = 0;
    this.port.onmessage = (event) => {
      if (event.data === 'stop') this.alive = false;
    };
  }

  process(_inputs, outputs) {
    const out = outputs[0] && outputs[0][0];
    if (!out) return this.alive;
    const fade = 1 / (sampleRate * 0.025);
    for (let i = 0; i < out.length; i += 1) {
      if (this.gain < 1) this.gain = Math.min(1, this.gain + fade);
      let s = this.voice.next() * this.gain * 0.2;
      s = Math.tanh(s);
      out[i] = s;
    }
    return this.alive;
  }
}

registerProcessor('physical-model', PhysicalModelProcessor);
