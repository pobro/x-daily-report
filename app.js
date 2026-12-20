const REPORT_DATA = window.REPORT_DATA;

const state = {
  filterType: null,
  filterValue: null,
  query: "",
  showOrig: false,
  tlMode: "time",
  lbImages: [],
  lbIndex: 0,
  lbZoom: false,
  view: "feed",
  bookmarks: loadBookmarks(),
};

const authorMap = Object.fromEntries((REPORT_DATA.authors || []).map(a => [a.handle, a]));

function loadBookmarks() {
  try { return JSON.parse(localStorage.getItem("xreport_bookmarks_v1") || "[]"); }
  catch (e) { return []; }
}
function saveBookmarks() {
  localStorage.setItem("xreport_bookmarks_v1", JSON.stringify(state.bookmarks));
  const n = document.getElementById("bmCount");
  if (n) n.textContent = state.bookmarks.length;
}
function isBookmarked(id) {
  return state.bookmarks.some(b => b.id === id);
}
function toggleBookmark(post) {
  if (isBookmarked(post.id)) {
    state.bookmarks = state.bookmarks.filter(b => b.id !== post.id);
  } else {
    state.bookmarks.unshift({
      id: post.id,
      handle: post.handle,
      zh: post.summary || post.zh,
      fullZh: post.zh,
      url: post.url,
      gmt: post.gmt,
      longForm: !!post.longForm,
      savedAt: new Date().toISOString(),
    });
  }
  saveBookmarks();
  if (state.view === "bookmarks") renderBookmarksView();
  else {
    document.querySelectorAll(".bm-btn").forEach(btn => {
      const id = btn.dataset.id;
      btn.classList.toggle("active", isBookmarked(id));
      btn.textContent = isBookmarked(id) ? "★ 已收藏" : "☆ 書籤";
    });
  }
}

function formatGmt8(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
    hour12: false
  }).format(d) + " GMT+8";
}
function formatGmt8Short(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
    hour12: false
  }).format(d);
}
function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360} 45% 42%)`;
}
function initials(handle) {
  return ((handle || "").replace("@", "").slice(0, 2) || "?").toUpperCase();
}
function avatarFallbackSvg(handle) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="${hashColor(handle)}"/><text x="50%" y="54%" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="28" font-weight="700">${initials(handle)}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
function avatarHtml(handle) {
  const a = authorMap[handle] || {};
  const src = a.avatar || "";
  const fallback = avatarFallbackSvg(handle);
  if (!src) return `<img class="avatar" src="${fallback}" alt="" width="40" height="40" />`;
  return `<img class="avatar" src="${src}" alt="" width="40" height="40" onerror="this.onerror=null;this.src='${fallback}'" />`;
}

function renderMeta() {
  const m = REPORT_DATA.meta;
  document.getElementById("pageTitle").textContent = m.title;
  document.getElementById("reportMeta").textContent = m.dateLabel + " · 時間已換算 GMT+8";
  document.getElementById("summaryText").textContent = m.summary;
  document.getElementById("riskBanner").innerHTML = "<strong>風控／異常警示：</strong>" + (m.risk || "");
  document.getElementById("statAccounts").textContent = REPORT_DATA.authors.length;
  document.getElementById("statPosts").textContent = REPORT_DATA.posts.length;
  document.getElementById("pageFooter").innerHTML =
    `Build ${m.build} · 產生時間 ${m.generatedAt}<br>資料來源：X 公開貼文 · 僅供參考，不構成投資建議 · <a href="https://github.com/pobro/x-daily-report" style="color:var(--accent)">GitHub</a>`;
  document.getElementById("tickerPills").innerHTML = (m.topTickers || []).map(t =>
    `<button class="pill" data-filter-type="ticker" data-value="${t.ticker}">${t.ticker} ${t.count}</button>`
  ).join("");
  document.getElementById("authorPills").innerHTML = REPORT_DATA.authors.map(a =>
    `<button class="pill" data-filter-type="author" data-value="${a.handle}">${a.handle} · ${a.postCount}</button>`
  ).join("");
  const n = document.getElementById("bmCount");
  if (n) n.textContent = state.bookmarks.length;
}

function mediaHtml(post) {
  const imgs = post.images || [];
  if (!imgs.length) return "";
  const cells = imgs.map((img, i) => {
    const mosaic = img.mosaic ? " data-mosaic=1" : "";
    return `<img src="${img.src}" alt="${img.alt || ""}" loading="lazy" data-post-id="${post.id}" data-img-i="${i}"${mosaic} />`;
  }).join("");
  let note = "";
  if (imgs.some(x => x.mosaic)) note = `<div class="mosaic-tag">單張拼圖（無法單點拆檔）</div>`;
  return `<div class="media">${cells}</div>${note}`;
}

function cardHtml(p) {
  const a = authorMap[p.handle] || { displayName: p.handle, postCount: 1 };
  const tickersAttr = (p.tickers || []).join(" ");
  const longBadge = p.longForm ? '<span class="badge-long">📖 長文</span>' : '';
  const zhHtml = (p.zh || '').replace(/\n/g, '<br>');
  const summary = p.summary || (p.zh || '').slice(0, 140) + ((p.zh || '').length > 140 ? '…' : '');
  const bmActive = isBookmarked(p.id);
  const bmLabel = bmActive ? "★ 已收藏" : "☆ 書籤";
  let bodyInner;
  if (p.longForm) {
    bodyInner = `
    <div class="long-tip">📖 長文預設收合，點「展開全文」可深入閱讀；再點一次可收合。</div>
    <p class="long-summary">${summary}</p>
    <div class="long-full hidden">${zhHtml}</div>
    <button type="button" class="btn long-toggle" data-id="${p.id}">展開全文 ▾</button>`;
  } else {
    bodyInner = `<p>${zhHtml}</p>`;
  }
  return `
<article class="card" id="card-${p.id}" data-id="${p.id}" data-author="${p.handle}" data-tickers="${tickersAttr}" data-gmt="${p.gmt}">
  <div class="card-head">
    <div class="card-head-left">
      ${avatarHtml(p.handle)}
      <div class="name-block">
        <strong>${p.handle}<span class="badge-count">${a.postCount}</span>${longBadge}</strong>
        <span class="muted">${a.displayName || ""}</span>
      </div>
    </div>
    <div class="card-head-right">
      <button type="button" class="bm-btn ${bmActive ? "active" : ""}" data-id="${p.id}" title="加入書籤作長期蒐集">${bmLabel}</button>
      <span class="time-badge">${formatGmt8(p.gmt)}</span>
    </div>
  </div>
  <div class="card-body">
    ${bodyInner}
    ${mediaHtml(p)}
    <div class="meta-row"><span>${p.eng || ""}</span></div>
    <div class="orig-text">${(p.orig || '').replace(/\n/g, '<br>')}</div>
    <a class="post-link" href="${p.url}" target="_blank" rel="noopener">查看原始貼文 →</a>
  </div>
</article>`;
}

function bindCardEvents(root) {
  root.querySelectorAll(".media img").forEach(img => {
    img.addEventListener("click", () => openLightbox(img.dataset.postId, Number(img.dataset.imgI)));
  });
  root.querySelectorAll(".long-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".card");
      const full = card.querySelector(".long-full");
      const sum = card.querySelector(".long-summary");
      const open = full.classList.contains("hidden");
      full.classList.toggle("hidden", !open);
      if (sum) sum.classList.toggle("hidden", open);
      btn.textContent = open ? "收合全文 ▴" : "展開全文 ▾";
    });
  });
  root.querySelectorAll(".bm-btn").forEach(btn => {
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const post = REPORT_DATA.posts.find(p => p.id === btn.dataset.id);
      if (post) toggleBookmark(post);
    });
  });
}

function renderCards() {
  const root = document.getElementById("cardsContainer");
  root.innerHTML = REPORT_DATA.posts.map(cardHtml).join("");
  bindCardEvents(root);
}

function renderBookmarksView() {
  const root = document.getElementById("cardsContainer");
  const list = state.bookmarks;
  if (!list.length) {
    root.innerHTML = '<div class="empty-state show" style="display:block">尚未收藏。在卡片按「☆ 書籤」即可加入（存在本機瀏覽器，可跨日累積）。</div>';
    document.getElementById("statVisible").textContent = "0";
    return;
  }
  root.innerHTML = list.map(b => `
<article class="card">
  <div class="card-head">
    <div class="name-block"><strong>${b.handle}${b.longForm ? '<span class="badge-long">📖 長文</span>' : ""}</strong></div>
    <button type="button" class="bm-btn active" data-id="${b.id}">★ 已收藏</button>
  </div>
  <div class="card-body">
    <p>${(b.fullZh || b.zh || "").replace(/\n/g, "<br>")}</p>
    <a class="post-link" href="${b.url}" target="_blank" rel="noopener">查看原始貼文 →</a>
  </div>
</article>`).join("");
  document.getElementById("statVisible").textContent = String(list.length);
  root.querySelectorAll(".bm-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.bookmarks = state.bookmarks.filter(b => b.id !== btn.dataset.id);
      saveBookmarks();
      renderBookmarksView();
    });
  });
}

function renderTimeline() {
  const track = document.getElementById("tlTrack");
  const posts = REPORT_DATA.posts.slice().sort((a, b) => b.gmt.localeCompare(a.gmt));
  if (state.tlMode === "time") {
    track.innerHTML = posts.map(p => `
      <div class="tl-node" data-id="${p.id}" role="button" tabindex="0">
        <span>${formatGmt8Short(p.gmt)}</span>
        <span class="tl-author">${p.handle}${p.longForm ? " 📖" : ""}</span>
      </div>`).join("");
  } else {
    const groups = {};
    posts.forEach(p => { (groups[p.handle] = groups[p.handle] || []).push(p); });
    const ordered = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length || a.localeCompare(b));
    track.innerHTML = ordered.map(h => {
      const items = groups[h].map(p => `
        <div class="tl-node" data-id="${p.id}" role="button" tabindex="0">
          <span>${formatGmt8Short(p.gmt)}${p.longForm ? " 📖" : ""}</span>
        </div>`).join("");
      return `<div class="tl-group-label">${h} · ${groups[h].length}</div>${items}`;
    }).join("");
  }
  track.querySelectorAll(".tl-node").forEach(node => {
    node.addEventListener("click", () => {
      const el = document.getElementById("card-" + node.dataset.id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        document.querySelectorAll(".card.highlight").forEach(c => c.classList.remove("highlight"));
        el.classList.add("highlight");
        setTimeout(() => el.classList.remove("highlight"), 1600);
      }
    });
  });
}

function applyFilters() {
  if (state.view === "bookmarks") return;
  const cards = [...document.querySelectorAll(".card")];
  let visibleCount = 0;
  const q = state.query.trim().toLowerCase();
  cards.forEach(card => {
    const author = (card.dataset.author || "").toLowerCase();
    const tickers = (card.dataset.tickers || "").toLowerCase();
    const text = card.textContent.toLowerCase();
    const matchPill = !state.filterValue || (
      state.filterType === "ticker"
        ? tickers.includes(state.filterValue.toLowerCase())
        : author === state.filterValue.toLowerCase()
    );
    const matchQuery = !q || text.includes(q);
    const show = matchPill && matchQuery;
    card.classList.toggle("hidden", !show);
    card.classList.toggle("show-orig", state.showOrig);
    if (show) visibleCount++;
  });
  document.querySelectorAll(".pill").forEach(p => {
    p.classList.toggle("active", p.dataset.filterType === state.filterType && p.dataset.value === state.filterValue);
  });
  const filterBar = document.getElementById("filterBar");
  const hasFilter = Boolean(state.filterValue || q);
  filterBar.classList.toggle("show", hasFilter);
  if (hasFilter) {
    const parts = [];
    if (state.filterValue) parts.push(state.filterValue);
    if (q) parts.push("關鍵字「" + state.query.trim() + "」");
    document.getElementById("filterSummary").textContent =
      "目前篩選中：" + parts.join(" + ") + "（符合 " + visibleCount + " 則）";
  }
  document.getElementById("statVisible").textContent = visibleCount;
  document.getElementById("emptyState").classList.toggle("show", visibleCount === 0);
}

function bindUI() {
  document.getElementById("tickerPills").addEventListener("click", e => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    const same = state.filterType === pill.dataset.filterType && state.filterValue === pill.dataset.value;
    state.filterType = same ? null : pill.dataset.filterType;
    state.filterValue = same ? null : pill.dataset.value;
    applyFilters();
  });
  document.getElementById("authorPills").addEventListener("click", e => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    const same = state.filterType === pill.dataset.filterType && state.filterValue === pill.dataset.value;
    state.filterType = same ? null : pill.dataset.filterType;
    state.filterValue = same ? null : pill.dataset.value;
    applyFilters();
  });
  document.getElementById("clearFilterBtn").addEventListener("click", () => {
    state.filterType = null; state.filterValue = null; state.query = "";
    document.getElementById("searchInput").value = "";
    applyFilters();
  });
  document.getElementById("searchInput").addEventListener("input", e => {
    state.query = e.target.value; applyFilters();
  });
  document.getElementById("expandAllBtn").addEventListener("click", () => {
    document.querySelectorAll(".long-full").forEach(el => el.classList.remove("hidden"));
    document.querySelectorAll(".long-summary").forEach(el => el.classList.add("hidden"));
    document.querySelectorAll(".long-toggle").forEach(btn => { btn.textContent = "收合全文 ▴"; });
  });
  document.getElementById("collapseAllBtn").addEventListener("click", () => {
    document.querySelectorAll(".long-full").forEach(el => el.classList.add("hidden"));
    document.querySelectorAll(".long-summary").forEach(el => el.classList.remove("hidden"));
    document.querySelectorAll(".long-toggle").forEach(btn => { btn.textContent = "展開全文 ▾"; });
  });
  document.getElementById("toggleOrigBtn").addEventListener("click", e => {
    state.showOrig = !state.showOrig;
    e.currentTarget.classList.toggle("active", state.showOrig);
    applyFilters();
  });
  document.getElementById("themeBtn").addEventListener("click", e => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    e.currentTarget.textContent = next === "dark" ? "淺色" : "深色";
  });
  document.getElementById("modeTime").addEventListener("click", () => {
    state.tlMode = "time";
    document.getElementById("modeTime").classList.add("active");
    document.getElementById("modeAuthor").classList.remove("active");
    renderTimeline(); setupObserver();
  });
  document.getElementById("modeAuthor").addEventListener("click", () => {
    state.tlMode = "author";
    document.getElementById("modeAuthor").classList.add("active");
    document.getElementById("modeTime").classList.remove("active");
    renderTimeline(); setupObserver();
  });
  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  document.getElementById("lbPrev").addEventListener("click", () => shiftLightbox(-1));
  document.getElementById("lbNext").addEventListener("click", () => shiftLightbox(1));
  document.getElementById("lightbox").addEventListener("click", e => {
    if (e.target.id === "lightbox") closeLightbox();
  });
  document.getElementById("lbImg").addEventListener("click", e => {
    e.stopPropagation();
    state.lbZoom = !state.lbZoom;
    e.currentTarget.classList.toggle("zoomed", state.lbZoom);
  });
  document.addEventListener("keydown", e => {
    if (!document.getElementById("lightbox").classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") shiftLightbox(-1);
    if (e.key === "ArrowRight") shiftLightbox(1);
  });
  // view tabs
  document.getElementById("viewFeedBtn").addEventListener("click", () => {
    state.view = "feed";
    document.getElementById("viewFeedBtn").classList.add("active");
    document.getElementById("viewBmBtn").classList.remove("active");
    renderCards();
    applyFilters();
  });
  document.getElementById("viewBmBtn").addEventListener("click", () => {
    state.view = "bookmarks";
    document.getElementById("viewBmBtn").classList.add("active");
    document.getElementById("viewFeedBtn").classList.remove("active");
    renderBookmarksView();
  });
  document.getElementById("scrollTopBtn").addEventListener("click", () => window.scrollTo({top:0,behavior:"smooth"}));
  document.getElementById("scrollBottomBtn").addEventListener("click", () => window.scrollTo({top:document.documentElement.scrollHeight,behavior:"smooth"}));
}

function openLightbox(postId, index) {
  const post = REPORT_DATA.posts.find(p => p.id === postId);
  if (!post || !(post.images || []).length) return;
  state.lbImages = post.images;
  state.lbIndex = index || 0;
  state.lbZoom = false;
  showLightboxImage();
  document.getElementById("lightbox").classList.add("open");
}
function showLightboxImage() {
  const img = state.lbImages[state.lbIndex];
  if (!img) return;
  const el = document.getElementById("lbImg");
  el.src = img.src; el.alt = img.alt || "";
  el.classList.toggle("zoomed", state.lbZoom);
  let cap = (state.lbIndex + 1) + " / " + state.lbImages.length;
  if (img.mosaic) cap += " · 單張拼圖";
  document.getElementById("lbCaption").textContent = cap;
  const multi = state.lbImages.length > 1;
  document.getElementById("lbPrev").style.display = multi ? "block" : "none";
  document.getElementById("lbNext").style.display = multi ? "block" : "none";
}
function shiftLightbox(delta) {
  if (!state.lbImages.length) return;
  state.lbIndex = (state.lbIndex + delta + state.lbImages.length) % state.lbImages.length;
  state.lbZoom = false;
  showLightboxImage();
}
function closeLightbox() {
  document.getElementById("lightbox").classList.remove("open");
  document.getElementById("lbImg").src = "";
}

let observer = null;
function setupObserver() {
  if (observer) observer.disconnect();
  const nodes = [...document.querySelectorAll(".tl-node")];
  const cards = [...document.querySelectorAll(".card")];
  if (!nodes.length || !("IntersectionObserver" in window)) return;
  observer = new IntersectionObserver((entries) => {
    let best = null;
    entries.forEach(en => {
      if (en.isIntersecting && (!best || en.intersectionRatio > best.intersectionRatio)) best = en;
    });
    if (!best) return;
    const id = best.target.dataset.id;
    nodes.forEach(n => n.classList.toggle("active", n.dataset.id === id));
  }, { root: null, threshold: [0.35, 0.55, 0.75], rootMargin: "-15% 0px -40% 0px" });
  cards.forEach(c => observer.observe(c));
}

renderMeta();
renderCards();
renderTimeline();
bindUI();
applyFilters();
setupObserver();
