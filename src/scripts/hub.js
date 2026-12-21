const workletUrl = '/worklets/physical-models.js';

let audioCtx = null;
let workletReady = null;
let activeNode = null;
let activeButton = null;

function setButtonState(button, playing) {
  if (!button) return;
  button.setAttribute('aria-pressed', playing ? 'true' : 'false');
  button.textContent = playing ? 'Stop' : 'Play';
}

async function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  if (!workletReady) {
    workletReady = audioCtx.audioWorklet.addModule(workletUrl);
  }
  await workletReady;
  return audioCtx;
}

function stopActive() {
  if (activeNode) {
    try {
      activeNode.port.postMessage('stop');
      activeNode.disconnect();
    } catch {
      /* already stopped */
    }
    activeNode = null;
  }
  if (activeButton) {
    setButtonState(activeButton, false);
    activeButton = null;
  }
  document.documentElement.dataset.playing = 'false';
}

async function startVoice(button, model, freq) {
  const ctx = await ensureAudio();
  stopActive();
  const node = new AudioWorkletNode(ctx, 'physical-model', {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    processorOptions: { model, freq },
  });
  const gain = ctx.createGain();
  gain.gain.value = 0.9;
  node.connect(gain).connect(ctx.destination);
  activeNode = node;
  activeButton = button;
  setButtonState(button, true);
  document.documentElement.dataset.playing = 'true';
  document.documentElement.dataset.model = model;
}

function bindPlayButton(button) {
  button.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (activeButton === button) {
      stopActive();
      return;
    }
    const model = button.dataset.model || 'bowed';
    const freq = Number(button.dataset.freq || '196');
    try {
      await startVoice(button, model, freq);
    } catch (error) {
      console.error(error);
      stopActive();
    }
  });
}

function bindTrackSlots() {
  document.querySelectorAll('details.track').forEach((details) => {
    details.addEventListener('toggle', () => {
      if (!details.open) {
        const preview = details.querySelector('[data-preview-play]');
        if (preview && preview === activeButton) stopActive();
        return;
      }
      document.querySelectorAll('details.track').forEach((other) => {
        if (other !== details) other.open = false;
      });
      const frame = details.querySelector('iframe[data-embed-src]');
      if (frame && !frame.getAttribute('src')) {
        frame.setAttribute('src', frame.getAttribute('data-embed-src') || '');
      }
    });
  });
}

document.querySelectorAll('[data-play]').forEach(bindPlayButton);
bindTrackSlots();
