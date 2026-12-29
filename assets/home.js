(() => {
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const nav = $(".topnav"), menu = $("#navLinks"), toggle = $("#navToggle");
  const links = [...menu.querySelectorAll("a")];
  const sections = links.map(a => $(a.hash));
  const hero = $("#home"), quote = $(".statement p");
  links.forEach((link,i) => link.parentNode.style.setProperty("--delay", Math.min(i * 60,400) + "ms"));
  function openMenu(open) {
    menu.classList.toggle("open",open);
    toggle.classList.toggle("open",open);
    toggle.setAttribute("aria-expanded",String(open));
    const en = document.documentElement.lang === "en";
    toggle.setAttribute("aria-label",open ? (en ? "Close menu" : "关闭菜单") : (en ? "Open menu" : "打开菜单"));
    for (const el of document.querySelectorAll("body > :is(main,header,footer,button)")) el.inert = open;
  }
  toggle.onclick = () => {
    openMenu(!menu.classList.contains("open"));
    if (menu.classList.contains("open")) links[0].focus();
  };
  nav.addEventListener("click", e => { if (e.target.closest("a")) openMenu(false); });
  matchMedia("(max-width:1080px)").addEventListener("change", () => openMenu(false));
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("#albumLightbox").hidden) $("#lightboxClose").click();
    else if (!$("#themeMenu").hidden) { $("#themeMenu").hidden = true; $("#themeBtn").focus(); }
    else if (menu.classList.contains("open")) { openMenu(false); toggle.focus(); }
  });
  function expandLinkedChapter() {
    const details = sections.find(el => "#" + el.id === location.hash)?.querySelector("details");
    if (details) details.open = true;
  }
  expandLinkedChapter();
  addEventListener("hashchange",expandLinkedChapter);

  // Keep the author's line breaks. Segment Chinese by word, with a character fallback.
  let words = [];
  function prepareQuote() {
    words = [];
    if (reduced.matches) return;
    const segmenter = typeof Intl.Segmenter === "function" ?
      new Intl.Segmenter(document.documentElement.lang,{granularity:"word"}) : null;
    for (const node of [...quote.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const parts = segmenter ? Array.from(segmenter.segment(node.data),s => s.segment) : Array.from(node.data);
      node.replaceWith(...parts.map(part => {
        if (!part.trim()) return part;
        const span = document.createElement("span");
        span.textContent = part;
        words.push(span);
        return span;
      }));
    }
  }
  function translateControls() {
    const en = document.documentElement.lang === "en";
    const labels = {
      ".topnav":["主导航","Main navigation"],"#themeBtn":["切换主题","Theme"],
      "#prevScene":["上一幅风景","Previous landscape"],"#nextScene":["下一幅风景","Next landscape"],
      "#backToTop":["回到顶部","Back to top"],
      "#albumShelfPrev":["上一组相册","Previous album"],"#albumShelfNext":["下一组相册","Next album"],
      "#lightboxClose":["关闭","Close"]
    };
    for (const [selector,label] of Object.entries(labels)) $(selector).setAttribute("aria-label",label[Number(en)]);
    openMenu(menu.classList.contains("open"));
    prepareQuote();
    schedule();
  }
  $("#langSwitch").addEventListener("click", translateControls);
  reduced.addEventListener("change", () => {
    quote.innerHTML = t("hero.quote");
    prepareQuote();
    schedule();
  });

  let pending = false, previous = -1;
  function update() {
    pending = false;
    const threshold = Math.min(180, innerHeight * .26);
    let active = 0;
    sections.forEach((section,i) => { if (section.getBoundingClientRect().top <= threshold) active = i; });
    if (active !== previous) {
      links.forEach((link,i) => {
        if (active === i) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
      previous = active;
    }
    nav.classList.toggle("solid",scrollY > 48);
    if (!reduced.matches && scrollY < hero.offsetHeight + 100) {
      hero.style.setProperty("--depth", Math.max(0,scrollY * .18) + "px");
    }
    $("#backToTop").classList.toggle("show",scrollY > hero.offsetHeight * .85 && (innerWidth > 900 || active > 1));
    if (words.length) {
      const top = quote.getBoundingClientRect().top;
      const amount = (innerHeight * .9 - top) / (innerHeight * .35);
      if (top > -400 && top < innerHeight + 300) {
        quote.parentElement.style.setProperty("--breeze", (4 - top / innerHeight * 8) + "%");
      }
      words.forEach((word,i) => word.classList.toggle("lit",amount > i/words.length));
    }
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }
  translateControls();
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  document.addEventListener("toggle",schedule,true);

  if ("IntersectionObserver" in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        const el = entry.target;
        el.classList.remove("waiting");
        el.classList.add("arrive");
        el.addEventListener("animationend",() => el.classList.remove("arrive"),{once:true});
        observer.unobserve(el);
      }
    });
    for (const el of document.querySelectorAll("#research .container, .chapter, #album .section-head, #contact .container, #site .container")) {
      el.classList.add("waiting");
      observer.observe(el);
    }
  }
})();
