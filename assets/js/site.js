(function () {
  'use strict';

  const lifetime = 225;
  const lengthLimit = 76;
  const strokeGap = 130;
  const passiveCapture = { passive: true, capture: true };
  const ribbons = [
    { side: -1, color: '#607c98', width: 1.05, opacity: 0.22 },
    { side: 1, color: '#99adbf', width: 0.8, opacity: 0.10 }
  ];

  window.mountHomeWake = function mountHomeWake(main) {
    if (!main || !window.matchMedia) return () => {};
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.createElement('canvas');
    canvas.className = 'turn-home-wake';
    canvas.hidden = true;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return () => {};
    main.appendChild(canvas);

    let active = null, raf = 0, enabled = false, disposed = false;
    const pressed = new Set();
    let width = 0, height = 0, pixelRatio = 1;
    const subscriptions = [];
    function listen(target, event, handler, options) {
      target.addEventListener(event, handler, options);
      subscriptions.push(() => target.removeEventListener(event, handler, options));
    }
    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(4600000 / (width * height)));
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
    function reset() {
      active = null;
      cancelAnimationFrame(raf); raf = 0;
      if (!canvas.hidden) ctx.clearRect(0, 0, width, height);
      canvas.hidden = true;
    }
    function sync() {
      enabled = !disposed && !media.matches && !document.hidden && !document.documentElement.classList.contains('motion-off');
      if (!enabled) clearInput();
    }
    function schedule() {
      if (!raf && enabled) raf = requestAnimationFrame(paint);
    }
    function beginHover(e, t) {
      // A newly entered pointer may report a delta from outside the page. Paint only its last few pixels.
      const dx = e.movementX || 0, dy = e.movementY || 0;
      const fraction = Math.min(1, 12 / (Math.hypot(dx, dy) || 1));
      const x = e.clientX - dx * fraction, y = e.clientY - dy * fraction;
      active = { id: e.pointerId, lastX: x, lastY: y, lastT: t, distance: 0,
        points: [{ x, y, t, s: 0 }] };
    }
    function addPoint(stroke, x, y, t) {
      const dx = x - stroke.lastX, dy = y - stroke.lastY;
      const distance = Math.hypot(dx, dy);
      if (distance < 2.8) return;
      // Fill longer segments independently of the pointer's reporting rate.
      const divisions = Math.min(72, Math.ceil(distance / 6));
      const fromT = Math.max(stroke.lastT, t - 40);
      for (let i = 1; i <= divisions; i++) {
        const f = i / divisions;
        stroke.points.push({ x: stroke.lastX + dx * f, y: stroke.lastY + dy * f,
          t: fromT + (t - fromT) * f, s: stroke.distance + distance * f });
      }
      stroke.distance += distance;
      stroke.lastX = x; stroke.lastY = y; stroke.lastT = t;
      if (stroke.points.length > 110) stroke.points.splice(0, stroke.points.length - 110);
    }
    function move(e) {
      if (!enabled) return;
      const hoverTool = e.pointerType === 'mouse' || (e.pointerType === 'pen' && !(e.pressure > 0));
      const hovering = hoverTool && e.isPrimary !== false && e.buttons === 0;
      if (!hovering || pressed.size) { reset(); return; }
      const t = performance.now();
      const fresh = !active || e.pointerId !== active.id || t - active.lastT > strokeGap;
      if (fresh) {
        reset();
        beginHover(e, t);
      } else {
        for (const sample of e.getCoalescedEvents?.() || []) {
          addPoint(active, sample.clientX, sample.clientY, t);
        }
      }
      addPoint(active, e.clientX, e.clientY, t);
      if (active.points.length > 1) schedule();
    }
    function press(e) { pressed.add(e.pointerId); reset(); }
    function release(e) { pressed.delete(e.pointerId); reset(); }
    function clearInput() { pressed.clear(); reset(); }
    function vertices(stroke, t) {
      const points = stroke.points;
      while (points.length && (t - points[0].t >= lifetime || stroke.distance - points[0].s > lengthLimit)) points.shift();
      if (points.length < 2) return [];
      const output = [];
      for (let i = 0; i < points.length; i++) {
        const p = points[i], prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
        const vx = next.x - prev.x, vy = next.y - prev.y;
        const norm = Math.hypot(vx, vy) || 1;
        const distance = stroke.distance - p.s, age = Math.max(0, t - p.t) / lifetime;
        const spread = .65 + 1.65 * (1 - Math.exp(-distance / 26));
        const lengthFade = 1 - distance / lengthLimit;
        const alpha = (1 - age) ** 1.5 * lengthFade * Math.min(1, p.s / 12);
        output.push({ x: .25 * prev.x + .5 * p.x + .25 * next.x, y: .25 * prev.y + .5 * p.y + .25 * next.y,
          nx: -vy / norm * spread, ny: vx / norm * spread, alpha });
      }
      return output;
    }
    function drawStroke(stroke, t) {
      const path = vertices(stroke, t);
      if (path.length < 2) return;
      ctx.lineCap = 'round';
      for (const ribbon of ribbons) {
        ctx.strokeStyle = ribbon.color; ctx.lineWidth = ribbon.width;
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i], side = ribbon.side;
          ctx.globalAlpha = ribbon.opacity * (a.alpha + b.alpha) / 2;
          ctx.beginPath(); ctx.moveTo(a.x + a.nx * side, a.y + a.ny * side);
          ctx.lineTo(b.x + b.nx * side, b.y + b.ny * side); ctx.stroke();
        }
      }
    }
    function paint(time) {
      raf = 0;
      if (!enabled || disposed) return;
      if (width !== window.innerWidth || height !== window.innerHeight) resize();
      canvas.hidden = false;
      ctx.clearRect(0, 0, width, height);
      if (active) drawStroke(active, time);
      ctx.globalAlpha = 1;
      if (active?.points.length > 1) schedule();
      else canvas.hidden = true;
    }
    listen(main, 'pointermove', move, passiveCapture);
    listen(main, 'pointerleave', reset, { passive: true });
    listen(window, 'pointerdown', press, passiveCapture);
    listen(window, 'pointerup', release, passiveCapture);
    listen(window, 'pointercancel', release, passiveCapture);
    listen(window, 'pointerout', e => { if (e.relatedTarget === null) clearInput(); }, passiveCapture);
    listen(window, 'click', reset, passiveCapture);
    listen(window, 'blur', clearInput);
    listen(window, 'resize', reset, { passive: true });
    listen(window, 'scroll', reset, passiveCapture);
    listen(window, 'turnmotionchange', sync);
    listen(document, 'visibilitychange', sync);
    if (media.addEventListener) listen(media, 'change', sync);
    else if (media.addListener) { media.addListener(sync); subscriptions.push(() => media.removeListener(sync)); }
    sync();
    return function unmountHomeWake() {
      if (disposed) return;
      disposed = true; sync();
      subscriptions.forEach(off => off());
      canvas.remove();
    };
  };
})();

(() => {
  const mounted = new WeakMap();

  function prepareLetters(title) {
    Array.from(title.children).forEach((word, row) => {
      word.setAttribute('aria-hidden', 'true');
      if (word.querySelector('.ld-glyph')) return;

      const walker = document.createTreeWalker(word, NodeFilter.SHOW_TEXT);
      const originalText = [];
      while (walker.nextNode()) originalText.push(walker.currentNode);

      let column = 0;
      for (const text of originalText) {
        const fragment = document.createDocumentFragment();
        for (const character of text.nodeValue) {
          const glyph = document.createElement('span');
          const ink = document.createElement('span');
          glyph.className = 'ld-glyph';
          ink.className = 'ld-ink';
          // Time offsets keep an idle wave visible from the first painted frame.
          glyph.style.setProperty('--ld-phase', (-.16 - column * .34 - row * .26).toFixed(2) + 's');
          glyph.style.setProperty('--ld-cue', (.015 + column * .09 + row * .035).toFixed(3));
          ink.textContent = character;
          glyph.appendChild(ink);
          fragment.appendChild(glyph);
          column++;
        }
        text.replaceWith(fragment);
      }
    });
  }

  window.mountDrawTitle = root => {
    const title = root.querySelector('[data-sp-wave-title]');
    if (!title) return () => {};
    if (mounted.has(title)) return mounted.get(title);
    prepareLetters(title);

    let onScreen = true;
    const update = () => title.toggleAttribute('data-draw-dormant', document.hidden || !onScreen);
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); })
      : null;
    observer?.observe(title);
    document.addEventListener('visibilitychange', update);
    update();

    const dispose = () => {
      if (mounted.get(title) !== dispose) return;
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
      title.setAttribute('data-draw-dormant', '');
      mounted.delete(title);
    };
    mounted.set(title, dispose);
    return dispose;
  };
})();

(() => {
  const controls = [
    '.nav-agency', '.th-link', '.action-link', '.sp-pill', '.sp-filters button',
    '.sp-qty button', '.beta-spin', '.beta-dismiss'
  ].join(',');

  window.mountButtonFills = root => {
    for (const button of root.querySelectorAll(controls)) {
      if (button.classList.contains('wipe-button')) continue;
      const face = document.createElement('span');
      face.className = 'wipe-face';
      face.setAttribute('aria-hidden', 'true');
      for (const node of button.childNodes) face.appendChild(node.cloneNode(true));
      button.appendChild(face);
      button.classList.add('wipe-button');
    }
  };
})();

(() => {
  const touchLayout = document.documentElement.hasAttribute('data-touch-layout');

  const main = document.querySelector('#main');
  const nav = document.querySelector('#site-nav');
  const menu = document.querySelector('.menu-toggle');
  const motion = document.querySelector('#motion');
  const pageProgress = document.querySelector('.page-progress');
  const motionPref = window.matchMedia('(prefers-reduced-motion: reduce)');
  const names = {home:'홈',program:'이벤트 프로그램',agency:'이벤트대행 접수',people:'프로모터·행사 MC',rental:'물품렌탈',admin:'테스트 관리자',survey:'현장 설문',monitor:'현장 룰렛'};
  const rentalGallery = [
    ['rent1','현장 모니터'], ['rent4','설문용 태블릿'],
    ['rent5','행사 테이블'], ['rent6','현장 의자']
  ];
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => {const v=clamp(x);return v*v*(3-2*v)};
  let releaseHero, releaseWake, releasePage, scrollFrame, current, home, firstRender=true;
  let motionOff = motionPref.matches;
  function setMotion(quiet) {
    motionOff=quiet;
    document.documentElement.classList.toggle('motion-off',quiet);
    motion.setAttribute('aria-pressed',String(quiet));
    motion.disabled=motionPref.matches;
    const label=motionPref.matches?'기기 설정에 따라 모션 줄임':quiet?'모션 재생':'모션 일시정지';
    motion.title=label;motion.setAttribute('aria-label',label);
    motion.firstElementChild.textContent=quiet?'▶':'Ⅱ';
    window.dispatchEvent(new Event('turnmotionchange'));
    update();
  }
  function setMenu(open) {
    nav.classList.toggle('is-open',open);menu.setAttribute('aria-expanded',String(open));
  }
  function update() {
    const h=window.innerHeight;
    const scrollTop=window.scrollY||0;
    const scrollable=document.documentElement.scrollHeight-h;
    pageProgress.style.setProperty('--page-ratio',scrollable>0?String(clamp(scrollTop/scrollable)):'0');
    if(!home || current!=='home')return;
    const bar=nav.parentElement.offsetHeight;
    home.story.update(bar);
    const panel=home.contactPin.getBoundingClientRect();
    const inquiry=home.agency.getBoundingClientRect();
    // The short-screen layout scrolls naturally and can reach the footer sooner.
    const stickyTravel=Math.max(0,inquiry.height-panel.height);
    const startY=stickyTravel>1?h*.36:Math.max(h*.62,h-panel.height);
    const distance=startY-inquiry.top;
    const availableTravel=distance+scrollable-scrollTop;
    const transitionLength=Math.max(1,Math.min(stickyTravel+h*.20,availableTravel));
    const c=motionOff?1:smooth(distance/transitionLength);
    home.agency.style.setProperty('--cta',c.toFixed(3));
    const radius=(1+Math.hypot(panel.width*.86,panel.height*.65))*c;
    home.contactPin.style.setProperty('--fill-radius',radius.toFixed(1)+'px');
  }
  function buildHome() {
    main.appendChild(document.querySelector('#home-layout').content.cloneNode(true));
    releaseHero=window.mountEventHero(main.querySelector('#event-hero'));
    const releaseServices=window.mountServiceOverview(main.querySelector('.home-services'));
    const story=window.mountRouletteStory(main.querySelector('.journey'));
    const grid=main.querySelector('.visual-grid');
    const gallery=[
      ...window.turnoutProfiles.people.slice(0,4).map(person => ({
        route:'people', label:person.name+' · '+person.job, src:window.turnoutProfiles.studioSrc(person)
      })),
      ...rentalGallery.map(([asset,label]) => ({route:'rental', label, src:window.epAssets[asset]}))
    ];
    const fade = new IntersectionObserver(entries => {
      for(const entry of entries){
        if(!entry.isIntersecting || entry.intersectionRatio < .12) continue;
        const img=entry.target;
        fade.unobserve(img);
        img.decode().catch(() => {}).then(() => img.removeAttribute('data-fade-pending'));
      }
    }, {threshold:.12});
    gallery.forEach(({route,label,src},index)=>{
      const link=document.createElement('a'),photo=document.createElement('span'),img=document.createElement('img');
      const caption=document.createElement('span'),number=document.createElement('b');
      link.className='gl-item';link.href='#'+route;link.setAttribute('aria-label',label+' · '+names[route]+' 목록 보기');
      if(route==='people')link.setAttribute('data-cast','');
      photo.className='gl-photo';img.alt='';img.loading=touchLayout?'lazy':'eager';img.decoding='async';img.src=src;
      img.setAttribute('data-fade-pending','');photo.appendChild(img);
      caption.className='gl-cap';number.textContent='0'+(index+1);caption.append(number,document.createTextNode(label));link.append(photo,caption);grid.appendChild(link);
      fade.observe(img);
    });
    if(!touchLayout)releaseWake=window.mountHomeWake(main);
    home={story,contactPin:main.querySelector('.contact-pin'),agency:main.querySelector('.hp-agency')};
    releasePage=() => {releaseServices();story.dispose();fade.disconnect()};
  }
  function render() {
    const wanted=location.hash.slice(1).split('?')[0]||'home';
    if(wanted==='main'){main.focus({preventScroll:true});return}
    const key=Object.hasOwn(names,wanted)?wanted:'home';
    if(releaseWake){releaseWake();releaseWake=null}
    if(releaseHero){releaseHero();releaseHero=null}
    if(releasePage){releasePage();releasePage=null}
    home=null;setMenu(false);current=key;
    document.title=key==='home'?'TURN OUT':'TURN OUT | '+names[key];
    main.replaceChildren();
    if(key==='home')buildHome();
    else if(key==='admin'){
      main.innerHTML=window.turnAdminHTML();
      releasePage=window.mountTurnAdmin(main);
    }else if(key==='survey'||key==='monitor'){
      const id=new URLSearchParams(location.hash.split('?')[1]||'').get('id');
      main.innerHTML=window.turnFieldHTML(key);
      releasePage=window.mountTurnField(main,key,id);
    }else{main.innerHTML=window.epPage(key);window.bindEpPage(key);if(window.bindEpMotion)releasePage=window.bindEpMotion(main)}
    window.mountButtonFills(main);
    window.scrollTo({top:0,left:0,behavior:'instant'});
    for(const anchor of nav.querySelectorAll('[data-route]')){
      if(anchor.dataset.route===key)anchor.setAttribute('aria-current','page');
      else anchor.removeAttribute('aria-current');
    }
    if(!firstRender)main.focus({preventScroll:true});
    firstRender=false;queueScroll();
  }
  function queueScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;update()})}
  menu.addEventListener('click',()=>setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false)});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('is-open')){setMenu(false);menu.focus()}});
  document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus()});
  motion.addEventListener('click',()=>setMotion(!motionOff));
  motionPref.addEventListener?.('change',event=>setMotion(event.matches));
  document.querySelector('#to-top').addEventListener('click',()=>window.scrollTo({top:0,behavior:motionOff?'instant':'smooth'}));
  window.addEventListener('hashchange',render);
  window.addEventListener('scroll',queueScroll,{passive:true});
  window.addEventListener('resize',queueScroll,{passive:true});
  window.mountButtonFills(nav);
  setMotion(motionOff);render();
})();
