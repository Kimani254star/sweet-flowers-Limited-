import { supabase } from "./supabase.js";
import { rememberQuoteSource, listQuotes } from "./quotes.js";
import { rememberInquiry } from "./replies.js";
import { listInvoices } from "./invoices.js";
import { actionButtons, rememberRecord } from "./actions.js";
import { esc, setText, setHtml, $ } from "./ui.js";
import { listCustomers, listStaff } from "./auth.js";
import { listBookings } from "./bookings.js";
import { listGallery } from "./gallery.js";
import { renderGalleryAdmin } from "./gallery-admin.js";
import { renderAdminHome } from "./admin-home.js";
import { renderOps } from "./ops-pages.js";

const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

const quoteBtn = (kind, id) => `<button class="quote-btn" data-action="make-quote" data-kind="${kind}" data-id="${esc(id)}">Create Quote</button>`;

const customerRows = (list, role) =>
  list.map((u, i) => {
    rememberRecord("customer", u.id, u);
    rememberQuoteSource("customer", u.id, { name: u.name, email: u.email, phone: u.phone, service: "", notes: "", userId: u.id });
    return `<tr><td>${i + 1}</td><td>${esc(u.name)}</td><td>${esc(u.phone)}</td><td>${esc(u.email)}</td><td>${quoteBtn("customer", u.id)}</td><td>${actionButtons("customer", u.id, { edit: role === "admin", del: role === "admin" })}</td></tr>`;
  }).join("");

function statusCell(b, editable) {
  if (!editable) return `<strong>${esc(b.status)}</strong>`;
  return `<select class="status-select" data-booking-id="${esc(b.id)}">` +
    STATUSES.map((s) => `<option${s === b.status ? " selected" : ""}>${s}</option>`).join("") + `</select>`;
}

const isInquiry = (b) => /\(Quote Request\)$/.test(String(b.service || ""));

const fmt = (n) => Number(n || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function loadFinance(role) {
  const canMarkPaid = ["admin", "accounts"].includes(role);
  let quotes = [];
  let invoices = [];
  try {
    [quotes, invoices] = await Promise.all([listQuotes(), listInvoices()]);
  } catch (err) {
    console.error(err);
    return { quotes: [], invoices: [] };
  }
  const invoicedQuotes = new Set(invoices.map((i) => String(i.quote_id)));
  const total = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const paid = invoices.filter((i) => i.status === "Paid").reduce((s, i) => s + Number(i.total || 0), 0);
  setText("finQuoteCount", quotes.filter((q) => q.status === "Sent").length);
  setText("finInvoiceCount", invoices.length);
  setText("finInvoiced", fmt(total));
  setText("finPaid", fmt(paid));
  setText("finOutstanding", fmt(total - paid));
  setText("homeInvoiced", fmt(total));
  setText("homeOutstanding", fmt(total - paid));

  const quoteAction = (q) => {
    const view = actionButtons("quote", q.id, { del: role === "admin" });
    if (q.status !== "Sent") return view;
    if (invoicedQuotes.has(String(q.id))) return view + " <small>&#10003; Invoiced</small>";
    return view + `<button class="quote-btn" data-action="convert-invoice" data-id="${esc(q.id)}">Convert to Invoice</button>`;
  };
  setHtml("financeQuoteBody", quotes.map((q) =>
    `<tr><td>${esc(q.quote_number)}</td><td>${esc(q.customer)}</td><td>${esc(q.quote_date || String(q.created_at || "").slice(0, 10))}</td><td>${esc(q.currency)} ${fmt(q.total)}</td><td>${q.status === "Sent" ? "Sent" : "Customer-made"}</td><td>${quoteAction(q)}</td></tr>`
  ).join("") || "<tr><td colspan='6'>No quotes yet.</td></tr>");

  setHtml("financeInvoiceBody", invoices.map((i) => {
    const view = actionButtons("invoice", i.id, { edit: canMarkPaid, del: role === "admin" });
    const pay = canMarkPaid && i.status !== "Paid" ? ` <button class="quote-btn" data-action="mark-paid" data-id="${esc(i.id)}">Mark Paid</button>` : "";
    return `<tr><td>${esc(i.invoice_number)}</td><td>${esc(i.customer)}</td><td>${esc(i.due_date || "")}</td><td>${esc(i.currency)} ${fmt(i.total)}</td><td><strong>${esc(i.status)}</strong></td><td>${view}${pay}</td></tr>`;
  }).join("") || "<tr><td colspan='6'>No invoices yet.</td></tr>");
  return { quotes, invoices };
}

const ROLE_LABELS = { admin: "Admin / Developer", sales: "Sales", service: "Customer Service", accounts: "Accounts" };

function bookingRows(list, editable = true, role = "admin") {
  list.forEach((b) => rememberRecord("booking", b.id, b));
  list.forEach((b) => rememberQuoteSource("booking", b.id, {
    name: b.customer, email: b.email, phone: b.phone, userId: b.user_id, bookingId: b.id,
    service: String(b.service || "").replace(/ \(Quote Request\)$/, ""), notes: b.description || ""
  }));
  list.forEach((b) => rememberInquiry(b.id, { customer: b.customer, email: b.email, phone: b.phone, service: b.service, message: b.description, reply: b.reply }));
  return list.map((b, i) => `<tr>
    <td>${i + 1}</td>
    <td>${esc(b.customer)}</td>
    <td>${esc(b.email)} <br> <small>${esc(b.phone)}</small></td>
    <td>${esc(b.service)}</td>
    <td>${esc(b.date)}${b.time ? " " + esc(b.time) : ""}</td>
    <td>${statusCell(b, editable)}</td>
    <td>${quoteBtn("booking", b.id)} <button class="quote-btn" data-action="reply-booking" data-id="${esc(b.id)}">${b.reply ? "Edit Reply" : "Reply"}</button>${b.reply ? " <small>&#10003; Replied</small>" : ""}</td>
    <td>${actionButtons("booking", b.id, { edit: editable, del: role === "admin" })}</td>
  </tr>`).join("");
}

const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
let staffList = [];

function readAppearance() {
  try { return JSON.parse(localStorage.getItem("sfg_appearance") || "{}") || {}; } catch (e) { return {}; }
}

function renderSettings(staff) {
  staffList = staff;
  const q = ($("setSearch")?.value || "").trim().toLowerCase();
  const shown = q ? staff.filter((u) => [u.name, u.email, u.phone, ROLE_LABELS[u.role], u.role].join(" ").toLowerCase().includes(q)) : staff;
  setHtml("setStaffTitle", `Staff &amp; Admin Accounts (${staff.length} Total)`);
  setHtml("userBody", shown.map((u, i) => `<tr>
    <td>${i + 1}</td>
    <td><span class="set-user"><span class="set-av">${esc(initials(u.name))}</span>${esc(u.name)}</span></td>
    <td>${esc(u.phone || "\u2014")}</td><td>${esc(u.email)}</td>
    <td>${esc(ROLE_LABELS[u.role] || u.role)}</td>
    <td><span class="set-status">Active</span></td>
    <td>${actionButtons("staff", u.id, { del: u.role !== "admin", perm: true })}</td>
  </tr>`).join("") || `<tr><td colspan="7" class="set-empty">${q ? "No accounts match your search." : "No staff accounts yet."}</td></tr>`);

  const count = (r) => staff.filter((u) => u.role === r).length;
  const a = readAppearance();
  const ts = Number(localStorage.getItem("sfg_appearance_ts") || 0);
  const when = ts ? new Date(ts) : null;
  const today = when && when.toDateString() === new Date().toDateString();
  const last = when ? (today ? "Today at " : when.toLocaleDateString() + " ") + when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "No changes yet";
  const theme = a.sbBg ? `Custom ${a.sbBg.toUpperCase()}` : "Site default";
  const admins = count("admin");
  setHtml("setTele", `<h3>Account &amp; System Telemetry</h3>
    <div class="set-tele-row"><span>Total Active Staff</span><b>${staff.length} Users</b></div>
    <p class="set-tele-label">Roles Assigned</p>
    <div class="set-tele-row"><span>Admin / Developer</span><b>${admins}</b></div>
    <div class="set-tele-row"><span>Sales</span><b>${count("sales")}</b></div>
    <div class="set-tele-row"><span>Customer Service</span><b>${count("service")}</b></div>
    <div class="set-tele-row"><span>Accounts</span><b>${count("accounts")}</b></div>
    <div class="set-tele-row"><span>Current Active Theme</span><b>${esc(theme)}</b></div>
    <div class="set-tele-row"><span>Last Configuration Update</span><b>${esc(last)}</b></div>
    <div class="set-insight"><b>Insight:</b> ${admins} administrative account${admins === 1 ? " is" : "s are"} active.${admins ? " Multi-factor authentication is recommended for developer roles." : ""}</div>
    <button type="button" class="set-audit" data-set-tab="setSecurity">Audit Permissions</button>`);
}

export function initSettings() {
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-set-tab]");
    if (!t) return;
    document.querySelectorAll(".set-tabs [data-set-tab]").forEach((x) => x.classList.toggle("on", x.dataset.setTab === t.dataset.setTab));
    $(t.dataset.setTab)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("setSearch")?.addEventListener("input", () => renderSettings(staffList));
  $("setRefresh")?.addEventListener("click", () => document.dispatchEvent(new Event("sfg:changed")));
  $("setAddUser")?.addEventListener("click", () => { $("setUsers")?.scrollIntoView({ behavior: "smooth" }); $("userName")?.focus(); });
  $("setAudit")?.addEventListener("click", () => { window.showAdminPage?.("dashboardPage"); setTimeout(() => $("adLog")?.scrollIntoView({ behavior: "smooth" }), 50); });
  $("setExport")?.addEventListener("click", () => {
    const rows = [["Name", "Phone", "Email", "Role", "Status"], ...staffList.map((u) => [u.name, u.phone, u.email, ROLE_LABELS[u.role] || u.role, "Active"])];
    const csv = rows.map((r) => r.map((c) => '"' + String(c ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "staff-accounts.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  const d = $("setDateLine");
  if (d) d.textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase() + " \u2022 SYSTEM SETTINGS & CONFIGURATION";
}

export async function loadAdminDashboard() {
  const { quotes, invoices } = await loadFinance("admin");
  const [customers, staff, bookings, gallery] = await Promise.all([listCustomers(), listStaff(), listBookings(), listGallery()]);
  setText("customerCount", customers.length);
  const inquiries = bookings.filter(isInquiry);
  const realBookings = bookings.filter((b) => !isInquiry(b));
  setText("bookingCount", realBookings.length);
  setText("inquiryCount", inquiries.length);
  setText("salesCount", staff.length);
  setText("galleryCount", gallery.length);
  renderAdminHome({ customers, staff, bookings, gallery, invoices, quotes });

  setHtml("customerBody", customerRows(customers, "admin") || "<tr><td colspan='6'>No registered customers yet.</td></tr>");
  setHtml("bookingBody", bookingRows(realBookings, true, "admin") || "<tr><td colspan='8'>No bookings yet.</td></tr>");
  setHtml("inquiryBody", bookingRows(inquiries, true, "admin") || "<tr><td colspan='8'>No inquiries yet.</td></tr>");
  renderOps({ inquiries, bookings: realBookings, quotes, invoices });

  staff.forEach((u) => rememberRecord("staff", u.id, u));
  gallery.forEach((g) => rememberRecord("gallery", g.id, g));
  renderSettings(staff);

  renderGalleryAdmin(gallery);
}

export async function loadSalesDashboard(profile, editable = true) {
  setText("salesWelcomeName", profile.name);
  await loadFinance(profile.role);
  const [customers, bookings] = await Promise.all([listCustomers(), listBookings()]);
  const inquiries = bookings.filter(isInquiry);
  const realBookings = bookings.filter((b) => !isInquiry(b));
  setText("salesBookingCount", realBookings.length);
  setText("salesInquiryCount", inquiries.length);
  setText("salesCustomerCount", customers.length);
  setHtml("salesBookingBody", bookingRows(realBookings, editable, profile.role) || "<tr><td colspan='8'>No bookings yet.</td></tr>");
  setHtml("salesInquiryBody", bookingRows(inquiries, editable, profile.role) || "<tr><td colspan='8'>No inquiries yet.</td></tr>");
  setHtml("salesCustomerBody", customerRows(customers, profile.role) || "<tr><td colspan='6'>No registered customers yet.</td></tr>");
}

export async function loadCustomerDashboard(profile) {
  setText("welcomeName", profile.name);
  setText("profileName", profile.name);
  setText("profileEmail", profile.email);
  setText("profilePhone", profile.phone);
  if ($("editName")) $("editName").value = profile.name;
  if ($("editPhone")) $("editPhone").value = profile.phone;

  rememberQuoteSource("me", "me", { name: profile.name, email: profile.email, phone: profile.phone, service: "", notes: "" });
  const mine = await listBookings();
  mine.forEach((b) => rememberQuoteSource("booking", b.id, {
    name: profile.name, email: profile.email, phone: profile.phone, userId: profile.id, bookingId: b.id,
    service: String(b.service || "").replace(/ \(Quote Request\)$/, ""), notes: b.description || ""
  }));
  const quotes = await listQuotes();
  const myInvoices = await listInvoices().catch(() => []);
  setHtml("customerInvoiceBody", myInvoices.map((i) =>
    `<tr><td>${esc(i.invoice_number)}</td><td>${esc(i.due_date || "")}</td><td>${esc(i.currency)} ${fmt(i.total)}</td><td><strong>${esc(i.status)}</strong></td><td><button class="quote-btn" data-action="view-invoice" data-id="${esc(i.id)}">View / Print</button></td></tr>`
  ).join("") || "<tr><td colspan='5'>No invoices yet.</td></tr>");
  setText("myQuoteCount", quotes.length);
  setHtml("customerQuoteBody", quotes.map((r) =>
    `<tr><td>${esc(r.quote_number)}</td><td>${esc(r.quote_date || String(r.created_at || "").slice(0, 10))}</td><td>${esc(r.currency)} ${Number(r.total || 0).toLocaleString("en-KE", { minimumFractionDigits: 2 })}</td><td>${r.status === "Sent" ? "<strong>From Sweet Flower Garden</strong>" : "Made by me"}</td><td><button class="quote-btn" data-action="view-quote" data-id="${esc(r.id)}">View / Print</button></td></tr>`
  ).join("") || "<tr><td colspan='5'>No quotes yet.</td></tr>");
  setText("myBookingCount", mine.length);
  setText("myPendingCount", mine.filter((b) => b.status === "Pending").length);
  setText("myCompletedCount", mine.filter((b) => b.status === "Completed").length);
  setHtml("customerBookingBody", mine.map((b) =>
    `<tr><td>${esc(b.service)}</td><td>${esc(b.date)}</td><td>${statusCell(b, false)}</td><td>${b.reply ? esc(b.reply).replace(/\n/g, "<br>") : "<small>Waiting for our reply</small>"}</td><td>${quoteBtn("booking", b.id)}</td></tr>`).join("") ||
    "<tr><td colspan='5'>No bookings yet.</td></tr>");
}

export function watchTables(tables, reload) {
  const channel = supabase.channel("sfg-" + Math.random().toString(36).slice(2));
  tables.forEach((table) => channel.on("postgres_changes", { event: "*", schema: "public", table }, () => reload()));
  channel.subscribe();
}
