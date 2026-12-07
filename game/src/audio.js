// Coal City Derby — every sound is synthesised live with WebAudio:
// a referee's whistle, the thump of a kick and the crowd swelling when
// the ball crosses the line. No audio files, no network.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdNodes = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') void c.resume();
  }

  /** A short filtered-noise burst, shaped like a crowd roar. */
  function crowdBurst(seconds, peak) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * seconds);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    const gain = c.createGain();
    const now = c.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  /** A low bed of crowd murmur that sits under play and swells on goals. */
  function startCrowdBed() {
    const c = ensure();
    if (!c || crowdNodes || muted) return;
    const len = c.sampleRate * 2;
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = c.createGain();
    crowdGain.gain.value = 0.05;
    src.connect(filter).connect(crowdGain).connect(c.destination);
    src.start();
    crowdNodes = { src };
  }

  function setCrowd(level) {
    if (crowdGain && ctx) {
      crowdGain.gain.setTargetAtTime(0.04 + level * 0.12, ctx.currentTime, 0.4);
    }
  }

  function tone(freq, seconds, type, peak, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = c.createGain();
    const t0 = c.currentTime + when;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    unlock,
    startCrowdBed,
    setCrowd,
    toggleMute() {
      muted = !muted;
      if (crowdGain && ctx) crowdGain.gain.value = muted ? 0 : 0.05;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** One peep, or three for full time. */
    whistle(times = 1) {
      for (let i = 0; i < times; i++) {
        tone(2350, 0.28, 'square', 0.05, i * 0.38);
        tone(2480, 0.28, 'square', 0.03, i * 0.38);
      }
    },
    /** A boot on the ball: harder kicks thump lower and louder. */
    kick(power = 0.5) {
      const c = ensure();
      if (!c || muted) return;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 + power * 60, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.12);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12 + power * 0.22, c.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.16);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.2);
    },
    /** The stand erupts: a swell, then a long roar. */
    cheer() {
      crowdBurst(3.2, 0.5);
      setCrowd(1);
      window.setTimeout(() => setCrowd(0.25), 3200);
    },
    /** A soft click for menus and kickoff. */
    click() {
      tone(880, 0.07, 'triangle', 0.06);
    },
  };
}
