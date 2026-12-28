const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v) => Math.min(1, Math.max(0, v));

// Top menu: mobile overlay, sliding highlight, hide on scroll down
const menu = $("#menu"), burger = $(".burger"), header = $("header");
const setMenu = (open) => {
  menu.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", open);
  document.body.classList.toggle("locked", open);
};
burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
addEventListener("resize", () => innerWidth > 1100 && setMenu(false));

const pip = $(".pip"), navLinks = $$('#menu a:not(.menu-shop)');
let activeLink = null;
function movePip(a) {
  pip.style.opacity = a ? 1 : 0;
  if (!a) return;
  pip.style.width = a.offsetWidth + "px";
  pip.style.transform = `translateX(${a.offsetLeft}px)`;
}
for (const a of navLinks) a.addEventListener("pointerenter", () => movePip(a));
menu.addEventListener("pointerleave", () => movePip(activeLink));

let lastY = scrollY;
function onMenuScroll() {
  const y = scrollY;
  document.body.classList.toggle("scrolled", y > 40);
  header.classList.toggle("away", y > lastY && y > 500 && !menu.classList.contains("open"));
  lastY = y;
  let current = null;
  for (const a of navLinks) {
    if ($(a.getAttribute("href")).getBoundingClientRect().top < innerHeight * 0.45) current = a;
  }
  if (current !== activeLink) {
    activeLink = current;
    navLinks.forEach((a) => a.classList.toggle("active", a === current));
    movePip(current);
  }
}
addEventListener("scroll", onMenuScroll, { passive: true });
header.addEventListener("focusin", () => header.classList.remove("away"));
onMenuScroll();

// Moving bands
const bands = [
  ["Vegan", "Cruelty free", "Waterproof", "Non-drying", "Made in Korea"],
  ["Spot it", "Patch it", "Sleep on it", "Medical-grade hydrocolloid", "Overnight care"],
];
$$(".ticker div").forEach((el, i) => {
  const run = bands[i].map((w) => `<span>${w}</span>`).join("");
  el.innerHTML = run.repeat(4);
});

// Videos: animations until real footage is listed in results.js
const animations = [
  ["meet", "Meet Nova"], ["apply", "Place it and press"], ["night", "Leave it on"], ["peel", "Peel gently"],
].map(([file, title]) => ({ video: `videos/${file}.mp4`, poster: `videos/${file}.jpg`, title }));
const real = window.REAL_RESULTS || [];
if (real.length) {
  $("#resultsEyebrow").textContent = "Real people, unedited";
  $("#resultsTitle").innerHTML = 'Real <span class="grad">results.</span>';
  $("#resultsNote").textContent = "Individual results vary from person to person.";
  $("#resultsLink").textContent = "Real results";
}
const player = $("#player"), big = player.querySelector("video");
const inView = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting && !calm && !player.open ? e.target.play().catch(() => {}) : e.target.pause();
}, { threshold: 0.4 });
for (const item of real.length ? real : animations) {
  const clip = document.createElement("button");
  clip.type = "button";
  clip.className = "clip reveal";
  clip.setAttribute("aria-label", "Play video: " + item.title);
  clip.innerHTML = `<video src="${item.video}" poster="${item.poster || ""}" muted loop playsinline preload="metadata"></video>
    ${item.caption ? `<span class="real"><b>${item.title}</b><small>${item.caption}</small></span>` : ""}
    <span class="expand" aria-hidden="true">&#9654;</span>`;
  clip.addEventListener("click", () => {
    $$(".clip video").forEach((v) => v.pause());
    big.src = item.video;
    player.showModal();
    big.play().catch(() => {});
  });
  $("#reel").append(clip);
  inView.observe(clip.querySelector("video"));
}
player.querySelector("button").addEventListener("click", () => player.close());
player.addEventListener("click", (e) => e.target === player && player.close());
player.addEventListener("close", () => {
  big.pause();
  $$(".clip video").forEach((v) => { inView.unobserve(v); inView.observe(v); });
});

// Shop: first available product is featured, the rest are cards
const mail = (subject, body = "") =>
  `mailto:${window.SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const hero = window.PRODUCTS.find((p) => !p.comingSoon);
if (hero) {
  const el = document.createElement("article");
  el.className = "featured reveal";
  el.innerHTML = `
    <div class="shot"><span class="ring"></span><img src="${hero.image}" alt="${hero.name} pack"></div>
    <div class="buybox">
      <p class="eyebrow">${hero.tag}</p>
      <h3>${hero.name}</h3>
      ${hero.price ? `<p class="price">${hero.price}</p>` : ""}
      <p class="desc">${hero.text}</p>
      <ul class="chips">${(hero.specs || []).map((x) => `<li>${x}</li>`).join("")}</ul>
      <ul class="ticks"><li>Absorbs impurities</li><li>Ultra-thin beveled edges</li><li>Waterproof and breathable</li></ul>
      <div class="order">
        ${hero.buyUrl ? "" : `<div class="qty"><button type="button" data-step="-1" aria-label="Fewer packs">&minus;</button><output aria-live="polite">1</output><button type="button" data-step="1" aria-label="More packs">+</button></div>`}
        <a class="btn buy" href="${hero.buyUrl || mail("Order enquiry: 1 x " + hero.name)}">${hero.buyUrl ? "Buy now" : "Email to order"}</a>
      </div>
    </div>`;
  let qty = 1;
  el.addEventListener("click", (e) => {
    const step = e.target.dataset.step;
    if (!step) return;
    qty = Math.min(10, Math.max(1, qty + Number(step)));
    el.querySelector("output").textContent = qty;
    el.querySelector(".buy").href = mail(`Order enquiry: ${qty} x ${hero.name}`);
  });
  $("#featured").append(el);
}
for (const p of window.PRODUCTS.filter((p) => p !== hero)) {
  const card = document.createElement("article");
  card.className = "product reveal";
  card.innerHTML = `
    <div class="shot">${p.image ? `<img src="${p.image}" alt="${p.name} pack">` : `<span class="mystery">?</span>`}</div>
    <div>
      <p class="eyebrow">${p.tag}</p>
      <h3>${p.name}${p.price ? " · " + p.price : ""}</h3>
      <p>${p.text}</p>
      ${p.comingSoon
        ? `<a class="more" href="${mail("Tell me when it launches")}">Tell me when it lands &rarr;</a>`
        : `<a class="more" href="${p.buyUrl || mail("Order enquiry: " + p.name)}">Order &rarr;</a>`}
    </div>`;
  $("#products").append(card);
}

// Reviews: only what is listed in reviews.js. Samples are a local design preview.
function quote(r, sample) {
  const el = document.createElement("figure");
  el.className = "quote reveal" + (sample ? " sample in" : "");
  const n = Math.min(5, Math.max(1, Math.round(r.stars)));
  el.innerHTML = `<div class="stars5" aria-label="${n} out of 5 stars">${"★".repeat(n)}<span>${"★".repeat(5 - n)}</span></div><blockquote></blockquote><figcaption><b></b><small></small></figcaption>`;
  el.querySelector("blockquote").textContent = r.text;
  el.querySelector("b").textContent = r.name;
  el.querySelector("small").textContent = r.date || "";
  return el;
}
const reviews = window.REVIEWS || [];
$("#quotes").append(...reviews.map((r) => quote(r)));
if (reviews.length) $("#formTitle").textContent = "Add your review";
else if (location.protocol === "file:") {
  const preview = $("#preview");
  preview.hidden = false;
  preview.addEventListener("click", () => {
    const samples = [
      { stars: 5, text: "Sample text. A customer's words about how the patch felt overnight will appear here." },
      { stars: 4, text: "Sample text. A shorter note about the edges or how well it stayed on." },
      { stars: 5, text: "Sample text. A comment about waking up, peeling the patch off and what they noticed." },
    ];
    $("#quotes").append(...samples.map((r) => quote({ ...r, name: "Customer name", date: "Sample, not a real review" }, true)));
    preview.hidden = true;
  });
}
$("#reviewForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  location.href = mail("My Nova review", `Rating: ${f.get("stars")}/5\nName: ${f.get("name")}\n\n${f.get("text")}\n\nYou may publish my first name and words.`);
});

// Fade in on scroll, and count up numbers
function countUp(el) {
  const to = +el.dataset.count, start = performance.now();
  (function step(now) {
    const k = clamp((now - start) / 1400);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  })(start);
}
if (!calm) $$("[data-count]").forEach(countUp);
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: 0.12 });
$$(".reveal").forEach((el) => seen.observe(el));

// Scroll effects: progress bar, lit sentence, patch layers
const words = $("#words");
words.innerHTML = words.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(" ");
const spans = [...words.children];
const inside = $("#inside"), layers = $(".layers");
const layerEls = [$(".film-layer"), $(".gel-layer"), $(".skin-layer")];
const layerItems = $$(".layer-list li");
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $(".progress").style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;

  const w = words.getBoundingClientRect();
  const lit = clamp((innerHeight * 0.85 - w.top) / (w.height + innerHeight * 0.3)) * spans.length;
  spans.forEach((s, i) => s.classList.toggle("lit", i < lit));

  const box = inside.getBoundingClientRect();
  const k = clamp(-box.top / (box.height - innerHeight));
  layers.style.setProperty("--gap", calm ? 1 : clamp(k * 2.2));
  const active = Math.min(2, Math.floor(k * 3));
  layerItems.forEach((li, i) => li.classList.toggle("on", calm || i === active));
  layerEls.forEach((el, i) => el.classList.toggle("on", !calm && i === active));
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
onScroll();

// Mouse-only flourishes: glow, magnetic buttons, tilting tiles
if (mouse && !calm) {
  const glow = $(".glow");
  addEventListener("pointermove", (e) => {
    glow.style.opacity = 1;
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
  for (const el of $$(".magnet")) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.x - r.width / 2) * 0.22}px, ${(e.clientY - r.y - r.height / 2) * 0.35}px)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  }
  for (const el of $$(".tile")) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height;
      el.style.setProperty("--mx", x * 100 + "%");
      el.style.setProperty("--my", y * 100 + "%");
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  }
}

// 3D pack: slow sway, drag to spin
const stage = $(".stage"), box = $(".box");
let angle = -24, dragX = null, touched = false;
const turn = () => (box.style.transform = `rotateX(-4deg) rotateY(${angle}deg)`);
stage.addEventListener("pointerdown", (e) => { dragX = e.clientX; touched = true; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => {
  if (dragX === null) return;
  angle += (e.clientX - dragX) * 0.6;
  dragX = e.clientX;
  turn();
});
for (const type of ["pointerup", "pointercancel"]) stage.addEventListener(type, () => (dragX = null));
if (!calm) (function sway(t) {
  if (!touched) { angle = -8 + Math.sin(t / 1800) * 28; turn(); requestAnimationFrame(sway); }
})(0);

// Overnight simulator
const hours = $("#hours"), playBtn = $("#play");
let playing = 0;
function night() {
  const h = +hours.value, k = h / 8;
  const mins = (22 * 60 + Math.round(h * 60)) % 1440;
  const hr = Math.floor(mins / 60);
  $(".clock").value = `${hr % 12 || 12}:${String(mins % 60).padStart(2, "0")} ${hr < 12 ? "AM" : "PM"}`;
  $("#hoursOut").textContent = +h.toFixed(1);
  $(".soak").style.opacity = k;
  $(".soak").style.scale = 0.5 + k * 0.7;
  $(".spot").style.scale = 1.6 - k * 0.7;
  $(".spot").style.opacity = 1 - k * 0.5;
  $(".flow").style.opacity = h > 0.2 && h < 7.5 ? 1 : 0;
  $(".stage-text").textContent =
    h < 1 ? "Patch on. Lights out." :
    h < 4 ? "The hydrocolloid starts absorbing excess fluid." :
    h < 6 ? "The centre turns white while the patch protects the spot." :
    "Good morning. Gently peel and discard.";
}
function stop() {
  cancelAnimationFrame(playing);
  playing = 0;
  playBtn.textContent = "▶ Play the night";
}
playBtn.addEventListener("click", () => {
  if (playing) return stop();
  playBtn.textContent = "❚❚ Pause";
  const from = +hours.value >= 8 ? 0 : +hours.value;
  const start = performance.now();
  (function step(now) {
    hours.value = Math.min(8, from + Math.max(0, now - start) / 1000);
    night();
    if (+hours.value < 8) playing = requestAnimationFrame(step);
    else stop();
  })(start);
});
hours.addEventListener("input", () => { stop(); night(); });
night();

// Highlight one step at a time
const steps = $$(".steps li");
let current = 0;
steps[0].classList.add("on");
if (!calm) setInterval(() => {
  steps[current].classList.remove("on");
  current = (current + 1) % steps.length;
  steps[current].classList.add("on");
}, 2800);

// Tap to patch
const board = $("#board");
function place(x, y) {
  if (board.children.length >= 30) return;
  const dot = document.createElement("span");
  dot.style.left = x + "px";
  dot.style.top = y + "px";
  board.append(dot);
}
const count = () => ($("#left").textContent = 30 - board.children.length);
board.addEventListener("click", (e) => {
  if (e.target !== board) e.target.remove();
  else {
    const r = board.getBoundingClientRect();
    place(e.clientX - r.left, e.clientY - r.top);
  }
  count();
});
board.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  place(40 + Math.random() * (board.clientWidth - 80), 40 + Math.random() * (board.clientHeight - 80));
  count();
});

$("#year").textContent = new Date().getFullYear();
