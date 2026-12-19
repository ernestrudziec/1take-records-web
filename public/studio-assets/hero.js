(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const links = Array.from(document.querySelectorAll('.tour-card[href*="features/"],.slide-action[href*="features/"]'));
  const hero = $('.hero');
  const player = $('.play-song');
  const listening = $('#listen');
  const channels = Array.from(listening.querySelectorAll('.layer'));
  const solo = $('#solo-beat');
  const on = el => el.getAttribute('aria-pressed') === 'true';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 801px)');

  // Share the original player's gain ramps, time origin and transport.
  solo.addEventListener('click', () => {
    channels.forEach((channel, i) => {
      if (on(channel) !== (i === 3)) channel.click();
    });
    if (!on(player)) player.click();
  });
  const state = new MutationObserver(() => {
    solo.setAttribute('aria-pressed', String(channels.every((ch,i) => on(ch) === (i === 3))));
    listening.classList.toggle('on-air', on(player) && player.getAttribute('aria-busy') !== 'true');
  });
  for (const control of [player,...channels]) {
    state.observe(control, {attributes:true,attributeFilter:['aria-pressed','aria-busy']});
  }

  // studio.js changes the root language when someone switches PL / EN.
  function localize() {
    const lang = document.documentElement.lang === 'pl' ? 'pl' : 'en';
    benchmark(lang);
    for (const link of links) link.search = '?lang=' + lang;
  }
  localize();
  new MutationObserver(localize).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});

  const node = (container, tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
    container.append(el);
    return el;
  };
  // A single, cached vector surface behind the tracks. No redraw loop.
  const field = $('.ridges');
  for (let n = 0; n < 62; n++) {
    const u = n / 61, crest = Math.sin(u*Math.PI);
    const d = 'M-60 ' + (120+270*u) + ' C 155 ' + (750-540*u) + ' 236 ' + (-130+420*u) +
      ' 495 ' + (225+190*u) + ' S 990 ' + (800*crest) + ' 1140 ' + (100+330*u) +
      ' S 1415 ' + (660-515*u) + ' 1660 ' + (130+260*u);
    node(field,'path',{d,fill:'none',opacity:(.14+.68*crest).toFixed(2)});
  }

  // Each guide illustration is drawn once, then animated by CSS on intent.
  const pads = $('.pads .tour-art svg');
  const grid = ['1000101000100100','0000100000001000','1010101110101110','0010000100010010','1000001100101000'];
  grid.forEach((row,r) => {
    for (let i=0; i<row.length; i++) {
      const lit=row[i] === '1';
      node(pads,'rect',{x:25+i*14.6,y:24+r*18.6,width:11.4,height:14,rx:2.4,stroke:'none',
        fill:lit ? ['#ff784d','#ffc373','#ff8a4b','#ffbe98','#ff6846'][r] : '#ffffff',
        opacity:lit ? (i%2 ? .72 : 1) : i%4 === 0 ? .16 : .078});
    }
  });
  node(pads,'path',{d:'M23 18V119',class:'needle'});

  function wave(el,x,cy,w,h,seed,color) {
    // Pack the strokes into one path per waveform.
    let d='';
    for (let i=0; i<w; i+=2) {
      const phase=(i+seed)*.39;
      const shape = Math.abs(Math.sin(i/w*Math.PI))**.45;
      const peak = shape*(.52+.22*Math.sin(phase*.33)+.22*Math.cos(phase*1.41)+.14*Math.sin(phase*4.8));
      const size=Math.max(.48,h*peak);
      d+='M'+(x+i)+' '+(cy-size).toFixed(1)+'v'+(size*2).toFixed(1);
    }
    node(el,'path',{d,stroke:color,'stroke-width':1.26});
  }
  const split = $('.split-stems .tour-art svg');
  wave(split,22,69,69,40,4,'#e1fff9');
  ['#ff8655','#e7a4fd','#83b5ff','#5de4c8'].forEach((color,i) => {
    const cy=26+28.6*i;
    node(split,'path',{d:'M93 69 C117 69 113 '+cy+' 137 '+cy,stroke:color,opacity:.64});
    const group=node(split,'g',{class:'separated'});
    group.style.setProperty('--shift',(69-cy)*.73+'px');
    wave(group,142,cy,116,12,17*i,color);
  });
  const vox = $('.voices .tour-art svg');
  for (let i=0; i<3; i++) {
    const cy=34+i*35;
    const color=['#80b7ff','#79a6fa','#68e1de'][i];
    node(vox,'rect',{x:23,y:cy-15,width:234,height:30,rx:4,fill:color,opacity:.11,stroke:color});
    const group=node(vox,'g',{class:i===1 ? 'timing':''});
    wave(group,28,cy,45,13,7+i,color);
    wave(group,80,cy,88,14,24+i,color);
    wave(group,178,cy,63,13,11+i,color);
  }
  node(vox,'path',{d:'M80 17V121 M178 17V121',stroke:'#c7dcff','stroke-dasharray':'2 4',opacity:.67});

  const env = $('.curves .tour-art svg');
  node(env,'path',{d:'M25 25H255M25 55H255M25 85H255M25 115H255M25 25V115M71 25V115M117 25V115M163 25V115M209 25V115M255 25V115',class:'grid'});
  const data = [[25,102],[71,88],[117,40],[163,66],[209,31],[255,58]];
  const path = 'M'+data.join('L');
  node(env,'path',{d:path+'V115H25Z',fill:'currentColor',opacity:.09,stroke:'none'});
  node(env,'path',{d:path,class:'trace envelope','stroke-width':2.5});
  for (const [cx,cy] of data) node(env,'circle',{cx,cy,r:4.2,fill:'#201b24','stroke-width':2.2});

  // Miniatures use the same local waveform, pan and channel colors as the demos.
  const art = name => $('#explore .'+name+' .tour-art svg');
  const box = (el,x,y,width,height,fill,opacity=1,rx=4) =>
    node(el,'rect',{x,y,width,height,fill,opacity,rx,stroke:'none'});
  const wire = (el,d,stroke='currentColor',width=1.5,opacity=1) =>
    node(el,'path',{d,stroke,fill:'none','stroke-width':width,opacity,'stroke-linecap':'round','stroke-linejoin':'round'});
  const dot = (el,cx,cy,r,fill='currentColor',opacity=1) => node(el,'circle',{cx,cy,r,fill,opacity,stroke:'none'});
  const colors = ['#7abbff','#b896ff','#7be9ce','#ff9a79','#ffbd6b','#ed8abb'];
  const takes = art('takes-card');
  [35,69,103].forEach((cy,i) => {
    const color=i===1 ? '#ffa477' : '#afb4d5';
    const group=node(takes,'g',{opacity:i===1 ? 1 : .55});
    box(group,55,cy-14,198,28,color,.13);
    wave(group,60,cy,186,14,9+i*48,color);
    if (i===1) {
      dot(group,36,cy,10,color);
      wire(group,'M31 69l3 3 6-7','#121118',2.4);
    } else node(group,'circle',{cx:36,cy,r:8,stroke:color,fill:'none','stroke-width':1.5});
  });
  const align=art('align-card');
  for(const x of [44,117,181,231]) {
    const len = x===44?57:x===117?44:x===181?30:18;
    wave(align,x,44,len,23,x,'#a2bbff');
    const group=node(align,'g',{class:'timing'});
    wave(group,x,94,len,18,x+16,'#7cdfef');
    wire(align,'M'+(x-1)+' 18v100','#fff',1,.26);
    dot(align,x-1,70,2.4,'#a8c1ff');
  }
  const pitch=art('ara-stack');
  for(let i=0;i<6;i++)wire(pitch,'M27 '+(26+i*17)+'H253','#fff',1,.095);
  for(const [x,y,w,c] of [[27,94,34,0],[64,77,52,1],[118,43,35,5],[156,60,42,3],[201,43,52,4]]) {
    box(pitch,x,y-6,w,12,colors[c],.89,6);
    box(pitch,x+3,y-4,w-6,3,'#fff',.32,1.5);
  }
  wire(pitch,'M24 99Q39 87 55 96C66 100 59 72 77 76S111 85 115 56S141 49 155 56S181 63 195 58S200 31 223 42S243 49 255 40','#fff',1.5,.75);
  const throws=art('throws-card');
  for(let i=0;i<5;i++){
    const g=node(throws,'g',{opacity:1-i*.17,class:'echo-part'});
    g.style.setProperty('--echo',i*95+'ms');
    wave(g,26+47*i,69,40,52-i*8,14,'#86e9db');
  }
  const aux = art('aux-card');
  [[34,0],[69,1],[104,2]].forEach(([cy,j])=>{
    box(aux,27,cy-13,226,26,colors[j],.09);
    wave(aux,32,cy,80,11,cy,colors[j]);
    for(let i=0;i<6;i++)box(aux,121+16*i,cy-9,13,18,'#7fdaff',.52+i*.08,3);
    dot(aux,234,cy,7,'#ffc471');
    wire(aux,'M234 '+cy+'l2-4','#292136',2);
  });
  const send=art('parallel');
  wire(send,'M31 49H244','#788098',1.5);
  wire(send,'M58 49V82Q58 94 70 94H209Q221 94 221 82V49','#f8afe4',2);
  dot(send,31,49,6,'#8587ac');dot(send,244,49,6,'#8587ac');
  [58,221].forEach(x=>dot(send,x,49,5,'#ffb3da'));
  box(send,87,32,105,34,'#343547');
  wave(send,93,49,92,16,19,'#9bafff');
  box(send,87,78,105,33,'#553852');
  wave(send,93,94,92,13,29,'#ffc6eb');
  const automix=art('auto-card');
  [0,-116,44].forEach((angle,i)=>{
    const x=65+i*75;
    dot(automix,x,68,31,'#15141c');
    const g=node(automix,'g',{transform:'translate('+x+' 68)'});
    wire(g,'M-21.9 21.9a31 31 0 1 1 43.8 0','#333442',4.5);
    wire(g,'M-21.9 21.9a31 31 0 1 1 43.8 0',colors[i+3],4.5).setAttribute('stroke-dasharray',(73+angle*.4)+' 200');
    wire(g,'M0 -21V-10','#fff',3).setAttribute('transform','rotate('+(angle*.74)+')');
    dot(g,0,45,2,colors[i+3]);
  });
  const spatial=art('spatial');
  [1,.75,.5,.25].forEach(f=>node(spatial,'ellipse',{cx:140,cy:87,rx:103*f,ry:30*f,stroke:'#b6baff',opacity:.26}));
  for(const [x,cy,y,r,i] of [[75,80,57,6,1],[129,97,37,11,3],[207,85,47,7,2],[169,77,55,4,0],[94,105,71,7,5]]) {
    wire(spatial,'M'+x+' '+cy+'V'+y,colors[i],1.3,.7);
    dot(spatial,x,cy,2,colors[i]);
    dot(spatial,x,y,r*1.67,colors[i],.14);
    dot(spatial,x,y,r,colors[i]);
    dot(spatial,x-r*.24,y-r*.36,r*.32,'white',.64);
  }
  const master=art('ab-card');
  for(let i=0;i<4;i++)wire(master,'M25 '+(33+23*i)+'H255','#fff',1,.14);
  ['#ffd173','#7bbdff'].forEach((color,i)=>{
    let d='M25 108';
    for(let x=0;x<=230;x+=2) {
      const curve=101-57*Math.sin(Math.PI*x/239)**.57+9*Math.sin(x*.06+i)+10*Math.sin(x*.133+i)+6*Math.cos(x*.43+i*1.5)+3*Math.cos(.92*x);
      d+='L'+(25+x)+' '+curve.toFixed(1);
    }
    node(master,'path',{d:d+'V109H25Z',fill:color,opacity:.08,stroke:'none'});
    wire(master,d,color,1.65);
  });
  box(master,66,21,35,90,'#ffd174',.14,0);
  const history=art('history-card');
  for(let i=0;i<3;i++) {
    const tone=colors[i],x=35+i*73;
    box(history,x,31,64,76,tone,.12,7);
    const g=node(history,'g',{class:'bank'});
    for(let j=0;j<5;j++) {
      const h=14+Math.round(34*Math.abs(Math.cos(i+j*.44)));
      box(g,x+10+j*9,88-h,7,h,tone,.82,2);
    }
    box(history,x+10,95,20,3,tone,.5,1.5);
  }
  const channelsArt=art('listening-card');
  [3,5,0,2].forEach((c,i)=>{
    const cy=31+25*i;
    box(channelsArt,30,cy-10,220,20,colors[c],.11);
    dot(channelsArt,43,cy,4,colors[c]);
    wave(channelsArt,57,cy,185,10,9*i,colors[c]);
  });
  const collabo=art('collab-card');
  for(let x=34;x<254;x+=24)wire(collabo,'M'+x+' 26V110','#fff',1,.13);
  box(collabo,33,42,144,24,'#4783d5',.65);
  box(collabo,94,71,155,25,'#4acea5',.56);
  wave(collabo,99,83,145,11,66,'#072d27');
  wave(collabo,39,54,132,11,99,'#142043');
  [0,1].forEach(i=>{
    const g=node(collabo,'g',{transform:i ? 'translate(170 75)' : 'translate(69 22)'});
    const color=i?'#80ffca':'#ff85b4';
    const pointer=node(g,'g',{class:i?'pointer-2':'pointer-1'});
    node(pointer,'path',{d:'M0 0L9 25 14 14 25 9Z',fill:color,stroke:'#fff8','stroke-width':1.4});
    box(pointer,17,17,46,16,color,1,7);
    box(pointer,24,24,22,2,'#262531',.8);
  });

  // Timings are release data. Keep one scale across all gestures and both builds.
  function benchmark(lang) {
    const rows = [...document.querySelectorAll('[data-gesture]')];
    const compared = rows.every(row => Number(row.dataset.after) > 0);
    const scale = Math.max(...rows.flatMap(row => [+row.dataset.before, +row.dataset.after || 0]));
    const number = new Intl.NumberFormat(lang,{minimumFractionDigits:2, maximumFractionDigits:2});
    const versions = [...document.querySelectorAll('.speed-key span')].slice(1);
    versions[1].hidden = !compared;
    for (const row of rows) {
      const {before,after} = row.dataset;
      const change = Math.round((after/before-1)*100);
      const delta = Number(after) - Number(before);
      const sign = delta > 0 ? '+' : '';
      row.firstElementChild.dataset.change = compared ? sign + number.format(delta) + ' ms · ' + sign + change + '%' : '';
      row.querySelectorAll('p').forEach(p => p.remove());
      (compared ? [before,after] : [before]).forEach((value,i) => {
        const label = number.format(value) + ' ms';
        const p = document.createElement('p');
        const bar = document.createElement('b');
        const fill = document.createElement('i');
        bar.append(fill);
        fill.style.width = (value/scale*100) + '%';
        p.setAttribute('aria-label',versions[i].textContent + ' · ' + label);
        p.append(bar,label);
        row.append(p);
      });
    }
  }

  // A 16-step preview and a worked example with eight shared effects per voice.
  [...grid[0]].forEach((step,i) => {
    const pad = document.createElement('i');
    pad.style.setProperty('--lit',step === '1' ? '#fa873c' : '#423938');
    pad.style.setProperty('--step',(i*.125)+'s');
    $('.step-lights').append(pad);
  });
  const localFx = ['Delay','Phaser','Chorus','Echo','Room','Utility','Widener','Reverb'];
  const inserts = Array.from({length:8},(_,i) => '<i>'+(i+1)+'</i>');
  localFx.forEach((effect,i) => {
    const row = document.createElement('div');
    row.className = 'aux-row';
    row.style.setProperty('--print',(i*.035)+'s');
    row.innerHTML = '<span>0'+(i+1)+'<svg viewBox="0 0 124 25" preserveAspectRatio="none"></svg></span>' +
      '<div>'+inserts.join('')+'<span>32-BIT</span></div><b>'+effect+'</b>';
    wave(row.querySelector('svg'),4,12.5,116,10,(i+1)*85,'#85baff');
    $('.aux-traces').append(row);
  });
  const freeze = $('#freeze-switch');
  freeze.addEventListener('click',() => {
    const cached = !on(freeze);
    freeze.setAttribute('aria-pressed',String(cached));
    $('.freeze-graph').classList.toggle('cached',cached);
    freeze.querySelectorAll('span').forEach((label,i) => label.hidden = i !== +cached);
    $('#aux-count').textContent = localFx.length * (cached ? 1 : inserts.length+1);
  });

  // 120 peak bins per local split-*.mp3, scaled per file (amplitude ^ .67).
  // Browsing the slides incurs no audio fetch or decoder startup.
  const peaks = [
    '5666b98defdbdb3cdc6bb9aceced75deeddcb8bbbbbbbaaacbbbaaaa43336766cbaefedfddedeeddccbdfdc5444bbddeeddbdbacccbbaaa888845321',
    'b4498a8c4abb554f668549c4a476b9c6486a9c64b6444b44754442b43223b44954a74b685a6b6675b5375a7444b44763443b5934bb44749842a28110',
    'eeb9877649cb997fea8869c7eecabbabb986ba5acdb97eeba96663aa7421da8986ab7bc98abccaa86ba4aacaa6fea987664eec98cfeba95c95aa7410',
    '5656adb545996655678645565677dc878778afc767666997755887777555674555676798998898788777778887677788888877788887687875565531'
  ];
  let audition;
  function stopStem() {
    if (!audition) return;
    const {button,sound} = audition;
    audition = null;
    sound.pause();
    button.setAttribute('aria-pressed','false');
    button.querySelector('use').setAttribute('href','#play');
    button.style.removeProperty('--progress');
  }
  document.addEventListener('local-send-play',stopStem);
  document.addEventListener('studio-demo-play',stopStem);
  window.addEventListener('pagehide',stopStem);
  document.addEventListener('visibilitychange',() => { if (document.hidden) stopStem(); });
  hero.querySelectorAll('[data-preview]').forEach((button,i) => {
    const d = [...peaks[i]].map((bin,x) => {
      const height = 1+parseInt(bin,16)*1.3;
      return 'M'+(3*x+1)+' '+(22-height).toFixed(1)+'v'+(height*2).toFixed(1);
    }).join('');
    node(button.querySelector('.stem-art'),'path',{d});
    button.addEventListener('click',async () => {
      const pressed = on(button);
      stopStem();
      if (pressed) return;
      document.dispatchEvent(new Event('studio-demo-play'));
      document.dispatchEvent(new Event('stem-preview-play'));
      const sound = new Audio(button.dataset.preview);
      audition = {button,sound};
      $('.stem-error').hidden = true;
      button.setAttribute('aria-pressed','true');
      button.querySelector('use').setAttribute('href','#pause');
      sound.onended = () => { if (audition?.sound === sound) stopStem(); };
      sound.ontimeupdate = () => {
        if (audition?.sound === sound && sound.duration > 0) {
          button.style.setProperty('--progress',sound.currentTime / sound.duration);
        }
      };
      try { await sound.play(); }
      catch {
        if (audition?.sound !== sound) return;
        stopStem();
        $('.stem-error').hidden = false;
      }
    });
  });
  document.querySelectorAll('a[href="#ara-panel"]').forEach(link => {
    link.addEventListener('click',() => $('#ara').click());
  });

  const picks = [...hero.querySelectorAll('.scene-picker button')];
  const actions = [...hero.querySelectorAll('.slide-action')];
  const panels = ['#headline > span','.slide-lines p','.scene-slide'].map(sel => hero.querySelectorAll(sel));
  const auto = $('#scene-auto');
  const hold = 10500;
  let index = 0, timer, visible = true, playing = !motion.matches;
  hero.style.setProperty('--hold',hold+'ms');

  function schedule() {
    clearTimeout(timer);
    auto.setAttribute('aria-pressed',String(playing));
    auto.querySelector('use').setAttribute('href',playing ? '#pause' : '#play');
    const running = playing && visible && !document.hidden;
    picks.forEach((pick,i) => pick.classList.toggle('advancing',i === index && running));
    if (running) timer = setTimeout(() => select(index+1),hold);
  }
  function stop() {
    if (!playing) return;
    playing = false;
    schedule();
  }
  function select(next) {
    const goal = (next+picks.length)%picks.length;
    if (index !== goal) stopStem();
    hero.style.setProperty('--direction',next < index ? '-24px' : '24px');
    index = goal;
    hero.dataset.slide = index;
    $('#headline').setAttribute('aria-live', playing ? 'off' : 'polite');
    picks.forEach((pick,i) => {
      pick.setAttribute('aria-pressed',String(i===index));
      for (const panel of panels) panel[i].hidden = i !== index;
    });
    actions.forEach((link,i) => link.hidden = i !== index);
    schedule();
  }
  auto.addEventListener('click',() => {
    stopStem();
    playing = !playing;
    schedule();
  });
  picks.forEach((pick,i) => pick.addEventListener('click',() => select(i)));
  $('#scene-next').addEventListener('click',() => select(index+1));
  $('#scene-prev').addEventListener('click',() => select(index-1));
  $('#open-freeze').addEventListener('click',() => {
    stop();
    select(picks.findIndex(button=>button.getAttribute('aria-controls')==='slide-aux'));
    hero.scrollIntoView();
    freeze.focus({preventScroll:true});
  });
  for (const type of ['focusin','pointerdown','click']) {
    hero.addEventListener(type,event => {
      if (!auto.contains(event.target)) stop();
    },true);
  }
  $('.scene-rail').addEventListener('keydown',event => {
    const next = {ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:picks.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    stop();
    select(next);
    picks[index].focus({preventScroll:true});
  });
  let contact, suppressUntil = 0;
  const viewport = $('.scene-viewport');
  viewport.addEventListener('pointerdown', e => {
    contact = e.isPrimary && e.pointerType !== 'mouse' && !e.target.closest('.stage-demo') ? e : null;
  });
  viewport.addEventListener('pointercancel',() => contact = null);
  viewport.addEventListener('pointerup', e => {
    if (!contact || e.pointerId !== contact.pointerId) return;
    const dx = e.clientX-contact.clientX, dy = e.clientY-contact.clientY;
    contact = null;
    if (Math.abs(dx) < 44 || Math.abs(dy) > Math.abs(dx)*.8) return;
    suppressUntil = performance.now()+400;
    select(index-Math.sign(dx));
  });
  viewport.addEventListener('click',e => {
    if (e.detail && performance.now()<suppressUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  },true);
  motion.addEventListener('change',stop);
  document.addEventListener('visibilitychange',schedule);
  schedule();

  if ('IntersectionObserver' in window) {
    const observe = new IntersectionObserver(records => {
      for (const entry of records) {
        if (entry.target === hero) {
          hero.classList.toggle('in-view',entry.isIntersecting);
          visible = entry.isIntersecting;
          if (!visible) stopStem();
          schedule();
        }
        else if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          observe.unobserve(entry.target);
        }
      }
    });
    observe.observe(hero);
    document.querySelectorAll('.tour-card').forEach((link,i)=>link.style.setProperty('--delay',(i%4*72)+'ms'));
    document.querySelectorAll('.tour-card,.block h2,.stage h2,.gallery,.speed-data').forEach(el => observe.observe(el));
  }
  const wrapper = $('.instrument');
  const desk = $('.console-depth');
  let frame=0;
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;
    desk.style.removeProperty('--tilt-x');
    desk.style.removeProperty('--tilt-y');
  }
  wrapper.addEventListener('pointermove', event => {
    if (frame || !pointer.matches || motion.matches || event.pointerType !== 'mouse') return;
    frame=requestAnimationFrame(() => {
      frame=0;
      const box = wrapper.getBoundingClientRect();
      desk.style.setProperty('--tilt-x',(((event.clientX-box.x)/box.width-.5)*8).toFixed(2)+'deg');
      desk.style.setProperty('--tilt-y',(((event.clientY-box.y)/box.height-.5)*-8).toFixed(2)+'deg');
    });
  }, {passive:true});
  wrapper.addEventListener('pointerleave',reset);
  motion.addEventListener('change',reset);
  pointer.addEventListener('change',reset);
})();
