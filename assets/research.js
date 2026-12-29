// Stylized structures for navigation. No measured coordinates, energies or kinetic data.
(() => {
  const canvas = document.querySelector("#lattice");
  const ctx = canvas.getContext("2d");
  const buttons = [...document.querySelectorAll(".topic")];
  const toggle = document.querySelector("#toggleStructure");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin,cos,PI,sqrt} = Math;
  const tau = 2*PI;
  let width, height, scale, theme, frame, previous = 0, clock = 0;
  let mode = 0, yaw = .34, pitch = .43, drag = null;
  let visible = false, paused = reduced.matches;

  // Cache the lit spheres so rotating a lattice only requires projection and compositing.
  function sphere(colors) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    const c = sprite.getContext("2d");
    const coat = c.createRadialGradient(41,31,1,64,64,63);
    [0,.12,.35,.7,.91,1].forEach((offset,i) => coat.addColorStop(offset,colors[i]));
    c.fillStyle = coat;
    c.beginPath(); c.arc(64,64,63,0,tau); c.fill();
    c.fillStyle = "#ffffff99";
    c.beginPath(); c.ellipse(42,30,12,6,-.55,0,tau); c.fill();
    return sprite;
  }
  const surface = [
    sphere(["#fff","#d2ffff","#6abccb","#235c74","#102e49","#83b8c0"]),
    sphere(["#fff","#ffffea","#ffdc87","#c27c37","#85442b","#ffda90"]),
    sphere(["#fff","#fff","#e1eff2","#94afbd","#49667c","#e5ffff"])
  ];

  // Hexagonal patches in the x,z plane. Edges only join nearest neighbors.
  function sheet(radius, y, kind, size) {
    const sites = [], links = [];
    for (let a=-radius; a<=radius; a++) {
      for (let b=-radius; b<=radius; b++) {
        if (Math.abs(a+b)>radius) continue;
        const site = {x:a+b*.5,y,z:b*sqrt(3)/2,r:size,kind};
        for (const q of sites) {
          if (Math.hypot(q.x-site.x,q.z-site.z)<1.01) links.push([site,q]);
        }
        sites.push(site);
      }
    }
    return {sites,links};
  }
  const upper = sheet(3,.74,0,.19), lower = sheet(3,-.74,2,.165);
  const base = sheet(3,-.95,0,.17);
  for (const s of upper.sites) {
    if (Math.abs(s.z)<.01 && Math.abs(s.x)<=1) s.kind = 1;
  }
  for (const s of base.sites) {
    if (Math.hypot(s.x,s.z)<1.1) s.kind = 1;
  }

  function project(x,y,z) {
    const a = x*cos(yaw)-z*sin(yaw);
    const b = x*sin(yaw)+z*cos(yaw);
    const t = pitch + .047*sin(clock*.82);
    const depth = b*cos(t)+y*sin(t);
    const k = scale*16/(16-depth);
    return {x:width/2+a*k,y:height*.46+(b*sin(t)-y*cos(t))*k,depth,k};
  }
  function line(a,b,tint,thickness) {
    ctx.strokeStyle = tint;
    ctx.lineWidth = thickness;
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  }
  function paint() {
    ctx.clearRect(0,0,width,height);
    const dark = theme === "dark";
    const wire = dark ? "#91d9e68a" : "#28617778";
    const trace = dark ? "#b6eeff" : "#1b6176";
    const nodes = [];
    function atom(x,y,z,r,kind) {
      const pt = {...project(x,y,z),r,kind};
      nodes.push(pt);
      return pt;
    }
    function layer(layer,shift) {
      for (const v of layer.sites) v.pt = atom(v.x,v.y+shift,v.z,v.r,v.kind);
      for (const [a,b] of layer.links) line(a.pt,b.pt,wire,Math.max(1,scale*.023));
    }
    function path(points,color) {
      ctx.strokeStyle=color;
      ctx.lineWidth=1;
      ctx.beginPath();
      for (const point of points) ctx.lineTo(point.x,point.y);
      ctx.stroke();
    }

    if (mode===0) {
      const separation = .105*sin(clock*1.3);
      layer(lower,-separation);
      layer(upper,separation);
      ctx.setLineDash([3,5]);
      upper.sites.forEach((s,i) => {
        if (Math.abs(Math.hypot(s.x,s.z)-2)<.1 || s.kind===1)
          line(s.pt,lower.sites[i].pt,trace+"72",1);
      });
      ctx.setLineDash([]);
    } else if (mode===1) {
      // Central site and its local coordination environment.
      const center = atom(0,0,0,.59,1);
      for (let axis=0; axis<3; axis++) {
        for (const sign of [-1,1]) {
          const v = [0,0,0];
          v[axis]=sign*1.63;
          line(center,atom(...v,.34,0),wire,scale*.05);
        }
      }
      // A point cloud around the coordination shell, for visual emphasis only.
      for (let i=0; i<980; i++) {
        const h = 1-(i+.5)/490;
        const t = i*2.39996 + clock*.16;
        const length = 2.14 + .13*sin(5*t+clock)*cos(4*h)+.1*sin(i*3.39);
        const r = length*sqrt(1-h*h);
        const p = project(r*cos(t),length*h,r*sin(t));
        const d = (p.depth+3)*.36;
        ctx.fillStyle = p.depth<0 ? trace+"38" : trace+"9a";
        ctx.fillRect(p.x,p.y,d,d);
      }
    } else {
      layer(base,0);
      // Dotted approach paths are abstract motifs, not calculated trajectories.
      for (const side of [-1,1]) {
        const curve = u => project(side*(.52+1.87*u),-.48+2.47*u,
          side*.6*sin(PI*u));
        const points = Array.from({length:61},(_,i)=>curve(i/60));
        ctx.setLineDash([2,5]);
        path(points,trace+"bb");
        ctx.setLineDash([]);
        const u = .6+side*.24*sin(clock*.94);
        const x = side*(.52+1.87*u), y = -.48+2.47*u,z = side*.6*sin(PI*u);
        const a = clock*.8 + side;
        const pair = [-1,1].map(s=>atom(x+s*.245*cos(a),y+s*.245*sin(a),z,.235,2));
        line(...pair,wire,scale*.075);
      }
    }
    nodes.sort((a,b)=>a.depth-b.depth);
    for (const n of nodes) {
      const r = n.k*n.r;
      ctx.globalAlpha = Math.min(1,.93+n.depth*.07);
      ctx.drawImage(surface[n.kind],n.x-r,n.y-r,2*r,2*r);
    }
    ctx.globalAlpha=1;
  }
  function resize() {
    const dpr = Math.min(2,devicePixelRatio);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    scale = Math.min(width/7.25,height/5.85);
    canvas.width=width*dpr; canvas.height=height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    theme = document.documentElement.dataset.theme;
    paint();
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (previous && now-previous<32) return;
    const dt=previous ? Math.min(.08,(now-previous)/1000) : 0;
    previous=now;
    if (drag) return;
    clock+=dt;
    yaw+=dt*.19;
    paint();
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous=0;
    if (!paused && visible && !document.hidden) frame=requestAnimationFrame(tick);
    const en = document.documentElement.lang==="en";
    const label = paused ? (en ? "Animate the illustration" : "播放示意动画") :
      (en ? "Pause the illustration" : "暂停示意动画");
    toggle.title=label;
    toggle.setAttribute("aria-label",label);
    toggle.classList.toggle("paused",paused);
    const name=buttons[mode].querySelector(".topic-name").textContent;
    canvas.setAttribute("aria-label",name+(en ? ". Concept illustration. Use arrow keys to rotate." : "，概念示意。按方向键旋转。"));
  }

  buttons.forEach((btn,i)=>btn.onclick=()=>{
    if (mode===i) return;
    mode=i;
    sync();
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    yaw = [.34,.62,-.28][mode];
    pitch = [.43,.35,.38][mode];
    paint();
    if (!paused) canvas.animate([{opacity:.2,transform:"scale(.94)"},{opacity:1,transform:"scale(1)"}],
      {duration:500,easing:"cubic-bezier(.22,1,.36,1)"});
  });
  canvas.onkeydown=e=>{
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    if (e.key==="ArrowLeft") yaw-=.15;
    if (e.key==="ArrowRight") yaw+=.15;
    if (e.key==="ArrowUp") pitch=Math.max(-.58,pitch-.09);
    if (e.key==="ArrowDown") pitch=Math.min(.78,pitch+.09);
    paint();
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  canvas.onpointermove=e=>{
    if (!drag) return;
    yaw=drag.yaw+(e.clientX-drag.x)*.012;
    pitch=Math.max(-.58,Math.min(.78,drag.pitch+(e.clientY-drag.y)*.009));
    paint();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  toggle.onclick=()=>{paused=!paused;sync();};
  reduced.addEventListener("change",()=>{paused=reduced.matches;sync();});
  document.addEventListener("visibilitychange",sync);
  new MutationObserver(()=>{resize();sync();}).observe(document.documentElement,
    {attributes:true,attributeFilter:["data-theme","lang"]});
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(canvas);
  resize();
  sync();
})();
