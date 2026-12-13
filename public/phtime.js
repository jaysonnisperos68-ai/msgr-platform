(function(){
  function utcClockToManila(str) {
    const m = String(str).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?$/i);
    if (!m) return "";
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = (m[3] || "").toUpperCase();
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    h = (h + 8) % 24;
    const newAp = h >= 12 ? "PM" : "AM";
    const h12 = (h % 12) === 0 ? 12 : (h % 12);
    return String(h12).padStart(2, "0") + ":" + min + " " + newAp;
  }

  function formatManila(raw) {
    if (!raw) return "";
    if (typeof raw === "number") {
      return new Date(raw).toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hour12: true });
    }
    const s = String(raw).trim();
    if (/^\d{1,2}:\d{2}/.test(s) && !s.includes("-") && !s.includes("T")) {
      return utcClockToManila(s);
    }
    const d = new Date(/[zZ]|[+\-]\d{2}:?\d{2}$/.test(s) ? s : s + "Z");
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hour12: true });
  }

  function fixAllDomTimes() {
    document.querySelectorAll("#messages .msg").forEach(el => {
      if (el.dataset.phFixed === "1") return;
      const sideSpan = el.querySelector(".msgr-side-meta > span");
      if (sideSpan && sideSpan.textContent.trim()) {
        const conv = formatManila(sideSpan.textContent.trim());
        if (conv) sideSpan.textContent = conv;
      }
      const timeEl = el.querySelector(".msg-time");
      if (timeEl && timeEl.firstChild && timeEl.firstChild.nodeType === 3) {
        const rawTxt = timeEl.firstChild.nodeValue.trim();
        const conv = formatManila(rawTxt);
        if (conv) timeEl.firstChild.nodeValue = conv + " ";
      }
      el.dataset.phFixed = "1";
    });
  }

  fixAllDomTimes();
  setInterval(fixAllDomTimes, 1000);
})();
