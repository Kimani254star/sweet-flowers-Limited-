import { esc, setHtml, setText, $ } from "./ui.js";

const DAY = 86400000;
const BAR_ICON = { Booking: "📅", Inquiry: "💬", Customer: "👤", Invoice: "🧾", Gallery: "🖼️", Staff: "🛡️" };
const state = { days: 30, from: null, to: null, filter: "All", text: "", limit: 10, data: null };

const fmt = (n) => Number(n || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ts = (v) => { const t = new Date(v).getTime(); return Number.isNaN(t) ? null : t; };
const isInquiry = (b) => /\(Quote Request\)$/.test(String(b.service || ""));

function range() {
  const end = state.to ? new Date(state.to + "T23:59:59").getTime() : Date.now();
  const start = state.from ? new Date(state.from + "T00:00:00").getTime()
    : state.days ? end - state.days * DAY : 0;
  return { start, end, span: Math.max(end - start, DAY) };
}
const inRange = (t, r) => t != null && t >= r.start && t <= r.end;
const prevRange = (r) => ({ start: r.start - r.span, end: r.start });

function spark(values, color) {
  const w = 64, h = 22, max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1) * w).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`).join(" ");
  return `<svg class="ad-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function buckets(items, getT, r, n = 10) {
  const out = new Array(n).fill(0);
  if (!r.start) return out;
  items.forEach((it) => {
    const t = getT(it);
    if (inRange(t, r)) out[Math.min(n - 1, Math.floor(((t - r.start) / r.span) * n))]++;
  });
  return out;
}

function delta(items, getT, r) {
  const cur = items.filter((i) => inRange(getT(i), r)).length;
  const prev = items.filter((i) => inRange(getT(i), prevRange(r))).length;
  if (!r.start) return { cur, text: "all time" };
  const pct = prev ? Math.round(((cur - prev) / prev) * 100) : cur ? 100 : 0;
  return { cur, text: `${pct > 0 ? "+" : ""}${pct}% vs previous period` };
}

function buildEvents(d) {
  const ev = [];
  d.bookings.forEach((b) => ev.push({ type: "Booking", t: ts(b.created_at), title: b.customer, detail: b.service, status: b.status || "Pending", amount: null }));
  d.inquiries.forEach((b) => ev.push({ type: "Inquiry", t: ts(b.created_at), title: b.customer, detail: String(b.service || "").replace(/ \(Quote Request\)$/, ""), status: b.reply ? "Replied" : "Open", amount: null }));
  d.customers.forEach((u) => ev.push({ type: "Customer", t: ts(u.created_at), title: u.name, detail: u.email, status: "Active", amount: null }));
  d.staff.forEach((u) => ev.push({ type: "Staff", t: ts(u.created_at), title: u.name, detail: u.role, status: "Active", amount: null }));
  d.invoices.forEach((i) => ev.push({ type: "Invoice", t: ts(i.created_at), title: i.customer, detail: i.invoice_number, status: i.status || "Unpaid", amount: Number(i.total || 0) }));
  d.gallery.forEach((g) => ev.push({ type: "Gallery", t: ts(g.created_at), title: g.caption || "Gallery image", detail: "Uploaded", status: "Public", amount: null }));
  return ev.sort((a, b) => (b.t || 0) - (a.t || 0));
}

function renderCards(d, r) {
  const paid = d.invoices.filter((i) => i.status === "Paid").reduce((s, i) => s + Number(i.total || 0), 0);
  const total = d.invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const out = total - paid;
  const confirmed = d.bookings.filter((b) => ["Confirmed", "Completed"].includes(b.status)).length;
  const pending = d.bookings.filter((b) => b.status === "Pending").length;
  const openInq = d.inquiries.filter((b) => !b.reply).length;
  const created = (list) => [list, (x) => ts(x.created_at)];
  const c = delta(...created(d.customers), r), bk = delta(...created(d.bookings), r);
  const inv = delta(...created(d.invoices), r);
  const sp = (list, col) => spark(buckets(list, (x) => ts(x.created_at), r), col);
  const pctDone = d.bookings.length ? Math.round((confirmed / d.bookings.length) * 100) : 0;
  const unpaid = d.invoices.filter((i) => i.status !== "Paid").length;

  const cards = [
    { cls: "lime", icon: "👥", label: "Registered Customers", id: "customerCount", val: d.customers.length, spark: sp(d.customers, "#1e3a8a"), sub: `${c.cur} new • ${c.text}`, pill: `${d.customers.length} active` },
    { icon: "📅", label: "Total Received Bookings", id: "bookingCount", val: d.bookings.length, spark: sp(d.bookings, "#3b5bdb"), sub: `${confirmed} confirmed • ${pending} pending`, pill: `${pctDone}% completion rate` },
    { icon: "💬", label: "Inquiries", id: "inquiryCount", val: d.inquiries.length, spark: sp(d.inquiries, "#3b5bdb"), sub: `${openInq} open inquiries${openInq ? "" : " • All resolved"}`, pill: openInq ? `${openInq} awaiting reply` : "No backlog" },
    { icon: "🛡️", label: "Staff Accounts", id: "salesCount", val: d.staff.length, spark: "", sub: `${d.staff.length} active administrators & staff`, pill: "100% status" },
    { icon: "🖼️", label: "Gallery Images", id: "galleryCount", val: d.gallery.length, spark: "", sub: `${d.gallery.length} uploaded • Public viewable`, thumb: d.gallery[0] && d.gallery[0].image_url },
    { cls: "serif", icon: "🧾", label: "Total Invoiced (KES)", id: "homeInvoiced", val: fmt(total), spark: sp(d.invoices, "#1e3a8a"), sub: `${inv.cur} invoices • ${inv.text}`, pill: "KES currency" },
    { cls: "amber", icon: "⚠️", label: "Outstanding (KES)", id: "homeOutstanding", val: fmt(out), spark: "", sub: "Pending collection / outstanding invoices", pill: `⚠ Due KES ${fmt(out)}` }
  ];
  setHtml("adCards", cards.map((k) => `
    <div class="ad-card ${k.cls || ""}">
      <div class="ad-card-top"><span class="ad-ico">${k.icon}</span><span class="ad-card-label">${k.label}</span>${k.spark || ""}</div>
      <div class="ad-val" id="${k.id}">${k.val}</div>
      <div class="ad-sub">${k.sub}</div>
      ${k.thumb ? `<img class="ad-thumb" src="${esc(k.thumb)}" alt="">` : k.pill ? `<span class="ad-pill">${esc(k.pill)}</span>` : ""}
    </div>`).join(""));
  return { total, paid, out, confirmed, unpaid };
}

function renderDist(d, r, f) {
  const row = (label, a, b, text, bar, extra = "") => {
    const pct = b ? Math.round((a / b) * 100) : 0;
    return `<div class="ad-row"><div class="ad-row-head"><span>${label}</span><span class="ad-row-num"><b>${text}</b><i>${pct}%</i></span></div>
      <div class="ad-bar ${bar || ""}">${extra || `<span style="width:${pct}%"></span>`}</div></div>`;
  };
  const roles = {};
  d.staff.forEach((u) => { roles[u.role] = (roles[u.role] || 0) + 1; });
  const seg = Object.entries(roles).map(([k, n]) => `<span title="${esc(k)}: ${n}" style="flex:${n}"></span>`).join("");
  const galleryNew = d.gallery.filter((g) => inRange(ts(g.created_at), r)).length;
  const replied = d.inquiries.filter((b) => b.reply).length;
  const paidN = d.invoices.filter((i) => i.status === "Paid").length;

  setHtml("adDist",
    row("Customer Bookings (confirmed or completed)", f.confirmed, d.bookings.length, `${f.confirmed} of ${d.bookings.length}`, "lime") +
    row("Invoices Paid", paidN, d.invoices.length, `${paidN} of ${d.invoices.length}`, "green") +
    row("Gallery Uploads (in selected range)", galleryNew, d.gallery.length, `${galleryNew} of ${d.gallery.length}`, "green") +
    row("Staff Active Coverage", d.staff.length, d.staff.length, `${d.staff.length} staff`, "segs", `<div class="ad-segs">${seg}</div>`) +
    row("Inquiry Response Rate", replied, d.inquiries.length, `${replied} of ${d.inquiries.length}`, "green"));
}

function renderTele(d, f) {
  const pctOut = f.total ? Math.round((f.out / f.total) * 100) : 0;
  const insight = f.total
    ? `<b>Insight:</b> ${pctOut}% of invoiced amount (KES ${fmt(f.total)}) is currently outstanding. ${d.bookings.length} booking${d.bookings.length === 1 ? "" : "s"} recorded across ${d.customers.length} registered customer${d.customers.length === 1 ? "" : "s"}.`
    : `<b>Insight:</b> No invoices raised yet. ${d.bookings.length} booking${d.bookings.length === 1 ? "" : "s"} recorded across ${d.customers.length} registered customer${d.customers.length === 1 ? "" : "s"}.`;
  setHtml("adTele", `
    <h3>Operational &amp; Financial Telemetry</h3><p class="ad-tele-sub">Real-time cross-app activity</p>
    <div class="ad-tele-rows">
      <div class="hl"><span>Active Outstanding</span><b>KES ${fmt(f.out)}</b></div>
      <div><span>Total Bookings</span><b>${d.bookings.length}</b></div>
      <div><span>Registered Customers</span><b>${d.customers.length}</b></div>
      <div><span>Staff Accounts</span><b>${d.staff.length}</b></div>
      <div><span>Gallery Images</span><b>${d.gallery.length}</b></div>
      <div><span>Inquiries</span><b>${d.inquiries.length}</b></div>
    </div>
    <div class="ad-insight">${insight}</div>
    <button type="button" class="ad-ghost" onclick="showAdminPage('invoicesPage')">Manage Operations →</button>`);
}

function visibleEvents() {
  const r = range();
  const q = state.text.trim().toLowerCase();
  return state.data.events.filter((e) =>
    inRange(e.t, r) && (state.filter === "All" || e.type + "s" === state.filter || e.type === state.filter) &&
    (!q || [e.type, e.title, e.detail, e.status].join(" ").toLowerCase().includes(q)));
}

function renderLog() {
  const list = visibleEvents();
  const shown = list.slice(0, state.limit);
  const tabs = ["All", "Bookings", "Inquiries", "Customers", "Invoices", "Gallery", "Staff"].map((t) =>
    `<button type="button" class="${state.filter === t ? "on" : ""}" data-adtab="${t}">${t === "All" ? "All Activities" : t}</button>`).join("");
  setHtml("adLogTabs", tabs);
  setHtml("adLogBody", shown.map((e) => `<tr>
    <td>${e.t ? new Date(e.t).toLocaleString("en-KE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</td>
    <td><span class="ad-type">${BAR_ICON[e.type] || ""} ${e.type}</span></td>
    <td><b>${esc(e.title)}</b><br><small>${esc(e.detail)}</small></td>
    <td><span class="ad-status s-${esc(String(e.status).toLowerCase())}">${esc(e.status)}</span></td>
    <td class="ad-amt">${e.amount != null ? "KES " + fmt(e.amount) : ""}</td></tr>`).join("") ||
    `<tr><td colspan="5" class="ad-empty">No activity in this period.</td></tr>`);
  setHtml("adLogMore", list.length > shown.length ? `<button type="button" class="ad-ghost light" id="adMore">Show more (${list.length - shown.length} left)</button>` : "");
  setText("adLogCount", `${list.length} record${list.length === 1 ? "" : "s"}`);
}

function renderAll() {
  const d = state.data; if (!d) return;
  const r = range();
  const f = renderCards(d, r);
  renderDist(d, r, f);
  renderTele(d, f);
  renderLog();
}

export function renderAdminHome(data) {
  const inquiries = data.bookings.filter(isInquiry);
  const bookings = data.bookings.filter((b) => !isInquiry(b));
  state.data = { ...data, bookings, inquiries, events: buildEvents({ ...data, bookings, inquiries }) };
  renderAll();
}

function exportCsv() {
  const rows = [["Date", "Type", "Name", "Detail", "Status", "Amount (KES)"]].concat(visibleEvents().map((e) =>
    [e.t ? new Date(e.t).toISOString() : "", e.type, e.title, e.detail, e.status, e.amount ?? ""]));
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = `sweet-flower-garden-activity-${ymd(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function syncDates() {
  const r = range();
  if ($("adFrom")) $("adFrom").value = r.start ? ymd(new Date(r.start)) : "";
  if ($("adTo")) $("adTo").value = ymd(new Date(r.end));
}

export function initAdminHome() {
  const d = new Date();
  setText("adDateLine", d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase().replace(",", "") + " • OPERATIONAL ACTIVITY MONITOR");
  syncDates();
  const reflow = () => { state.limit = 10; renderAll(); };
  $("adRange")?.addEventListener("change", (e) => {
    state.from = state.to = null;
    state.days = e.target.value === "custom" ? 30 : Number(e.target.value);
    syncDates(); reflow();
  });
  const custom = () => {
    state.from = $("adFrom").value || null; state.to = $("adTo").value || null;
    $("adRange").value = "custom"; reflow();
  };
  $("adFrom")?.addEventListener("change", custom);
  $("adTo")?.addEventListener("change", custom);
  $("adSearch")?.addEventListener("click", () => { $("adLogFilter")?.scrollIntoView({ behavior: "smooth", block: "center" }); $("adLogFilter")?.focus(); });
  $("adFilter")?.addEventListener("click", () => $("adLogTabs")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  $("adAudit")?.addEventListener("click", () => $("adLog")?.scrollIntoView({ behavior: "smooth" }));
  $("adExport")?.addEventListener("click", exportCsv);
  $("adRefresh")?.addEventListener("click", () => document.dispatchEvent(new Event("sfg:changed")));
  $("adLogFilter")?.addEventListener("input", (e) => { state.text = e.target.value; state.limit = 10; renderLog(); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-adtab]");
    if (t) { state.filter = t.dataset.adtab; state.limit = 10; renderLog(); }
    if (e.target.closest("#adMore")) { state.limit += 15; renderLog(); }
  });
}
