(function(){
  function plus8(str) {
    const m = String(str).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)$/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = m[3].toUpperCase();
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    h = (h + 8) % 24;
    const newAp = h >= 12 ? "PM" : "AM";
    const h12 = (h % 12) === 0 ? 12 : (h % 12);
    return String(h12).padStart(2, "0") + ":" + min + " " + newAp;
  }

  function scanAndConvert() {
    const box = document.getElementById("messages");
    if (!box) return;
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.dataset.phConverted === "1") continue;
      const raw = node.nodeValue.trim();
      if (/^\d{1,2}:\d{2}\s*[AP]M$/i.test(raw)) {
        const next = plus8(raw);
        if (next) {
          node.nodeValue = node.nodeValue.replace(raw, next);
          parent.dataset.phConverted = "1";
        }
      }
    }
  }

  scanAndConvert();
  setInterval(scanAndConvert, 800);
})();
