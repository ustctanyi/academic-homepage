// A single clock drives the changing light, flight, and landscape controls.
(() => {
  const $ = s => document.querySelector(s);
  const hero = $("#home"), canvas = $("#air"), ctx = canvas.getContext("2d");
  const scenes = [...hero.querySelectorAll(".scene")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(max-aspect-ratio: 3/4)");
  const play = $("#playScene"), view = $("#viewMode"), meter = $(".meter");
  const duration = 14;
  const {sin,cos,PI} = Math;
  let index = 0, time = 0, elapsed = 0, last = 0, frame = null;
  let width, height, visible = true, paused = reduced.matches, immersed = false;

  function labels() {
    const en = document.documentElement.lang === "en";
    const label = paused ? (en ? "Play landscapes" : "播放动态风景") : (en ? "Pause landscapes" : "暂停动态风景");
    play.setAttribute("aria-label",label);
    play.title = label;
    play.classList.toggle("paused",paused);
    $(".scene-caption").setAttribute("aria-live",paused ? "polite" : "off");
    const key = immersed ? "back" : "view";
    view.querySelector("span").dataset.i18n = key;
    view.querySelector("span").textContent = t(key);
    view.setAttribute("aria-label",t(key));
    view.title = t(key);
  }
  function setView(value) {
    if (value && scrollY > 0) window.scrollTo({top:0,behavior:"instant"});
    immersed = value;
    document.body.classList.toggle("viewing",value);
    view.setAttribute("aria-pressed",String(value));
    $(".topnav").inert = $(".hero-inner").inert = value;
    labels();
  }
  view.onclick = () => setView(!immersed);
  document.addEventListener("keydown", e => {
    if (!immersed) return;
    if (e.key === "Escape") { setView(false); view.focus({preventScroll:true}); }
    if (e.key === "ArrowLeft") change(-1);
    if (e.key === "ArrowRight") change(1);
  });
  $("#langSwitch").addEventListener("click",labels);
  const topObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && immersed) setView(false);
  });
  topObserver.observe($(".view-anchor"));

  function change(by) {
    index = (index + by + scenes.length) % scenes.length;
    elapsed = 0;
    scenes.forEach((el,i) => el.classList.toggle("selected",i === index));
    $("#sceneName").dataset.i18n = "scene." + index;
    $("#sceneName").textContent = t("scene." + index);
    $("#sceneNo").textContent = String(index + 1).padStart(2,"0");
    draw();
  }
  $("#prevScene").onclick = () => change(-1);
  $("#nextScene").onclick = () => change(1);
  let swipe;
  hero.addEventListener("touchstart", e => {
    swipe = e.touches.length === 1 && !e.target.closest("button,a") ? e.touches[0] : null;
  }, {passive:true});
  hero.addEventListener("touchend", e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > Math.max(55,2 * Math.abs(dy))) change(dx < 0 ? 1 : -1);
    swipe = null;
  });

  // Staggered downstrokes and delayed wingtips alternate with longer glides.
  function gull(x,y,size,phase,bank) {
    const beat = time * 12 + phase;
    const strength = Math.pow(.5 + .5 * sin(time * 1.9 + phase),3);
    const elbow = -.27 - strength * sin(beat) * .42;
    const tip = -.13 - strength * (.74 * sin(beat - .65) + .13);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(bank);
    ctx.scale(size,size);
    ctx.fillStyle = "#10293a";
    ctx.beginPath();
    ctx.ellipse(0,0,.156,.067,0,0,2*PI);
    ctx.fill();
    for (let side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      ctx.beginPath();
      ctx.moveTo(-.05,0);
      ctx.bezierCurveTo(.26,elbow,.44,elbow-.09,.54,elbow-.07);
      ctx.quadraticCurveTo(.8,elbow-.06,1.12,tip);
      ctx.quadraticCurveTo(.75,elbow+.045,.54,elbow+.055);
      ctx.quadraticCurveTo(.36,elbow+.08,.06,.05);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  const flock = [[0,0,1],[.044,-.047,.74],[.081,.019,.6],[-.047,.034,.65],[-.086,.009,.44],[.135,-.021,.47]];
  function flight() {
    const small = width < 700;
    const orbit = time * .175;
    const cx = width * ((small ? .46 : .59) + (small ? .26 : .19) * sin(orbit - .75));
    const cy = height * ((portrait.matches ? .17 : .235) + .039 * cos(orbit * 1.7));
    const depth = .92 + .23 * cos(orbit);
    flock.forEach(([dx,dy,scale],i) => {
      const phase = 3.9*i;
      const x = cx + dx * Math.max(570,width) * depth + 10 * sin(phase + time * .65);
      const y = cy + dy * height + 7 * sin(phase + time * .94) + 1.7 * sin(phase + time * 12);
      ctx.globalAlpha = .45 + scale * .45;
      gull(x,y,(small ? 10 : 15) * scale * depth,phase,
        .22 * sin(time * 1.14 + phase) + .3 * sin(orbit * 2));
    });
  }

  // Fixed phases prevent flicker. Project the sun path through the same cover crop as the photo.
  const motes = Array.from({length:220},() => [Math.random(),Math.random(),Math.random(),Math.random()]);
  function reflections(alpha) {
    const mobile = portrait.matches, ratio = mobile ? 852/1846 : 1672/941;
    const w = Math.max(width,height*ratio), h = w/ratio;
    const sx = mobile ? .575 : .70, horizon = mobile ? .31 : .453;
    const ox = (width-w)*(mobile ? .5 : .62), oy = (height-h)*(mobile ? .26 : .5);
    ctx.fillStyle = "#fff5c9";
    for (const [a,b,c,d] of motes) {
      const pulse = .5 + .5*cos(time*(3+4*d) + a*137);
      if (pulse < .53) continue;
      const z = b*b;
      const u = sx + (c + d - 1) * (.13 + .12*z) + (mobile ? .5 : .022) * z;
      const v = horizon + (.004 + .535*z);
      if (mobile ? (u>.625 && u<.75 && v<.424) : (u>.735 && u<.8 && v<.68)) continue;
      const x = ox + w*u + (1+z*6) * sin(2.6*time + a*91);
      const y = oy + h*v + z * 2*cos(time*2.4 + b*72);
      const r = (.5+z*1.95)*pulse;
      ctx.globalAlpha = alpha * pulse**5;
      ctx.beginPath();
      ctx.ellipse(x,y,r*1.7,r*.31,.07*sin(time+c*42),0,PI*2);
      ctx.fill();
      if (c > .84) {
        ctx.globalAlpha *= .095;
        ctx.beginPath(); ctx.arc(x,y,r*2.1,0,PI*2); ctx.fill();
      }
    }
  }
  const seeds = motes.slice(0,44);
  function breeze(alpha) {
    ctx.fillStyle = "#fff6cb";
    for (const [a,b,c,d] of seeds) {
      const x = ((a + time * (.021 + d*.045)) % 1.1 - .05)*width;
      const y = height * (.52 + b*.5) + 23 * sin(time * 1.42 + c*23) - x*.09;
      ctx.globalAlpha = alpha * (.32 + .33*sin(c*88+time*1.5));
      ctx.beginPath();
      ctx.ellipse(x,y,1+d*3,.6+d*.7,Math.sin(time*2.1 + c*29),0,2*PI);
      ctx.fill();
    }
  }
  function draw() {
    meter.style.setProperty("--fraction",(index + (paused && elapsed===0 ? 1 : elapsed/duration))/scenes.length);
    ctx.clearRect(0,0,width,height);
    if (reduced.matches && paused) return;
    const fade = Math.min(1,elapsed*1.6);
    if (index===0) reflections(fade);
    if (index===1) breeze(fade);
    flight();
  }
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const ratio = Math.min(1.5,devicePixelRatio);
    canvas.width = width*ratio;
    canvas.height = height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (last && now-last < 1000/32) return;
    const step = last ? Math.min(.1,(now-last)/1000) : 0;
    last = now;
    time += step;
    elapsed += step;
    if (elapsed >= duration) change(1);
    else draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    const running = !paused && visible && !document.hidden;
    hero.classList.toggle("running",running);
    if (running) frame = requestAnimationFrame(tick);
    else draw();
    labels();
  }
  play.onclick = () => { paused = !paused; sync(); };
  reduced.addEventListener("change", () => { paused = reduced.matches; sync(); });
  document.addEventListener("visibilitychange",sync);
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();}).observe(hero);
  resize();
  sync();
})();
