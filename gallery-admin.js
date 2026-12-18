import { esc, setHtml, setText, $ } from "./ui.js";
import { actionButtons } from "./actions.js";

const DAY = 86400000;
const CAPACITY = 10 * 1024 * 1024 * 1024; // 10 GB
export const GALLERY_CATEGORIES = ["Landscaping", "Garden Design", "Lawns", "Flowers", "Events & Decor", "Maintenance", "Other"];
const state = { days: 30, from: null, to: null, text: "", all: [] };

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ts = (v) => { const t = new Date(v).getTime(); return Number.isNaN(t) ? null : t; };
const status = (g) => g.status || "Published";

function bytes(n) {
  n = Number(n) || 0;
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
  if (n >= 1048576) return (n / 1048576).toFixed(1) + " MB";
  if (n >= 1024) return Math.round(n / 1024) + " KB";
  return n + " B";
}
function range() {
  const end = state.to ? new Date(state.to + "T23:59:59").getTime() : Date.now();
  const start = state.from ? new Date(state.from + "T00:00:00").getTime() : state.days ? end - state.days * DAY : 0;
  return { start, end };
}
function visible() {
  const r = range();
  const q = state.text.trim().toLowerCase();
  return state.all.filter((g) => {
    const t = ts(g.created_at);
    if (t != null && (t < r.start || t > r.end)) return false;
    return !q || [g.caption, g.category].join(" ").toLowerCase().includes(q);
  }).sort((a, b) => ts(b.created_at) - ts(a.created_at));
}
const day = (v) => new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function render() {
  const list = visible();
  const pub = list.filter((g) => status(g) === "Published").length;
  const pend = list.filter((g) => status(g) === "Pending").length;
  const used = list.reduce((s, g) => s + (Number(g.size_bytes) || 0), 0);
  const cats = [...new Set(list.map((g) => g.category).filter(Boolean))];
  const pct = Math.max(used ? 1 : 0, Math.round((used / CAPACITY) * 100));
  const latest = list.map((g) => ts(g.created_at)).filter(Boolean).sort((a, b) => b - a)[0];
  const lastTxt = !latest ? "—" : new Date(latest).toDateString() === new Date().toDateString()
    ? "Today, " + new Date(latest).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : day(latest);

  setText("galTitle", `Gallery Assets (${list.length} total)`);
  setHtml("galStats", `<span><i class="d g1"></i>Total Images: <b>${list.length}</b></span>
    <span><i class="d g2"></i>Published: <b>${pub}</b></span>
    <span><i class="d g3"></i>Pending: <b>${pend}</b></span>
    <span><i class="d g4"></i>Storage: <b>${bytes(used)}</b></span>`);

  setHtml("galManageGrid", list.map((g) => `<div class="gal-card">
    <div class="gal-thumb"><img src="${esc(g.image_url)}" alt="${esc(g.caption || "Gallery image")}" loading="lazy"></div>
    <div class="gal-body">
      <div class="gal-row"><b>${esc(g.caption || "Untitled")}</b><span class="gal-badge">${status(g) === "Published" ? "Public View" : esc(status(g))}</span></div>
      <small>Uploaded ${day(g.created_at)}${g.size_bytes ? " • " + bytes(g.size_bytes) : ""}${g.category ? " • " + esc(g.category) : ""}</small>
      ${actionButtons("gallery", g.id)}
    </div></div>`).join("") || `<p class="gal-empty">No images in this period.</p>`);

  setHtml("galTele", `
    <h3>Media &amp; Storage Telemetry</h3><p class="gal-tele-sub">Real-time cross-app activity</p>
    <div class="gal-tele-rows">
      <div><span>Total Images</span><b>${list.length}</b></div>
      <div><span>Storage Used</span><b>${bytes(used)} / 10 GB (${pct}%)</b></div>
      <div><span>Last Updated</span><b>${lastTxt}</b></div>
      <div><span>Active Categories</span><b>${cats.length}${cats.length ? " (" + esc(cats.slice(0, 2).join(", ")) + (cats.length > 2 ? "…" : "") + ")" : ""}</b></div>
    </div>
    <div class="gal-insight"><b>Insight:</b> ${pub} media asset${pub === 1 ? "" : "s"} published. Images are optimized and viewable on the client-facing booking portal.</div>
    <button type="button" class="gal-link" id="galCats">Manage Categories &#128196;</button>`);
}

function panel(title, html) {
  document.getElementById("galPanel")?.remove();
  const w = document.createElement("div");
  w.id = "galPanel"; w.className = "modal"; w.style.display = "flex";
  w.innerHTML = `<div class="modal-content quote-modal"><span class="close-modal" data-close="1">&times;</span><h2>${title}</h2>${html}</div>`;
  w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-close]")) w.remove(); });
  document.body.appendChild(w);
}

function exportCsv() {
  const rows = [["Date", "Caption", "Category", "Status", "Size (bytes)", "URL"]].concat(visible().map((g) =>
    [g.created_at, g.caption, g.category, status(g), g.size_bytes ?? "", g.image_url]));
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = `gallery-${ymd(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function syncDates() {
  const r = range();
  if ($("galFrom")) $("galFrom").value = r.start ? ymd(new Date(r.start)) : "";
  if ($("galTo")) $("galTo").value = ymd(new Date(r.end));
}

export function renderGalleryAdmin(gallery) { state.all = gallery; render(); }

export function initGalleryAdmin() {
  const d = new Date();
  setText("galDateLine", d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase().replace(",", "") + " • GALLERY & MEDIA HUB");
  const sel = $("galleryCategory");
  if (sel) sel.innerHTML = `<option value="">Select options</option>` + GALLERY_CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join("");
  syncDates();
  $("galRange")?.addEventListener("change", (e) => {
    state.from = state.to = null;
    state.days = e.target.value === "custom" ? 30 : Number(e.target.value);
    syncDates(); render();
  });
  const custom = () => { state.from = $("galFrom").value || null; state.to = $("galTo").value || null; $("galRange").value = "custom"; render(); };
  $("galFrom")?.addEventListener("change", custom);
  $("galTo")?.addEventListener("change", custom);
  $("galSearch")?.addEventListener("input", (e) => { state.text = e.target.value; render(); });
  $("galUploadBtn")?.addEventListener("click", () => { $("galleryForm")?.scrollIntoView({ behavior: "smooth", block: "center" }); $("galleryImageFile")?.click(); });
  $("galExport")?.addEventListener("click", exportCsv);
  $("galRefresh")?.addEventListener("click", () => document.dispatchEvent(new Event("sfg:changed")));
  $("galAudit")?.addEventListener("click", () => {
    const rows = state.all.slice().sort((a, b) => ts(b.created_at) - ts(a.created_at)).map((g) =>
      `<tr><td>${new Date(g.created_at).toLocaleString("en-GB")}</td><td>Uploaded</td><td>${esc(g.caption || "Untitled")}</td></tr>`).join("");
    panel("Gallery Audit Log", `<div class="ad-scroll"><table class="ad-table"><thead><tr><th>When</th><th>Action</th><th>Image</th></tr></thead><tbody>${rows || "<tr><td colspan='3'>No activity yet.</td></tr>"}</tbody></table></div>`);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#galCats")) return;
    const counts = {};
    state.all.forEach((g) => { if (g.category) counts[g.category] = (counts[g.category] || 0) + 1; });
    panel("Categories", `<ul class="gal-cat-list">${GALLERY_CATEGORIES.map((c) => `<li><span>${esc(c)}</span><b>${counts[c] || 0}</b></li>`).join("")}</ul>`);
  });
}
