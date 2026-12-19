(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const links = Array.from(document.querySelectorAll('.tour-card,.slide-action[href*="features/"]'));
  const hero = $('.hero');
  const player = $('.play-song');
  const channels = Array.from(hero.querySelectorAll('.layer'));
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
    hero.classList.toggle('on-air', on(player) && player.getAttribute('aria-busy') !== 'true');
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
      row.firstElementChild.dataset.change = compared ? (change > 0 ? '+' : '') + change + '%' : '';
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

  // One carousel, one transport. Swiping away stops the mix and cancels autoplay.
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
    if (index === 1 && goal !== 1 && on(player)) player.click();
    hero.style.setProperty('--direction',next < index ? '-24px' : '24px');
    index = goal;
    hero.dataset.slide = index;
    $('#headline').setAttribute('aria-live', playing ? 'off' : 'polite');
    picks.forEach((pick,i) => {
      pick.setAttribute('aria-pressed',String(i===index));
      for (const panel of panels) panel[i].hidden = i !== index;
    });
    player.hidden = index > 1;
    actions.forEach((link,i) => link.hidden = i+2 !== index);
    schedule();
  }
  auto.addEventListener('click',() => {
    if (!playing && on(player)) player.click();
    playing = !playing;
    schedule();
  });
  picks.forEach((pick,i) => pick.addEventListener('click',() => select(i)));
  $('#scene-next').addEventListener('click',() => select(index+1));
  $('#scene-prev').addEventListener('click',() => select(index-1));
  player.addEventListener('click',() => { if (!index) select(1); });
  $('#open-freeze').addEventListener('click',() => {
    stop();
    select(3);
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
    contact = e.isPrimary && e.pointerType !== 'mouse' ? e : null;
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
          schedule();
        }
        else if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          observe.unobserve(entry.target);
        }
      }
    });
    observe.observe(hero);
    document.querySelectorAll('.tour-card').forEach((link,i)=>link.style.setProperty('--delay',(i*74)+'ms'));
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
