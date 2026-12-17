(() => {
  'use strict';
  // Preserve links shared before the recording studio moved to /records.
  if (['#studio', '#narzedzia', '#o-nas', '#kontakt'].includes(location.hash)) {
    location.replace('/records' + location.search + location.hash);
    return;
  }
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const controls = all('[data-lang]');
  const labels = all('[data-pl]').map(node => ({node, en:node.textContent, pl:node.dataset.pl}));
  const images = all('[data-alt]').map(node => ({node,en:node.alt,pl:node.dataset.alt}));
  let language;
  function setLanguage(next) {
    language = next === 'pl' ? 'pl' : 'en';
    document.documentElement.lang = language;
    document.title = language === 'pl' ? '1take Studio — Produkcja wokalu na Macu' : '1take Studio — Vocal production for Mac';
    labels.forEach(label => { label.node.textContent = label[language]; });
    images.forEach(image => { image.node.alt = image[language]; });
    controls.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === language)));
    drawAlignment();
  }
  controls.forEach(button => button.addEventListener('click',() => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem('1take.lang', language); } catch { /* Local file preview. */ }
  }));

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

  // One static render per layout. No background animation, external data or audio.
  function canvas(id) {
    const node = $(id);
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
  const gaussian = (x,c,r) => Math.exp(-((x-c)*(x-c))/(r*r));
  function drawSignal() {
    const frame = canvas('#signal');
    if (!frame) return;
    const {ctx,width:w,height:h} = frame;
    const compact = w < 790;
    const edge = w * (compact ? .23 : .36);
    const y = h * (compact ? .36 : .39);
    for (let side=0;side<2;side++) {
      ctx.save();
      if (side) {ctx.translate(w,0);ctx.scale(-1,1);}
      const glow = ctx.createRadialGradient(edge*.28,y,1,edge*.28,y,Math.max(1,edge*.71));
      glow.addColorStop(0,'rgba(250,61,13,.12)');
      glow.addColorStop(1,'rgba(252,60,21,0)');
      ctx.fillStyle=glow;
      ctx.fillRect(0,0,edge,h);
      const step = w > 1400 ? 3.8 : 3.1;
      for (let x=0;x<edge;x+=step) {
        const u=x/edge;
        const tone = (side ? .58*gaussian(u,.24,.14)+.82*gaussian(u,.53,.065)
                           : .72*gaussian(u,.36,.15)+.48*gaussian(u,.62,.045));
        const texture = .7 + .13 * Math.sin(x*.058+side) + .11 * Math.sin(x*.137+1) + .17*Math.cos(x*1.418);
        const falloff = Math.min(1,Math.pow(1-u,1.9)*2.65);
        const envelope = (.12 + tone+.1*Math.sin(.071*x+side))*texture;
        const amplitude = Math.max(2, envelope*h*(compact ? .23 : .33));
        const gradient = ctx.createLinearGradient(x,y-amplitude,x,y+amplitude);
        gradient.addColorStop(0,'#ffb16e');
        gradient.addColorStop(.33,'#fa4d1f');
        gradient.addColorStop(.56,'#ec3215');
        gradient.addColorStop(1,'#691527');
        ctx.fillStyle = gradient;
        ctx.globalAlpha=falloff*(compact?.42:.85);
        ctx.fillRect(x,y-amplitude,1.5,2*amplitude);
      }
      ctx.restore();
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
  drawSignal();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(items => {
      for (const {target} of items) {
        if (target.id==='signal') drawSignal();
        else drawAlignment();
      }
    });
    observer.observe($('#signal'));
    observer.observe($('#alignment'));
  } else {
    window.addEventListener('resize',()=>{drawSignal();drawAlignment()});
  }
})();
