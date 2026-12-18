import { esc } from "./ui.js";

/* Inquiries, Bookings Operations, Quotes and Invoices pages (admin dashboard).
   Shared layout: header + range, toolbar, KPI cards, tabbed table, dark telemetry panel. */

const DAY = 86400000;
const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];
const S = { days: 30, from: null, to: null, data: null, pages: {} };

const fmt = (n) => Number(n || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ts = (v) => { const t = new Date(v).getTime(); return Number.isNaN(t) ? null : t; };
const day = (v) => (v ? String(v).slice(0, 10) : "—");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const stripReq = (s) => String(s || "").replace(/ \(Quote Request\)$/, "");

const svg = (p) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  trend: svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  check: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  inbox: svg('<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'),
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 7 9-7"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  down: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  refresh: svg('<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  history: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v5l3 2"/>'),
  chevron: svg('<path d="M6 9l6 6 6-6"/>')
};

/* ---------- date range ---------- */
function range() {
  const end = S.to ? new Date(S.to + "T23:59:59").getTime() : Date.now();
  const start = S.from ? new Date(S.from + "T00:00:00").getTime() : S.days ? end - S.days * DAY : end - 365 * DAY;
  return { start, end, span: Math.max(end - start, DAY) };
}
const newIn = (list) => { const r = range(); return list.filter((x) => { const t = ts(x.created_at); return t != null && t >= r.start && t <= r.end; }).length; };

function spark(list, color) {
  const r = range(), n = 10, w = 110, h = 34, b = new Array(n).fill(0);
  list.forEach((x) => {
    const t = ts(x.created_at);
    if (t != null && t >= r.start && t <= r.end) b[Math.min(n - 1, Math.floor(((t - r.start) / r.span) * n))]++;
  });
  const max = Math.max(...b, 1);
  const pts = b.map((v, i) => [(i / (n - 1)) * w, h - 5 - (v / max) * (h - 12)]);
  const line = pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const last = pts[n - 1];
  return `<svg class="op-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polygon points="0,${h} ${line} ${w},${h}" fill="${color}" opacity=".10"/><polyline points="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" fill="${color}"/></svg>`;
}

/* ---------- small building blocks ---------- */
const pill = (text, cls) => `<span class="op-pill ${cls}">${esc(text)}</span>`;
const cust = (name, sub) => `<div class="op-cust"><span class="op-av">${esc(initials(name))}</span><div><b>${esc(name || "—")}</b>${sub ? `<small>${sub}</small>` : ""}</div></div>`;
const txtBtn = (label, attrs) => `<button type="button" class="op-btn" ${attrs}>${label}</button>`;
const icoBtn = (icon, title, attrs, cls = "") => `<button type="button" class="op-ic ${cls}" title="${title}" aria-label="${title}" ${attrs}>${ICON[icon]}</button>`;
const rowAttrs = (op, kind, id) => `data-action="row" data-op="${op}" data-kind="${kind}" data-id="${esc(id)}"`;
const acts = (kind, id, lead = "", o = {}) =>
  `<div class="op-acts">${lead}${txtBtn("Preview", rowAttrs("preview", kind, id))}${icoBtn("edit", "Edit", rowAttrs("edit", kind, id))}${icoBtn("mail", "Email", rowAttrs("email", kind, id))}${o.extra || ""}${icoBtn("trash", "Delete", rowAttrs("delete", kind, id), "danger")}</div>`;
const numCell = (num) => `<span class="op-num">${esc(num)}</span><button type="button" class="op-copy" data-copy="${esc(num)}" title="Copy" aria-label="Copy">${ICON.copy}</button>`;
const emptyRow = (cols, what) => `<tr><td colspan="${cols}" class="op-empty">No ${what} found.</td></tr>`;

/* ---------- page definitions ---------- */
function inquiriesPage(d) {
  const list = d.inquiries;
  const open = list.filter((b) => !b.reply), rep = list.filter((b) => b.reply);
  const rate = list.length ? Math.round((rep.length / list.length) * 100) : 0;
  const oldest = open.map((b) => ts(b.created_at)).filter(Boolean).sort((a, b) => a - b)[0];
  return {
    eyebrow: "INQUIRIES & QUOTE REQUESTS", title: "Inquiries",
    lede: "Quote requests sent from the website. Reply, or create a quote for the customer.",
    search: "Search inquiries, customers, services...", noun: "inquiries", file: "inquiries",
    primary: { label: "New Inquiry", href: "contact.html" },
    list,
    cards: [
      { icon: "inbox", tone: "green", label: "Total Inquiries", val: list.length, sub: `${newIn(list)} new in selected period`, pill: "Website requests", sp: list, col: "#1f4d3a" },
      { icon: "clock", tone: "amber", label: "Awaiting Reply", val: open.length, sub: "Inquiries with no reply yet", pill: open.length ? `${100 - rate}% open` : "All answered", sp: open, col: "#d98a1c" },
      { icon: "check", tone: "green", label: "Replied", val: rep.length, sub: `${rep.length} answered`, pill: `${rate}% response rate`, sp: rep, col: "#1f4d3a" },
      { icon: "trend", tone: "green", label: "Response Rate", val: rate + "%", sub: `${rep.length} of ${list.length} answered`, pill: rate === 100 ? "No backlog" : "Needs attention", sp: rep, col: "#1f4d3a" }
    ],
    tabs: [["All", () => true], ["Open", (b) => !b.reply], ["Replied", (b) => !!b.reply]],
    cols: ["Customer", "Service Requested", "Target Date", "Received", "Status", "Actions"],
    hay: (b) => [b.customer, b.email, b.phone, b.service, b.description].join(" "),
    row: (b) => `<tr>
      <td>${cust(b.customer, esc(b.email || b.phone || ""))}</td>
      <td>${esc(stripReq(b.service))}</td><td>${esc(b.date || "—")}</td><td>${day(b.created_at)}</td>
      <td>${b.reply ? pill("Replied", "ok") : pill("Open", "warn")}</td>
      <td>${acts("booking", b.id, txtBtn("Create Quote", `data-action="make-quote" data-kind="booking" data-id="${esc(b.id)}"`) + txtBtn(b.reply ? "Edit Reply" : "Reply", `data-action="reply-booking" data-id="${esc(b.id)}"`))}</td></tr>`,
    csv: [["Customer", "Email", "Phone", "Service", "Target Date", "Received", "Status"], (b) => [b.customer, b.email, b.phone, stripReq(b.service), b.date, day(b.created_at), b.reply ? "Replied" : "Open"]],
    audit: (b) => [[b.created_at, `Inquiry received from ${b.customer || "customer"} (${stripReq(b.service)})`]].concat(b.reply ? [[b.replied_at, `Reply sent to ${b.customer || "customer"}`]] : []),
    tele: {
      title: "Inquiry Telemetry & Responses", sub: "Real-time quote request activity",
      rows: [["Awaiting Reply", plural(open.length, "Inquiry").replace("Inquirys", "Inquiries"), true], ["Replied", String(rep.length)], ["Total Received", String(list.length)], ["Response Rate", rate + "%"], ["Oldest Open", oldest ? ymd(new Date(oldest)) : "None"]],
      insight: open.length ? `<b>Insight:</b> ${open.length} inquir${open.length === 1 ? "y is" : "ies are"} waiting for a reply. Oldest was received ${ymd(new Date(oldest))}.` : `<b>Insight:</b> Every inquiry has been answered. ${list.length} received in total.`,
      btn: { label: "View Quotes", go: "quotesPage" }
    }
  };
}

function bookingsPage(d) {
  const list = d.bookings;
  const n = (s) => list.filter((b) => b.status === s).length;
  const done = n("Confirmed") + n("Completed");
  const rate = list.length ? Math.round((done / list.length) * 100) : 0;
  const upcoming = list.filter((b) => ["Pending", "Confirmed"].includes(b.status) && String(b.date || "") >= ymd(new Date()));
  return {
    eyebrow: "BOOKINGS OPERATIONS MONITOR", title: "Bookings Operations",
    lede: "Track customer booking requests, confirm service dates, and follow each job to completion.",
    search: "Search bookings, customers, services...", noun: "bookings", file: "bookings",
    primary: { label: "Add New Booking", href: "contact.html" },
    list,
    cards: [
      { icon: "cal", tone: "green", label: "Total Bookings", val: list.length, sub: `${newIn(list)} new in selected period`, pill: "All requests", sp: list, col: "#1f4d3a" },
      { icon: "clock", tone: "amber", label: "Pending", val: n("Pending"), sub: "Waiting for confirmation", pill: n("Pending") ? "Needs action" : "Nothing waiting", sp: list.filter((b) => b.status === "Pending"), col: "#d98a1c" },
      { icon: "check", tone: "green", label: "Confirmed", val: n("Confirmed"), sub: "Scheduled and agreed", pill: `${n("Confirmed")} on the calendar`, sp: list.filter((b) => b.status === "Confirmed"), col: "#1f4d3a" },
      { icon: "trend", tone: "green", label: "Completed", val: n("Completed"), sub: `${rate}% confirmed or completed`, pill: `${rate}% completion`, sp: list.filter((b) => b.status === "Completed"), col: "#1f4d3a" }
    ],
    tabs: [["All", () => true], ...STATUSES.map((s) => [s, (b) => b.status === s])],
    cols: ["Customer", "Service", "Target Date", "Status", "Quote & Reply", "Actions"],
    hay: (b) => [b.customer, b.email, b.phone, b.service, b.status, b.county].join(" "),
    row: (b) => `<tr>
      <td>${cust(b.customer, esc(b.email || b.phone || ""))}</td>
      <td>${esc(b.service || "—")}</td><td>${esc(b.date || "—")}${b.time ? " " + esc(b.time) : ""}</td>
      <td><select class="status-select op-select s-${esc(String(b.status || "Pending").toLowerCase())}" data-booking-id="${esc(b.id)}">${STATUSES.map((s) => `<option${s === b.status ? " selected" : ""}>${s}</option>`).join("")}</select></td>
      <td><div class="op-acts">${txtBtn("Create Quote", `data-action="make-quote" data-kind="booking" data-id="${esc(b.id)}"`)}${txtBtn(b.reply ? "Edit Reply" : "Reply", `data-action="reply-booking" data-id="${esc(b.id)}"`)}</div></td>
      <td>${acts("booking", b.id)}</td></tr>`,
    csv: [["Customer", "Email", "Phone", "Service", "Date", "Time", "Status"], (b) => [b.customer, b.email, b.phone, b.service, b.date, b.time, b.status]],
    audit: (b) => [[b.created_at, `Booking from ${b.customer || "customer"} for ${b.service || "service"} (${b.status || "Pending"})`]].concat(b.reply ? [[b.replied_at, `Reply sent to ${b.customer || "customer"}`]] : []),
    tele: {
      title: "Booking Telemetry & Status", sub: "Real-time booking pipeline",
      rows: [["Pending Confirmation", plural(n("Pending"), "Booking"), true], ["Confirmed", String(n("Confirmed"))], ["Completed", String(n("Completed"))], ["Cancelled", String(n("Cancelled"))], ["Completion Rate", rate + "%"]],
      insight: list.length ? `<b>Insight:</b> ${plural(upcoming.length, "upcoming booking")} still to be served. ${n("Pending") ? `${n("Pending") === 1 ? "1 request needs" : n("Pending") + " requests need"} confirming.` : "Nothing is waiting for confirmation."}` : "<b>Insight:</b> No bookings recorded yet.",
      btn: { label: "View Inquiries", go: "inquiriesPage" }
    }
  };
}

function quotesPage(d) {
  const list = d.quotes, inv = d.invoicedQuotes;
  const sent = list.filter((q) => q.status === "Sent");
  const made = list.filter((q) => q.status !== "Sent");
  const total = list.reduce((s, q) => s + Number(q.total || 0), 0);
  const converted = sent.filter((q) => inv.has(String(q.id)));
  const waiting = sent.filter((q) => !inv.has(String(q.id)));
  const waitingValue = waiting.reduce((s, q) => s + Number(q.total || 0), 0);
  const rate = sent.length ? Math.round((converted.length / sent.length) * 100) : 0;
  return {
    eyebrow: "QUOTES & PROPOSALS", title: "Quotes",
    lede: "Create, send and convert quotations into invoices.",
    search: "Search quotes, customers, numbers...", noun: "quotes", file: "quotes",
    primary: { label: "Create Quote", go: "inquiriesPage", hint: "Open an inquiry or booking and press Create Quote." },
    list,
    cards: [
      { icon: "file", tone: "green", label: "Total Quotes", val: list.length, sub: `${newIn(list)} new in selected period`, pill: "All quotations", sp: list, col: "#1f4d3a" },
      { icon: "mail", tone: "green", label: "Quotes Sent", val: sent.length, sub: `${converted.length} converted to invoices`, pill: `${rate}% conversion`, sp: sent, col: "#1f4d3a" },
      { icon: "trend", tone: "green", label: "Total Quoted (KES)", val: fmt(total), sub: "Combined quotation value", pill: "KES", sp: list, col: "#1f4d3a" },
      { icon: "clock", tone: "amber", label: "Awaiting Invoice", val: waiting.length, sub: `KES ${fmt(waitingValue)} not yet invoiced`, pill: waiting.length ? "Ready to convert" : "All converted", sp: waiting, col: "#d98a1c" }
    ],
    tabs: [["All", () => true], ["Sent", (q) => q.status === "Sent"], ["Customer-made", (q) => q.status !== "Sent"], ["Invoiced", (q) => inv.has(String(q.id))]],
    cols: ["Quote No.", "Customer", "Date", "Total Amount", "Status", "Actions"],
    hay: (q) => [q.quote_number, q.customer, q.email, q.total, q.status].join(" "),
    row: (q) => {
      const done = inv.has(String(q.id));
      const lead = q.status === "Sent" ? (done ? pill("Invoiced", "ok") : txtBtn("Convert to Invoice", `data-action="convert-invoice" data-id="${esc(q.id)}"`)) : "";
      return `<tr><td>${numCell(q.quote_number)}</td><td>${cust(q.customer, esc(q.email || ""))}</td>
      <td>${esc(q.quote_date || day(q.created_at))}</td><td class="op-amt">${esc(q.currency || "KES")} ${fmt(q.total)}</td>
      <td>${q.status === "Sent" ? pill("Sent", "ok") : pill("Customer-made", "mute")}</td><td>${acts("quote", q.id, lead)}</td></tr>`;
    },
    csv: [["Quote No.", "Customer", "Email", "Date", "Currency", "Total", "Status", "Invoiced"], (q) => [q.quote_number, q.customer, q.email, q.quote_date || day(q.created_at), q.currency, q.total, q.status === "Sent" ? "Sent" : "Customer-made", inv.has(String(q.id)) ? "Yes" : "No"]],
    audit: (q) => [[q.created_at, `Quote ${q.quote_number} for ${q.customer || "customer"} (${q.currency || "KES"} ${fmt(q.total)})`]],
    tele: {
      title: "Quotation Telemetry & Pipeline", sub: "Real-time quote to invoice conversion",
      rows: [["Awaiting Invoice", `KES ${fmt(waitingValue)}`, true], ["Total Quoted", `KES ${fmt(total)}`], ["Quotes Sent", String(sent.length)], ["Customer-made", String(made.length)], ["Conversion Rate", rate + "%"]],
      insight: waiting.length ? `<b>Insight:</b> ${plural(waiting.length, "sent quote")} worth KES ${fmt(waitingValue)} ${waiting.length === 1 ? "has" : "have"} not been converted to an invoice yet.` : `<b>Insight:</b> ${list.length ? "Every sent quote has been invoiced." : "No quotes created yet."}`,
      btn: { label: "View Invoices", go: "invoicesPage" }
    }
  };
}

function invoicesPage(d) {
  const list = d.invoices, today = ymd(new Date());
  const paidList = list.filter((i) => i.status === "Paid"), unpaid = list.filter((i) => i.status !== "Paid");
  const total = list.reduce((s, i) => s + Number(i.total || 0), 0);
  const paid = paidList.reduce((s, i) => s + Number(i.total || 0), 0);
  const out = total - paid;
  const pct = total ? Math.round((paid / total) * 100) : 0;
  const overdue = (i) => i.status !== "Paid" && i.due_date && String(i.due_date) < today;
  const late = list.filter(overdue).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  const names = [...new Set(unpaid.map((i) => i.customer).filter(Boolean))];
  return {
    eyebrow: "INVOICES & FINANCIAL MONITOR", title: "Invoices",
    lede: "Manage client invoices, payments, and outstanding balances",
    search: "Search invoices, customers, IDs...", noun: "invoices", file: "invoices",
    primary: { label: "Create Invoice", go: "quotesPage", hint: "Invoices are created from a sent quote. Press Convert to Invoice." },
    list,
    cards: [
      { icon: "file", tone: "green", label: "Total Invoices", val: list.length, sub: `${plural(list.length, "total invoice")} generated`, pill: list.length ? "Active billing" : "No billing yet", sp: list, col: "#1f4d3a" },
      { icon: "trend", tone: "green", label: "Total Invoiced (KES)", val: fmt(total), sub: "Total billing volume", pill: "KES", sp: list, col: "#1f4d3a" },
      { icon: "check", tone: "green", label: "Paid (KES)", val: fmt(paid), sub: `${fmt(paid)} KES received • ${pct}% collection`, pill: paidList.length ? `${plural(paidList.length, "invoice")} settled` : "Pending settlement", sp: paidList, col: "#1f4d3a" },
      { icon: "trash", tone: "amber", label: "Outstanding (KES)", val: fmt(out), sub: "Outstanding receivables", pill: total ? `${100 - pct}% Outstanding` : "Nothing outstanding", sp: unpaid, col: "#d98a1c" }
    ],
    tabs: [["All Invoices", () => true], ["Unpaid", (i) => i.status !== "Paid"], ["Paid", (i) => i.status === "Paid"]],
    cols: ["Invoice No.", "Customer", "Due Date", "Total Amount", "Status", "Actions"],
    hay: (i) => [i.invoice_number, i.customer, i.email, i.total, i.status, i.due_date].join(" "),
    row: (i) => {
      const isPaid = i.status === "Paid";
      const pay = isPaid ? "" : txtBtn("Mark Paid", `data-action="mark-paid" data-id="${esc(i.id)}"`);
      const state = isPaid ? pill("Paid", "paid") : `${pill("Unpaid", "unpaid")}<span class="op-flag ${overdue(i) ? "late" : "wait"}">${overdue(i) ? "Overdue" : "Pending"}</span>`;
      return `<tr><td>${numCell(i.invoice_number)}</td><td>${cust(i.customer)}</td><td>${esc(i.due_date || "—")}</td>
      <td class="op-amt">${esc(i.currency || "KES")} ${fmt(i.total)}</td><td>${state}</td>
      <td><div class="op-acts">${txtBtn("Preview", rowAttrs("preview", "invoice", i.id))}${icoBtn("edit", "Edit", rowAttrs("edit", "invoice", i.id))}${icoBtn("mail", "Email", rowAttrs("email", "invoice", i.id))}${pay}${icoBtn("trash", "Delete", rowAttrs("delete", "invoice", i.id), "danger")}</div></td></tr>`;
    },
    csv: [["Invoice No.", "Customer", "Email", "Due Date", "Currency", "Total", "Status", "Overdue"], (i) => [i.invoice_number, i.customer, i.email, i.due_date, i.currency, i.total, i.status, overdue(i) ? "Yes" : "No"]],
    audit: (i) => [[i.created_at, `Invoice ${i.invoice_number} raised for ${i.customer || "customer"} (${i.currency || "KES"} ${fmt(i.total)})`]].concat(i.paid_at ? [[i.paid_at, `Invoice ${i.invoice_number} marked paid`]] : []),
    tele: {
      title: "Financial Telemetry & Accounts", sub: "Real-time receivables & collection activity",
      rows: [["Outstanding Receivables", `KES ${fmt(out)}`], ["Total Collected (Paid)", `KES ${fmt(paid)}`], ["Overdue Accounts", plural(late.length, "Invoice")], ["Active Customers", names.length === 1 ? `1 (${names[0]})` : String(names.length)], ["Collection Efficiency", pct.toFixed(1) + "%"]],
      insight: out > 0 ? `<b>Insight:</b> KES ${fmt(out)} across ${plural(unpaid.length, "invoice")} remains outstanding.${late.length ? ` Invoice ${esc(late[0].invoice_number)} is past due (${esc(late[0].due_date)}).` : ""}` : `<b>Insight:</b> ${list.length ? "Every invoice has been paid." : "No invoices raised yet."}`,
      btn: { label: "Financial Reports", report: true }
    }
  };
}

const PAGES = { inquiriesPage: inquiriesPage, bookingsPage: bookingsPage, quotesPage: quotesPage, invoicesPage: invoicesPage };

/* ---------- rendering ---------- */
const q = (root, k) => root.querySelector(`[data-r="${k}"]`);

function shell(root, c) {
  root.innerHTML = `
    <div class="op-head">
      <div><p class="op-eyebrow" data-r="date"></p><h1 data-r="title"></h1><p class="op-lede" data-r="lede"></p></div>
      <div class="op-range">
        <label class="op-sel"><select data-r="range" aria-label="Date range">
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          <option value="365">Last 12 months</option><option value="0">All time</option><option value="custom" hidden>Custom range</option>
        </select>${ICON.chevron}</label>
        <input type="date" data-r="from" aria-label="From date"><span>to</span><input type="date" data-r="to" aria-label="To date">
      </div>
    </div>
    <div class="op-bar">
      <label class="op-search">${ICON.search}<input type="search" data-r="search" autocomplete="off"></label>
      <div class="op-tools">
        <button type="button" class="op-tool" data-r="export">${ICON.down} Export CSV</button>
        <button type="button" class="op-tool" data-r="refresh">${ICON.refresh} Refresh</button>
        <button type="button" class="op-tool primary" data-r="primary">${ICON.plus} <span data-r="primaryLabel"></span></button>
        <button type="button" class="op-tool" data-r="audit">${ICON.history} Audit Activity</button>
      </div>
    </div>
    <div class="op-cards" data-r="cards"></div>
    <div class="op-main">
      <section class="op-panel">
        <div class="op-tabbar"><div class="op-tabs" data-r="tabs"></div>
          <label class="op-search sm">${ICON.search}<input type="search" data-r="filter" placeholder="Filter results..." autocomplete="off"></label></div>
        <div class="op-scroll"><table class="op-table"><thead data-r="thead"></thead><tbody data-r="body"></tbody></table></div>
      </section>
      <aside class="op-tele" data-r="tele"></aside>
    </div>`;
  q(root, "title").textContent = c.title;
  q(root, "lede").textContent = c.lede;
  q(root, "search").placeholder = c.search;
  q(root, "primaryLabel").textContent = c.primary.label;
  q(root, "date").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase().replace(",", "") + " • " + c.eyebrow;
}

function visible(c, st) {
  const tab = c.tabs.find((t) => t[0] === st.tab) || c.tabs[0];
  const text = st.text.trim().toLowerCase();
  return c.list.filter(tab[1]).filter((r) => !text || c.hay(r).toLowerCase().includes(text));
}

function renderPage(id) {
  const root = document.getElementById(id);
  if (!root || !S.data) return;
  const c = PAGES[id](S.data);
  const st = S.pages[id];
  if (!c.tabs.some((t) => t[0] === st.tab)) st.tab = c.tabs[0][0];

  q(root, "cards").innerHTML = c.cards.map((k) => `
    <div class="op-card">
      <div class="op-card-top"><span class="op-ico ${k.tone}">${ICON[k.icon]}</span><span class="op-card-label">${esc(k.label)}</span></div>
      <div class="op-card-mid"><div><div class="op-val">${esc(k.val)}</div><div class="op-sub">${esc(k.sub)}</div></div>${spark(k.sp, k.col)}</div>
      <span class="op-chip ${k.tone}">${esc(k.pill)}</span>
    </div>`).join("");

  q(root, "tabs").innerHTML = c.tabs.map((t) =>
    `<button type="button" class="${t[0] === st.tab ? "on" : ""}" data-tab="${esc(t[0])}">${esc(t[0])} (${c.list.filter(t[1]).length})</button>`).join("");
  q(root, "thead").innerHTML = `<tr>${c.cols.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>`;
  const rows = visible(c, st);
  q(root, "body").innerHTML = rows.map(c.row).join("") || emptyRow(c.cols.length, c.noun);

  const t = c.tele;
  q(root, "tele").innerHTML = `<h3>${esc(t.title)}</h3><p class="op-tele-sub">${esc(t.sub)}</p>
    <div class="op-tele-rows">${t.rows.map((r) => `<div class="${r[2] ? "hl" : ""}"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join("")}</div>
    <div class="op-insight">${t.insight}</div>
    <button type="button" class="op-ghost" ${t.btn.go ? `data-go="${t.btn.go}"` : `data-r="report"`}>${esc(t.btn.label)} ${ICON.file}</button>`;
}

function syncControls() {
  const r = range();
  document.querySelectorAll(".ops-page").forEach((root) => {
    const sel = q(root, "range"); if (!sel) return;
    sel.value = S.from || S.to ? "custom" : String(S.days);
    q(root, "from").value = ymd(new Date(r.start));
    q(root, "to").value = ymd(new Date(r.end));
  });
}

const renderAll = () => Object.keys(PAGES).forEach(renderPage);

/* ---------- actions ---------- */
function toast(msg) {
  document.getElementById("opToast")?.remove();
  const t = document.createElement("div");
  t.id = "opToast"; t.className = "op-toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

function download(name, rows) {
  const csv = rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = `sweet-flower-garden-${name}-${ymd(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCsv(id) {
  const c = PAGES[id](S.data);
  download(c.file, [c.csv[0], ...visible(c, S.pages[id]).map(c.csv[1])]);
}

function openAudit(id) {
  const c = PAGES[id](S.data);
  const events = c.list.flatMap(c.audit).filter((e) => ts(e[0]) != null).sort((a, b) => ts(b[0]) - ts(a[0])).slice(0, 25);
  document.getElementById("opAuditModal")?.remove();
  const wrap = document.createElement("div");
  wrap.id = "opAuditModal"; wrap.className = "modal"; wrap.style.display = "flex";
  wrap.innerHTML = `<div class="modal-content quote-modal"><span class="close-modal" data-close="1">&times;</span>
    <h2>Audit Activity: ${esc(c.title)}</h2>
    ${events.map((e) => `<p><strong>${esc(new Date(e[0]).toLocaleString("en-KE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }))}</strong><br>${esc(e[1])}</p>`).join("") || "<p>No activity recorded yet.</p>"}</div>`;
  wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) wrap.remove(); });
  document.body.appendChild(wrap);
}

function go(pageId) { window.showAdminPage?.(pageId); }

function wire(id) {
  const root = document.getElementById(id);
  const st = S.pages[id];
  const reflow = () => { syncControls(); renderAll(); };

  q(root, "range").addEventListener("change", (e) => {
    S.from = S.to = null; S.days = e.target.value === "custom" ? 30 : Number(e.target.value); reflow();
  });
  const custom = () => { S.from = q(root, "from").value || null; S.to = q(root, "to").value || null; reflow(); };
  q(root, "from").addEventListener("change", custom);
  q(root, "to").addEventListener("change", custom);

  ["search", "filter"].forEach((k) => q(root, k).addEventListener("input", (e) => {
    st.text = e.target.value;
    const other = q(root, k === "search" ? "filter" : "search"); other.value = e.target.value;
    renderPage(id);
  }));

  q(root, "export").addEventListener("click", () => exportCsv(id));
  q(root, "refresh").addEventListener("click", () => document.dispatchEvent(new Event("sfg:changed")));
  q(root, "audit").addEventListener("click", () => openAudit(id));
  q(root, "primary").addEventListener("click", () => {
    const p = PAGES[id](S.data).primary;
    if (p.href) window.open(p.href, "_blank", "noopener");
    else { go(p.go); if (p.hint) toast(p.hint); }
  });

  root.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) { st.tab = tab.dataset.tab; renderPage(id); return; }
    const to = e.target.closest("[data-go]");
    if (to) { go(to.dataset.go); return; }
    if (e.target.closest('[data-r="report"]')) { exportCsv(id); return; }
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      const done = () => toast("Copied " + cp.dataset.copy);
      if (navigator.clipboard) navigator.clipboard.writeText(cp.dataset.copy).then(done, () => {}); else done();
    }
  });
}

export function initOps() {
  Object.keys(PAGES).forEach((id) => {
    const root = document.getElementById(id);
    if (!root) return;
    root.classList.add("ops-page");
    S.pages[id] = { tab: "", text: "" };
    shell(root, PAGES[id]({ inquiries: [], bookings: [], quotes: [], invoices: [], invoicedQuotes: new Set() }));
    wire(id);
  });
  syncControls();
}

export function renderOps({ inquiries, bookings, quotes, invoices }) {
  const invoicedQuotes = new Set((invoices || []).map((i) => String(i.quote_id)));
  S.data = { inquiries: inquiries || [], bookings: bookings || [], quotes: quotes || [], invoices: invoices || [], invoicedQuotes };
  renderAll();
  syncControls();
}
