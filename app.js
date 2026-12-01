(function () {
  function $(id) { return document.getElementById(id); }
  var ed = $("ed"), lb = $("lb"), sz = $("sz"), szn = $("szn"), tr = $("tr"), trn = $("trn");
  var ls = $("ls"), lsn = $("lsn"), mr = $("mr"), fl = $("fl"), mrWrap = $("mrWrap"), warn = $("warn");
  var root = document.documentElement;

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
  function layoutText() { sizeAside(); fitText(ed, +sz.value); fitText(lb, +ls.value); fit(ed); fit(lb); }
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
    root.style.setProperty("--size", sz.value + "px");
    root.style.setProperty("--track", (tr.value / 1000) + "em");
    if (document.activeElement !== szn) szn.value = sz.value;
    if (document.activeElement !== trn) trn.value = tr.value;
    [ed, lb].forEach(function (el) { el.classList.toggle("flip", s.flipped); el.classList.toggle("mirror", s.rtl); });
    fl.textContent = s.flipped ? "翻回鏡像字形" : "水平翻轉（變正常字形）";
    mr.disabled = s.flipped;
    mrWrap.classList.toggle("disabled", s.flipped);
    if (document.activeElement !== lsn) lsn.value = ls.value;
    layoutText(); draw();
  }

  fl.addEventListener("click", function () {
    fl.setAttribute("aria-pressed", fl.getAttribute("aria-pressed") === "true" ? "false" : "true");
    apply();
  });
  [sz, tr, mr, ls].forEach(function (el) { el.addEventListener("input", apply); });
  function bindNumber(num, range) {
    num.addEventListener("input", function () {
      if (num.value === "" || num.value === "-") return;
      var v = Math.max(+range.min, Math.min(+range.max, parseInt(num.value, 10)));
      if (!isNaN(v)) { range.value = v; apply(); }
    });
    num.addEventListener("blur", function () { num.value = range.value; });
    num.addEventListener("keydown", function (e) { if (e.key === "Enter") num.blur(); });
  }
  bindNumber(szn, sz); bindNumber(trn, tr); bindNumber(lsn, ls);
  ed.addEventListener("input", function () { checkMissing(); layoutText(); draw(); });
  lb.addEventListener("input", function () {
    if (/[\r\n]/.test(lb.value)) lb.value = lb.value.replace(/[\r\n]+/g, " ");   // 署名固定單行
    checkMissing(); layoutText();
  });
  lb.addEventListener("keydown", function (e) { if (e.key === "Enter") e.preventDefault(); });
  window.addEventListener("resize", layoutText);
  document.querySelectorAll(".chips button").forEach(function (b) {
    b.addEventListener("click", function () { ed.value = b.dataset.t; checkMissing(); layoutText(); draw(); ed.focus(); });
  });

  /* ---------- 做成圖片 ---------- */
  var cv = $("cv"), ctx = cv.getContext("2d"), msg = $("msg");
  var BG = [["#EDE8DF", "米色"], ["#F5F2EC", "淺米"], ["#548EB8", "鋼藍"], ["#2C3A4A", "深藍灰"], ["#D9D3C7", "灰米"]];
  var FG = [["#2C3A4A", "深藍灰"], ["#F5F2EC", "淺米"], ["#C66240", "磚橘"]];
  var RATIO = { "1:1": [1080, 1080], "4:5": [1080, 1350], "9:16": [1080, 1920] };
  var st = { img: null, imgUrl: null, ratio: "1:1", bg: BG[0][0], fg: FG[0][0], pct: 14, x: .5, y: .5, credit: true };

  function swatches(host, list, key) {
    list.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.style.background = c[0]; b.setAttribute("aria-label", c[1]);
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function () {
        st[key] = c[0];
        host.querySelectorAll(".sw").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true"); draw();
      });
      host.appendChild(b);
    });
  }
  swatches($("bgSw"), BG, "bg"); swatches($("fgSw"), FG, "fg");

  // 色碼輸入：#RGB 或 #RRGGBB（有沒有 # 都可以），也可以用選色器
  function normHex(v) {
    v = v.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.replace(/./g, "$&$&");
    return /^[0-9a-fA-F]{6}$/.test(v) ? "#" + v.toUpperCase() : null;
  }
  function bindColor(key, host, hexEl, pickEl) {
    function setColor(hex) {
      st[key] = hex; hexEl.value = hex; pickEl.value = hex.toLowerCase();
      var hit = false;
      host.querySelectorAll(".sw").forEach(function (s, i) {
        var list = key === "bg" ? BG : FG, on = list[i][0].toUpperCase() === hex;
        s.setAttribute("aria-pressed", on ? "true" : "false"); if (on) hit = true;
      });
      draw();
    }
    hexEl.addEventListener("input", function () {
      var n = normHex(hexEl.value);
      hexEl.classList.toggle("bad", !n && hexEl.value.trim() !== "");
      if (n) { st[key] = n; pickEl.value = n.toLowerCase(); host.querySelectorAll(".sw").forEach(function (s, i) { var list = key === "bg" ? BG : FG; s.setAttribute("aria-pressed", list[i][0].toUpperCase() === n ? "true" : "false"); }); draw(); }
    });
    hexEl.addEventListener("blur", function () { hexEl.value = st[key].toUpperCase(); hexEl.classList.remove("bad"); });
    pickEl.addEventListener("input", function () { setColor(pickEl.value.toUpperCase()); });
    host.addEventListener("click", function () { hexEl.value = st[key].toUpperCase(); pickEl.value = st[key].toLowerCase(); hexEl.classList.remove("bad"); });
    hexEl.value = st[key].toUpperCase(); pickEl.value = st[key].toLowerCase();
  }
  bindColor("bg", $("bgSw"), $("bgHex"), $("bgPick"));
  bindColor("fg", $("fgSw"), $("fgHex"), $("fgPick"));

  document.querySelectorAll("[data-r]").forEach(function (b) {
    b.addEventListener("click", function () {
      st.ratio = b.dataset.r;
      document.querySelectorAll("[data-r]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
  });
  $("ps").addEventListener("input", function (e) { st.pct = +e.target.value; draw(); });
  $("cr").addEventListener("change", function (e) { st.credit = e.target.checked; draw(); });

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
    if (st.img) ctx.drawImage(st.img, 0, 0, W, H); else { ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H); }

    var s = state(), base = st.pct / 100 * W;
    var seqs = ed.value.split("\n").map(function (l) { var a = Array.from(l); return s.rtl ? a.reverse() : a; });
    ctx.font = base + 'px "Davinci Font", "Noto Sans TC", sans-serif';
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.fillStyle = st.fg;
    var track = tr.value / 1000 * base, lineH = base * 1.25, widths = [], maxW = 0;
    seqs.forEach(function (a) {
      var w = 0; a.forEach(function (ch) { w += ctx.measureText(ch).width + track; });
      if (a.length) w -= track; widths.push(w); if (w > maxW) maxW = w;
    });
    var k = maxW > W * .9 ? W * .9 / maxW : 1;     // 太寬就整體縮小，不會被切掉
    ctx.save();
    ctx.translate(st.x * W, st.y * H); ctx.scale(s.flipped ? -k : k, k);
    var top = -(seqs.length * lineH) / 2;
    seqs.forEach(function (a, i) {
      var x = -widths[i] / 2, y = top + i * lineH + lineH / 2 + base * .33;
      a.forEach(function (ch) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + track; });
    });
    ctx.restore();

    if (st.credit) {
      ctx.font = "600 " + Math.round(W * .022) + 'px "Nunito", "Noto Sans TC", sans-serif';
      ctx.textAlign = "center"; ctx.fillStyle = st.fg; ctx.globalAlpha = .7;
      ctx.fillText("© 2026 Triple.Cell_illustration × Lurn Creative Ltd.", W / 2, H - W * .035);
      ctx.globalAlpha = 1;
    }
  }

  var drag = false;
  function move(e) {
    var r = cv.getBoundingClientRect();
    st.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    st.y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    draw();
  }
  cv.addEventListener("pointerdown", function (e) { drag = true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove", function (e) { if (drag) move(e); });
  ["pointerup", "pointercancel"].forEach(function (ev) { cv.addEventListener(ev, function () { drag = false; }); });

  function say(t) { msg.textContent = t; }
  $("dl").addEventListener("click", function () {
    cv.toBlob(function (b) {
      if (!b) { say("無法產生圖片，請換一張照片再試。"); return; }
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "davinci-font.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      say("已下載。");
    }, "image/png");
  });
  $("sh").addEventListener("click", function () {
    cv.toBlob(function (b) {
      if (!b) { say("無法產生圖片，請換一張照片再試。"); return; }
      var f = new File([b], "davinci-font.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: "Davinci Font" }).catch(function () {});
      } else if (navigator.share) {
        navigator.share({ title: "Davinci Font", url: location.href }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () { say("已複製網站連結，這個瀏覽器不支援直接分享圖片，請先下載圖片。"); });
      } else { say("這個瀏覽器不支援分享，請先下載圖片。"); }
    }, "image/png");
  });

  /* ---------- 初始化 ---------- */
  var vw = window.innerWidth;
  sz.max = vw < 760 ? 140 : 260;
  ls.value = vw < 760 ? 17 : 18;
  sz.value = vw < 760 ? Math.max(44, Math.round(vw / 6.5)) : Math.min(150, Math.round(vw / 8));
  apply(); checkMissing();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('100px "Davinci Font"').then(function () { layoutText(); draw(); });
    document.fonts.load('600 20px "Nunito"').then(draw).catch(function () {});
    document.fonts.ready.then(function () { layoutText(); draw(); });
  }
  if (vw >= 900) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
})();
