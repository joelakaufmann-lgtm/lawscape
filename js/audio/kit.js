// Synthesize short mono samples once per AudioContext. A deterministic noise
// stream keeps previews and in-game performances of each kit in sync.
function sampler(ctx, seed) {
  return (length, waveform) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      const edge = Math.min(1, t * 1800, (length - t) * 150);
      data[i] = edge * waveform(t, noise, (noise - previous) / 2);
      previous = noise;
    }
    return buffer;
  };
}

// Only the buffers are shared. All hits and echo sends belong to the active
// track, so they disconnect together when the player leaves.
export function instrumentKit(seed, build) {
  const kits = new WeakMap();
  return (ctx, output, echo) => {
    if (!kits.has(ctx)) kits.set(ctx, build(sampler(ctx, seed)));
    const kit = kits.get(ctx);
    return (name, at, volume = 1, semitones = 0, wet = false) => {
      const source = ctx.createBufferSource();
      source.buffer = kit[name];
      source.playbackRate.value = 2 ** (semitones/12);
      const level = ctx.createGain();
      level.gain.value = volume;
      source.connect(level);
      level.connect(output);
      if (wet) level.connect(echo);
      source.start(at);
    };
  };
}
