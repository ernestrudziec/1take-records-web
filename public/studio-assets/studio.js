(() => {
  'use strict';
  // Preserve links shared before the recording studio moved to /records.
  if (['#studio', '#narzedzia', '#o-nas', '#kontakt'].includes(location.hash)) {
    location.replace('/records' + location.search + location.hash);
    return;
  }
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  if (location.protocol === 'file:') {
    all('a[href="/"],a[href="/#report"]').forEach(link => {
      link.href = 'https://onetake-connect-oct9.onrender.com' + link.getAttribute('href');
    });
  }

  const mixLevels = [[77,61,51,43,32,28,47,38,76],[94,55,49,35,33,23,36,29,74],[78,80,81,69,67,48,68,60,78]];
  const mixColors = ['#7abbff','#5b93ff','#659dff','#3edac9','#53ddc3','#f290cd','#b380ff','#ffa845','#ffffff'];
  // Both snapshots share the same nine faders. The hero changes the view
  // without interrupting an audio example the visitor is already playing.
  const snapshot = $('.snapshot-faders');
  mixColors.forEach((color,i) => {
    const strip = document.createElement('span');
    strip.style.setProperty('--color',color);
    strip.innerHTML = '<i></i><b></b><small>0'+(i+1)+'</small>';
    snapshot.append(strip);
  });
  function demoMix(n) {
    all('[data-scene-mix]').forEach((btn,i) => btn.setAttribute('aria-pressed',String(i===n)));
    all('.snapshot-faders span').forEach((bar,i) => {
      bar.style.setProperty('--level',mixLevels[n][i]+'%');
    });
    all('[data-mix]').forEach((btn,i) => btn.setAttribute('aria-pressed',String(i===n)));
    all('.levels i').forEach((bar,i) => {
      bar.style.setProperty('--level',mixLevels[n][i]+'%');
      bar.style.setProperty('--color',mixColors[i]);
    });
  }
  all('[data-mix]').forEach((btn,n)=>btn.addEventListener('click',()=>demoMix(n)));
  all('[data-scene-mix]').forEach((btn,n)=>btn.addEventListener('click',()=>demoMix(n)));
  demoMix(0);
  const controls = all('[data-lang]');
  const labels = all('[data-pl]').map(node => ({node, en:node.textContent, pl:node.dataset.pl}));
  const images = all('[data-alt]').map(node => ({node,en:node.alt,pl:node.dataset.alt}));
  const previews=all('img[data-src-pl]').map(node=>({node,en:node.getAttribute('src'),pl:node.dataset.srcPl}));
  let language;
  function setLanguage(next) {
    language = next === 'pl' ? 'pl' : 'en';
    document.documentElement.lang = language;
    all('[data-service-page]').forEach(a => a.setAttribute('href', a.dataset.servicePage + '.html?lang=' + language));
    document.title = language === 'pl' ? '1take Studio — Nagrywaj, produkuj i miksuj na Macu' : '1take Studio — Record, produce and mix on Mac';
    labels.forEach(label => { label.node.textContent = label[language]; });
    images.forEach(image => { image.node.alt = image[language]; });
    previews.forEach(img=>{ if (img.node.getAttribute('src')!==img[language]) img.node.src=img[language]; });
    controls.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === language)));
    drawAlignment();
    drawStage();
    updateButtons();
  }
  controls.forEach(button => button.addEventListener('click',() => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem('1take.lang', language); } catch { /* Local file preview. */ }
  }));

  const views = all('.room-switch button');
  views.forEach(button => button.addEventListener('click', () => {
    views.forEach(view => {
      view.setAttribute('aria-pressed', String(view === button));
      document.getElementById(view.getAttribute('aria-controls')).hidden = view !== button;
    });
  }));

  const featureToggle = $('#toggle-features');
  const groups = all('#feature-groups details');
  function updateFeatureToggle() {
    const expanded = groups.every(group => group.open);
    featureToggle.firstElementChild.hidden = expanded;
    featureToggle.lastElementChild.hidden = !expanded;
  }
  featureToggle.addEventListener('click', () => {
    const expand = groups.some(group => !group.open);
    groups.forEach(group => { group.open = expand; });
    updateFeatureToggle();
  });
  groups.forEach(group => group.addEventListener('toggle', updateFeatureToggle));
  updateFeatureToggle();
  featureToggle.hidden = false;

  const tabs = all('[role="tab"]');
  const currentPanel = button => document.getElementById(button.getAttribute('aria-controls'));
  function chooseTab(button) {
    tabs.forEach(tab => {
      tab.setAttribute('aria-selected',String(tab===button));
      tab.tabIndex = tab===button ? 0 : -1;
      currentPanel(tab).hidden = tab!==button;
    });
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click',() => chooseTab(tab));
    tab.addEventListener('keydown',e => {
      const n = tabs.length;
      const next = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:n-1}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const target = tabs[(n+next)%n];
      chooseTab(target);
      target.focus();
    });
  });

  const dialog = $('#lightbox');
  const image = $('#lightbox img');
  function openImage(img) {
    image.src = img.src;
    image.alt = img.alt;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      dialog.scrollTo(0,0);
    } else {
      window.open(img.src,'_blank','noopener');
    }
  }
  $('#enlarge').addEventListener('click',() => openImage($('figure:not([hidden]) img')));
  all('.zoom').forEach(button => button.addEventListener('click',() => openImage(button.querySelector('img'))));
  dialog.addEventListener('click',e => {
    if (e.target === dialog || e.target.closest('button')) dialog.close();
  });

  function canvas(id) {
    const node = typeof id === "string" ? $(id) : id;
    const scale = Math.min(2,window.devicePixelRatio || 1);
    const width = node.clientWidth, height = node.clientHeight;
    if (!width || !height || !node.getContext) return null;
    node.width = Math.round(width*scale);
    node.height = Math.round(height*scale);
    const ctx = node.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(scale,0,0,scale,0,0);
    return {ctx,width,height};
  }
  // Stars, 8 bars at 126 BPM. Original vocal by Ehved (CC0), Freesound 726747.
  // The byte arrays below are downsampled peak envelopes, so audio is only fetched after Play.
  const peaks = [
    "AAAAAAAAAAAAAAAAAAAAAIfcfrzJubri5fX57+CZAQEAAPb57PHx8+3v8/Lz7Onh2s729ubO09Xc3+Ph2s7SvLUxAAAAAP//1MzO0NDX19zc1aZ8VlOJhnnDxMrPu7S0r7Wlk45mRQ/1y6uvtb3CwMbK0M7P0czCwb6/19zY07/Pz8Xo3+bb3lMACMfY18/Mzc7AwNLTytTP0sjR18jB0tCvnl4mNsHDvrWkq//9///r6q++wcC1ra6pqKipqKOjpKOhoqCfpaOno6Kio6ikpKOkpKGcl5ycnZ6dmpuZoaSlpKSlpKOhoKCgo6Gio6Sjo6OinpygoJ6ZmJWZm5qZmJiTl5qoeiwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwqmlvMW7t66smpiXaYBtb5+On/Hw7ebj4+Th2drg4N3d3uDg4+Xh0NTW1r61vMPP3+Dc1sykd6/c177I19jX3N/e39/i4t/R2+Dd2dfKxK2wtrq4vby0s7ZI17Tj4Ofk4ODe4eHc1dPJx8SuoD4AAAAAAAAAAAAAAAAAAAAAAGSerrW3qK2xt7i8u7/GxcbIysvP1Nrc2NbW1NbZ2NbV08/Lzc3NzMjFwL/ExcbKzMrJxcPAvr29tri+wsPCwbmzs66ur6apr7S0uLe5t7WwraqmopuampiYlZmon5+ajZCSkZGRkZCNi4aAeHViVjQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "AAAAAAAAAAAAAAAAAAAAAAAaGTo8QE5GTGVtfYmUko+Jd4OWn6eqor3CpruawqHRusK9udfCw9LDvdPMvrernrSijISOc3xrl6aVlJiXyMussq2koKmHnJuViH9tk3t4dZd/coR3ZVhQiHt/jZiXp5uOo5Geo6KyjbaqnoyVlJGHjn15mcTi1NS0xaOnp8HL0Mnd+vf/1Nry4vqv7+3Gx+rbxuXEkY3A17icrqLj3OTp09Kyz9i+s7expZ2XpZeRuIzInLipg4mHgX52j42BfoOerLSlpJGcmnqIdmV8jYWHhKKLe3xvfXVvf453g22Ic3x8gXx9coSKb3OAdHtudpBygYKGlYRnbWFiWktLQkVESDQtNi8sKyYfJCAaHhsdFhIPDhARERARDxsdOj1OTldLSXV4gYJ3Yltub1ews7bQxunOxub+9MjH5un/3P/t7Nvc//3G0q2z0sndz8G7vp2evrTK2ObZ3+D/78/X18Pj3b/vyOSoqMK6srmprbGsqsCekoeavpysrrTM4tnz9qywt8amrqGXn4SJf3dib2dwYF9MPkA+OkdNbG53bnpudn+Cho6YnaKhjJuTlMe5osiwuKKuzsbAqJW1xMCyuby3s8GmppitnrWvw7y/v7bEx8K8rMC/wbe0sLSjtqOypLamm5yejbe6u7a2sqmwpa2glJ2dlpmNjJGEi4WSgpCAdXJvbHB4cWFQSktLREI6NzAqKh8fHRsYFhMNCgcEAgA=",
    "BhMgLT5GNzA7fnuHiEJDNDY0JiAhHxsbGx8gHBYSEA4OCwsMDAgIBwYFBgYFBAQDAwMDAwMDAgICAgIBAQEBAQEBAAAAAARlTlFXUl1XWWRoWlpDOkQ5Q0VHUU1PV09QWVZIQ01YREBsgGpye3V8i36ejZabm42fkZKThKOfnoWSjWuChouRrJBgXWufutq60b3Fyb7b8szB1ci31L7H9s/gypiZkbDJr7OurLfZ3eTZzbnBst6+wMW3xbLDx6fBy6+gqLesnaKUmLCvmpSrrK/IrImfpae6wrKrrrSvl6mhoaGttbCjp5y7uo6UqYPEj67Uz8Kiw8mdqJWTkrPY0cPZv7q8iHVQT2ZhfaiipZ6IOktPa3J5OWd0foCChIaIYzU2MSstMCcdGSIdGx0dGhQURW9wVUtRTU1lYl64yr2/vObzzMDH4PLXzPv/ytDe1+/J/9vq+PDs9e3e39DeusvB4MDB///j6Lnc6Nbd/+C/1dre8dK/wLG+td25x6ajr6SLeZ/DuMq0tNS62tvFydvLy7bi3cGomnlufIyNpaybaHZeVFZPSUuAiq6hpJWYl56PqqmZobq4sKuloKy9pcLI5PfGzOXpz+r01NvV7L7QybnO1rjdxdXX3tHTsbvOrLu4wNHc9ralrKDEusHEx8fq7Lu+38Ge0cG9vr/n+c73z8yZpa+8kay4xLantq+5mo99c21rm6ukpp2Lk56dkEVAP3mBdm1qWEpAJg0HBAE=",
    "5//b7vL436+u09PHv7iprqe/0LqpmlhUVEpijJaRjImBfXZ9cVozXz0xNE/A19fU4Lict+3WyrCQmJmim6eoW0NBgn9zwOvm9v7r597b0LyzqJiMnZSe6NiypZNYSklQgY2RisDP0MXNvLKkfW57ak9Q0uXq39/w5t3w7MSzsa6YlI7Mz8G1s7i3up/o6Z282eDWu6rDx7+jq7e7sda5s7CoXlVNTcHE2sC8wL+1nZ2egVWAbVFJT6GloJ3S3/Tn8O3B1ci+pZqkv7xmXUqKcnzC6fnu9dDt2druvtC7vr6jvqTV07yjk0dCOzaAhY+EhoR+iYB6fWo6OT9BObrNuKyflIyHcm5kVlRNQUc9OjY9PTs5QT9Jvuv5//zMybbUppu2tKqdsKCe2861uaNpa1NRb5uhh8TE0sCyt62cc3tnVUxp0tra0Ma5ubXS4aSll5aJj4q10LWlociMs5fr/+nmzNLQzMPLwba3t7CmrMy5rLKlY1JKRc/NtMa+uLCqmaCPjVRKWFNLPp6mpabc7dXp1M3y0pG4tKiPqLZqXluEpIKQ8OP6/u/o4tzWwcS2n5iwpJfw3LCnn1ZKPzZljY+Uk4CSinuEeWQ9Yk5BRzzY2eXh2+Teyd/2ta2hl4qKjrKocVyt1rTGwvr/5f/E8d/b+aray7vCoaij2t+4npFQQzU7hM/Q2cLLx8CulKuDVk9ZU0i2xrmzp6CUfX7K3H5wXU0+Ni4jJx8YDwsGAwE=",
    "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"
  ].map(encoded => Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)));
  const items = all('.layer');
  const instrument=$('.instrument');
  const player=$('.fx-player');
  const fxCanvas=$('#fxwave');
  const variationButtons = all('[data-variation]');
  const playButtons = {song:$('.play-song'),fx:$('#play-fx'),beat:$('#play-beat')};
  const sourceNames = ['lead','double','harmony','beat','throws','drums','bass','melody','fx'];
  const audioRoot = new URL('./', $('link[rel="icon"]').href);
  const sourceURL = i => new URL(sourceNames[i]+'.mp3', audioRoot).href;
  const segments = [[0,3.4], [5.8,4.7], [11.6,5.6], [17.4,3.9]];
  let variation = 0;
  let active;
  let context;
  const cache = new Map();
  const nativeAudio = location.protocol==='file:' || !(window.AudioContext||window.webkitAudioContext);
  const muted = [false,false,false,false];
  const pauses = {song:0,fx:0,beat:0};
  const streams = new Map();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function drawWave(node, envelope, color1, color2) {
    const frame = canvas(node);
    if (!frame) return;
    const {ctx,width,height}=frame;
    const mid=height/2;
    const step = Math.max(1.35,width/envelope.length);
    const gradient = ctx.createLinearGradient(0,0,width,0);
    gradient.addColorStop(0,color1);gradient.addColorStop(1,color2);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,mid-.45,width,.9);
    for(let i=0; i*step<width; i++){
      const index = Math.floor(i*step/width*envelope.length);
      const value = envelope[index]/255;
      const amp = value*mid*.92;
      const x=i*step;
      ctx.globalAlpha=.95;
      ctx.fillRect(x,mid-amp,step*.76,amp*2);
      ctx.globalAlpha=.55;
      const core=amp*(.3+.35*Math.abs(Math.sin(index*3.13)));
      ctx.fillStyle='#fffcfb';
      ctx.fillRect(x,mid-core,step*.51,2*core);
      ctx.fillStyle=gradient;
    }
    ctx.globalAlpha=1;
  }
  function drawTracks(){
    items.forEach((b,i)=>{
      const css=getComputedStyle(b);
      drawWave(b.querySelector('canvas'),peaks[i],css.getPropertyValue('--c').trim(),css.getPropertyValue('--e').trim());
    });
  }
  function drawFX(){
    const color=getComputedStyle(player).getPropertyValue('--fx').trim();
    drawWave(fxCanvas,peaks[4+variation],color,color);
  }
  function timeText(t) { return '00:'+String(Math.floor(t)).padStart(2,'0'); }
  const heads={song:$('.heads i'),fx:$('.wave-wrap i'),beat:$('.beat-line i')};
  const timers={song:$('#song-time'),fx:$('#fx-time'),beat:$('#beat-time')};
  function showTime(mode,at,length) {
    const line=heads[mode];
    const percent=Math.max(0,Math.min(1,at/length));
    if(mode==='beat') line.style.transform='scaleX('+percent+')';
    else line.style.left=100*percent+'%';
    const label=timers[mode];
    const text=timeText(at);
    if(label.textContent!==text)label.textContent=text;
  }
  function updateButtons(){
    for(const [name,btn] of Object.entries(playButtons)){
      const playing=active?.mode===name;
      btn.setAttribute('aria-pressed',String(playing));
      btn.setAttribute('aria-busy',String(playing && active.pending));
      btn.querySelector('use').setAttribute('href',playing?'#pause':'#play');
    }
    const label=active?.mode==='song'?['Pause','Pauza']:pauses.song?['Resume','Wznów']:['Play demo','Posłuchaj demo'];
    $('.play-song span').textContent=label[language==='pl'?1:0];
    const beatLabel=active?.mode==='beat'?['Pause','Pauza']:pauses.beat?['Resume','Wznów']:['Play beat','Włącz beat'];
    $('#play-beat span').textContent=beatLabel[language==='pl'?1:0];
  }
  function stopAudio(reset=false){
    if(!active)return;
    const last=active;
    active=null;
    cancelAnimationFrame(last.animation);
    pauses[last.mode]=reset ? 0 : (last.getTime?.()??pauses[last.mode]);
    if(pauses[last.mode]>=last.duration-.04) pauses[last.mode]=0;
    for(const sound of last.sources){
      if(sound.element){sound.element.pause();continue;}
      // Fade a stopped voice at the audio clock to avoid a discontinuity.
      const now=context.currentTime;
      sound.node.gain.setTargetAtTime(0,now,.004);
      sound.source.stop(now+.022);
    }
    if(last.mode==='beat'){
      for(const strip of strips)strip.meter.style.transform='scaleY(0)';
      if(last.master) setTimeout(()=>last.master.disconnect(),80);
    }
    showTime(last.mode,pauses[last.mode],last.duration);
    updateButtons();
  }
  async function loadBuffer(index){
    if(!cache.has(index)){
      const promise=fetch(sourceURL(index)).then(r=>{
        if(!r.ok)throw Error('Missing media');
        return r.arrayBuffer();
      }).then(data=>context.decodeAudioData(data));
      cache.set(index,promise);
      promise.catch(()=>cache.delete(index));
    }
    return cache.get(index);
  }
  // Two mixes of the existing Stars stems. Levels and spectral envelopes
  // are for the unfiltered 48 kHz mixes (FFmpeg ebur128, sample peaks,
  // and a 32768-sample Hann FFT summed into eighth octaves). The browser
  // recreates the mix from those stems only after a listener presses Play.
  function masterComparison() {
    const play=$('#ab-play'), match=$('#ab-match');
    if(!play)return;
    const pair=all('.ab-pair button'), bands=all('.ab-zones button');
    const inputs=[[.9,.5,.6,.5],[.84,.672,.588,1.33]];
    const ranges=[[0,24000],[0,70],[70,180],[180,500],[500,2000],[2000,6000],[6000,24000]];
    const delta=[2.9,8.5,8.47,.89,.2,1.21,1.62];
    const curves=[
      [-63,-59,-56,-51,-37,-39,-36,-31,-30,-33,-34,-36,-38,-39,-38,-38,-39,-41,-39,-41,-40,-43,-42,-40,-37,-31,-26,-31,-29,-33,-38,-36,-39,-35,-27,-32,-35,-37,-37,-37,-37,-32,-36,-45,-40,-47,-47,-49,-48,-48,-48,-43,-49,-46,-49,-49,-48,-47,-50,-49,-49,-49,-46,-44,-43,-43,-44,-46,-45,-46,-47,-49,-51,-53,-55,-57,-59,-80,-80,-80],
      [-54,-50,-47,-42,-29,-31,-28,-23,-22,-24,-26,-27,-30,-31,-29,-30,-30,-32,-31,-32,-32,-35,-34,-33,-33,-30,-26,-31,-28,-33,-34,-33,-37,-33,-28,-32,-34,-37,-36,-37,-37,-32,-36,-44,-40,-46,-45,-47,-47,-47,-47,-43,-48,-46,-48,-48,-46,-46,-48,-47,-47,-47,-45,-43,-42,-43,-43,-44,-44,-44,-46,-47,-48,-50,-51,-52,-79,-80,-80]
    ];
    let selected=0, zone=0, session;
    const position=hz=>Math.min(480,480*Math.log2(Math.max(25,hz)/25)*8/79);
    function apply() {
      const [lo,hi]=ranges[zone];
      const trim=match.checked?-2.9:0;
      const windowRect=$('#ab-window');
      windowRect.setAttribute('x',position(lo));
      windowRect.setAttribute('width',position(hi)-position(lo));
      bands.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===zone)));
      pair.forEach((button,i)=>{
        const curve=i?$('#ab-b'):$('#ab-a');
        button.setAttribute('aria-pressed',String(i===selected));
        curve.style.opacity=i===selected?1:.4;
        curve.setAttribute('d',curves[i].map((db,j)=>{
          const y=Math.min(156,(-db-(i?trim:0)-16)*3.25);
          return (j?'L':'M')+(480*j/79).toFixed(2)+' '+y.toFixed(2);
        }).join(' '));
      });
      const d=delta[zone]+trim;
      $('#ab-delta').textContent='B − A  '+(d>0?'+':'')+d.toFixed(1)+(zone?' dB':' LU');
      if(!session?.voices)return;
      const now=context.currentTime;
      session.voices.forEach(({gain},i)=>{
        gain.gain.setTargetAtTime(inputs[selected][i]*10**((selected?trim:0)/20),now,.012);
      });
      session.high.frequency.setTargetAtTime(Math.max(10,lo),now,.008);
      session.low.frequency.setTargetAtTime(Math.min(context.sampleRate*.49,hi),now,.008);
    }
    function stop() {
      if(!session)return;
      const current=session;session=null;
      if(current.voices){
        current.out.gain.setTargetAtTime(0,context.currentTime,.008);
        current.voices.forEach(({source})=>source.stop(context.currentTime+.05));
        setTimeout(()=>current.out.disconnect(),120);
      }
      play.setAttribute('aria-pressed','false');
      play.setAttribute('aria-busy','false');
      play.querySelector('use').setAttribute('href','#play');
      play.children[1].hidden=false;play.children[2].hidden=true;
    }
    async function start() {
      if(session)return stop();
      if(nativeAudio){$('#ab-unavailable').hidden=false;return;}
      document.dispatchEvent(new Event('studio-demo-play'));
      stopAudio();
      const request=session={};
      $('#ab-unavailable').hidden=true;
      play.setAttribute('aria-pressed','true');
      play.setAttribute('aria-busy','true');
      play.querySelector('use').setAttribute('href','#pause');
      play.children[1].hidden=true;play.children[2].hidden=false;
      try{
        context??=new (window.AudioContext||window.webkitAudioContext)();
        await context.resume();
        const files=await Promise.all([0,1,2,3].map(loadBuffer));
        if(request!==session)return;
        request.high=context.createBiquadFilter();request.high.type='highpass';
        request.low=context.createBiquadFilter();request.low.type='lowpass';
        request.high.Q.value=request.low.Q.value=-3;
        request.out=context.createGain();request.out.gain.value=.78;
        request.high.connect(request.low).connect(request.out).connect(context.destination);
        const when=context.currentTime+.06;
        request.voices=files.map(buffer=>{
          const source=context.createBufferSource(), gain=context.createGain();
          source.buffer=buffer;
          source.connect(gain).connect(request.high);
          source.start(when);
          return {source,gain};
        });
        request.voices[0].source.onended=()=>{if(request===session)stop()};
        play.setAttribute('aria-busy','false');
        apply();
      }catch{
        if(request===session){stop();$('#ab-unavailable').hidden=false;}
      }
    }
    pair.forEach((button,i)=>button.addEventListener('click',()=>{selected=i;apply()}));
    bands.forEach((button,i)=>button.addEventListener('click',()=>{zone=i;apply()}));
    match.addEventListener('change',apply);
    play.addEventListener('click',start);
    document.addEventListener('studio-demo-play',stop);
    document.addEventListener('local-send-play',stop);
    window.addEventListener('pagehide',stop);
    apply();
  }
  masterComparison();

  // Each channel and the group are independent. All four stems start on
  // one Web Audio clock and loop over the same eight bars, even while muted.
  const strips=all('#strips .stem').map(element=>({
    fader:element.querySelector('input'),enable:element.querySelector('button'),
    db:element.querySelector('.stem-db'),meter:element.querySelector('.meter i')
  }));
  function amplitude(i){
    const strip=strips[i];
    return strip.enable.getAttribute('aria-pressed')==='false'||strip.fader.valueAsNumber<=-36
      ? 0 : 10**(strip.fader.valueAsNumber/20);
  }
  function applyLevels(){
    strips.forEach(({fader,db},i)=>{
      const level=fader.valueAsNumber;
      const label=level<=-36?'−∞':level.toFixed(1);
      db.textContent=label;
      fader.setAttribute('aria-valuetext',label+' dB');
      if(active?.mode!=='beat'||active.pending)return;
      const voice=active.sources[i];
      if(voice?.element){
        voice.element.volume=amplitude(i)*amplitude(4);
        voice.element.muted=amplitude(i)===0||amplitude(4)===0;
      }else{
        const target=i===4?active.master:voice?.node;
        if(target)target.gain.setTargetAtTime(amplitude(i),context.currentTime,.009);
      }
    });
  }
  strips.forEach(({fader,enable})=>{
    fader.addEventListener('input',applyLevels);
    fader.addEventListener('dblclick',()=>{fader.value=fader.defaultValue;applyLevels()});
    enable.addEventListener('click',()=>{
      const on=enable.getAttribute('aria-pressed')==='false';
      enable.setAttribute('aria-pressed',String(on));
      enable.querySelector('use').setAttribute('href',on?'#speaker':'#silent');
      applyLevels();
    });
  });
  $('#reset-beat').addEventListener('click',()=>{
    for(const {fader,enable} of strips){
      fader.value=fader.defaultValue;
      enable.setAttribute('aria-pressed','true');
      enable.querySelector('use').setAttribute('href','#speaker');
    }
    applyLevels();
  });
  applyLevels();
  function connectMeter(take,node,i){
    node.connect(i===4?context.destination:take.master);
    if(motion.matches)return;
    const analyser=context.createAnalyser();
    analyser.fftSize=1024;
    node.connect(analyser);
    take.meters.push({analyser,samples:new Float32Array(analyser.fftSize),bar:strips[i].meter,last:0});
  }
  function drawMeters(meters){
    for(const meter of meters){
      meter.analyser.getFloatTimeDomainData(meter.samples);
      let peak=0;
      for(let j=0;j<meter.samples.length;j++)peak=Math.max(peak,Math.abs(meter.samples[j]));
      const level=Math.max(0,Math.min(1,1+Math.log10(peak)/2.5),meter.last*.88);
      meter.last=level;
      meter.bar.style.transform='scaleY('+level+')';
    }
  }
  document.addEventListener('local-send-play',()=>stopAudio());
  document.addEventListener('stem-preview-play',()=>stopAudio());
  async function playAudio(mode,restart=false) {
    document.dispatchEvent(new Event('studio-demo-play'));
    const pause=active?.mode===mode && !restart;
    if(active)stopAudio(restart);
    if(pause)return;
    if(restart)pauses[mode]=0;
    const beat=mode==='beat';
    const [offset,length] = beat?[0,19.2]:mode==='song'?[0,32*60/126]:segments[variation];
    const startPoint=pauses[mode];
    const take={mode,duration:length,sources:[],pending:true};
    active=take;
    const status=$('#'+mode+'-status');
    status.textContent='';
    updateButtons();
    const voices=beat?[5,6,7,8]:mode==='song'?[0,1,2,3]:[4];
    try{
      if(nativeAudio){
        // file:// cannot reliably fetch() sibling MP3s. Native audio still works offline.
        const playing=voices.map(i=>{
          if(!streams.has(i))streams.set(i,new Audio(sourceURL(i)));
          const element=streams.get(i);
          element.currentTime=offset+startPoint;
          element.loop=beat;
          element.muted=Boolean(muted[i]);
          if(beat)element.volume=amplitude(i-5)*amplitude(4);
          take.sources.push({element});
          element.onended=()=>{if(active===take)stopAudio(true)};
          return element.play();
        });
        take.getTime=()=>Math.max(0,take.sources[0].element.currentTime-offset);
        await Promise.all(playing);
      }else{
        context??=new (window.AudioContext||window.webkitAudioContext)();
        await context.resume();
        const buffers = await Promise.all(voices.map(loadBuffer));
        if(active!==take)return;
        const zero=context.currentTime+.035;
        take.getTime=()=>{
          const elapsed=startPoint+Math.max(0,context.currentTime-zero);
          return beat?elapsed%length:elapsed;
        };
        if(beat){
          take.meters=[];
          take.master=context.createGain();
          take.master.gain.value=amplitude(4);
          connectMeter(take,take.master,4);
        }
        buffers.forEach((buffer,i)=>{
          const source=context.createBufferSource(),node=context.createGain();
          source.buffer=buffer;
          source.connect(node);
          if(beat){
            node.gain.value=amplitude(i);
            connectMeter(take,node,i);
            source.loop=true;
            source.loopEnd=length;
            source.start(zero,startPoint);
          }else{
            node.gain.value=(mode==='song'&&muted[i])?0:1;
            node.connect(context.destination);
            source.start(zero,offset+startPoint,length-startPoint);
          }
          source.onended=()=>{
            source.disconnect();node.disconnect();
            if(i===0&&active===take)stopAudio(true);
          };
          take.sources.push({source,node});
        });
      }
      if(active!==take)return;
      take.pending=false;updateButtons();
      if(beat)applyLevels();
      function tick(){
        if(active!==take)return;
        const t=take.getTime();
        if(t>=length){stopAudio(true);return;}
        showTime(mode,t,length);
        if(take.meters)drawMeters(take.meters);
        take.animation=requestAnimationFrame(tick);
      }
      tick();
    }catch{
      if(active!==take)return;
      stopAudio(true);
      status.textContent=language==='pl'?'Odtwarzanie niedostępne. Spróbuj ponownie.':'Playback unavailable. Please try again.';
    }
  }
  // Keep the four sources on the same playback clock while switching mixes.
  const mixes=all('[data-voices]');
  function markMix(){
    mixes.forEach(button=>{
      const match=muted.every((silent,i)=>silent===(i>=Number(button.dataset.voices)));
      button.setAttribute('aria-pressed',String(match));
    });
  }
  function muteLayer(i,silent){
    const el=items[i];
    muted[i]=silent;
    el.setAttribute('aria-pressed',String(!muted[i]));
    if(active?.mode==='song'){
      const channel=active.sources[i];
      if(channel?.element)channel.element.muted=muted[i];
      else channel?.node.gain.setTargetAtTime(muted[i]?0:1,context.currentTime,.009);
    }
  }
  items.forEach((el,i)=>el.addEventListener('click',()=>{
    muteLayer(i,!muted[i]);
    markMix();
  }));
  mixes.forEach(button=>button.addEventListener('click',()=>{
    items.forEach((_,i)=>muteLayer(i,i>=Number(button.dataset.voices)));
    markMix();
    if(active?.mode!=='song')playAudio('song');
  }));
  variationButtons.forEach((b,i)=>b.addEventListener('click',()=>{
    variation=i;
    player.dataset.fx=String(i);
    variationButtons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
    all('.fx-notes p').forEach((note,j)=>{note.hidden=i!==j});
    drawFX();
    playAudio('fx',true);
  }));
  for (const [mode,button] of Object.entries(playButtons))button.addEventListener('click',()=>playAudio(mode));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio()});
  window.addEventListener('pagehide',()=>stopAudio(true));

  // Stereo stage projection. Rotate points and the floor grid around the same vertical axis.
  const stages = [$('#orbit'),$('#preview-orbit')];
  function drawStage(){
    stages.forEach(renderStage);
  }
  function renderStage(orbit){
    if (!orbit.clientWidth) return;
    const angle = orbit.parentElement.querySelector('input');
    const frame=canvas(orbit);
    if (!frame)return;
    const {ctx,width:w,height:h}=frame;
    const theta=Number(angle.value)*Math.PI/180,scale=Math.min(w,h*1.35)*.33;
    const s=Math.sin(theta),c=Math.cos(theta);
    function point(x,y,z){
      const depth=z*c+x*s, perspective=3.92/(4.2-depth);
      return {x:w*.5+(x*c-z*s)*scale*perspective,
              y:h*.65+(depth*.43-y)*scale*perspective,depth,perspective};
    }
    const line=(from,to,color)=>{
      ctx.strokeStyle=color;ctx.beginPath();
      ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
    };
    // Concentric rings on the floor, divided at 22.5°.
    for(let i=1;i<=5;i++){
      ctx.strokeStyle=i===5?'#bdbaff66':'#bdbaff2a';
      ctx.beginPath();
      for(let j=0;j<=96;j++){
        const around=j/96*Math.PI*2;
        const p=point(Math.sin(around)*.26*i,0,Math.cos(around)*.26*i);
        ctx.lineTo(p.x,p.y);
      }
      ctx.stroke();
    }
    for(let i=0;i<16;i++){
      const a=i/16*2*Math.PI;
      line(point(0,0,0),point(Math.sin(a)*1.3,0,Math.cos(a)*1.3),i%4?'#bdbaff25':'#bdbaff54');
    }
    const voices=[
      [0,.9,.42,1.3,'#ff8159','Lead','Lead'],
      [-.93,.62,.34,.81,'#ea88e6','Double L','Dubel L'],
      [.95,.58,.3,.81,'#ea88e6','Double R','Dubel R'],
      [-.75,.96,-.55,.65,'#5ed8cc','Harmony','Harmonia'],
      [.73,1.07,-.58,.65,'#ffcb71','Echo','Echo'],
      [0,.31,-.87,1.05,'#73abff','Beat','Beat']
    ].map(([x,y,z,weight,color,en,pl])=>({pos:point(x,y,z),floor:point(x,0,z),weight,color,title:language==='pl'?pl:en}))
      .sort((a,b)=>a.pos.depth-b.pos.depth);
    const labels=[];
    for(const {pos,floor,weight,color,title} of voices){
      const radius=Math.max(6,w*.034*pos.perspective*weight);
      line(pos,floor,color+'89');
      ctx.fillStyle=color;
      ctx.beginPath();ctx.ellipse(floor.x,floor.y,3.5,1.7,0,0,Math.PI*2);ctx.fill();
      const glow=ctx.createRadialGradient(pos.x,pos.y,1,pos.x,pos.y,radius*3.3);
      glow.addColorStop(0,color+'9c');glow.addColorStop(1,color+'00');
      ctx.fillStyle=glow;ctx.fillRect(pos.x-4*radius,pos.y-4*radius,8*radius,8*radius);
      const orb=ctx.createRadialGradient(pos.x-radius*.34,pos.y-radius*.42,.4,pos.x,pos.y,radius);
      orb.addColorStop(0,'#fff');orb.addColorStop(.37,color);orb.addColorStop(.9,color+'90');orb.addColorStop(1,color);
      ctx.fillStyle=orb;ctx.beginPath();ctx.arc(pos.x,pos.y,radius,0,Math.PI*2);ctx.fill();
      const size=w<380?11:13;
      ctx.font='550 '+size+'px -apple-system,Arial,sans-serif';
      ctx.textAlign='center';
      const half=ctx.measureText(title).width/2+4;
      const x=Math.min(w-half,Math.max(half,pos.x));
      // A low viewport can leave no room above two overlapping voices.
      // Try below the orb if the earlier labels already occupy its top edge.
      const collides=y=>labels.some(label=>Math.abs(label.y-y)<size+5&&Math.abs(label.x-x)<half+label.half);
      let y=Math.max(size+1,pos.y-radius-9);
      while(y>size+20 && collides(y))y-=size+6;
      if(collides(y)){
        y=pos.y+radius+size+4;
        while(y<h-size-8 && collides(y))y+=size+6;
      }
      labels.push({title,half,x,y});
    }
    for(const label of labels){
      ctx.shadowColor='#080812';ctx.shadowBlur=6;ctx.fillStyle='#f8f6ff';
      ctx.fillText(label.title,label.x,label.y);
    }
    orbit.parentElement.querySelector('output').textContent=angle.value+'°';
  }
  stages.forEach(orbit => {
    const angle = orbit.parentElement.querySelector('input');
    let drag;
    orbit.addEventListener('pointerdown',e=>{
      drag={x:e.clientX,start:Number(angle.value)};
      orbit.setPointerCapture(e.pointerId);
    });
    orbit.addEventListener('pointermove',e=>{
      if(!drag||!orbit.hasPointerCapture(e.pointerId))return;
      angle.value=String(drag.start+(e.clientX-drag.x)*154/orbit.clientWidth);
      renderStage(orbit);
    });
    orbit.addEventListener('lostpointercapture',()=>{drag=null});
    angle.addEventListener('input',()=>renderStage(orbit));
  });

  const menu=$('#nav-toggle');
  function toggleNav(open){
    menu.setAttribute('aria-expanded',String(open));
    $('#primary').classList.toggle('open',open);
    menu.querySelector('use').setAttribute('href',open?'#close':'#menu');
  }
  menu.addEventListener('click',()=>toggleNav(menu.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleNav(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#primary').classList.contains('open')){toggleNav(false);menu.focus()}});
  const progress=$('.scroll-progress');
  let scheduled=false;
  function showProgress(){
    if (scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{
      const total=document.documentElement.scrollHeight-innerHeight;
      progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,total)))+')';
      scheduled=false;
    });
  }
  window.addEventListener('scroll',showProgress,{passive:true});
  showProgress();
  if(!motion.matches&&'IntersectionObserver' in window){
    const intoView=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        entry.target.classList.add('visible');
        intoView.unobserve(entry.target);
      }
    });
    for(const el of all('.product,.stage-demo,.history-demo,.fx-player,.demo,.jump-rail')){
      el.classList.add('showcase');intoView.observe(el);
    }
  }

  const timing = $('#timing');
  function drawAlignment() {
    $('output[for="timing"]').textContent = timing.value + '%';
    const frame = canvas('#alignment');
    if (!frame) return;
    const {ctx,width:w,height:h} = frame;
    const amount = Number(timing.value) / 100;
    const starts = [.025,.19,.33,.58,.735];
    const lengths = [.14,.075,.175,.1,.195];
    const shifts = [.039,.059,-.036,-.055,.046];
    const names = language==='pl' ? ['Lead','Dubel'] : ['Lead','Double'];
    ctx.font='600 11px -apple-system,Arial,sans-serif';
    for(let i=0;i<2;i++) {
      const center=(i+.59)*h/2;
      ctx.fillStyle=i?'#5ad5c2':'#80bfff';
      ctx.fillText(names[i],0,i*h/2+11);
      ctx.fillStyle='#ffffff22';ctx.fillRect(0,center,w,1);
      starts.forEach((position,k) => {
        const x=(position+(i ? shifts[k]*(1-amount) : 0))*w;
        const width=w*lengths[k];
        if (!i){
          ctx.fillStyle='#ff6938aa';
          ctx.fillRect(x,18,1,h-22);
        }
        ctx.fillStyle=i?'#5ad5c2':'#80bfff';
        for(let dx=0;dx<width;dx+=2) {
          const u=dx/width;
          const envelope = (1-Math.exp(-u*23))*Math.pow(1-u,1.24);
          const height = envelope * (1+.3*Math.sin(k*21.6+dx*.53)+.27*Math.cos(21.3*dx+i)) * h*.172;
          ctx.fillRect(x+dx,center-height,1.45,2*height);
        }
      });
    }
  }
  timing.addEventListener('input',drawAlignment);
  let preferred;
  try { preferred=localStorage.getItem('1take.lang'); } catch { /* localStorage may be unavailable */ }
  setLanguage(new URLSearchParams(location.search).get('lang') || preferred ||
    (navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en'));
  drawTracks();
  drawFX();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(items => {
      for (const {target} of items) {
        if(stages.includes(target))renderStage(target);
        else if(target===fxCanvas)drawFX();
        else if(target===instrument)drawTracks();
        else drawAlignment();
      }
    });
    [...stages,fxCanvas,instrument,$('#alignment')].forEach(node=>observer.observe(node));
  } else {
    window.addEventListener('resize',()=>{drawTracks();drawFX();drawAlignment();drawStage()});
  }
})();
