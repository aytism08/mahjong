export function createSound() {
  let context;
  let muted = false;
  let paused = false;
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || muted || paused) return;
    try {
      context ??= new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {}
  }
  function play(name, combo = 1) {
    if (muted || paused || context?.state !== 'running') return;
    const start = context.currentTime;
    const events = name === 'tap' ? [[370,0,.09,.13,'triangle'],[145,0,.055,.09,'sine']] :
      name === 'win' ? [523,659,784,1047,1319].map((f,i) => [f,i*.095,.55,.105,'sine']) :
      [523,784,1047].slice(0,combo>1 ? 3 : 2).map((f,i) => [f*2**((combo-1)/12),i*.058,.36,.095,'sine']);
    for (const [freq,offset,length,volume,wave] of events) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      const t = start+offset;
      osc.type = wave;
      osc.frequency.value = freq;
      if (name === 'tap') osc.frequency.exponentialRampToValueAtTime(freq*.57,t+length);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(volume,t+.008);
      gain.gain.exponentialRampToValueAtTime(.001,t+length);
      osc.connect(gain).connect(context.destination);
      osc.start(t);
      osc.stop(t+length);
    }
  }
  function sync() {
    if (!context) return;
    (muted || paused ? context.suspend() : context.resume()).catch(() => {});
  }
  return {unlock,play,mute:value => { muted=value; sync(); },pause:value => { paused=value; sync(); }};
}
