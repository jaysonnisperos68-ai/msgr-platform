(function(){
  var lastTypingTxt = "";
  setInterval(function(){
    var ind = document.getElementById("typing-indicator");
    var inp = document.querySelector("input[placeholder*='Type'], input[placeholder*='typing'], #input-bar input[type='text']");
    if (!inp) return;
    if (!inp.dataset.origPlaceholder) inp.dataset.origPlaceholder = inp.placeholder || "Type a message...";

    var txt = ind ? (ind.innerText || ind.textContent || "").trim() : "";
    if (txt) {
      if (inp.placeholder !== txt) inp.placeholder = txt;
      lastTypingTxt = txt;
    } else if (lastTypingTxt) {
      inp.placeholder = inp.dataset.origPlaceholder;
      lastTypingTxt = "";
    }
  }, 150);
})();
