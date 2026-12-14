/* ToolXHub — shared by every page: language, logos, saved data, header buttons */
(function(){
  "use strict";
  const LANGS = {en:"English", hi:"हिन्दी", zh:"中文", es:"Español"};
  const ORDER = ["en","hi","zh","es"];
  const D = window.TXH_DATA;

  // localStorage can be blocked (private window); fall back to memory so pages still work
  const mem = {};
  const store = {
    get(k, fallback){
      try{ const v = localStorage.getItem(k); if(v !== null) return JSON.parse(v); }catch(e){}
      return k in mem ? mem[k] : fallback;
    },
    set(k, v){ mem[k] = v; try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} },
    del(k){ delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} }
  };

  let lang = store.get("txh_lang", "en");
  if(!LANGS[lang]) lang = "en";

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function t(key, vars){
    const row = D.ui[key];
    let s = row ? row[ORDER.indexOf(lang)] : key;
    if(vars) Object.keys(vars).forEach(k => { s = s.split("{"+k+"}").join(vars[k]); });
    return s;
  }
  const desc = site => Array.isArray(site.d) ? site.d[ORDER.indexOf(lang)] : (site.description || "");

  /* ---- translate every element marked with data-i18n / data-desc ---- */
  function apply(root){
    root = root || document;
    document.documentElement.lang = lang;
    root.querySelectorAll("[data-i18n]").forEach(el => {
      const vars = {};
      if(el.dataset.n) vars.n = el.dataset.n;
      if(el.dataset.cat){ vars.name = t("cat_"+el.dataset.cat); vars.intro = t("intro_"+el.dataset.cat); }
      el.textContent = t(el.dataset.i18n, vars);
    });
    root.querySelectorAll("[data-desc]").forEach(el => {
      const s = D.sites.find(x => x.id === el.dataset.desc);
      if(s) el.textContent = desc(s);
    });
    root.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll("select.lang-select").forEach(sel => {
      sel.value = lang;
      sel.setAttribute("aria-label", t("language"));
    });
  }

  /* ---- real website logo, with two sources and a letter fallback ---- */
  function hostOf(url){ try{ return new URL(url).hostname.replace(/^www\./,""); }catch(e){ return ""; } }
  function logos(root){
    (root || document).querySelectorAll("[data-logo]").forEach(box => {
      if(box.dataset.done) return;
      box.dataset.done = "1";
      const domain = box.dataset.logo;
      if(!domain) return;
      const sources = [
        "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(domain),
        "https://icons.duckduckgo.com/ip3/" + encodeURIComponent(domain) + ".ico"
      ];
      const img = new Image();
      let i = 0;
      img.alt = "";
      img.className = "real-logo";
      img.onload = () => {
        // a 16px answer is usually the "unknown site" globe, so try the next source once
        if(img.naturalWidth <= 16 && i < sources.length - 1){ img.src = sources[++i]; return; }
        box.appendChild(img);
        box.classList.add("has-logo");
      };
      img.onerror = () => { if(i < sources.length - 1) img.src = sources[++i]; };
      img.src = sources[0];
    });
  }

  const session = () => store.get("txh_session", null);
  const logout = () => store.del("txh_session");

  /* ---- header buttons on the category pages ---- */
  function headerTools(){
    const box = document.getElementById("headerTools");
    if(!box) return;
    const user = session();
    box.innerHTML = user
      ? `<a class="hbtn" href="index.html#/my-sites">${esc(t("my_sites"))}</a>
         <button class="hbtn" type="button" id="hLogout">${esc(t("logout"))}</button>`
      : `<a class="hbtn" href="index.html#/login">${esc(t("login"))}</a>
         <a class="hbtn solid" href="index.html#/signup">${esc(t("signup"))}</a>`;
    const out = document.getElementById("hLogout");
    if(out) out.addEventListener("click", () => { logout(); headerTools(); });
  }

  /* ---- tools added through the Submit form show up on their category page ---- */
  function submissions(){
    const main = document.querySelector("main.directory");
    if(!main) return;
    const old = document.getElementById("user-submitted");
    if(old) old.remove();
    const mine = store.get("txh_submissions", []).filter(s => s.category === main.dataset.category);
    if(!mine.length) return;
    main.insertAdjacentHTML("beforeend", `
      <div class="category-block" id="user-submitted">
        <div class="category-head"><h2>${esc(t("user_submitted"))}</h2><span class="tally">${mine.length} ${esc(t("websites"))}</span></div>
        <div class="site-grid">${mine.map(s => `
          <article class="site-card">
            <div class="site-top">
              <div class="site-logo" style="background:#444" ${s.logoData ? "" : `data-logo="${esc(hostOf(s.url))}"`}>${s.logoData ? `<img class="real-logo" src="${esc(s.logoData)}" alt="">` : esc(s.name.charAt(0).toUpperCase())}</div>
              <div class="site-name">${esc(s.name)}</div>
            </div>
            <p class="site-desc">${esc(s.description)}</p>
            <div class="site-tag">${esc(t("pending"))}</div>
            <div class="site-actions"><a class="visit-btn" href="${esc(/^https?:\/\//i.test(s.url) ? s.url : "#")}" target="_blank" rel="noopener noreferrer">${esc(t("visit"))}</a></div>
          </article>`).join("")}
        </div>
      </div>`);
    logos(document.getElementById("user-submitted"));
  }

  const listeners = [];
  function setLang(code){
    if(!LANGS[code]) return;
    lang = code;
    store.set("txh_lang", code);
    apply(); headerTools(); submissions();
    listeners.forEach(fn => fn());
  }

  window.TXH = {t, desc, esc, apply, logos, hostOf, store, session, logout, setLang,
    onLang: fn => listeners.push(fn), get lang(){ return lang; }};

  document.querySelectorAll("select.lang-select").forEach(sel => {
    sel.innerHTML = ORDER.map(c => `<option value="${c}">${LANGS[c]}</option>`).join("");
    sel.addEventListener("change", () => setLang(sel.value));
  });
  apply(); logos(); headerTools(); submissions();
  // another tab changed login / language
  window.addEventListener("pageshow", e => { if(e.persisted) location.reload(); });
})();
