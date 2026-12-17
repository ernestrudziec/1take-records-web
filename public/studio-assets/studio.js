(() => {
  'use strict';
  // Preserve links shared before the recording studio moved to /records.
  if (['#studio', '#narzedzia', '#o-nas', '#kontakt'].includes(location.hash)) {
    location.replace('/records' + location.search + location.hash);
    return;
  }
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));

  const mixLevels = [[77,61,51,43,32,28,47,38,76],[94,55,49,35,33,23,36,29,74],[78,80,81,69,67,48,68,60,78]];
  const mixColors = ['#7abbff','#5b93ff','#659dff','#3edac9','#53ddc3','#f290cd','#b380ff','#ffa845','#ffffff'];
  function demoMix(n) {
    all('[data-mix]').forEach((btn,i) => btn.setAttribute('aria-pressed',String(i===n)));
    all('.levels i').forEach((bar,i) => {
      bar.style.setProperty('--level',mixLevels[n][i]+'%');
      bar.style.setProperty('--color',mixColors[i]);
    });
  }
  all('[data-mix]').forEach((btn,n)=>btn.addEventListener('click',()=>demoMix(n)));
  demoMix(0);
  const controls = all('[data-lang]');
  const labels = all('[data-pl]').map(node => ({node, en:node.textContent, pl:node.dataset.pl}));
  const images = all('[data-alt]').map(node => ({node,en:node.alt,pl:node.dataset.alt}));
  const previews=all('img[data-src-pl]').map(node=>({node,en:node.getAttribute('src'),pl:node.dataset.srcPl}));
  let language;
  function setLanguage(next) {
    language = next === 'pl' ? 'pl' : 'en';
    document.documentElement.lang = language;
    document.title = language === 'pl' ? '1take Studio — Wokale i beaty na Macu' : '1take Studio — Vocals and beats on Mac';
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
  // Short, independently rendered stems and FX excerpts from the synthetic Midnight session.
  // The byte arrays below are downsampled peak envelopes, so audio is only fetched after Play.
  const peaks = [
    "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"
  ].map(encoded => Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)));
  const items = all('.layer');
  const instrument=$('.instrument');
  const player=$('.fx-player');
  const fxCanvas=$('#fxwave');
  const variationButtons = all('[data-variation]');
  const playButtons = {song:$('.play-song'),fx:$('#play-fx'),beat:$('#play-beat')};
  if (location.protocol==='file:'){
    // An unpacked copy has no Connect server associated with its origin.
    const link=$('a[href="/"]');
    if(link)link.hidden=true;
    const report=$('a[href="/#report"]');
    if(report)report.href='mailto:contact@1take.pl?subject=1take%20Studio%20bug';
  }
  const sourceNames = ['lead','double','harmony','beat','throws','drums','bass','melody','fx'];
  const audioRoot = new URL('./', $('link[rel="icon"]').href);
  const sourceURL = i => new URL(sourceNames[i]+'.mp3', audioRoot).href;
  const segments = [[0,2.1], [3,2.87], [6,3.35], [12,2.85]];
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
  async function playAudio(mode,restart=false) {
    const pause=active?.mode===mode && !restart;
    if(active)stopAudio(restart);
    if(pause)return;
    if(restart)pauses[mode]=0;
    const beat=mode==='beat';
    const [offset,length] = beat?[0,19.2]:mode==='song'?[0,9.6]:segments[variation];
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
  items.forEach((el,i)=>el.addEventListener('click',()=>{
    muted[i]=!muted[i];
    el.setAttribute('aria-pressed',String(!muted[i]));
    if(active?.mode==='song'){
      const channel=active.sources[i];
      if(channel?.element)channel.element.muted=muted[i];
      else channel?.node.gain.setTargetAtTime(muted[i]?0:1,context.currentTime,.009);
    }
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
  const orbit=$('#orbit');
  const angle=$('#angle');
  function drawStage(){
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
      let y=pos.y-radius-9;
      while(y>size+20&&labels.some(label=>Math.abs(label.y-y)<size+5&&Math.abs(label.x-x)<half+label.half))y-=size+6;
      labels.push({title,half,x,y:Math.max(size+1,y)});
    }
    for(const label of labels){
      ctx.shadowColor='#080812';ctx.shadowBlur=6;ctx.fillStyle='#f8f6ff';
      ctx.fillText(label.title,label.x,label.y);
    }
    $('output[for="angle"]').textContent=angle.value+'°';
  }
  let drag;
  orbit.addEventListener('pointerdown',e=>{
    drag={x:e.clientX,start:Number(angle.value)};
    orbit.setPointerCapture(e.pointerId);
  });
  orbit.addEventListener('pointermove',e=>{
    if(!drag||!orbit.hasPointerCapture(e.pointerId))return;
    angle.value=String(drag.start+(e.clientX-drag.x)*154/orbit.clientWidth);
    drawStage();
  });
  orbit.addEventListener('lostpointercapture',()=>{drag=null});
  angle.addEventListener('input',drawStage);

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
        if(target===orbit)drawStage();
        else if(target===fxCanvas)drawFX();
        else if(target===instrument)drawTracks();
        else drawAlignment();
      }
    });
    [orbit,fxCanvas,instrument,$('#alignment')].forEach(node=>observer.observe(node));
  } else {
    window.addEventListener('resize',()=>{drawTracks();drawFX();drawAlignment();drawStage()});
  }
})();
