// Just enough of Web Audio to see what the game builds and turns: every node and every change of a value is written down.

/** A mixer as src/audio/mixer.js has one; `context.currentTime` is moved by the test. */
export function createFakeMixer() {
  const context = { currentTime: 0, sampleRate: 100, nodes: [] };
  const createParam = () => ({
    value: 1,
    turns: [], // [value, start, time constant] of every glide
    setTargetAtTime(value, start, constant) {
      this.turns.push([value, start, constant]);
      this.value = value; // where it ends
    },
    setValueAtTime(value) {
      this.value = value;
    },
    linearRampToValueAtTime(value) {
      this.value = value;
    },
    exponentialRampToValueAtTime(value) {
      this.value = value;
    },
    cancelScheduledValues() {},
  });
  const createNode = (kind) => () => {
    const node = {
      kind, gain: createParam(), frequency: createParam(), Q: createParam(), pan: createParam(), playbackRate: createParam(),
      next: [], started: null, stopped: null,
      connect(other) {
        this.next.push(other);
        return other;
      },
      disconnect() {
        this.next = [];
      },
      start(at) {
        this.started = at;
      },
      stop(at) {
        this.stopped = at;
      },
    };
    context.nodes.push(node);
    return node;
  };
  for (const kind of ['Gain', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'Oscillator']) context[`create${kind}`] = createNode(kind);
  const createBus = () => ({ input: context.createGain(), echo: context.createGain() });
  const listeners = [];
  return {
    audible: true,
    ducked: false,
    ready: Promise.resolve(),
    graph: { context, effects: createBus(), music: createBus() },
    onUpdate: (fn) => listeners.push(fn),
    update: () => listeners.forEach((fn) => fn()),
    /** Everything of a kind that was built, in order. */
    built: (kind) => context.nodes.filter((node) => node.kind === kind),
  };
}

export const fakeBuffer = (duration = 10) => ({ duration });
