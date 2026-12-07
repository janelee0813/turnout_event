window.epAssets={
  "portrait1": "assets/images/portrait1.webp",
  "portrait2": "assets/images/portrait2.webp",
  "portrait3": "assets/images/portrait3.webp",
  "portrait4": "assets/images/portrait4.webp",
  "portrait5": "assets/images/portrait5.webp",
  "portrait6": "assets/images/portrait6.webp",
  "portrait7": "assets/images/portrait7.webp",
  "portrait8": "assets/images/portrait8.webp",
  "portrait9": "assets/images/portrait9.webp",
  "rent1": "assets/images/rent1.webp",
  "rent2": "assets/images/rent2.webp",
  "rent3": "assets/images/rent3.webp",
  "rent4": "assets/images/rent4.webp",
  "rent5": "assets/images/rent5.webp",
  "rent6": "assets/images/rent6.webp"
};

(function () {
  'use strict';
  const sheets = {
  "07": "assets/images/spin-07.webp",
  "24": "assets/images/spin-24.webp",
  "12": "assets/images/spin-12.webp"
};
  const spinSpeed = 3;
  const cueList = [
    { number: '07', start: 1400, duration: 1500 / spinSpeed, direction: 1 },
    { number: '24', start: 4000, duration: 1400 / spinSpeed, direction: -1 },
    { number: '12', start: 6500, duration: 1550 / spinSpeed, direction: 1 }
  ];
  const atlasImages = new Map();
  let instructionNumber = 0;
  function atlasFor(number) {
    if (!atlasImages.has(number)) {
      const image = new Image();
      image.src = sheets[number];
      atlasImages.set(number, image);
    }
    return atlasImages.get(number);
  }
  function makeBall(el, cue) {
    const image = el.querySelector('.th-' + cue.number + ' .th-ball-intro img');
    if (!image) return null;
    const body = document.createElement('span');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    body.className = 'th-yaw-body';
    canvas.className = 'th-yaw-canvas';
    const context = canvas.getContext('2d');
    if (!context) return null;
    image.parentNode.insertBefore(body, image);
    body.appendChild(image);
    body.appendChild(canvas);
    let atlas, last = -1;
    function rest() {
      if (last === -1) return;
      body.removeAttribute('data-turn-spinning');
      canvas.removeAttribute('data-turn-frame');
      last = -1;
    }
    return {
      ...cue,
      prepare() { atlas = atlasFor(cue.number); },
      paint(phase) {
        if (!atlas || !atlas.complete || !atlas.naturalWidth) return;
        // The plate carries the same print on opposite faces. Each sheet contains half a turn.
        const smooth = phase * phase * (3 - 2 * phase);
        const index = ((Math.round(smooth * 40) * cue.direction) % 40 + 40) % 40;
        if (index === last) return;
        context.clearRect(0, 0, 192, 192);
        context.drawImage(atlas, (index % 8) * 192, Math.floor(index / 8) * 192, 192, 192, 0, 0, 192, 192);
        last = index;
        canvas.setAttribute('data-turn-frame', String(index));
        body.setAttribute('data-turn-spinning', 'true');
      },
      rest,
      remove() { body.parentNode.insertBefore(image, body); body.remove(); }
    };
  }
  window.mountTurnTactile = function (el) {
    const title = el?.querySelector('.th-name');
    if (!title || document.documentElement.hasAttribute('data-touch-layout')) return () => {};
    const glyphs = Array.from(title.querySelectorAll('.th-ink'), ink => {
      const glyph = document.createElement('span');
      glyph.className = 'th-tactile-glyph';
      while (ink.firstChild) glyph.appendChild(ink.firstChild);
      ink.appendChild(glyph);
      return { ink, glyph, weight: 0, hoverX: 0, hoverY: 0, x: 0, y: 0, vx: 0, vy: 0 };
    });
    const balls = cueList.map(cue => makeBall(el, cue)).filter(Boolean);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const previousTab = title.getAttribute('tabindex');
    const previousHelp = title.getAttribute('aria-describedby');
    const help = document.createElement('span');
    help.className = 'th-gesture-instructions';
    help.id = 'turn-gesture-instructions-' + (++instructionNumber);
    help.textContent = '글자 위로 마우스를 움직이거나 글자를 끌어 보세요. 키보드로는 방향키 또는 스페이스바를 눌렀다 놓으세요.';
    el.appendChild(help);
    const listeners = [];
    function on(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      listeners.push(() => target.removeEventListener(type, handler, options));
    }
    function restore(name, original) {
      if (original == null) title.removeAttribute(name);
      else title.setAttribute(name, original);
    }
    let enabled = false, visible = true, disposed = false;
    let pointerId = null, keyHeld = '', startX = 0, startY = 0, dx = 0, dy = 0;
    let touchResolved = false, springFrame = 0, lastTick = 0;
    let hoverPoint = null, hoverDirty = false, overLetters = false;
    let yawFrame = 0, yawTimer = 0, clockStart = 0;
    const holding = () => pointerId != null || !!keyHeld;
    function watchHover(e) {
      if (!enabled || holding() || e.isPrimary === false) return;
      if ((e.pointerType !== 'mouse' && e.pointerType !== 'pen') || e.buttons > 0) {
        leaveHover();
        return;
      }
      hoverPoint = { x: e.clientX, y: e.clientY };
      hoverDirty = true;
      wakeSpring();
    }
    function leaveHover() {
      if (!hoverPoint) return;
      hoverPoint = null; hoverDirty = true;
      wakeSpring();
    }
    function refreshHover() {
      hoverDirty = false;
      // Measure the parent slots, not the moving glyphs. Foreground objects can cover either row.
      const boxes = hoverPoint ? glyphs.map(g => g.ink.getBoundingClientRect()) : [];
      overLetters = boxes.some(b => b.width > 0 && b.height > 0 &&
        hoverPoint.x >= b.left - 7 && hoverPoint.x <= b.left + b.width + 7 &&
        hoverPoint.y >= b.top - 7 && hoverPoint.y <= b.top + b.height + 7);
      glyphs.forEach((g, i) => {
        if (!overLetters) { g.hoverX = g.hoverY = 0; return; }
        const b = boxes[i];
        const x = hoverPoint.x - (b.left + b.width / 2), y = hoverPoint.y - (b.top + b.height / 2);
        const radiusX = Math.max(38, b.width * 1.30), radiusY = Math.max(36, b.height * .79);
        const weight = Math.exp(-1.60 * ((x / radiusX) ** 2 + (y / radiusY) ** 2));
        const lift = Math.max(14, Math.min(43, b.height * .255));
        g.hoverX = Math.max(-lift, Math.min(lift, x * .62)) * weight;
        g.hoverY = (-lift + Math.max(-lift * .33, Math.min(lift * .33, y * .16))) * weight;
      });
    }
    function begin(x, y) {
      leaveHover();
      startX = x; startY = y; dx = dy = 0; touchResolved = false;
      const bounds = title.getBoundingClientRect();
      const radius = Math.max(61, Math.min(185, bounds.width * .30));
      const centers = glyphs.map(g => {
        const box = g.ink.getBoundingClientRect();
        const hx = (box.left + box.width / 2 - x) / radius;
        const hy = (box.top + box.height / 2 - y) / radius;
        return hx * hx + hy * hy;
      });
      const nearest = Math.min(...centers);
      glyphs.forEach((g, i) => { g.weight = .105 + .895 * Math.exp(-1.25 * (centers[i] - nearest)); });
      title.setAttribute('data-turn-dragging', 'true');
      wakeSpring();
    }
    function pull(x, y) {
      dx = 143 * Math.tanh(x / 143);
      dy = 100 * Math.tanh(y / 100);
      wakeSpring();
    }
    function release() {
      const captured = pointerId;
      leaveHover();
      pointerId = null; keyHeld = ''; dx = dy = 0;
      title.removeAttribute('data-turn-dragging');
      if (captured != null && title.hasPointerCapture?.(captured)) title.releasePointerCapture(captured);
      wakeSpring();
    }
    function springTick(now) {
      springFrame = 0;
      if (!enabled || disposed) return;
      const dt = Math.max(.001, Math.min(.032, (now - lastTick) / 1000 || .016));
      lastTick = now;
      if (hoverDirty) refreshHover();
      const grabbed = holding();
      const tension = grabbed ? 470 : (overLetters ? 360 : 205);
      const damping = grabbed ? 29 : (overLetters ? 23 : 12);
      let moving = false;
      for (const g of glyphs) {
        const tx = grabbed ? dx * g.weight : g.hoverX;
        const ty = grabbed ? (dy - 4) * g.weight : g.hoverY;
        // Integrate twice per paint so release remains elastic at lower refresh rates.
        const step = dt / 2;
        for (let i = 0; i < 2; i++) {
          g.vx += ((tx - g.x) * tension - g.vx * damping) * step;
          g.vy += ((ty - g.y) * tension - g.vy * damping) * step;
          g.x += g.vx * step; g.y += g.vy * step;
        }
        const energy = Math.abs(tx - g.x) + Math.abs(ty - g.y) + (Math.abs(g.vx) + Math.abs(g.vy)) * .07;
        if (energy > .045) moving = true;
        else { g.x = tx; g.y = ty; g.vx = g.vy = 0; }
        if (g.x === 0 && g.y === 0) { g.glyph.style.removeProperty('transform'); continue; }
        const roll = g.x * .093, shear = -g.x * .042;
        const stretch = Math.min(.12, Math.hypot(g.x, g.y) * .001);
        g.glyph.style.transform = 'translate3d(' + g.x.toFixed(2) + 'px,' + g.y.toFixed(2) + 'px,0) rotate(' + roll.toFixed(2) + 'deg) skewX(' + shear.toFixed(2) + 'deg) scale(' + (1 + stretch).toFixed(3) + ',' + (1 - stretch * .48).toFixed(3) + ')';
      }
      if (moving) springFrame = requestAnimationFrame(springTick);
    }
    function wakeSpring() {
      if (!enabled || springFrame || disposed) return;
      lastTick = performance.now(); springFrame = requestAnimationFrame(springTick);
    }
    function resetSpring() {
      release(); cancelAnimationFrame(springFrame); springFrame = 0;
      hoverPoint = null; hoverDirty = overLetters = false;
      glyphs.forEach(g => { g.hoverX = g.hoverY = g.x = g.y = g.vx = g.vy = 0; g.glyph.style.removeProperty('transform'); });
    }
    // Listen above the artwork and heading. No button press or pointer capture is needed for hover.
    const hoverListener = { capture: true, passive: true };
    on(el, 'pointerover', watchHover, hoverListener);
    on(el, 'pointermove', watchHover, hoverListener);
    on(el, 'pointerleave', leaveHover, {passive: true});
    on(el, 'pointercancel', leaveHover, hoverListener);
    const remeasure = () => { if (hoverPoint && enabled) { hoverDirty = true; wakeSpring(); } };
    on(window, 'resize', remeasure, {passive: true});
    on(window, 'scroll', remeasure, {passive: true});
    on(title, 'pointerdown', e => {
      if (!enabled || holding() || e.isPrimary === false || e.button !== 0) return;
      pointerId = e.pointerId;
      begin(e.clientX, e.clientY);
      title.setPointerCapture?.(pointerId);
    });
    on(title, 'pointermove', e => {
      if (e.pointerId !== pointerId) return;
      const x = e.clientX - startX, y = e.clientY - startY;
      if (e.pointerType === 'touch' && !touchResolved) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 6) return;
        if (Math.abs(y) > Math.abs(x) * 1.12) { release(); return; }
        touchResolved = true;
      }
      pull(x, y);
    });
    const pointerEnd = e => { if (e.pointerId === pointerId) release(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => on(title, type, pointerEnd));
    const vectors = { ArrowLeft: [-66, -9], ArrowRight: [66, -9], ArrowUp: [6, -57], ArrowDown: [-6, 57], ' ': [38, -42] };
    on(title, 'keydown', e => {
      if (!enabled || pointerId != null || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') { release(); return; }
      const vector = vectors[e.key];
      if (!vector) return;
      e.preventDefault();
      if (keyHeld === e.key) return;
      keyHeld = e.key;
      const box = glyphs[Math.floor(glyphs.length / 2)]?.ink.getBoundingClientRect() || title.getBoundingClientRect();
      begin(box.left + box.width / 2, box.top + box.height / 2);
      pull(...vector);
    });
    on(title, 'keyup', e => { if (e.key === keyHeld) { e.preventDefault(); release(); } });
    on(title, 'blur', release);
    on(window, 'blur', release);
    function yawTick(now) {
      yawFrame = 0; yawTimer = 0;
      if (!enabled || disposed || !balls.length) return;
      const cycle = 10500, t = (now - clockStart) % cycle;
      let next = cycle - t + balls[0].start, active = false;
      for (const ball of balls) {
        const age = t - ball.start;
        if (age >= 0 && age < ball.duration) { ball.paint(age / ball.duration); active = true; }
        else { ball.rest(); if (age < 0) next = Math.min(next, -age); }
      }
      if (active) yawFrame = requestAnimationFrame(yawTick);
      else yawTimer = setTimeout(() => { yawFrame = requestAnimationFrame(yawTick); }, Math.max(1, Math.ceil(next)));
    }
    function sync() {
      const next = !disposed && visible && !document.hidden && !reduce.matches && !document.documentElement.classList.contains('motion-off');
      if (enabled === next) return;
      enabled = next;
      if (enabled) {
        title.classList.add('th-tactile-ready');
        title.setAttribute('tabindex', previousTab ?? '0');
        title.setAttribute('aria-describedby', [previousHelp, help.id].filter(Boolean).join(' '));
        balls.forEach(ball => ball.prepare());
        clockStart = performance.now(); yawTick(clockStart);
      } else {
        title.classList.remove('th-tactile-ready');
        restore('tabindex', previousTab); restore('aria-describedby', previousHelp);
        resetSpring(); cancelAnimationFrame(yawFrame); clearTimeout(yawTimer);
        yawFrame = yawTimer = 0; balls.forEach(ball => ball.rest());
      }
    }
    on(window, 'turnmotionchange', sync);
    on(document, 'visibilitychange', sync);
    if (reduce.addEventListener) on(reduce, 'change', sync);
    else if (reduce.addListener) { reduce.addListener(sync); listeners.push(() => reduce.removeListener(sync)); }
    const intersection = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true; sync();
    }) : null;
    intersection?.observe(el);
    const classes = typeof MutationObserver === 'function' ? new MutationObserver(sync) : null;
    classes?.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    sync();
    return function cleanup() {
      if (disposed) return;
      disposed = true; sync();
      intersection?.disconnect(); classes?.disconnect();
      listeners.forEach(off => off());
      for (const { ink, glyph } of glyphs) {
        while (glyph.firstChild) ink.insertBefore(glyph.firstChild, glyph);
        glyph.remove();
      }
      help.remove(); balls.forEach(ball => ball.remove());
    };
  };
})();

(function () {
  "use strict";
  const art = {
  "drawball-07": "assets/images/drawball-07.webp",
  "drawball-12": "assets/images/drawball-12.webp",
  "drawball-24": "assets/images/drawball-24.webp"
};
  let releasePrevious = () => {};
  const nameLine = (name, row) => '<span class="th-line" style="--line-delay:'+row*65+'ms;--dir:'+(row ? -1:1)+'"><span class="th-line-inner">'+Array.from(name,(letter,i)=>'<span class="th-letter" style="--i:'+i+';--wave:'+([-.45,.7,.25,-.55][(i+row)%4])+'"><span class="th-ink">'+letter+'</span></span>').join('')+'</span></span>';
  const ball = (num) => '<span class="th-item th-'+num+'" aria-hidden="true"><span class="th-ball-intro"><img draggable="false" alt="" src="'+art['drawball-'+num]+'"></span></span>';
  function wheel() {
    return '<div class="th-art" role="img" aria-label="여섯 가지 경품이 적힌 이벤트 프로그램 룰렛"><div class="th-wheel">'+window.turnPrizeWheel()+'</div></div>';
  }
  function mountWheelCycle(hero, reduce) {
    const rotor=hero.querySelector('[data-sp-rotor]');
    if (!rotor || !rotor.animate) return () => {};
    const sectors=6, spin=3000, hold=850;
    const easing='cubic-bezier(.30,0,.50,1)';
    const duration=sectors*(spin+hold);
    const frames=[{offset:0, transform:'rotate(0deg)', easing}];
    for(let i=1;i<=sectors;i++){
      // Two full turns carry the motion into a gentle stop at the next prize.
      const angle=i*(2*360+360/sectors);
      const end=i*(spin+hold);
      const transform='rotate('+angle+'deg)';
      frames.push({offset:(end-hold)/duration, transform, easing:'linear'});
      frames.push({offset:end/duration, transform, easing});
    }
    const animation=rotor.animate(frames,{duration,delay:700,iterations:Infinity,fill:'both'});
    let onScreen=true;
    const sync=()=>{
      if(!onScreen || document.hidden || reduce.matches || document.documentElement.classList.contains('motion-off')) animation.pause();
      else animation.play();
    };
    const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
      onScreen=entries[0].isIntersecting;
      sync();
    }):null;
    observer?.observe(hero);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('turnmotionchange',sync);
    reduce.addEventListener?.('change',sync);
    sync();
    return ()=>{
      observer?.disconnect();
      document.removeEventListener('visibilitychange',sync);
      window.removeEventListener('turnmotionchange',sync);
      reduce.removeEventListener?.('change',sync);
      animation.cancel();
    };
  }
  window.mountEventHero = element => {
    if (!element) return;
    releasePrevious();
    element.classList.add('ep-hero');
    element.setAttribute('aria-label','TURN OUT 현장 이벤트 서비스');
    element.innerHTML = '<div class="th-copy"><h1 class="th-name" aria-label="TURN OUT"><span aria-hidden="true">'+nameLine('TURN',0)+nameLine('OUT',1)+'</span></h1><p class="th-lead"><strong>행사가 편해지는 플랫폼, 턴아웃</strong><span>돌리는 순간 모두가 참여한다!</span></p><div class="th-actions"><a class="th-link" href="#program">이벤트 프로그램 보기 <b aria-hidden="true">↗</b></a><a class="th-link th-brochure" href="turn-out-services.pdf" type="application/pdf" download="TURN OUT 서비스 소개서.pdf" aria-label="서비스 소개서 다운로드">서비스 소개서</a></div></div>'+wheel()+ball('12')+ball('07')+ball('24');
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    const releaseWheel=mountWheelCycle(element,reduce);
    const releaseTactile=window.mountTurnTactile(element);
    let frame=0, targetX=0,targetY=0,x=0,y=0;
    const quiet=()=>reduce.matches || document.documentElement.classList.contains('motion-off');
    const update=()=>{
      frame=0;
      if(!element.isConnected || quiet())return;
      x+=(targetX-x)*.14;
      y+=(targetY-y)*.14;
      const rect=element.getBoundingClientRect();
      const distance=Math.min(rect.height,Math.max(0,-rect.top));
      const progress=distance/Math.max(1,rect.height);
      element.style.setProperty('--px',x.toFixed(2)+'px');
      element.style.setProperty('--py',y.toFixed(2)+'px');
      element.style.setProperty('--sp',progress.toFixed(3));
      element.style.setProperty('--scrollpx',distance.toFixed(1)+'px');
      if(Math.abs(x-targetX)+Math.abs(y-targetY)>.12)frame=requestAnimationFrame(update);
    };
    const render=()=>{if(!quiet()&&!frame)frame=requestAnimationFrame(update)};
    const move=event=>{
      if(event.pointerType==='touch')return;
      const r=element.getBoundingClientRect();targetX=((event.clientX-r.left)/r.width-.5)*25;targetY=((event.clientY-r.top)/r.height-.5)*18;render();
    };
    const leave=()=>{targetX=targetY=0;render()};
    element.addEventListener('pointermove',move,{passive:true});
    element.addEventListener('pointerleave',leave,{passive:true});
    window.addEventListener('scroll',render,{passive:true});
    releasePrevious=()=>{
      releaseWheel();
      releaseTactile();
      cancelAnimationFrame(frame);
      element.removeEventListener('pointermove',move);
      element.removeEventListener('pointerleave',leave);
      window.removeEventListener('scroll',render);
      releasePrevious=()=>{};
    };
    return releasePrevious;
  };
})();
