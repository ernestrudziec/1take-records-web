(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const mode = document.body.dataset.feature;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = new URL('.', $('link[rel="icon"]').href);
  const demo = $('#demo'), play = $('#play'), panel=$('.console');
  const counter=$('#counter'), options=$('#options'), message=$('#message');
  const text = all('[data-pl]').map(node=>[node,node.textContent,node.dataset.pl]);
  let locale, refresh=()=>{}, playing=false, loading=false, frame, start=0, ctx, bus, timer;
  let cache, sources=[], tracks=[], fallback=[], duration=0;
  let nextBeat=0, bpm=110, lastStep=-1;
  let curve=[-1,-1,-14,-14,-1], bypass=false, solo=-1;
  const tr=(en,pl)=>locale==='pl'?pl:en;
  const button=(label,fn,parent=options)=>{
    const el=document.createElement('button');
    el.type='button'; el.textContent=label; el.addEventListener('click',fn);
    parent.append(el); return el;
  };
  function updatePlay(){
    play.disabled=loading;
    play.setAttribute('aria-pressed',String(playing));
    play.textContent=loading?'···':playing?'■　Stop':tr('▶　Play','▶　Odtwórz');
    panel.classList.toggle('playing',playing);
  }
  function language(lang){
    locale=lang==='pl'?'pl':'en';
    document.documentElement.lang=locale;
    text.forEach(([node,en,pl])=>node.textContent=tr(en,pl));
    document.title=$('nav [aria-current]').textContent+' · 1take Studio';
    all('.lang button').forEach(b=>b.setAttribute('aria-pressed',String(b.lang===locale)));
    all('a[href]:not([href^="#"]):not([target])').forEach(a=>a.search='?lang='+locale);
    if(mode==='beat-lab') $('.shot img').src=new URL(tr('guide-beat-lab.png','guide-beat-lab-pl.png'),root);
    updatePlay(); refresh();
  }
  let pref;
  try {pref=localStorage.getItem('1take.lang')}catch{}
  language(new URLSearchParams(location.search).get('lang')||pref||navigator.language.slice(0,2));
  all('.lang button').forEach(b=>b.onclick=()=>{
    language(b.lang);
    try{localStorage.setItem('1take.lang',locale)}catch{}
    try{history.replaceState(null,'','?lang='+locale+location.hash)}catch{}
  });
  const dialog=$('dialog');
  $('.shot').onclick=()=>{$('dialog img').src=$('.shot img').src;dialog.showModal()};
  dialog.onclick=()=>dialog.close();
  all('details').forEach(el=>el.addEventListener('toggle',()=>{
    if(el.open) all('details[open]').forEach(other=>{if(other!==el)other.open=false});
  }));

  const grids=[
    [[0,3,7,10,14],[4,12],[0,2,4,6,8,10,12,14],[6,13]],
    [[0,4,8,12],[4,12],[2,6,10,14],[9,15]],
    [[0,7,10],[4,12],[1,5,7,9,13,15],[3,10]]
  ];
  const pads=[], colors=['#ff9168','#ffca72','#4fe3c7','#ab98ff'];
  const gridNames=[['Kick','Stopa'],['Snare','Werbel'],['Hats','Haty'],['Rim','Rim']];
  let preset=0;
  function setGrid(index){
    preset=index;
    pads.forEach((pad,i)=>pad.setAttribute('aria-pressed',String(grids[preset][i>>4].includes(i%16))));
  }
  if(mode==='beat-lab'){
    demo.className='matrix';
    demo.append(document.createElement('div'));
    for(let i=0;i<16;i++){
      const label=document.createElement('span');
      label.className='step-label tick';label.textContent=i%4?'·':String(i/4+1);
      demo.append(label);
    }
    for(let i=0;i<64;i++){
      const row=i>>4, tint=colors[row];
      if(!(i%16)){
        const name=document.createElement('span');
        name.className='step-label voice';name.style.color=tint;demo.append(name);
      }
      const pad=button('',()=>{
        const on=pad.getAttribute('aria-pressed')!=='true';
        pad.setAttribute('aria-pressed',String(on));
        if(on && !playing && (window.AudioContext||window.webkitAudioContext)){
          audio(); ctx.resume().catch(()=>{});
          hit(row,ctx.currentTime+0.006);
        }
      },demo);
      pad.className='pad';pad.style.setProperty('--t',tint);pads.push(pad);
    }
    const picker=button('',()=>{setGrid((preset+1)%3);refresh()});
    const range=document.createElement('input');
    const rate=document.createElement('label');
    const value=document.createElement('output');
    range.type='range';range.min='74';range.max='166';range.value=bpm;
    range.oninput=()=>{
      const seconds=ctx?ctx.currentTime-start:0;
      const beats=seconds*bpm/15;bpm=Number(range.value);
      if(playing) start=ctx.currentTime-beats*15/bpm;
      value.textContent=bpm+' BPM';
    };
    rate.append(range,value);options.append(rate);range.oninput();setGrid(0);
    refresh=()=>{
      picker.textContent=['Bounce','House','UK Garage'][preset]+' ↻';
      picker.title=tr('Next pattern','Następny rytm');
      all('.voice').forEach((el,i)=>el.textContent=tr(...gridNames[i]));
      pads.forEach((b,i)=>b.setAttribute('aria-label',tr(...gridNames[i>>4])+' · '+(1+i%16)));
      range.setAttribute('aria-label',tr('Tempo','Tempo'));
    };
  }
  let noise;
  function audio(){
    if(ctx)return;
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    bus=ctx.createGain();bus.gain.value=.78;bus.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.2),ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  }
  function hit(row,t){
    const kick=row===0, tonal=kick||row===3;
    const source=tonal?ctx.createOscillator():ctx.createBufferSource();
    const env=ctx.createGain();
    const length=[.26,.15,.058,.065][row];
    if(tonal){
      source.frequency.setValueAtTime(kick?148:820,t);
      source.frequency.exponentialRampToValueAtTime(kick?45:390,t+(kick?.097:.026));
      source.connect(env);
    }else{
      source.buffer=noise;
      const filter=ctx.createBiquadFilter();filter.type='highpass';
      filter.frequency.value=row===1?950:7200;
      source.connect(filter).connect(env);
    }
    env.gain.setValueAtTime([.65,.32,.23,.19][row],t);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    env.connect(bus);source.start(t);source.stop(t+length+.002);
    sources.push(source);
    source.onended=()=>{source.disconnect();env.disconnect();sources=sources.filter(s=>s!==source)};
  }
  function schedule(){
    const sec=15/bpm;
    nextBeat=Math.max(nextBeat,Math.floor((ctx.currentTime-start)/sec));
    while(start+nextBeat*sec<ctx.currentTime+.085){
      const step=nextBeat%16;
      for(let i=0;i<4;i++) if(pads[i*16+step].getAttribute('aria-pressed')==='true')
        hit(i,start+nextBeat*sec);
      nextBeat++;
    }
  }
  // Per-stem RMS envelopes of the built-in splitter demo.
  const waves=[[6,8,8,8,6,14,12,7,9,8,19,21,21,20,12,14,16,16,11,4,15,21,21,15,6,13,16,16,15,5,14,18,21,21,21,19,19,10,5,5,18,19,21,22,19,19,15,16,18,8,5,17,17,16,17,18,16,17,16,17,16,15,15,15,16,17,16,16,16,15,14,15,15,15,10,2,4,4,3,4,7,8,9,8,7,14,17,17,11,6,18,22,21,20,21,24,22,22,20,20,16,19,20,20,19,18,19,17,18,17,9,17,19,17,18,15,6,5,5,4,6,14,17,18,17,19,20,22,22,20,19,19,17,19,19,17,17,15,17,17,17,16,17,17,16,14,14,14,11,12,13,14,11,5,4,4,3,4,2,1],[23,9,6,7,7,9,7,7,5,7,10,5,18,13,13,10,8,8,7,6,22,8,8,9,6,10,7,6,15,16,9,5,18,12,8,9,10,18,12,8,22,11,8,8,8,10,7,16,13,8,5,7,6,12,18,8,8,7,5,8,22,8,7,8,7,9,5,5,6,6,6,4,20,9,7,2,3,3,2,4,24,7,6,6,6,10,7,5,15,12,7,5,19,14,7,10,8,17,13,9,22,10,9,9,9,9,8,19,10,6,6,7,6,16,16,9,7,7,4,7,22,8,7,7,8,9,6,5,8,7,6,5,18,9,8,9,6,7,15,15,20,8,7,7,8,9,5,15,15,7,7,4,20,8,3,9,2,2,1,1],[16,21,14,16,14,14,8,7,11,11,8,2,7,18,14,17,14,14,4,9,21,24,18,13,13,13,8,6,10,16,14,9,7,21,20,18,15,12,16,14,10,17,14,14,15,14,8,5,16,14,10,6,10,16,19,15,15,15,4,9,19,18,17,16,14,14,8,6,10,9,8,1,6,16,13,8,5,3,1,1,17,15,10,11,13,14,7,6,10,16,14,9,7,17,12,11,13,12,16,14,16,17,15,15,15,14,8,4,16,14,11,5,10,15,15,17,15,13,4,9,21,24,18,13,13,14,8,7,10,10,8,1,7,23,21,15,13,13,3,16,20,19,17,16,14,14,8,4,16,14,10,6,6,17,12,8,5,2,1,1],[10,14,14,12,12,8,11,11,9,8,7,9,9,13,15,13,10,10,11,11,10,14,13,14,16,13,10,8,9,10,10,11,11,12,15,12,12,12,14,16,14,17,17,16,17,17,20,17,19,17,15,14,13,13,14,14,16,13,15,14,21,22,19,23,19,12,13,13,15,21,23,16,13,18,20,13,14,14,10,9,12,16,13,10,10,11,9,9,10,8,12,16,16,19,20,17,22,22,22,15,18,18,20,19,17,18,18,17,16,16,18,12,14,18,18,18,18,15,18,13,11,15,16,14,18,19,19,17,23,22,17,21,20,16,14,18,15,19,21,19,15,24,17,17,15,18,19,15,19,15,14,12,10,16,16,11,11,8,5,1]];
  const split=mode==='stem-splitter', envelope=mode==='automation';
  const names=split?[['Vocals','Wokal'],['Drums','Bębny'],['Bass','Bas'],['Other','Reszta']]:
    [['Lead','Lead'],['Doubles','Duble'],['Harmony','Harmonie'],['Beat','Beat']];
  const files=split?['split-vocals','split-drums','split-bass','split-other']:
    envelope?['lead','beat']:['lead','double','harmony','beat'];
  const tints=split?['#6cbaff','#ff9c6f','#b7a0ff','#63ddbe']:['#7cbcfe','#b5a2ff','#54e7d5','#ffb977'];
  let levels=[1,.52,.58,.47];
  function gains(position){
    if(split)return files.map((_,i)=>solo<0||solo===i?.82:0);
    if(!envelope) return levels.map((v,i)=>solo>=0&&i!==solo?0:v*.82);
    const x=Math.min(3.9999,position*4),k=Math.floor(x);
    const db=curve[k]+(curve[k+1]-curve[k])*(x-k);
    return [.8,bypass?.82:.82*Math.pow(10,db/20)];
  }
  function adjust(pos){
    gains(pos).forEach((value,i)=>{
      if(tracks[i])tracks[i].gain.setTargetAtTime(value,ctx.currentTime,.012);
      if(fallback[i])fallback[i].volume=Math.min(1,value);
    });
  }
  function curvePath(){
    const points=curve.map((v,i)=>[i*25,10+(3-v)*80/27]);
    $('#automationLine').setAttribute('d','M'+points.map(p=>p.join(',')).join(' L'));
    all('.node').forEach((node,i)=>{
      node.style.setProperty('--y',points[i][1]+'%');
      node.setAttribute('aria-valuenow',curve[i]);node.setAttribute('aria-valuetext',curve[i]+' dB');
    });
    demo.classList.toggle('bypass',bypass);
  }
  if(envelope){
    const chart=document.createElement('div');chart.className='plot';
    chart.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path id="automationLine" fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><i class="playhead"></i>';
    demo.append(chart);
    for(let i=0;i<curve.length;i++){
      const node=button('',()=>{},chart);
      node.className='node';node.setAttribute('role','slider');node.setAttribute('aria-valuemin','-24');node.setAttribute('aria-valuemax','3');
      node.setAttribute('aria-orientation','vertical');node.style.setProperty('--x',i*25+'%');
      node.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();move(i,e.key==='Home'?-24:e.key==='End'?3:curve[i]+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1));
      };
    }
    function move(index,db){
      curve[index]=Math.max(-24,Math.min(3,Math.round(db)));
      curvePath();readout.textContent=(curve[index]>0?'+':'')+curve[index]+' dB';
    }
    let drag;
    const change=e=>{
      if(drag===undefined)return;
      const bounds=chart.getBoundingClientRect();
      move(drag,3-((e.clientY-bounds.top)/bounds.height-.1)*27/.8);
    };
    chart.onpointerdown=e=>{
      const rect=chart.getBoundingClientRect();
      drag=Math.max(0,Math.min(4,Math.round((e.clientX-rect.left)*4/rect.width)));
      chart.setPointerCapture(e.pointerId);change(e);
    };
    chart.onpointermove=change;chart.onlostpointercapture=()=>drag=undefined;
    const readout=document.createElement('output');readout.textContent='−14 dB';options.append(readout);
    const compare=button('',()=>{bypass=!bypass;refresh()});
    const reset=button('',()=>{curve=[-1,-1,-14,-14,-1];bypass=false;move(2,-14);refresh()});
    refresh=()=>{
      compare.textContent=tr('Bypass','Pomiń');reset.textContent=tr('Reset','Reset');
      compare.setAttribute('aria-pressed',String(bypass));
      all('.node').forEach((node,i)=>node.setAttribute('aria-label',tr('Point ','Punkt ')+(i+1)));
      curvePath();
    };
  }else if(mode!=='beat-lab'){
    demo.className='strips';
    names.forEach((_,i)=>{
      const row=document.createElement(split?'button':'label');row.className='strip';row.style.setProperty('--t',tints[i]);
      const name=document.createElement('span');row.append(name);
      if(split){
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 400 52');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
        const bars=waves[i].map((h,j)=>'M'+(j*2.5+1)+' '+(26-h)+'v'+2*h).join('');
        svg.innerHTML=`<path d="${bars}" stroke="currentColor" stroke-width="1.7"/>`;
        row.append(svg);
        row.onclick=()=>{solo=solo===i?-1:i;refresh()};
      }else{
        const f=document.createElement('input');f.type='range';f.min=0;f.max=100;f.value=levels[i]*100;
        const val=document.createElement('output');val.className='value';
        f.oninput=()=>{levels[i]=Number(f.value)/100;val.textContent=f.value+'%';solo=-1;refresh()};
        val.textContent=f.value+'%';row.append(f,val);
      }
      demo.append(row);
    });
    const cursor=document.createElement('i');cursor.className='playhead';demo.append(cursor);
    const whole=button('',()=>{solo=-1;refresh()});
    const focus=button('',()=>{solo=0;refresh()});
    refresh=()=>{
      whole.textContent=tr('Full mix','Pełny miks');whole.setAttribute('aria-pressed',String(solo<0));
      focus.textContent=split?tr('Vocal solo','Sam wokal'):tr('Lead solo','Sam lead');focus.setAttribute('aria-pressed',String(solo===0));
      all('.strip').forEach((row,i)=>{
        row.firstChild.textContent=tr(...names[i]);
        if(split)row.setAttribute('aria-pressed',String(solo===i));
      });
      adjust(0);
    };
  }
  function paint(){
    if(!playing)return;
    const elapsed=fallback.length?fallback[0].currentTime:Math.max(0,ctx.currentTime-start);
    if(mode==='beat-lab'){
      const step=Math.floor(elapsed*bpm/15)%16;
      if(step!==lastStep){
        lastStep=step;counter.textContent=String(step+1).padStart(2,'0')+' / 16';
        if(!reduced.matches)pads.forEach((pad,i)=>pad.classList.toggle('now',i%16===step));
      }
    }else{
      const p=elapsed/duration;
      if(p>=1){stop();return}
      if(envelope)adjust(p);
      counter.textContent=elapsed.toFixed(2).padStart(5,'0');
      if(!reduced.matches)demo.style.setProperty('--progress',100*p+'%');
    }
    frame=requestAnimationFrame(paint);
  }
  function stop(){
    playing=false;
    clearInterval(timer);cancelAnimationFrame(frame);
    for(const src of sources){try{src.stop()}catch{}}
    tracks.forEach(node=>node.disconnect());
    sources=[];tracks=[];
    fallback.forEach(node=>node.pause());fallback=[];
    pads.forEach(p=>p.classList.remove('now'));lastStep=-1;
    updatePlay();
  }
  async function begin(){
    if(loading)return;
    if(playing){stop();return}
    message.textContent='';loading=true;updatePlay();
    try{
      const local=location.protocol==='file:' && mode!=='beat-lab';
      if(!local){audio();await ctx.resume()}
      if(mode==='beat-lab'){
        start=ctx.currentTime+.03;nextBeat=0;schedule();timer=setInterval(schedule,25);
      }else if(local){
        fallback=files.map(name=>new Audio(new URL(name+'.mp3',root).href));
        adjust(0);
        await Promise.all(fallback.map(a=>a.play()));
        duration=Math.min(...fallback.map(a=>a.duration));
        fallback[0].onended=stop;
      }else{
        if(!cache)cache=await Promise.all(files.map(async name=>{
          const response=await fetch(new URL(name+'.mp3',root));
          if(!response.ok)throw new Error('Audio unavailable');
          return ctx.decodeAudioData(await response.arrayBuffer());
        }));
        duration=Math.min(...cache.map(buffer=>buffer.duration));
        start=ctx.currentTime+.045;
        cache.forEach((buffer,i)=>{
          const src=ctx.createBufferSource(), gain=ctx.createGain();
          src.buffer=buffer;gain.gain.value=gains(0)[i];src.connect(gain).connect(bus);
          tracks.push(gain);sources.push(src);src.start(start,0,duration);
        });
      }
      if(document.hidden){stop();return}
      playing=true;paint();
    }catch{stop();message.textContent=tr('Audio unavailable. Press Play to retry.','Brak dźwięku. Naciśnij Odtwórz, by spróbować ponownie.')}
    finally{loading=false;updatePlay()}
  }
  play.onclick=begin;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  refresh();
})();
