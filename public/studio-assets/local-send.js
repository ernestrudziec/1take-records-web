(() => {
  'use strict';
  const root = document.querySelector('#mix-tools');
  const $ = sel => root.querySelector(sel);
  const src = new URL('lead.mp3',document.currentScript.src);
  const play = $('#send-play'), bypass = $('#send-bypass');
  const bpm = $('#send-tempo'), level = $('#send-level');
  const choices = [...root.querySelectorAll('.send-note button')];
  let ctx, audio, input, output, wet, delay, feedback, samples, frame, last = 0, pending = 0;
  let division = 8;
  const taps = Array.from({length:18}, () => $('.send-taps').appendChild(document.createElement('i')));
  const pressed = button => button.getAttribute('aria-pressed') === 'true';
  function adjust() {
    const tempo = Math.max(40, Math.min(240,bpm.valueAsNumber || 126));
    const time = 240 / tempo / division;
    const gain = pressed(bypass) || +level.value <= -48 ? 0 : 10 ** (+level.value/20);
    $('#send-ms').value = (time*1000).toFixed(1)+' ms';
    $('#send-db').value = (+level.value === -48 ? '−∞' : level.value)+' dB';
    for (const note of choices) note.setAttribute('aria-pressed',String(+note.value===division));
    for (const [i,tap] of taps.entries()) {
      // Approximate repeat envelope. Meters on either side use the audio data.
      const show = i === 0 || (i % (32/division) === 0 && gain > 0);
      tap.style.opacity = show ? '1' : '.10';
      tap.style.height = (i === 0 ? 80 : show ? 80 * Math.sqrt(gain*.38**(i*division/32-1)) : 3)+'%';
    }
    if (!ctx || !delay) return;
    wet.gain.setTargetAtTime(gain,ctx.currentTime,.009);
    delay.delayTime.setTargetAtTime(time,ctx.currentTime,.015);
  }
  for(const note of choices) note.onclick=()=>{division=+note.value;adjust()};
  bypass.onclick=()=>{bypass.setAttribute('aria-pressed',String(!pressed(bypass)));adjust()};
  bpm.oninput=level.oninput=adjust;
  bpm.onchange=()=>{bpm.value=String(Math.round(Math.min(240,Math.max(40,bpm.valueAsNumber||126))));adjust()};
  adjust();
  function configure() {
    ctx = new AudioContext();
    audio = new Audio(src.href);
    audio.loop = true;
    const clip = ctx.createMediaElementSource(audio);
    input = ctx.createAnalyser();
    output = ctx.createAnalyser();
    input.fftSize = output.fftSize = 4096;
    samples = new Float32Array(input.fftSize);
    const headroom = ctx.createGain();
    headroom.gain.value = .36;
    clip.connect(headroom).connect(input).connect(output).connect(ctx.destination);
    delay = ctx.createDelay(2);
    wet = ctx.createGain();
    feedback = ctx.createGain();
    feedback.gain.value = .38;
    input.connect(delay).connect(wet).connect(output);
    delay.connect(feedback).connect(delay);
    adjust();
  }
  function meter(node, target) {
    let energy = 0;
    if (node) {
      node.getFloatTimeDomainData(samples);
      for (let i=0;i<samples.length;i++) energy += samples[i]*samples[i];
    }
    const db = energy > 0 ? 10*Math.log10(energy/samples.length) : -Infinity;
    target.value = (db > -80 ? db.toFixed(1) : '−∞') + ' dBFS';
    target.parentNode.style.setProperty('--power',Math.min(1,Math.max(0,1+db/54)));
  }
  function draw(now) {
    if (now-last >= 50) {
      meter(input,$('#send-in')); meter(output,$('#send-out'));
      last = now;
    }
    frame = requestAnimationFrame(draw);
  }
  function state(active) {
    play.setAttribute('aria-pressed',String(active));
    play.querySelector('use').setAttribute('href',active?'#pause':'#play');
    const words = play.querySelectorAll('span');
    words[0].hidden=active;words[1].hidden=!active;
  }
  function stop() {
    if(!pressed(play))return;
    ++pending;state(false);
    audio?.pause();
    if (ctx) ctx.close().catch(()=>{});
    ctx=audio=delay=wet=feedback=input=output=null;
    cancelAnimationFrame(frame);
    meter(null,$('#send-in'));meter(null,$('#send-out'));
  }
  play.onclick=async()=>{
    if(pressed(play))return stop();
    document.dispatchEvent(new Event('local-send-play'));
    $('#send-error').hidden=true;
    const id=++pending;
    state(true);
    try {
      configure();
      await Promise.all([ctx.resume(),audio.play()]);
      if(id===pending) frame=requestAnimationFrame(draw);
    } catch {
      if(id===pending){stop();$('#send-error').hidden=false}
    }
  };
  document.addEventListener('studio-demo-play',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
})();
