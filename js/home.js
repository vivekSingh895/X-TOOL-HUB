"use strict";
/* =========================================================
   DATA
   ========================================================= */
const {t, esc: escapeHtml, desc, session, store} = TXH;
const CATEGORIES = [
  {slug:"ai-tools", icon:"robot"}, {slug:"entertainment", icon:"play"}, {slug:"gaming", icon:"gamepad"},
  {slug:"education", icon:"graduation-cap", page:"all-education-websites.html"}, {slug:"productivity", icon:"bolt"},
  {slug:"design", icon:"palette"}, {slug:"developer-tools", icon:"code"}, {slug:"finance", icon:"coins"}
];
CATEGORIES.forEach(c => { c.page = c.page || c.slug + ".html"; });
const pageFor = slug => (CATEGORIES.find(c=>c.slug===slug) || {page:"index.html"}).page;

const TOOLS = TXH_DATA.sites;

const COLLECTIONS = [
  {slug:"top-ai-tools", key:"c1", cover:"#0b3ea3", itemIds:["chatgpt","claude","perplexity","midjourney","elevenlabs","runway"]},
  {slug:"best-learning-platforms", key:"c2", cover:"#0f5132", itemIds:["coursera","khan-academy","duolingo","edx","skillshare"]},
  {slug:"must-watch-listen", key:"c3", cover:"#8b1a1a", itemIds:["netflix","youtube","spotify","twitch","soundcloud"]},
  {slug:"best-free-games", key:"c4", cover:"#151a21", itemIds:["steam","epic-games-store","discord","itch-io","gog"]}
];

const AVATAR_COLORS = ["#0f5132","#8b1a1a","#151a21","#0b3ea3","#c4262c","#5b2a86","#0e7c86","#a3590a"];

/* =========================================================
   UTILITIES
   ========================================================= */
const $ = (sel, ctx) => (ctx||document).querySelector(sel);
const $$ = (sel, ctx) => Array.from((ctx||document).querySelectorAll(sel));

function debounce(fn, ms){
  let t;
  return (...args)=>{clearTimeout(t); t=setTimeout(()=>fn(...args), ms);};
}
function hashCode(str){
  let h=0;
  for(let i=0;i<str.length;i++){h=(h<<5)-h+str.charCodeAt(i); h|=0;}
  return Math.abs(h);
}
function colorFor(id){ return AVATAR_COLORS[hashCode(id) % AVATAR_COLORS.length]; }
function initials(name){ return (name||"?").trim().charAt(0).toUpperCase(); }

/* Inline SVG icons — used for the category/planet icons and the search &
   drag-hint icons so those never break if the Font Awesome CDN is slow or
   blocked (unlike <i class="fa-..."> glyphs, these always render). */
const ICONS = {
  robot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="2"/><circle cx="9" cy="14" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1.1" fill="currentColor" stroke="none"/><line x1="12" y1="8" x2="12" y2="4"/><circle cx="12" cy="3" r="1" fill="currentColor" stroke="none"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 4 20 12 6 20"/></svg>',
  gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="8" width="20" height="10" rx="5"/><line x1="7" y1="11" x2="7" y2="15"/><line x1="5" y1="13" x2="9" y2="13"/><circle cx="16" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="15" r="1" fill="currentColor" stroke="none"/></svg>',
  "graduation-cap": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="13 2 3 14 11 14 9 22 21 10 13 10"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 1.9-1 1-2s-1-2 1-2h3a3 3 0 0 0 3-3 9 9 0 0 0-8-11z"/><circle cx="7.3" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.3" r="1" fill="currentColor" stroke="none"/><circle cx="16.7" cy="10.5" r="1" fill="currentColor" stroke="none"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/></svg>',
  coins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.66 2.69 3 6 3s6-1.34 6-3V7"/><path d="M15 9.6c2.9.3 5 1.5 5 2.9v5c0 1.66-2.69 3-6 3-2 0-3.7-.48-4.8-1.22"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  "hand-pointer": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l4 10 2-6 6-2-10-4z"/></svg>'
};
function svgIcon(key, extraClass){
  return `<span class="icon-svg ${extraClass||""}" aria-hidden="true">${ICONS[key]||""}</span>`;
}
function logoImg(tool){
  return tool.logoData ? `<img class="logo-img" src="${escapeHtml(tool.logoData)}" alt="">` : "";
}
const logoAttr = tool => tool.logoData ? "" : `data-logo="${escapeHtml(TXH.hostOf(tool.url))}"`;
function avatar(tool, size){
  const cls = size === "lg" ? "avatar-lg" : "avatar-sm";
  const dims = size === "lg" ? "" : "width:44px;height:44px;font-size:16px;";
  return `<div class="${cls}" style="background:${colorFor(tool.id)};${dims}" aria-hidden="true" ${logoAttr(tool)}>${initials(tool.name)}${logoImg(tool)}</div>`;
}
function categoryName(slug){ return t("cat_"+slug); }
function formatDate(iso){
  const d = new Date(iso+"T00:00:00");
  return d.toLocaleDateString({en:"en-IN",hi:"hi-IN",zh:"zh-CN",es:"es-ES"}[TXH.lang],{year:"numeric",month:"short",day:"numeric"});
}
function daysBetween(a,b){ return Math.round((a-b)/86400000); }

/* =========================================================
   APP STATE (saved in localStorage through common.js)
   ========================================================= */
let currentUser = null;         // {name, email}
let submissions = [];           // user-submitted tools, pending review
let allTools = TOOLS.slice();

function loadPersisted(){
  currentUser = session();
  submissions = store.get("txh_submissions", []);
  rebuildToolIndex();
}
function rebuildToolIndex(){
  allTools = TOOLS.concat(submissions.map(s => Object.assign({}, s, {isSubmission:true})));
}

/* =========================================================
   TOAST
   ========================================================= */
function toast(msg, icon){
  const region = $("#toastRegion");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<i class="fa-solid ${icon||'fa-circle-check'}"></i><span>${escapeHtml(msg)}</span>`;
  region.appendChild(el);
  setTimeout(()=>{ el.style.opacity="0"; el.style.transition="opacity .3s"; setTimeout(()=>el.remove(),300); }, 3200);
}

/* =========================================================
   ROUTER
   ========================================================= */
function parseHash(){
  let h = location.hash.replace(/^#/, "");
  if(!h) h = "/";
  const [pathPart, queryPart] = h.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  const query = {};
  if(queryPart){
    queryPart.split("&").forEach(pair=>{
      const [k,v] = pair.split("=");
      if(k) query[decodeURIComponent(k)] = decodeURIComponent(v||"");
    });
  }
  return {segments, query};
}

function navigate(hash){ location.hash = hash; }

async function router(){
  const {segments, query} = parseHash();
  closeAllOverlays();
  const app = $("#app");
  let html = "";
  let title = "ToolXHub";
  let routeName = "home";

  if(segments.length === 0){
    routeName = "home";
    html = renderSkeletonHome();
    app.innerHTML = html;
    setTimeout(()=>renderHome(), 300);
    title = "ToolXHub — Discover. Explore. Get Things Done.";
  } else if(segments[0] === "category" && segments[1]){
    location.replace(pageFor(segments[1]));
    return;
  } else if(segments[0] === "categories"){
    routeName = "categories";
    app.innerHTML = renderAllCategoriesPage();
    title = t("all_cats") + " — ToolXHub";
  } else if(segments[0] === "tool" && segments[1]){
    routeName = "tool";
    app.innerHTML = `<div id="pageBody">${renderSkeletonDetail()}</div>`;
    setTimeout(()=>renderToolPage(segments[1]), 200);
    const t = allTools.find(t=>t.id===segments[1]);
    title = t ? `${t.name} — ToolXHub` : "Tool — ToolXHub";
  } else if(segments[0] === "collection" && segments[1]){
    routeName = "collection";
    app.innerHTML = `<div id="pageBody">${renderSkeletonGrid()}</div>`;
    setTimeout(()=>renderCollectionPage(segments[1]), 250);
    title = "Collection — ToolXHub";
  } else if(segments[0] === "collections"){
    routeName = "collections";
    app.innerHTML = renderCollectionsIndex();
    title = "Collections — ToolXHub";
  } else if(segments[0] === "search"){
    routeName = "search";
    app.innerHTML = renderSearchPage(query.q || "");
    title = `Search: ${query.q||""} — ToolXHub`;
  } else if(segments[0] === "submit"){
    routeName = "submit";
    app.innerHTML = renderSubmitPage();
    title = "Submit a Tool — ToolXHub";
  } else if(segments[0] === "login"){
    routeName = "login";
    app.innerHTML = renderLoginPage();
    title = "Login — ToolXHub";
  } else if(segments[0] === "signup"){
    routeName = "signup";
    app.innerHTML = renderSignupPage();
    title = "Sign Up — ToolXHub";
  } else if(segments[0] === "connect" || segments[0] === "my-sites"){
    if(!currentUser){ toast(t("need_login"), "fa-lock"); navigate("#/login"); return; }
    routeName = segments[0];
    if(segments[0] === "connect"){ app.innerHTML = renderConnectPage(); initConnectPage(); }
    else app.innerHTML = renderMySitesPage();
    title = (segments[0] === "connect" ? t("connect_h") : t("my_h")) + " — ToolXHub";
  } else if(segments[0] === "blogs"){
    routeName = "blogs";
    app.innerHTML = renderBlogsPage();
    title = "Blog — ToolXHub";
  } else {
    routeName = "notfound";
    app.innerHTML = render404();
    title = "Page not found — ToolXHub";
  }

  document.title = title;
  updateActiveNav(routeName);
  window.scrollTo({top:0, behavior:"instant" in window ? "instant" : "auto"});
  const h1 = app.querySelector("h1, h2");
  if(h1){ h1.setAttribute("tabindex","-1"); h1.focus({preventScroll:true}); }
  observeReveals();
  TXH.logos(app);
}

function updateActiveNav(routeName){
  $$("#navLinks > a[data-route]").forEach(a=>{
    if(a.dataset.route === routeName) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
}

/* =========================================================
   SKELETONS
   ========================================================= */
function renderSkeletonGrid(n){
  n = n || 8;
  return `<div class="grid-cards">${Array.from({length:n}).map(()=>'<div class="skel skel-card"></div>').join("")}</div>`;
}
function renderSkeletonHome(){
  return `
  <section class="hero">
    <div>
      <div class="skel" style="width:220px;height:26px;border-radius:20px;margin-bottom:20px;"></div>
      <div class="skel" style="width:90%;height:70px;margin-bottom:18px;"></div>
      <div class="skel" style="width:70%;height:16px;margin-bottom:26px;"></div>
      <div class="skel" style="width:100%;max-width:480px;height:54px;"></div>
    </div>
    <div class="skel" style="height:300px;border-radius:20px;"></div>
  </section>
  <div class="categories">${Array.from({length:6}).map(()=>'<div class="skel skel-card" style="height:96px;"></div>').join("")}</div>
  `;
}
function renderSkeletonDetail(){
  return `<div class="skel" style="width:200px;height:14px;margin-bottom:20px;"></div>
  <div style="display:flex;gap:20px;margin-bottom:24px;">
    <div class="skel" style="width:72px;height:72px;border-radius:16px;"></div>
    <div style="flex:1;"><div class="skel" style="width:200px;height:26px;margin-bottom:10px;"></div><div class="skel" style="width:300px;height:14px;"></div></div>
  </div>
  <div class="skel" style="width:100%;height:80px;"></div>`;
}

/* =========================================================
   SHARED COMPONENTS
   ========================================================= */
function toolCard(tool){
  const cat = categoryName(tool.category);
  return `
  <a class="tool-card reveal" href="#/tool/${tool.id}" data-link>
    <div class="trend-thumb" style="background:${colorFor(tool.id)}" ${logoAttr(tool)}>${initials(tool.name)}${logoImg(tool)}</div>
    <div class="trend-info">
      <h4>${escapeHtml(tool.name)}</h4>
      <span class="muted">${escapeHtml(cat)}</span>
      <p class="desc">${escapeHtml(desc(tool))}</p>
    </div>
  </a>`;
}

function collectionCard(col){
  return `
  <a class="collection-card reveal" style="background-color:${col.cover}" href="#/collection/${col.slug}" data-link>
    <div class="c-body">
      <h4>${escapeHtml(t(col.key))}</h4>
      <span>${col.itemIds.length} ${t("tools")}</span>
    </div>
  </a>`;
}

function newlyRow(tool, isNew){
  return `
  <a class="newly-row reveal" href="#/tool/${tool.id}" data-link>
    ${avatar(tool)}
    <div class="ni-text">
      <h4>${escapeHtml(tool.name)} ${isNew ? '<span class="badge-new">${t("new")}</span>' : ""}</h4>
      <span>${escapeHtml(categoryName(tool.category))} &middot; ${formatDate(tool.createdAt)}</span>
    </div>
    <i class="fa-solid fa-chevron-right chev"></i>
  </a>`;
}

function emptyState(message, sub){
  return `<div class="empty-state reveal">${svgIcon("search")}<h3>${escapeHtml(message)}</h3><p>${escapeHtml(sub||"")}</p></div>`;
}

/* =========================================================
   PAGE: HOME
   ========================================================= */
/* =========================================================
   HERO GRAPHIC: drag-to-spin with momentum
   Lets people grab the solar system and spin it by hand; the
   rings/icons keep orbiting on their own animations underneath,
   this just adds an extra manual rotation on top of that.
   ========================================================= */
function initHeroDrag(){
  const stage = $(".hero-graphic");
  const layer = $("#heroDragLayer");
  if(!stage || !layer) return;

  let dragging = false, hasDragged = false;
  let rotation = 0, lastAngle = 0, lastTime = 0, velocity = 0;
  let inertiaRAF = null;

  function angleFromEvent(e){
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
    return Math.atan2(e.clientY - cy, e.clientX - cx) * 180/Math.PI;
  }
  function apply(){ layer.style.transform = "rotate(" + rotation + "deg)"; }
  function cancelInertia(){ if(inertiaRAF){ cancelAnimationFrame(inertiaRAF); inertiaRAF=null; } }

  function onDown(e){
    cancelInertia();
    dragging = true; hasDragged = false;
    stage.classList.add("dragging");
    lastAngle = angleFromEvent(e);
    lastTime = performance.now();
    velocity = 0;
    try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  }
  function onMove(e){
    if(!dragging) return;
    const angle = angleFromEvent(e);
    let diff = angle - lastAngle;
    if(diff > 180) diff -= 360;
    if(diff < -180) diff += 360;
    if(Math.abs(diff) > 0.3) hasDragged = true;
    const now = performance.now();
    const dt = Math.max(now - lastTime, 1);
    velocity = diff / dt; // deg per ms
    rotation += diff;
    lastAngle = angle; lastTime = now;
    apply();
  }
  function onUp(){
    if(!dragging) return;
    dragging = false;
    stage.classList.remove("dragging");
    startInertia();
  }
  function startInertia(){
    if(Math.abs(velocity) < 0.02){ velocity = 0; return; }
    let last = performance.now();
    function step(now){
      const dt = now - last; last = now;
      rotation += velocity * dt;
      velocity *= 0.94; // friction
      apply();
      if(Math.abs(velocity) > 0.002){ inertiaRAF = requestAnimationFrame(step); }
      else { inertiaRAF = null; }
    }
    inertiaRAF = requestAnimationFrame(step);
  }

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointerleave", (e)=>{ if(dragging) onUp(e); });
  // suppress the click-through to a planet/core link if the pointer actually dragged
  stage.addEventListener("click", (e)=>{
    if(hasDragged){ e.preventDefault(); e.stopPropagation(); hasDragged = false; }
  }, true);
}

function renderHome(){
  const trending = allTools.slice().sort((a,b)=>b.trendingScore-a.trendingScore).slice(0,6);
  const maxDate = allTools.reduce((m,t)=> t.createdAt>m?t.createdAt:m, "0000-00-00");
  const newly = allTools.slice().sort((a,b)=> b.createdAt.localeCompare(a.createdAt)).slice(0,6);

  $("#app").innerHTML = `
  <section class="hero">
    <div>
      <div class="eyebrow reveal"><i class="fa-solid fa-circle"></i> ${t("eyebrow")}</div>
      <h1 class="reveal">${t("hero1")}<br><span class="accent">${t("hero2")}</span></h1>
      <p class="reveal">${t("hero_p",{n:allTools.length})}</p>
      <form class="search-bar reveal" id="heroSearchForm" role="search">
        <label for="heroSearchInput" class="sr-only">${t("search")}</label>
        <input type="text" id="heroSearchInput" placeholder="${t("search_ph")}">
        <button type="submit" aria-label="Search">${svgIcon("search")}</button>
      </form>
      <div class="popular-search reveal">
        <span>${t("popular_searches")}</span>
        ${["ChatGPT","Canva","Netflix","Steam","Coursera","Figma"].map(n=>`<button class="tag" data-quicksearch="${escapeHtml(n)}">${escapeHtml(n)}</button>`).join("")}
      </div>
    </div>

    <div class="hero-graphic reveal">
     <div class="orbit-system">
      <div class="drag-layer" id="heroDragLayer">
      <div class="ring ring0" aria-hidden="true"></div>
      <div class="ring ring1" aria-hidden="true"></div>
      <div class="ring ring2" aria-hidden="true"></div>
      <div class="ring ring3" aria-hidden="true"></div>

      <!-- purely decorative twinkling stars for atmosphere -->
      <span class="star" style="top:6%;left:18%;animation-delay:0s;" aria-hidden="true"></span>
      <span class="star" style="top:14%;left:82%;animation-delay:.7s;" aria-hidden="true"></span>
      <span class="star" style="top:46%;left:4%;animation-delay:1.4s;" aria-hidden="true"></span>
      <span class="star" style="top:88%;left:24%;animation-delay:.4s;" aria-hidden="true"></span>
      <span class="star" style="top:82%;left:78%;animation-delay:1.1s;" aria-hidden="true"></span>
      <span class="star" style="top:8%;left:52%;animation-delay:1.8s;" aria-hidden="true"></span>

      <button class="core" data-link data-href="#/categories" title="Browse all categories" aria-label="Browse all categories">X</button>

      <!-- innermost ring — fastest orbit, like a planet closest to the sun -->
      <div class="orbit" style="--radius:70px;--duration:14s;">
       <div class="orbit-offset" style="transform:rotate(20deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-20deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('developer-tools')}" title="${categoryName('developer-tools')}" aria-label="${categoryName('developer-tools')}">
            ${svgIcon("code")}<span class="fi-label">${categoryName("developer-tools")}</span>
          </a>
        </div></div></div>
       </div>
      </div>

      <div class="orbit rev" style="--radius:110px;--duration:22s;">
       <div class="orbit-offset" style="transform:rotate(100deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-100deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('ai-tools')}" title="${categoryName('ai-tools')}" aria-label="${categoryName('ai-tools')}">
            ${svgIcon("robot")}<span class="fi-label">${categoryName("ai-tools")}</span>
          </a>
        </div></div></div>
       </div>
      </div>
      <div class="orbit rev" style="--radius:110px;--duration:22s;">
       <div class="orbit-offset" style="transform:rotate(220deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-220deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('gaming')}" title="${categoryName('gaming')}" aria-label="${categoryName('gaming')}">
            ${svgIcon("gamepad")}<span class="fi-label">${categoryName("gaming")}</span>
          </a>
        </div></div></div>
       </div>
      </div>
      <div class="orbit rev" style="--radius:110px;--duration:22s;">
       <div class="orbit-offset" style="transform:rotate(340deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-340deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('design')}" title="${categoryName('design')}" aria-label="${categoryName('design')}">
            ${svgIcon("palette")}<span class="fi-label">${categoryName("design")}</span>
          </a>
        </div></div></div>
       </div>
      </div>

      <div class="orbit" style="--radius:150px;--duration:32s;">
       <div class="orbit-offset" style="transform:rotate(55deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-55deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('education')}" title="${categoryName('education')}" aria-label="${categoryName('education')}">
            ${svgIcon("graduation-cap")}<span class="fi-label">${categoryName("education")}</span>
          </a>
        </div></div></div>
       </div>
      </div>
      <div class="orbit" style="--radius:150px;--duration:32s;">
       <div class="orbit-offset" style="transform:rotate(175deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-175deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('entertainment')}" title="${categoryName('entertainment')}" aria-label="${categoryName('entertainment')}">
            ${svgIcon("play")}<span class="fi-label">${categoryName("entertainment")}</span>
          </a>
        </div></div></div>
       </div>
      </div>
      <div class="orbit" style="--radius:150px;--duration:32s;">
       <div class="orbit-offset" style="transform:rotate(295deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-295deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('productivity')}" title="${categoryName('productivity')}" aria-label="${categoryName('productivity')}">
            ${svgIcon("bolt")}<span class="fi-label">${categoryName("productivity")}</span>
          </a>
        </div></div></div>
       </div>
      </div>

      <!-- outermost ring — slowest orbit, like a distant outer planet -->
      <div class="orbit rev" style="--radius:190px;--duration:44s;">
       <div class="orbit-offset" style="transform:rotate(260deg);">
        <div class="orbit-anchor"><div class="orbit-counter-offset" style="transform:rotate(-260deg);"><div class="orbit-counter">
          <a class="float-icon" href="${pageFor('finance')}" title="${categoryName('finance')}" aria-label="${categoryName('finance')}">
            ${svgIcon("coins")}<span class="fi-label">${categoryName("finance")}</span>
          </a>
        </div></div></div>
       </div>
      </div>
      </div>
     </div>

      <div class="hero-graphic-hint">${svgIcon("hand-pointer")} ${t("drag_hint")}</div>
    </div>
  </section>

  <div class="categories">
    ${CATEGORIES.map(c=>`
      <a class="cat-card reveal" href="${c.page}">
        <div class="cat-icon">${svgIcon(c.icon)}</div>
        <h4>${escapeHtml(categoryName(c.slug))}</h4>
        <span>${allTools.filter(x=>x.category===c.slug).length} ${t("tools")}</span>
      </a>`).join("")}
  </div>

  <section class="section">
    <div class="section-head">
      <h3><i class="fa-solid fa-arrow-trend-up"></i> ${t("trending")}</h3>
      <a class="view-all" href="#/search?q=" data-link>${t("view_all")}</a>
    </div>
    <div class="trending-grid">${trending.map(toolCard).join("")}</div>
  </section>

  <section class="section">
    <div class="section-head"><h3><i class="fa-solid fa-layer-group"></i> ${t("pop_collections")}</h3></div>
    <div class="collections-grid">${COLLECTIONS.map(collectionCard).join("")}</div>
  </section>

  <section class="section">
    <div class="section-head">
      <h3><i class="fa-solid fa-wand-magic-sparkles"></i> ${t("newly")}</h3>
      <a class="view-all" href="#/search?q=" data-link>${t("view_all")}</a>
    </div>
    <div class="newly-grid">${newly.map(t => newlyRow(t, daysBetween(new Date(maxDate), new Date(t.createdAt)) <= 30)).join("")}</div>
  </section>

  <div class="cta-banner reveal">
    <div class="cta-text">
      <h2>${t("cta_h")}</h2>
      <p>${t("cta_p")}</p>
      <button class="btn btn-primary" data-link data-href="#/categories">${t("explore_tools")}</button>
    </div>
    <div class="cta-rocket" aria-hidden="true"><i class="fa-solid fa-rocket"></i></div>
  </div>

  <div class="stats reveal">
    <div class="stat"><i class="fa-solid fa-layer-group"></i><div><h5>${allTools.length}</h5><span>${t("st_tools")}</span></div></div>
    <div class="stat"><i class="fa-regular fa-square"></i><div><h5>${CATEGORIES.length}</h5><span>${t("st_cats")}</span></div></div>
    <div class="stat"><i class="fa-solid fa-language"></i><div><h5>4</h5><span>${t("st_langs")}</span></div></div>
    <div class="stat"><i class="fa-solid fa-heart"></i><div><h5>${t("free")}</h5><span>${t("st_free")}</span></div></div>
  </div>
  `;
  observeReveals();
  $("#heroSearchForm").addEventListener("submit", e=>{
    e.preventDefault();
    const q = $("#heroSearchInput").value.trim();
    navigate("#/search?q="+encodeURIComponent(q));
  });
  $$("[data-quicksearch]").forEach(btn=>{
    btn.addEventListener("click", ()=> navigate("#/search?q="+encodeURIComponent(btn.dataset.quicksearch)));
  });
  $$("#app [data-href]").forEach(btn=> btn.addEventListener("click", ()=> navigate(btn.dataset.href)));
  initHeroDrag();
}

/* =========================================================
   PAGE: ALL CATEGORIES
   ========================================================= */
function renderAllCategoriesPage(){
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("all_cats")}</h1>
    <p class="page-sub">${t("all_cats_p")}</p>
    <div class="categories" style="padding-bottom:0;">
      ${CATEGORIES.map(c=>`
        <a class="cat-card reveal" href="${c.page}">
          <div class="cat-icon">${svgIcon(c.icon)}</div>
          <h4>${escapeHtml(categoryName(c.slug))}</h4>
          <span>${allTools.filter(x=>x.category===c.slug).length} ${t("tools")}</span>
        </a>`).join("")}
    </div>
  </div>`;
}

/* =========================================================
   PAGE: TOOL DETAIL
   ========================================================= */
function renderToolPage(id){
  const tool = allTools.find(t=>t.id===id);
  if(!tool){ $("#pageBody").innerHTML = emptyState(t("tool_nf")); return; }
  const related = allTools.filter(x=>x.category===tool.category && x.id!==tool.id).sort((a,b)=>b.trendingScore-a.trendingScore).slice(0,4);

  $("#pageBody").innerHTML = `
    <div class="breadcrumb">
      <a href="#/" data-link>${t("home")}</a> <span>/</span>
      <a href="${pageFor(tool.category)}">${escapeHtml(categoryName(tool.category))}</a> <span>/</span>
      <span>${escapeHtml(tool.name)}</span>
    </div>
    <div class="tool-detail-head">
      ${avatar(tool,"lg")}
      <div>
        <h1>${escapeHtml(tool.name)}</h1>
        <div class="tool-detail-meta">
          <span><i class="fa-solid fa-folder" style="color:var(--orange)"></i> ${escapeHtml(categoryName(tool.category))}</span>
          <span><i class="fa-solid fa-calendar" style="color:var(--orange)"></i> ${t("added",{d:formatDate(tool.createdAt)})}</span>
          <span><i class="fa-solid fa-fire" style="color:var(--orange)"></i> ${t("popularity",{n:tool.trendingScore})}</span>
          ${tool.isSubmission ? '<span><i class="fa-solid fa-hourglass-half" style="color:var(--orange)"></i> '+t("pending")+'</span>' : ""}
        </div>
        <div class="tool-detail-tags">${tool.tags.map(g=>`<span class="pill">${escapeHtml(g)}</span>`).join("")}</div>
        <a class="btn btn-primary" href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer">${t("visit_tool")} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
      </div>
    </div>
    <p class="tool-detail-desc">${escapeHtml(desc(tool))}</p>

    ${related.length ? `
    <section class="section" style="padding-top:10px;">
      <div class="section-head"><h3><i class="fa-solid fa-shapes"></i> ${t("related")}</h3></div>
      <div class="grid-cards cols-4">${related.map(toolCard).join("")}</div>
    </section>` : ""}
  `;
  observeReveals();
}

/* =========================================================
   PAGE: COLLECTIONS
   ========================================================= */
function renderCollectionsIndex(){
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("collections")}</h1>
    <p class="page-sub">${t("coll_p")}</p>
    <div class="collections-grid">${COLLECTIONS.map(collectionCard).join("")}</div>
  </div>`;
}
function renderCollectionPage(slug){
  const col = COLLECTIONS.find(c=>c.slug===slug);
  if(!col){ $("#pageBody").innerHTML = emptyState(t("coll_nf")); return; }
  const items = col.itemIds.map(id=>allTools.find(x=>x.id===id)).filter(Boolean);
  $("#pageBody").innerHTML = `
    <div class="breadcrumb"><a href="#/" data-link>${t("home")}</a> <span>/</span> <a href="#/collections" data-link>${t("collections")}</a> <span>/</span> <span>${escapeHtml(t(col.key))}</span></div>
    <h1 class="page-heading">${escapeHtml(t(col.key))}</h1>
    <p class="page-sub">${escapeHtml(t(col.key+"d"))}</p>
    <div class="grid-cards cols-4">${items.map(toolCard).join("")}</div>
  `;
  observeReveals();
}

/* =========================================================
   PAGE: SEARCH
   ========================================================= */
function searchTools(q){
  const query = q.trim().toLowerCase();
  if(!query) return [];
  return allTools.filter(x =>
    [x.name, categoryName(x.category), x.description || "", ...(x.d || []), ...x.tags]
      .some(v => v.toLowerCase().includes(query))
  ).sort((a,b)=>{
    const an = a.name.toLowerCase().startsWith(query) ? 0 : 1;
    const bn = b.name.toLowerCase().startsWith(query) ? 0 : 1;
    return an - bn || b.trendingScore - a.trendingScore;
  });
}
function renderSearchPage(q){
  const results = q ? searchTools(q) : allTools.slice().sort((a,b)=>b.trendingScore-a.trendingScore);
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("results")}</h1>
    <form id="searchPageForm" class="search-bar" style="max-width:520px;margin-bottom:10px;" role="search">
      <label for="searchPageInput" class="sr-only">${t("search")}</label>
      <input type="text" id="searchPageInput" value="${escapeHtml(q)}" placeholder="${t("search_ph")}">
      <button type="submit" aria-label="${t("search")}">${svgIcon("search")}</button>
    </form>
    <p class="page-sub" aria-live="polite">${q ? t("results_for",{n:results.length, q:escapeHtml(q)}) : t("showing_all",{n:results.length})}</p>
    ${results.length ? `<div class="grid-cards cols-4">${results.map(toolCard).join("")}</div>` : emptyState(t("no_tools"), t("no_tools_p"))}
  </div>`;
}
document.addEventListener("submit", (e)=>{
  if(e.target && e.target.id === "searchPageForm"){
    e.preventDefault();
    const q = $("#searchPageInput").value.trim();
    navigate("#/search?q="+encodeURIComponent(q));
  }
});

/* =========================================================
   PAGE: SUBMIT
   ========================================================= */
function renderSubmitPage(){
  const catOptions = CATEGORIES.map(c=>`<option value="${c.slug}">${escapeHtml(categoryName(c.slug))}</option>`).join("");
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("submit_tool")}</h1>
    <p class="page-sub">${t("submit_p")}</p>
    <div class="form-card">
      <div id="submitAlert"></div>
      <form id="submitForm" novalidate>
        <div class="field" id="f-name">
          <label for="s-name">${t("f_name")} <span class="req">*</span></label>
          <input type="text" id="s-name" name="name" maxlength="60">
          <div class="field-error">${t("e_name")}</div>
        </div>
        <div class="field" id="f-url">
          <label for="s-url">${t("f_url")} <span class="req">*</span></label>
          <input type="url" id="s-url" name="url" placeholder="https://example.com">
          <div class="field-error">${t("e_url")}</div>
        </div>
        <div class="field" id="f-category">
          <label for="s-category">${t("f_cat")} <span class="req">*</span></label>
          <select id="s-category" name="category"><option value="">${t("f_choose")}</option>${catOptions}</select>
          <div class="field-error">${t("e_cat")}</div>
        </div>
        <div class="field" id="f-description">
          <label for="s-description">${t("f_desc")} <span class="req">*</span></label>
          <textarea id="s-description" name="description" maxlength="240" placeholder="${t("f_desc_ph")}"></textarea>
          <div class="field-error">${t("e_desc")}</div>
        </div>
        <div class="field" id="f-tags">
          <label for="s-tags">${t("f_tags")}</label>
          <input type="text" id="s-tags" name="tags" placeholder="${t("f_tags_ph")}">
          <div class="field-hint">${t("f_tags_hint")}</div>
        </div>
        <div class="field" id="f-logo">
          <label for="s-logo">${t("f_logo")}</label>
          <input type="file" id="s-logo" accept="image/*">
          <div class="field-hint">${t("f_logo_hint")}</div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">${t("submit_tool")}</button>
      </form>
    </div>
  </div>`;
}
document.addEventListener("submit", async (e)=>{
  if(e.target && e.target.id === "submitForm"){
    e.preventDefault();
    const form = e.target;
    const name = $("#s-name").value.trim();
    const url = $("#s-url").value.trim();
    const category = $("#s-category").value;
    const description = $("#s-description").value.trim();
    const tags = $("#s-tags").value.split(",").map(t=>t.trim().toLowerCase()).filter(Boolean);

    let valid = true;
    const urlOk = /^https?:\/\/[^\s]+\.[^\s]+$/i.test(url);
    setFieldValid("#f-name", name.length>0);
    setFieldValid("#f-url", urlOk);
    setFieldValid("#f-category", !!category);
    setFieldValid("#f-description", description.length>=20);
    valid = name.length>0 && urlOk && !!category && description.length>=20;

    if(!valid){
      $("#submitAlert").innerHTML = `<div class="form-alert err"><i class="fa-solid fa-triangle-exclamation"></i><span>${t("e_form")}</span></div>`;
      return;
    }
    const id = (name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"") || "tool") + "-" + Date.now().toString(36).slice(-4);
    const newTool = {id, name, category, url, description, tags: tags.length?tags:[category], trendingScore: 10, createdAt: new Date().toISOString().slice(0,10), logoData: await readLogo($("#s-logo").files[0])};
    submissions.push(newTool);
    store.set("txh_submissions", submissions);
    rebuildToolIndex();
    form.reset();
    $("#submitAlert").innerHTML = `<div class="form-alert ok"><i class="fa-solid fa-circle-check"></i><span>${t("submitted",{name:escapeHtml(name)})}</span></div>`;
    toast(t("submitted_t"), "fa-circle-check");
  }
});
// shrink the chosen logo to 96px so it fits comfortably in localStorage
function readLogo(file){
  return new Promise(resolve=>{
    if(!file || !file.type.startsWith("image/")) return resolve("");
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = ()=>{
      const c = document.createElement("canvas"); c.width = c.height = 96;
      const k = Math.min(96/img.width, 96/img.height), w = img.width*k, h = img.height*k;
      c.getContext("2d").drawImage(img, (96-w)/2, (96-h)/2, w, h);
      URL.revokeObjectURL(url); resolve(c.toDataURL("image/png"));
    };
    img.onerror = ()=>{ URL.revokeObjectURL(url); resolve(""); };
    img.src = url;
  });
}
function setFieldValid(sel, ok){
  const f = $(sel);
  if(ok) f.classList.remove("invalid"); else f.classList.add("invalid");
}

/* =========================================================
   PAGE: LOGIN / SIGNUP (mock, client-side only)
   ========================================================= */
function renderLoginPage(){
  return `
  <div class="auth-wrap">
    <div class="form-card">
      <h1 class="page-heading" style="font-size:20px;">${t("login_h")}</h1>
      <p class="page-sub" style="margin-bottom:20px;">${t("demo_note")}</p>
      <div id="authAlert"></div>
      <form id="loginForm" novalidate>
        <div class="field" id="f-l-email">
          <label for="l-email">${t("f_email")} <span class="req">*</span></label>
          <input type="email" id="l-email">
          <div class="field-error">${t("e_email")}</div>
        </div>
        <div class="field" id="f-l-password">
          <label for="l-password">${t("f_pass")} <span class="req">*</span></label>
          <input type="password" id="l-password">
          <div class="field-error">${t("e_pass")}</div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">${t("login")}</button>
      </form>
      <p class="auth-switch">${t("new_here")} <a href="#/signup" data-link>${t("create_acc")}</a></p>
    </div>
  </div>`;
}
function renderSignupPage(){
  return `
  <div class="auth-wrap">
    <div class="form-card">
      <h1 class="page-heading" style="font-size:20px;">${t("signup_h")}</h1>
      <p class="page-sub" style="margin-bottom:20px;">${t("demo_note")}</p>
      <div id="authAlert"></div>
      <form id="signupForm" novalidate>
        <div class="field" id="f-s-name">
          <label for="s-full-name">${t("f_full")} <span class="req">*</span></label>
          <input type="text" id="s-full-name">
          <div class="field-error">${t("e_full")}</div>
        </div>
        <div class="field" id="f-s-email">
          <label for="s-email">${t("f_email")} <span class="req">*</span></label>
          <input type="email" id="s-email">
          <div class="field-error">${t("e_email")}</div>
        </div>
        <div class="field" id="f-s-password">
          <label for="s-password">${t("f_pass")} <span class="req">*</span></label>
          <input type="password" id="s-password">
          <div class="field-error">${t("e_pass")}</div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">${t("signup")}</button>
      </form>
      <p class="auth-switch">${t("have_acc")} <a href="#/login" data-link>${t("login")}</a></p>
    </div>
  </div>`;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Passwords are never stored as plain text (still a browser-only demo, not real security)
async function hashPassword(password, salt){
  const text = salt + ":" + password;
  if(window.crypto && crypto.subtle){
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), b=>b.toString(16).padStart(2,"0")).join("");
  }
  return "h" + hashCode(text);
}
function authError(key){
  $("#authAlert").innerHTML = `<div class="form-alert err"><i class="fa-solid fa-triangle-exclamation"></i><span>${t(key)}</span></div>`;
}
function startSession(user){
  currentUser = user;
  store.set("txh_session", user);
  renderAuthArea();
  toast(t("welcome",{name:user.name}), "fa-user");
  navigate("#/connect");          // ask which websites the user wants to log in to
}
document.addEventListener("submit", async (e)=>{
  if(e.target && e.target.id === "loginForm"){
    e.preventDefault();
    const email = $("#l-email").value.trim().toLowerCase();
    const pass = $("#l-password").value;
    const emailOk = EMAIL_RE.test(email), passOk = pass.length>=6;
    setFieldValid("#f-l-email", emailOk);
    setFieldValid("#f-l-password", passOk);
    if(!emailOk || !passOk) return authError("e_form");
    const acc = store.get("txh_users", {})[email];
    if(!acc || acc.hash !== await hashPassword(pass, acc.salt)) return authError("e_wrong");
    startSession({name:acc.name, email});
  }
  if(e.target && e.target.id === "signupForm"){
    e.preventDefault();
    const name = $("#s-full-name").value.trim();
    const email = $("#s-email").value.trim().toLowerCase();
    const pass = $("#s-password").value;
    const nameOk = name.length>0, emailOk = EMAIL_RE.test(email), passOk = pass.length>=6;
    setFieldValid("#f-s-name", nameOk);
    setFieldValid("#f-s-email", emailOk);
    setFieldValid("#f-s-password", passOk);
    if(!nameOk || !emailOk || !passOk) return authError("e_form");
    const users = store.get("txh_users", {});
    if(users[email]) return authError("e_exists");
    const salt = Math.random().toString(36).slice(2);
    users[email] = {name, salt, hash: await hashPassword(pass, salt)};
    store.set("txh_users", users);
    startSession({name, email});
  }
});

function renderAuthArea(){
  const area = $("#authArea");
  if(currentUser){
    area.innerHTML = `
      <div class="user-chip">
        <a class="avatar-sm" href="#/my-sites" data-link title="${t("my_sites")}" aria-label="${t("my_sites")}" style="background:${colorFor(currentUser.email)}">${escapeHtml(initials(currentUser.name))}</a>
        <button class="btn btn-ghost" id="logoutBtn" style="padding:6px 12px;">${t("logout")}</button>
      </div>`;
    $("#logoutBtn").addEventListener("click", ()=>{
      currentUser = null;
      TXH.logout();
      renderAuthArea();
      toast(t("logged_out"), "fa-right-from-bracket");
      navigate("#/");
    });
  } else {
    area.innerHTML = `
      <div style="display:flex;gap:8px;">
        <button class="btn btn-ghost" data-href="#/login">${t("login")}</button>
        <button class="btn btn-primary btn-signup" data-href="#/signup">${t("signup")}</button>
      </div>`;
    $$("#authArea [data-href]").forEach(b=> b.addEventListener("click", ()=>navigate(b.dataset.href)));
  }
}

const savedKey = () => "txh_sites:" + currentUser.email;

function renderConnectPage(){
  const saved = new Set(store.get(savedKey(), []));
  return `
  <div class="section" style="padding-top:30px;padding-bottom:0;">
    <h1 class="page-heading">${t("connect_h")}</h1>
    <p class="page-sub">${t("connect_p")}</p>
    <div class="search-bar" style="margin-bottom:24px;">
      <label for="pickFilter" class="sr-only">${t("search")}</label>
      <input type="text" id="pickFilter" placeholder="${t("search_ph")}">
    </div>
    ${CATEGORIES.map(c=>`
      <div class="pick-group">
        <h3>${escapeHtml(categoryName(c.slug))}</h3>
        <div class="pick-grid">
          ${TOOLS.filter(x=>x.category===c.slug).map(x=>`
            <label class="pick" data-name="${escapeHtml(x.name.toLowerCase())}">
              <input type="checkbox" value="${x.id}" ${saved.has(x.id)?"checked":""}>
              ${avatar(x)}<span>${escapeHtml(x.name)}</span>
            </label>`).join("")}
        </div>
      </div>`).join("")}
    <div class="pick-bar">
      <span id="pickCount"></span>
      <button class="btn" id="pickClear" type="button">${t("clear")}</button>
      <button class="btn btn-primary" id="pickSave" type="button">${t("save_cont")}</button>
    </div>
  </div>`;
}
function initConnectPage(){
  const boxes = $$("#app .pick input");
  const count = ()=>{ $("#pickCount").textContent = t("selected_n",{n:boxes.filter(b=>b.checked).length}); };
  boxes.forEach(b=>b.addEventListener("change", count));
  $("#pickFilter").addEventListener("input", e=>{
    const q = e.target.value.trim().toLowerCase();
    $$("#app .pick").forEach(p=>{ p.style.display = p.dataset.name.includes(q) ? "" : "none"; });
    $$("#app .pick-group").forEach(g=>{ g.style.display = $$(".pick", g).some(p=>p.style.display!=="none") ? "" : "none"; });
  });
  $("#pickClear").addEventListener("click", ()=>{ boxes.forEach(b=>b.checked=false); count(); });
  $("#pickSave").addEventListener("click", ()=>{
    store.set(savedKey(), boxes.filter(b=>b.checked).map(b=>b.value));
    navigate("#/my-sites");
  });
  count();
}
function renderMySitesPage(){
  const saved = store.get(savedKey(), []);
  const items = TOOLS.filter(x=>saved.includes(x.id));
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("my_h")}</h1>
    <p class="page-sub">${items.length ? t("my_p") : t("my_empty")}</p>
    <div class="newly-grid" style="margin-bottom:22px;">
      ${items.map(x=>`
        <div class="newly-row">
          ${avatar(x)}
          <div class="ni-text"><h4>${escapeHtml(x.name)}</h4><span>${escapeHtml(categoryName(x.category))}</span></div>
          <a class="btn btn-primary" href="${escapeHtml(x.login || x.url)}" target="_blank" rel="noopener noreferrer">${x.login ? t("open_login") : t("open_site")}</a>
        </div>`).join("")}
    </div>
    <a class="btn" href="#/connect" data-link>${t("edit_sel")}</a>
  </div>`;
}

/* =========================================================
   PAGE: BLOGS (stretch) & 404
   ========================================================= */
function renderBlogsPage(){
  const posts = ["b1","b2","b3"].map(k=>({title:t(k), excerpt:t(k+"d")}));
  return `
  <div class="section" style="padding-top:30px;">
    <h1 class="page-heading">${t("blogs")}</h1>
    <p class="page-sub">${t("blog_p")}</p>
    <div class="grid-cards cols-4" style="grid-template-columns:repeat(3,1fr) !important;">
      ${posts.map(p=>`
        <div class="tool-card reveal" style="cursor:default;">
          <div class="trend-thumb" style="background:var(--card-border);color:var(--text-dim)"><i class="fa-solid fa-newspaper"></i></div>
          <div class="trend-info"><h4>${escapeHtml(p.title)}</h4><p class="desc">${escapeHtml(p.excerpt)}</p></div>
        </div>`).join("")}
    </div>
  </div>`;
}
function render404(){
  return `<div class="section" style="padding-top:60px;">${emptyState(t("nf_h"), t("nf_p"))}<div style="text-align:center;"><a class="btn btn-primary" href="#/" data-link>${t("back_home")}</a></div></div>`;
}

/* =========================================================
   HEADER: dropdown, search, mobile nav
   ========================================================= */
function buildCategoryDropdown(){
  $("#catDropdownPanel").innerHTML = CATEGORIES.map(c=>`<a href="${c.page}">${svgIcon(c.icon)}${escapeHtml(categoryName(c.slug))}</a>`).join("");
}
function closeAllOverlays(){
  $("#catDropdown").classList.remove("open");
  $("#catDropdownBtn").setAttribute("aria-expanded","false");
  $("#headerSearchPanel").classList.remove("open");
  $("#headerSearchBtn").setAttribute("aria-expanded","false");
  document.body.classList.remove("nav-open");
  $("#hamburgerBtn").setAttribute("aria-expanded","false");
}
function initHeaderInteractions(){
  $("#catDropdownBtn").addEventListener("click", (e)=>{
    e.stopPropagation();
    const open = $("#catDropdown").classList.toggle("open");
    $("#catDropdownBtn").setAttribute("aria-expanded", open?"true":"false");
  });
  $("#headerSearchBtn").addEventListener("click", (e)=>{
    e.stopPropagation();
    const open = $("#headerSearchPanel").classList.toggle("open");
    $("#headerSearchBtn").setAttribute("aria-expanded", open?"true":"false");
    if(open) setTimeout(()=>$("#headerSearchInput").focus(), 30);
  });
  $("#hamburgerBtn").addEventListener("click", (e)=>{
    e.stopPropagation();
    const open = document.body.classList.toggle("nav-open");
    $("#hamburgerBtn").setAttribute("aria-expanded", open?"true":"false");
  });
  document.addEventListener("click", (e)=>{
    if(!e.target.closest("#catDropdown")) { $("#catDropdown").classList.remove("open"); $("#catDropdownBtn").setAttribute("aria-expanded","false"); }
    if(!e.target.closest(".search-overlay")) { $("#headerSearchPanel").classList.remove("open"); $("#headerSearchBtn").setAttribute("aria-expanded","false"); }
    if(!e.target.closest("#mainNav")) { document.body.classList.remove("nav-open"); }
  });
  document.addEventListener("keydown", e=>{ if(e.key === "Escape") closeAllOverlays(); });

  const doQuickSearch = debounce(()=>{
    const q = $("#headerSearchInput").value.trim();
    const box = $("#headerQuickResults");
    if(!q){ box.innerHTML = ""; return; }
    const results = searchTools(q).slice(0,6);
    box.innerHTML = results.length
      ? results.map(t=>`<a class="quick-result" href="#/tool/${t.id}" data-link>${avatar(t)}<span>${escapeHtml(t.name)} <span style="color:var(--text-dimmer)">&middot; ${escapeHtml(categoryName(t.category))}</span></span></a>`).join("")
        + `<a class="quick-see-all" href="#/search?q=${encodeURIComponent(q)}" data-link>${t("see_all_for",{q:escapeHtml(q)})}</a>`
      : `<div style="padding:14px;text-align:center;color:var(--text-dimmer);font-size:12px;">${t("no_matches")}</div>`;
    TXH.logos(box);
  }, 220);
  $("#headerSearchInput").addEventListener("input", doQuickSearch);
  $("#headerSearchInput").addEventListener("keydown", e=>{
    if(e.key === "Enter"){
      const q = $("#headerSearchInput").value.trim();
      navigate("#/search?q="+encodeURIComponent(q));
    }
  });

  $("#newsletterForm").addEventListener("submit", e=>{
    e.preventDefault();
    const email = $("#newsletterEmail").value.trim();
    if(!EMAIL_RE.test(email)){ toast(t("sub_bad"), "fa-triangle-exclamation"); return; }
    $("#newsletterEmail").value = "";
    toast(t("sub_ok"), "fa-envelope-circle-check");
  });
}

/* =========================================================
   GLOBAL LINK HANDLING (data-link intercept)
   ========================================================= */
document.addEventListener("click", (e)=>{
  const link = e.target.closest("[data-link]");
  if(!link) return;
  if(link.tagName === "BUTTON" && link.dataset.href){ return; } // handled elsewhere
  const href = link.getAttribute("href");
  if(href && href.startsWith("#")){
    e.preventDefault();
    navigate(href);
    document.body.classList.remove("nav-open");
  }
});

/* =========================================================
   SCROLL REVEAL
   ========================================================= */
let revealObserver;
function observeReveals(){
  TXH.logos($("#app"));
  if(!("IntersectionObserver" in window)){
    $$(".reveal").forEach(el=>el.classList.add("in-view"));
    return;
  }
  if(!revealObserver){
    revealObserver = new IntersectionObserver((entries)=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){ entry.target.classList.add("in-view"); revealObserver.unobserve(entry.target); }
      });
    }, {threshold:0.08});
  }
  $$(".reveal:not(.in-view)").forEach(el=>revealObserver.observe(el));
}

/* =========================================================
   INIT
   ========================================================= */
function init(){
  buildCategoryDropdown();
  initHeaderInteractions();
  loadPersisted();
  renderAuthArea();
  // the skip link must not be read as a route (it used to open "Page not found")
  $(".skip-link").addEventListener("click", e=>{ e.preventDefault(); $("#main").setAttribute("tabindex","-1"); $("#main").focus(); });
  TXH.onLang(()=>{ buildCategoryDropdown(); renderAuthArea(); $("#headerQuickResults").innerHTML = ""; $("#headerSearchInput").value = ""; router(); });
  window.addEventListener("hashchange", router);
  router();
}
init();
