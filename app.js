(function () {
  var APP_VERSION = "20261201j";
  // 網頁（index.html）和程式（app.js）版本不一致時，直接提示，而不是悄悄壞掉
  if (document.documentElement.getAttribute("data-v") !== APP_VERSION && window.__showErr) {
    window.__showErr("頁面檔案版本不一致：請把 index.html、style.css、app.js 三個檔案都重新上傳，然後重新整理（手機請清除瀏覽器快取或關掉分頁重開）。");
  }
  // 找不到元素時不讓整支程式當掉：回傳一個不會顯示的替身
  function $(id) {
    var el = document.getElementById(id);
    if (!el) { if (window.console) console.warn("找不到 #" + id); el = document.createElement("div"); el.hidden = true; }
    return el;
  }
  var ed = $("ed"), ed2 = $("ed2"), lb = $("lb"), sz = $("sz"), ps = $("ps"), psn = $("psn"), tr = $("tr"), trn = $("trn");
  var ls = $("ls"), lsn = $("lsn"), mr = $("mr"), fl = $("fl"), mrWrap = $("mrWrap"), warn = $("warn");
  var root = document.documentElement;
  var mq900 = window.matchMedia("(max-width: 900px)");
  function clamp01(n) { return Math.max(0, Math.min(1, n)); }

  /* ---------- 方向狀態：翻轉 = 整行水平翻轉 + 從右往左（字形正常、順序仍左到右）---------- */
  function state() {
    var flipped = fl.getAttribute("aria-pressed") === "true";
    return { flipped: flipped, rtl: flipped || mr.checked };
  }
  function fit(el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }
  // 永遠單行：先用設定的字級，若超出寬度就等比縮小到剛好放得下
  function fitText(el, size) {
    el.style.fontSize = size + "px";
    for (var i = 0; i < 3; i++) {
      var cs = getComputedStyle(el), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      var content = el.scrollWidth - pad, avail = el.clientWidth - pad;
      if (avail <= 0 || content <= avail + 0.5) break;
      size = Math.max(8, size * avail / content * 0.99);
      el.style.fontSize = size + "px";
    }
  }
  // 右側署名欄的寬度跟著署名長度走（最多佔整列 45%）；手機直排時則是整列寬
  var meas = document.createElement("canvas").getContext("2d"), narrow = window.matchMedia("(max-width: 760px)");
  function sizeAside() {
    var meta = document.querySelector(".meta");
    if (narrow.matches) { meta.style.width = ""; return; }
    meas.font = (+ls.value) + 'px "Davinci Font", sans-serif';
    var w = 0; Array.from(lb.value || " ").forEach(function (ch) { w += meas.measureText(ch).width; });
    var row = meta.parentElement.clientWidth;
    meta.style.width = Math.round(Math.max(120, Math.min(w + 20 + 12 + 2, row * 0.45))) + "px";
  }
  var HERO_CAP = 150;
  // 字級（%）= 「剛好放得下的最大字級」的百分比，同時控制上方大字與圖片；所以任何字數滑桿都有反應
  function fitHero() { fitText(ed, HERO_CAP); ed.style.fontSize = (parseFloat(ed.style.fontSize) * st.pct / 100) + "px"; }
  function layoutText() { sizeAside(); fitHero(); fitText(lb, +ls.value); fit(ed); fit(lb); }

  function hasGlyph(ch) { var c = ch.codePointAt(0); return c >= 32 && c <= 126; }
  function checkMissing() {
    var missing = false;
    [ed.value, lb.value].forEach(function (t) {
      for (var ch of t) { if (ch === "\n" || ch === "\r" || ch === "\t") continue; if (!hasGlyph(ch)) { missing = true; break; } }
    });
    warn.hidden = !missing;
  }
  function apply() {
    var s = state();
    root.style.setProperty("--track", (tr.value / 1000) + "em");
    if (document.activeElement !== trn) trn.value = tr.value;
    if (document.activeElement !== lsn) lsn.value = ls.value;
    [ed, lb].forEach(function (el) { el.classList.toggle("flip", s.flipped); el.classList.toggle("mirror", s.rtl); });
    fl.textContent = s.flipped ? "翻回鏡像字形" : "水平翻轉（變正常字形）";
    mr.disabled = s.flipped;
    mrWrap.classList.toggle("disabled", s.flipped);
    layoutText(); draw();
  }
  fl.addEventListener("click", function () {
    fl.setAttribute("aria-pressed", fl.getAttribute("aria-pressed") === "true" ? "false" : "true");
    apply();
  });
  [tr, mr, ls].forEach(function (el) { el.addEventListener("input", apply); });
  function bindNumber(num, range, cb) {
    cb = cb || apply;
    num.addEventListener("input", function () {
      if (num.value === "" || num.value === "-") return;
      var v = Math.max(+range.min, Math.min(+range.max, parseInt(num.value, 10)));
      if (!isNaN(v)) { range.value = v; cb(); }
    });
    num.addEventListener("blur", function () { num.value = range.value; });
    num.addEventListener("keydown", function (e) { if (e.key === "Enter") num.blur(); });
  }
  bindNumber(trn, tr); bindNumber(lsn, ls);

  // 頂部大字與右側「圖上文字」雙向同步，改哪邊都即時更新預覽
  function setText(v, source) {
    if (source !== ed) ed.value = v;
    if (source !== ed2) ed2.value = v;
    checkMissing(); layoutText(); draw();
  }
  ed.addEventListener("input", function () { setText(ed.value, ed); });
  ed2.addEventListener("input", function () { setText(ed2.value, ed2); });
  lb.addEventListener("input", function () {
    if (/[\r\n]/.test(lb.value)) lb.value = lb.value.replace(/[\r\n]+/g, " ");   // 署名固定單行
    checkMissing(); layoutText();
  });
  lb.addEventListener("keydown", function (e) { if (e.key === "Enter") e.preventDefault(); });
  window.addEventListener("resize", layoutText);
  document.querySelectorAll(".chips button").forEach(function (b) {
    b.addEventListener("click", function () { setText(b.dataset.t); ed2.focus(); });
  });

  /* ---------- 做成圖片 ---------- */
  var cv = $("cv"), ctx = cv.getContext("2d"), msg = $("msg");
  var PAL = {
    bg: [["#EDE8DF", "米色"], ["#F5F2EC", "淺米"], ["#548EB8", "鋼藍"], ["#2C3A4A", "深藍灰"], ["#D9D3C7", "灰米"]],
    fg: [["#2C3A4A", "深藍灰"], ["#F5F2EC", "淺米"], ["#C66240", "磚橘"]]
  };
  var RATIO = { "1:1": [1080, 1080], "4:5": [1080, 1350], "9:16": [1080, 1920] };
  function clampR(n) { return Math.max(-0.5, Math.min(1.5, n)); }   // 文字中心可以超出畫面，被照片邊緣切掉
  var st = { img: null, imgUrl: null, ratio: "1:1", bg: "#EDE8DF", fg: "#2C3A4A", pct: 80, px: .5, py: .5, box: null, angle: 0, align: "center", credit: true, crText: "\u00A9 2026 Triple.Cell_illustration \u00D7 Lurn Creative Ltd.", crPct: 2, crAlign: "center" };

  /* ---- 顏色：少量常用色 + 彈出色盤（拖曳選色）+ 我的顏色（存在瀏覽器）+ 色碼 ---- */
  function normHex(v) {
    v = v.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.replace(/./g, "$&$&");
    return /^[0-9a-fA-F]{6}$/.test(v) ? "#" + v.toUpperCase() : null;
  }
  function hexToRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function rgbToHex(r, g, b) { return "#" + [r, g, b].map(function (x) { return ("0" + Math.round(x).toString(16)).slice(-2); }).join("").toUpperCase(); }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx ? d / mx : 0, mx];
  }
  function hsvToRgb(h, s, v) {
    var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }

  var SAVED_KEY = "davinci.savedColors", SAVED_MAX = 12, renderers = [], openPop = null;
  function loadSaved() {
    try { var a = JSON.parse(localStorage.getItem(SAVED_KEY)); return Array.isArray(a) ? a.filter(function (x) { return normHex(String(x)); }) : []; }
    catch (e) { return []; }
  }
  var saved = loadSaved();
  function storeSaved() { try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch (e) {} renderers.forEach(function (fn) { fn(); }); }

  function placePop(panel) {      // 彈窗以按鈕為中心，但不超出螢幕
    panel.style.transform = "translateX(-50%)";
    var r = panel.getBoundingClientRect(), m = 8, dx = 0, vw = document.documentElement.clientWidth;   // 不用 innerWidth：彈窗超出時它會被撐大
    if (r.left < m) dx = m - r.left; else if (r.right > vw - m) dx = vw - m - r.right;
    if (dx) panel.style.transform = "translateX(calc(-50% + " + dx + "px))";
  }
  function closePop() { if (openPop) { openPop.panel.hidden = true; openPop.btn.setAttribute("aria-expanded", "false"); openPop = null; } }
  document.addEventListener("pointerdown", function (e) { if (openPop && !openPop.wrap.contains(e.target)) closePop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPop) { var b = openPop.btn; closePop(); b.focus(); } });

  function colorControl(key, p) {
    var host = $(p + "Sw"), btn = $(p + "Custom"), hexEl = $(p + "Hex"), panel = $(p + "Panel"), wrap = btn.parentElement;
    var sv = $(p + "SV"), knob = sv.firstElementChild, hue = $(p + "Hue"), savedEl = $(p + "Saved"), saveBtn = $(p + "Save");
    var hsv = rgbToHsv.apply(null, hexToRgb(st[key]));

    PAL[key].forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.style.background = c[0]; b.dataset.hex = c[0];
      b.setAttribute("aria-label", c[1]); b.title = c[1];
      b.addEventListener("click", function () { setHex(c[0]); });
      host.appendChild(b);
    });
    function paint() {
      var hex = st[key];
      if (document.activeElement !== hexEl) hexEl.value = hex;
      host.querySelectorAll(".sw").forEach(function (s) { s.setAttribute("aria-pressed", s.dataset.hex === hex ? "true" : "false"); });
      sv.style.background = "linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(" + hsv[0] + ",100%,50%))";
      knob.style.left = hsv[1] * 100 + "%"; knob.style.top = (1 - hsv[2]) * 100 + "%"; knob.style.background = hex;
      hue.value = Math.round(hsv[0]); btn.style.setProperty("--cur", hex);
    }
    function setHex(hex) {
      st[key] = hex;
      var h = rgbToHsv.apply(null, hexToRgb(hex));
      hsv = (h[1] > 0 && h[2] > 0) ? h : [hsv[0], h[1], h[2]];   // 黑/白/灰時保留原本色相，避免跳動
      paint(); draw();
    }
    function fromHsv() { var rgb = hsvToRgb(hsv[0], hsv[1], hsv[2]); st[key] = rgbToHex(rgb[0], rgb[1], rgb[2]); paint(); draw(); }

    var dragging = false;
    function svMove(e) {
      var r = sv.getBoundingClientRect();
      hsv[1] = clamp01((e.clientX - r.left) / r.width); hsv[2] = 1 - clamp01((e.clientY - r.top) / r.height); fromHsv();
    }
    sv.addEventListener("pointerdown", function (e) { dragging = true; sv.setPointerCapture(e.pointerId); svMove(e); });
    sv.addEventListener("pointermove", function (e) { if (dragging) svMove(e); });
    ["pointerup", "pointercancel"].forEach(function (ev) { sv.addEventListener(ev, function () { dragging = false; }); });
    hue.addEventListener("input", function () { hsv[0] = +hue.value; fromHsv(); });

    hexEl.addEventListener("input", function () {
      var n = normHex(hexEl.value);
      hexEl.classList.toggle("bad", !n && hexEl.value.trim() !== "");
      if (n) setHex(n);
    });
    hexEl.addEventListener("blur", function () { hexEl.value = st[key]; hexEl.classList.remove("bad"); });

    btn.addEventListener("click", function () {
      if (openPop && openPop.panel === panel) { closePop(); return; }
      closePop(); panel.hidden = false; btn.setAttribute("aria-expanded", "true");
      openPop = { panel: panel, btn: btn, wrap: wrap }; placePop(panel);
    });

    function renderSaved() {
      savedEl.textContent = "";
      if (!saved.length) { var e = document.createElement("span"); e.className = "empty"; e.textContent = "還沒有儲存的顏色"; savedEl.appendChild(e); return; }
      saved.forEach(function (hex) {
        var chip = document.createElement("span"); chip.className = "chip";
        var b = document.createElement("button"); b.type = "button"; b.className = "sw"; b.style.background = hex;
        b.setAttribute("aria-label", "使用 " + hex); b.title = hex;
        b.addEventListener("click", function () { setHex(hex); });
        var x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "×";
        x.setAttribute("aria-label", "刪除 " + hex);
        x.addEventListener("click", function () { saved = saved.filter(function (h) { return h !== hex; }); storeSaved(); });
        chip.appendChild(b); chip.appendChild(x); savedEl.appendChild(chip);
      });
    }
    saveBtn.addEventListener("click", function () {
      var hex = st[key];
      saved = saved.filter(function (h) { return h !== hex; }); saved.push(hex);
      if (saved.length > SAVED_MAX) saved = saved.slice(saved.length - SAVED_MAX);
      storeSaved();
    });
    renderers.push(renderSaved); renderSaved(); paint();
  }
  colorControl("bg", "bg"); colorControl("fg", "fg");

  document.querySelectorAll("[data-r]").forEach(function (b) {
    b.addEventListener("click", function () {
      st.ratio = b.dataset.r;
      document.querySelectorAll("[data-r]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
  });
  function onPs() { st.pct = +ps.value; if (document.activeElement !== psn) psn.value = ps.value; layoutText(); draw(); }
  ps.addEventListener("input", onPs); bindNumber(psn, ps, onPs);
  $("cr").addEventListener("change", function (e) { st.credit = e.target.checked; draw(); });
  // 圖片上的署名：文字、字級、位置都可以自己改
  $("crt").addEventListener("input", function (e) { st.crText = e.target.value; draw(); });
  var crs = $("crs"), crsn = $("crsn");
  function onCrs() { st.crPct = +crs.value; if (document.activeElement !== crsn) crsn.value = crs.value; draw(); }
  crs.addEventListener("input", onCrs); bindNumber(crsn, crs, onCrs);
  document.querySelectorAll("[data-ca]").forEach(function (b) {
    b.addEventListener("click", function () {
      st.crAlign = b.dataset.ca;
      document.querySelectorAll("[data-ca]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
  });

  /* ---- 對齊／位置／旋轉（位置不設邊界：字可以被照片邊緣切掉）---- */
  function setAlignUI() {
    document.querySelectorAll("[data-a]").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.a === st.align ? "true" : "false"); });
  }
  document.querySelectorAll("[data-a]").forEach(function (b) {
    b.addEventListener("click", function () {      // 齊左／齊右 = 旋轉後的外框剛好貼齊畫面邊緣（留一點邊距）
      st.align = b.dataset.a;
      var bx = st.box, half = bx ? (bx.bw / 2 + bx.mg) / bx.W : 0.25;
      st.px = st.align === "left" ? half : st.align === "right" ? 1 - half : .5;
      setAlignUI(); draw();
    });
  });
  function moveBy(dx, dy) {      // 單位：畫面寬度的 1%
    st.px = clampR(st.px + dx * .01); st.py = clampR(st.py + dy * .01 * cv.width / cv.height); draw();
  }
  document.querySelectorAll(".nudge [data-dx]").forEach(function (b) {
    var t = null, iv = null;
    function step() { moveBy(+b.dataset.dx, +b.dataset.dy); }
    function stop() { clearTimeout(t); clearInterval(iv); }
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); step(); t = setTimeout(function () { iv = setInterval(step, 60); }, 350); });   // 按住連續移動
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { b.addEventListener(ev, stop); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(); } });
  });
  var rot = $("rot"), rotn = $("rotn");
  function setAngle(v, src) {
    st.angle = +v;
    if (src !== rot) rot.value = v;
    if (document.activeElement !== rotn) rotn.value = v;
    draw();
  }
  rot.addEventListener("input", function () { setAngle(rot.value, rot); });
  bindNumber(rotn, rot, function () { setAngle(rot.value, rotn); });
  $("rst").addEventListener("click", function () { st.px = .5; st.py = .5; st.align = "center"; setAlignUI(); setAngle(0); });

  /* ---- 放大編輯：大預覽 + 全部功能（5 個分頁）都在同一個全螢幕畫面裡 ---- */
  var xp = $("xp"), wsEl = document.querySelector(".workspace") || document.body;
  function setExpanded(on) {
    closePop();
    wsEl.classList.toggle("expanded", on); document.body.classList.toggle("noscroll", on);
    wsEl.classList.toggle("panel-collapsed", on && mq900.matches);     // 窄螢幕：預設收起選項，圖片撐到最大
    xp.textContent = on ? "縮小" : "放大編輯";
    if (on) wsEl.scrollTop = 0; else if (wsEl.scrollIntoView) wsEl.scrollIntoView({ block: "start" });
    fitCanvas();
  }
  xp.addEventListener("click", function () { setExpanded(!wsEl.classList.contains("expanded")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && wsEl.classList.contains("expanded") && !openPop) setExpanded(false); });

  function setImage(img, url) {
    if (st.imgUrl) URL.revokeObjectURL(st.imgUrl);
    st.img = img; st.imgUrl = url;
    $("rowRatio").hidden = !!img; $("rowBg").hidden = !!img; $("clr").hidden = !img;
    draw();
  }
  $("up").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () { setImage(img, url); say(""); };
    img.onerror = function () { URL.revokeObjectURL(url); say("這個檔案無法讀取，請換一張圖片。"); };
    img.src = url; e.target.value = "";
  });
  $("clr").addEventListener("click", function () { setImage(null, null); });

  var lastDim = "";
  function fitCanvas() {
    var wrap = cv.parentElement;
    if (!(wsEl.classList.contains("expanded") && mq900.matches)) { cv.style.width = ""; cv.style.height = ""; return; }
    cv.style.width = "10px"; cv.style.height = "10px";                 // 先縮到最小，量出剩下的空間
    var aw = wrap.clientWidth, ah = wrap.clientHeight, r = cv.width / cv.height, w = Math.min(aw, ah * r);
    cv.style.width = Math.max(10, Math.floor(w)) + "px"; cv.style.height = Math.max(10, Math.floor(w / r)) + "px";
  }
  if (window.ResizeObserver) new ResizeObserver(function () { fitCanvas(); }).observe(cv.parentElement);
  window.addEventListener("resize", fitCanvas);

  function canvasDim() {
    if (st.img) {
      var k = Math.min(1, 1600 / Math.max(st.img.naturalWidth, st.img.naturalHeight));
      return [Math.round(st.img.naturalWidth * k), Math.round(st.img.naturalHeight * k)];
    }
    return RATIO[st.ratio];
  }

  function draw() {
    var d = canvasDim(), W = d[0], H = d[1];
    cv.width = W; cv.height = H;
    if (lastDim !== W + "x" + H) { lastDim = W + "x" + H; fitCanvas(); }      // 比例改變時重新算大小
    if (st.img) ctx.drawImage(st.img, 0, 0, W, H); else { ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H); }

    var s = state(), base = 100;
    var seqs = ed.value.split("\n").map(function (l) { var a = Array.from(l); return s.rtl ? a.reverse() : a; });
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.fillStyle = st.fg;
    // 先用 100px 量出「剛好放得下」的字級，字級滑桿 = 它的百分比
    ctx.font = '100px "Davinci Font", "Noto Sans TC", sans-serif';
    var w100 = 1, tk100 = tr.value / 1000 * 100;
    seqs.forEach(function (a) { var w = 0; a.forEach(function (ch) { w += ctx.measureText(ch).width + tk100; }); if (a.length) w -= tk100; if (w > w100) w100 = w; });
    base = Math.min(W * .9 / w100 * 100, W * .35) * st.pct / 100;
    ctx.font = base + 'px "Davinci Font", "Noto Sans TC", sans-serif';
    var track = tr.value / 1000 * base, lineH = base * 1.25, widths = [], maxW = 0;
    seqs.forEach(function (a) {
      var w = 0; a.forEach(function (ch) { w += ctx.measureText(ch).width + track; });
      if (a.length) w -= track; widths.push(w); if (w > maxW) maxW = w;
    });
    var k = maxW > W * .9 ? W * .9 / maxW : 1;     // 太寬就整體縮小，不會被切掉

    // 位置：st.px / st.py 是文字區塊「中心」在畫面中的比例，沒有邊界，可被照片邊緣切掉
    var n = seqs.length, wBlk = maxW * k, hBlk = ((n - 1) * lineH + base * .85) * k, th = st.angle * Math.PI / 180;
    var bw = Math.abs(wBlk * Math.cos(th)) + Math.abs(hBlk * Math.sin(th));
    var bh = Math.abs(wBlk * Math.sin(th)) + Math.abs(hBlk * Math.cos(th));
    var cx = st.px * W, cy = st.py * H;
    st.box = { bw: bw, bh: bh, mg: W * .04, W: W };      // 給「齊左／齊右」算貼齊位置用
    var eff = s.flipped ? (st.align === "left" ? "right" : st.align === "right" ? "left" : "center") : st.align;   // 翻轉後左右對調
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(th); ctx.scale(s.flipped ? -k : k, k);
    var top = -(n * lineH) / 2;
    seqs.forEach(function (a, i) {
      var x = eff === "left" ? -maxW / 2 : eff === "right" ? maxW / 2 - widths[i] : -widths[i] / 2;
      var y = top + i * lineH + lineH / 2 + base * .33;
      a.forEach(function (ch) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + track; });
    });
    ctx.restore();

    if (st.credit && st.crText.trim()) {
      var fs = Math.max(8, Math.round(W * st.crPct / 100));
      ctx.font = "600 " + fs + 'px "Nunito", "Noto Sans TC", sans-serif';
      var tw = ctx.measureText(st.crText).width, maxTw = W * .9;
      if (tw > maxTw) { fs = Math.max(6, Math.floor(fs * maxTw / tw)); ctx.font = "600 " + fs + 'px "Nunito", "Noto Sans TC", sans-serif'; }   // 太長就縮小，不切掉
      ctx.textAlign = st.crAlign; ctx.fillStyle = st.fg; ctx.globalAlpha = .7;
      ctx.fillText(st.crText, st.crAlign === "left" ? W * .05 : st.crAlign === "right" ? W * .95 : W / 2, H - W * .035);
      ctx.globalAlpha = 1;
    }
  }

  var drag = false;
  function move(e) {      // 手指／滑鼠可以拖到畫面外（已 capture），字就會被邊緣切掉
    var r = cv.getBoundingClientRect();
    st.px = clampR((e.clientX - r.left) / r.width); st.py = clampR((e.clientY - r.top) / r.height); draw();
  }
  cv.addEventListener("pointerdown", function (e) { drag = true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove", function (e) { if (drag) move(e); });
  ["pointerup", "pointercancel"].forEach(function (ev) { cv.addEventListener(ev, function () { drag = false; }); });

  function say(t) { msg.textContent = t; }
  // 手機：呼叫系統分享選單，選單裡的「儲存影像／儲存到相簿」會把圖存進相簿；電腦：下載到「下載」資料夾
  var dl = $("dl");
  var canShareFiles = (function () {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.png", { type: "image/png" })] })); } catch (e) { return false; }
  })();
  var toAlbum = canShareFiles && window.matchMedia("(pointer: coarse)").matches;
  if (toAlbum) dl.textContent = "存到相簿";

  function downloadBlob(b) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "davinci-font.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    say("已下載到「下載」資料夾。");
  }
  dl.addEventListener("click", function () {
    cv.toBlob(function (b) {
      if (!b) { say("無法產生圖片，請換一張照片再試。"); return; }
      if (!toAlbum) { downloadBlob(b); return; }
      var f = new File([b], "davinci-font.png", { type: "image/png" });
      navigator.share({ files: [f], title: "Davinci Font" }).then(function () {
        say("完成。如果要存到相簿，請在選單裡選「儲存影像」。");
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;          // 使用者自己關掉選單
        downloadBlob(b);                                       // 分享失敗就退回一般下載
      });
      say("請在跳出的選單中選「儲存影像」或「儲存到相簿」。");
    }, "image/png");
  });
  $("sh").addEventListener("click", function () {
    say("正在準備分享…");
    cv.toBlob(function (b) {
      if (!b) { say("無法產生圖片，請換一張照片再試。"); return; }
      var f = new File([b], "davinci-font.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: "Davinci Font" }).catch(function () {});
      } else if (navigator.share) {
        navigator.share({ title: "Davinci Font", url: location.href }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () { say("已複製網站連結，這個瀏覽器不支援直接分享圖片，請先下載圖片。"); })
          .catch(function () { say("這個瀏覽器不支援分享，請先下載圖片。"); });
      } else { say("這個瀏覽器不支援分享，請先下載圖片。"); }
    }, "image/png");
  });

  /* ---------- 分頁 ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  function sheetMode() { return wsEl.classList.contains("expanded") && mq900.matches; }
  function showTab(tab, focus) {
    closePop();
    if (sheetMode()) {            // 放大 + 窄螢幕：分頁就是展開／收起的開關
      var open = !wsEl.classList.contains("panel-collapsed");
      if (open && tab.getAttribute("aria-selected") === "true") { wsEl.classList.add("panel-collapsed"); fitCanvas(); return; }
      wsEl.classList.remove("panel-collapsed");
    }
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
      $("pane-" + t.dataset.tab).hidden = !on;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: "nearest", inline: "center" });
    fitCanvas();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showTab(t); });
    t.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
      if (n === null) return;
      e.preventDefault(); showTab(tabs[(n + tabs.length) % tabs.length], true);
    });
  });
  // 手機上分頁列要貼在固定預覽的正下方：把預覽高度寫進 CSS 變數
  var pv = document.querySelector(".ws-preview");
  function syncPv() { root.style.setProperty("--pvh", pv.offsetHeight + "px"); }
  if (window.ResizeObserver) new ResizeObserver(syncPv).observe(pv); else window.addEventListener("resize", syncPv);
  syncPv();

  /* ---------- 初始化 ---------- */
  var vw = window.innerWidth;
  ls.value = vw < 760 ? 17 : 18;
  // 上方大字的字級由「字級」百分比決定（見 fitHero）
  apply(); checkMissing();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('100px "Davinci Font"').then(function () { layoutText(); draw(); });
    document.fonts.load('600 20px "Nunito"').then(draw).catch(function () {});
    document.fonts.ready.then(function () { layoutText(); draw(); });
  }
  if (vw >= 900) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
})();
