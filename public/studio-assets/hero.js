(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const links = Array.from(document.querySelectorAll('.tour-card'));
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
  for (let n = 0; n < 54; n++) {
    const k = n / 53;
    const crest = Math.sin(k * Math.PI);
    const y = 635 + 165*k;
    const d = 'M-40 ' + y + ' C 655 '+(y+250)+' 655 '+(35+620*k)+' 940 '+(127+524*k)
      + ' S 1500 '+(400-380*crest)+' 1690 '+(25+679*k);
    node(field,'path',{d,opacity:(.16+.67*crest).toFixed(2)});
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

  if ('IntersectionObserver' in window) {
    const observe = new IntersectionObserver(records => {
      for (const entry of records) {
        if (entry.target === hero) hero.classList.toggle('in-view',entry.isIntersecting);
        else if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          observe.unobserve(entry.target);
        }
      }
    });
    observe.observe(hero);
    links.forEach((link,i)=>link.style.setProperty('--delay',(i*74)+'ms'));
    document.querySelectorAll('.tour-card,.block h2,.stage h2,.gallery').forEach(el => observe.observe(el));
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
