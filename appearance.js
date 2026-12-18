(function () {
  var CFG = window.ACACIA_APPEARANCE || {};
  var KEY = "sfg_appearance";
  var SB = CFG.sidebar || ".sidebar";
  var IT = CFG.items || (SB + " button, " + SB + " a, " + SB + " .nav-item");
  var RB = CFG.rightbar || "#acxsbBar, #rightSidebar";
  var RBI = CFG.rightitems || "#acxsbBar button, #rightSidebar button, #rightSidebar a";
  function sel(list, suffix) { return list.split(",").map(function (x) { return x.trim() + (suffix || ""); }).join(","); }
  var PRESETS = [
    ["#111827", "#F3F4F6"], ["#3b5bdb", "#FFFFFF"], ["#0A1615", "#E7ECEB"], ["#1e3a8a", "#E8EEFF"],
    ["#4c1d95", "#F1E9FF"], ["#7f1d1d", "#FFEDED"], ["#374151", "#F3F4F6"], ["#ffffff", "#1e3a8a"]
  ];
  var FONTS = [
    ["Default", [["", "Site default"]]],
    ["A", [["Aptos, system-ui, sans-serif", "Aptos"], ["Arial, system-ui, sans-serif", "Arial"], ["'Arial Black', Arial, sans-serif", "Arial Black"]]],
    ["B", [["Bahnschrift, system-ui, sans-serif", "Bahnschrift"], ["Baskerville, 'Baskerville Old Face', Georgia, serif", "Baskerville"], ["'Book Antiqua', Palatino, Georgia, serif", "Book Antiqua"]]],
    ["C", [["Calibri, system-ui, sans-serif", "Calibri"], ["Cambria, Georgia, serif", "Cambria"], ["'Century Gothic', system-ui, sans-serif", "Century Gothic"]]],
    ["D", [["Dubai, system-ui, sans-serif", "Dubai"]]],
    ["E", [["Ebrima, system-ui, sans-serif", "Ebrima"], ["Elephant, Georgia, serif", "Elephant"], ["'Engravers MT', Georgia, serif", "Engravers MT"]]],
    ["F", [["Forte, cursive", "Forte"], ["'Franklin Gothic', system-ui, sans-serif", "Franklin Gothic"], ["'Freestyle Script', cursive", "Freestyle Script"]]],
    ["G", [["Garamond, Georgia, serif", "Garamond"], ["Georgia, serif", "Georgia"], ["'Gill Sans MT', system-ui, sans-serif", "Gill Sans MT"]]],
    ["H", [["Haettenschweiler, Impact, sans-serif", "Haettenschweiler"], ["Helvetica, system-ui, sans-serif", "Helvetica"], ["'High Tower Text', Georgia, serif", "High Tower Text"]]],
    ["I", [["Impact, system-ui, sans-serif", "Impact"], ["'Ink Free', cursive", "Ink Free"], ["Inter, system-ui, sans-serif", "Inter"]]],
    ["J", [["'Javanese Text', system-ui, sans-serif", "Javanese Text"], ["Jokerman, fantasy, cursive", "Jokerman"], ["'Juice ITC', fantasy, cursive", "Juice ITC"]]],
    ["K", [["'Kristen ITC', cursive", "Kristen ITC"], ["'Kunstler Script', cursive", "Kunstler Script"]]],
    ["L", [["Lato, system-ui, sans-serif", "Lato"], ["'Lucida Console', 'Courier New', monospace", "Lucida Console"], ["'Lucida Sans', system-ui, sans-serif", "Lucida Sans"]]],
    ["M", [["Merriweather, Georgia, serif", "Merriweather"], ["'Microsoft Sans Serif', system-ui, sans-serif", "Microsoft Sans Serif"], ["Montserrat, system-ui, sans-serif", "Montserrat"]]],
    ["N", [["'Noto Sans', system-ui, sans-serif", "Noto Sans"], ["'Noto Serif', Georgia, serif", "Noto Serif"], ["Nunito, system-ui, sans-serif", "Nunito"]]],
    ["O", [["'OCR A Extended', 'Courier New', monospace", "OCR A Extended"], ["'Old English Text MT', Georgia, serif", "Old English Text MT"], ["'Open Sans', system-ui, sans-serif", "Open Sans"]]],
    ["P", [["'Palatino Linotype', Palatino, serif", "Palatino Linotype"], ["'Playfair Display', Georgia, serif", "Playfair Display"], ["Poppins, system-ui, sans-serif", "Poppins"]]],
    ["Q", [["Quicksand, system-ui, sans-serif", "Quicksand"]]],
    ["R", [["Roboto, system-ui, sans-serif", "Roboto"], ["'Roboto Mono', 'Courier New', monospace", "Roboto Mono"], ["Rockwell, Georgia, serif", "Rockwell"]]],
    ["S", [["'Segoe UI', system-ui, sans-serif", "Segoe UI"], ["Sitka, Georgia, serif", "Sitka"], ["Stencil, Impact, fantasy", "Stencil"]]],
    ["T", [["Tahoma, system-ui, sans-serif", "Tahoma"], ["'Times New Roman', Times, serif", "Times New Roman"], ["'Trebuchet MS', system-ui, sans-serif", "Trebuchet MS"]]],
    ["V", [["Verdana, system-ui, sans-serif", "Verdana"], ["'Viner Hand ITC', cursive", "Viner Hand ITC"], ["Vivaldi, cursive", "Vivaldi"]]],
    ["W", [["'Wide Latin', fantasy, Georgia, serif", "Wide Latin"], ["Wingdings, sans-serif", "Wingdings"]]],
    ["Y", [["'Yu Gothic', system-ui, sans-serif", "Yu Gothic"]]]
  ];
  var SIZES = [["", "Site default"], ["0.7rem", "Extra small"], ["0.8rem", "Small"], ["1rem", "Large"], ["1.125rem", "Extra large"], ["1.25rem", "Huge"]];
  var WEBFONT_URL = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lato:wght@400;700&family=Merriweather:wght@400;700&family=Montserrat:wght@400;500;600;700&family=Noto+Sans:wght@400;500;700&family=Noto+Serif:wght@400;700&family=Nunito:wght@400;600;700&family=Open+Sans:wght@400;600;700&family=Playfair+Display:wght@400;600;700&family=Poppins:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500;700&display=swap";

  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }

  function loadWebFont(font) {
    if (!font) return;
    if (document.getElementById("acap-fonts")) return;
    var l = document.createElement("link");
    l.id = "acap-fonts"; l.rel = "stylesheet"; l.href = WEBFONT_URL;
    document.head.appendChild(l);
  }

  function css(a) {
    var out = [];
    var bg = a.sbBg, tx = a.sbText;
    if (bg && !tx) {
      var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(bg);
      if (m) { var L = (0.299 * parseInt(m[1], 16) + 0.587 * parseInt(m[2], 16) + 0.114 * parseInt(m[3], 16)) / 255; tx = L > 0.6 ? "#0e2b29" : "#f3f6f5"; }
    }
    if (bg) out.push(SB + "," + RB + "{background:" + bg + " !important;}");
    if (tx) {
      out.push(SB + "," + SB + " *:not(svg):not(svg *){color:" + tx + " !important;}");
      out.push(RB.split(",").map(function (x) { x = x.trim(); return x + "," + x + " *:not(svg):not(svg *):not(#acxsbBadge)"; }).join(",") + "{color:" + tx + " !important;}");
      out.push(SB + " .disabled{opacity:.5;}");
      out.push(sel(RBI) + "{background:transparent !important;}");
      out.push(sel(RBI, ":hover") + "," + sel(RBI, ".on") + "{background:color-mix(in srgb," + tx + " 18%,transparent) !important;}");
      out.push(IT + "{background:transparent !important;}");
      out.push(IT.split(",").map(function (s) { return s.trim() + ":hover"; }).join(",") + "{background:color-mix(in srgb," + tx + " 14%,transparent) !important;}");
      out.push(IT.split(",").map(function (s) { s = s.trim(); return s + ".active," + s + ".sb-active"; }).join(",") + "{background:color-mix(in srgb," + tx + " 24%,transparent) !important;}");
    } else if (bg) {

    }
    if (a.fstyle) {
      var st = [];
      if (/bold/.test(a.fstyle)) st.push("font-weight:700 !important;");
      if (/italic/.test(a.fstyle)) st.push("font-style:italic !important;");
      if (a.fstyle === "underline") st.push("text-decoration:underline !important;");
      out.push("body *:not(i):not(.fa):not(svg):not(svg *){" + st.join("") + "}");
    }
    if (a.font) out.push("body,body *:not(i):not(.fa):not(svg):not(svg *){font-family:" + a.font + " !important;}");
    if (a.fs) {
      out.push("body p,body td,body th,body li,body label,body input,body select,body textarea,body button,body a,body small," + SB + " *:not(svg):not(svg *)," + RB.split(",").map(function (x) { return x.trim() + " *:not(svg):not(svg *)"; }).join(",") + "{font-size:" + a.fs + " !important;}");
    }
    return out.join("\n");
  }
  function apply() {
    var a = get();
    var st = document.getElementById("acap-style");
    if (!st) { st = document.createElement("style"); st.id = "acap-style"; (document.head || document.documentElement).appendChild(st); }
    st.textContent = css(a);
    if (a.font) loadWebFont(a.font);
    syncControls();
  }

  function toHex(c) {
    var m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(c || "");
    if (!m) return null;
    return "#" + [m[1], m[2], m[3]].map(function (n) { return ("0" + (+n).toString(16)).slice(-2); }).join("");
  }
  function siteDefaults() {
    var d = { bg: "#111827", text: "#ffffff" };
    try {
      var s = document.querySelector(SB.split(",")[0]);
      if (s) {

        var cs = getComputedStyle(s);
        d.bg = toHex(cs.backgroundColor) || d.bg;
        d.text = toHex(cs.color) || d.text;
        var it = document.querySelector(IT.split(",")[0]);
        if (it) d.text = toHex(getComputedStyle(it).color) || d.text;
      }
    } catch (e) {}
    return d;
  }
  function esc(s) { return String(s).replace(/"/g, "&quot;"); }
  function cardHTML() {
    var fonts = FONTS.map(function (g) {
      return '<optgroup label="' + g[0] + '">' + g[1].map(function (o) { return '<option value="' + esc(o[0]) + '" style="font-family:' + esc(o[0]) + '">' + o[1] + "</option>"; }).join("") + "</optgroup>";
    }).join("");
    var styles = [["", "Normal"], ["bold", "Bold"], ["italic", "Italic"], ["bolditalic", "Bold italic"], ["underline", "Underline"]]
      .map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("");
    var sizes = SIZES.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("");
    var sw = PRESETS.map(function (p, i) { return '<button type="button" class="acap-sw" data-acap-preset="' + i + '" title="' + p[0] + '" style="background:' + p[0] + '"></button>'; }).join("");
    return '' +
      '<div class="acap-card">' +
      '<div class="acap-head"><h3>🎨 Appearance</h3><span class="acap-tag">Theme</span></div>' +
      '<div class="acap-body">' +
      '<div><label class="acap-l">Sidebar colour</label><div class="acap-row"><input type="color" data-acap="sbBg"><span class="acap-v" data-acap-val="sbBg"></span></div><div class="acap-sws">' + sw + '</div></div>' +
      '<div><label class="acap-l">Sidebar text colour</label><div class="acap-row"><input type="color" data-acap="sbText"><span class="acap-v" data-acap-val="sbText"></span></div></div>' +
      '<div><label class="acap-l">Font</label><select data-acap="font">' + fonts + '</select></div>' +
      '<div><label class="acap-l">Font style</label><select data-acap="fstyle">' + styles + '</select></div>' +
      '<div><label class="acap-l">Font size</label><select data-acap="fs">' + sizes + '</select></div>' +
      '<button type="button" class="acap-reset" data-acap-reset>Reset appearance</button>' +
      '<p class="acap-note">Changes apply instantly and are remembered on this device.</p>' +
      '</div></div>';
  }
  function syncControls() {
    var a = get(), d = null;
    document.querySelectorAll("[data-acap]").forEach(function (el) {
      var k = el.getAttribute("data-acap"), v = a[k];
      if (el.type === "color") {
        if (!v) { d = d || siteDefaults(); v = k === "sbBg" ? d.bg : d.text; }
        el.value = v;
      } else { el.value = v || ""; }
    });
    document.querySelectorAll("[data-acap-val]").forEach(function (el) {
      var k = el.getAttribute("data-acap-val");
      el.textContent = a[k] || "site default";
    });
  }
  function mount() {
    document.querySelectorAll("[data-acacia-appearance]:not([data-acap-ready])").forEach(function (el) {
      el.setAttribute("data-acap-ready", "1");
      el.innerHTML = cardHTML();
    });
    syncControls();
  }
  function setKey(k, v) {
    var a = get();
    if (v) a[k] = v; else delete a[k];
    save(a); apply();
  }

  document.addEventListener("input", function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var k = el.getAttribute("data-acap");
    if (k && el.type === "color") setKey(k, el.value);
  });
  document.addEventListener("change", function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var k = el.getAttribute("data-acap");
    if (k && el.tagName === "SELECT") setKey(k, el.value);
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-acap-preset],[data-acap-reset]") : null;
    if (!t) return;
    if (t.hasAttribute("data-acap-reset")) { try { localStorage.removeItem(KEY); } catch (x) {} apply(); return; }
    var p = PRESETS[+t.getAttribute("data-acap-preset")];
    var a = get(); a.sbBg = p[0]; a.sbText = p[1]; save(a); apply();
  });

  var base = document.createElement("style");
  base.id = "acap-base";
  base.textContent =
    ".acap-card{border:1px solid rgba(128,128,128,.28);border-radius:10px;padding:18px 20px;max-width:560px;background:transparent;color:inherit;margin-bottom:16px}" +
    ".acap-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(128,128,128,.22);padding-bottom:10px;margin-bottom:14px}" +
    ".acap-head h3{margin:0;font-size:15px;font-weight:700}" +
    ".acap-tag{font-size:11px;padding:2px 8px;border-radius:5px;background:rgba(128,128,128,.16)}" +
    ".acap-body{display:flex;flex-direction:column;gap:14px}" +
    ".acap-l{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin-bottom:5px}" +
    ".acap-row{display:flex;align-items:center;gap:10px}" +
    ".acap-row input[type=color]{width:56px;height:36px;padding:2px;border:1px solid rgba(128,128,128,.4);border-radius:6px;background:transparent;cursor:pointer}" +
    ".acap-v{font-size:12px;opacity:.65}" +
    ".acap-sws{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}" +
    ".acap-sw{width:26px;height:26px;border-radius:50%;border:2px solid rgba(128,128,128,.45);padding:0;cursor:pointer}" +
    ".acap-sw:hover{transform:scale(1.12)}" +
    ".acap-card select{width:100%;padding:8px 10px;border:1px solid rgba(128,128,128,.4);border-radius:7px;background:transparent;color:inherit;font-size:13px}" +
    ".acap-card select option,.acap-card select optgroup{color:#222;background:#fff}" +
    ".acap-reset{width:100%;padding:9px 12px;border:1px solid rgba(128,128,128,.45);border-radius:7px;background:transparent;color:inherit;font-size:13px;cursor:pointer}" +
    ".acap-reset:hover{background:rgba(128,128,128,.12)}" +
    ".acap-note{margin:0;font-size:11.5px;opacity:.6}";
  (document.head || document.documentElement).appendChild(base);

  apply();
  function boot() {
    mount(); apply();
    try {
      new MutationObserver(function () {
        if (document.querySelector("[data-acacia-appearance]:not([data-acap-ready])")) mount();
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.AcaciaAppearance = { apply: apply, mount: mount, reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} apply(); } };
})();
