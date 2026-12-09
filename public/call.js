(function(){
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); });
  }
  function cleanId(name) {
    return "msgr_v1_" + String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  function me() { var b = document.querySelectorAll('button'); b.forEach(function(btn){ if(!btn._hk && (btn.textContent.includes('Log In')||btn.textContent.includes('Register'))){ btn._hk=true; btn.addEventListener('click', function(){ var inp=document.querySelector('input'); if(inp&&inp.value.trim()) localStorage.setItem('msgr_me', inp.value.trim()); }); } }); var el = document.querySelector('#sidebar h3, #sidebar .user-name, #my-username'); if (el && el.textContent.trim() && el.textContent.trim() !== 'MSGR') return el.textContent.trim(); if (typeof currentUser !== 'undefined' && currentUser) return currentUser; var inp = document.querySelector('#auth-screen input'); if (inp && inp.value.trim()) localStorage.setItem('msgr_me', inp.value.trim());
    var s = localStorage.getItem("msgr_me");
    if (s) return s;
    var el = document.getElementById("my-username");
    return el ? el.textContent.trim() : "";
  }
  function peerName() {
    var el = document.getElementById("chat-title");
    if (!el) return "";
    var t = el.innerText.split("\n")[0].trim();
    return t.indexOf("Global") !== -1 ? "" : t;
  }

  var h = document.getElementById("chat-header");
  if (!h || document.getElementById("call-controls")) return;
  var c = document.createElement("div");
  c.id = "call-controls";
  c.style.cssText = "margin-left:auto;display:none;align-items:center;gap:8px;"; var tag=document.createElement('span'); tag.id='pjs-tag'; tag.style.cssText='font-size:10px;color:#31a24c;'; c.appendChild(tag);
  c.innerHTML = '<button id="b-ac" style="background:#31a24c;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Call</button><button id="b-vc" style="background:#0084ff;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Video</button>';
  h.appendChild(c);
  setInterval(function(){ c.style.display = peerName() ? 'flex' : 'none'; var tg=document.getElementById('pjs-tag'); if(tg) tg.textContent = myPeerId ? '['+myPeerId.replace('msgr_v1_','')+']' : '[no-id]'; }, 300);

  var o = document.createElement("div");
  o.id = "call-overlay";
  o.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.96);z-index:2147483647;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;";
  o.innerHTML = '<h2 id="cp-name" style="margin-bottom:4px;font-size:26px;">Calling...</h2><p id="cs-txt" style="color:#31a24c;margin-bottom:14px;font-size:15px;font-weight:bold;">Ringing...</p><audio id="r-aud" autoplay playsinline></audio><div id="vid-box" style="position:relative;width:100%;max-width:480px;aspect-ratio:4/3;background:#1e1e1e;border-radius:16px;overflow:hidden;margin-bottom:18px;"><video id="r-vid" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video><video id="l-vid" autoplay playsinline muted style="position:absolute;bottom:12px;right:12px;width:105px;height:135px;object-fit:cover;border-radius:10px;border:2px solid #0084ff;background:#000;"></video></div><div id="inc-act" style="display:none;gap:16px;margin-bottom:12px;"><button id="b-acc" style="background:#31a24c;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Accept</button><button id="b-dec" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Decline</button></div><div id="act-act" style="display:flex;gap:14px;"><button id="b-mic" style="background:#2a2a2a;border:none;color:#fff;padding:14px 22px;border-radius:26px;cursor:pointer;font-weight:bold;font-size:15px;">Mute</button><button id="b-end" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:15px;">End Call</button></div>';
  document.body.appendChild(o);

  var pjs = null, activeCall = null, incomingCall = null, ls = null, rt = null, ct = null, sc = 0, myPeerId = "";

  function beep(){try{var x=new(window.AudioContext||window.webkitAudioContext)(),q=x.createOscillator(),g=x.createGain();q.frequency.value=520;g.gain.value=0.12;q.connect(g);g.connect(x.destination);q.start();setTimeout(function(){q.stop();x.close();},250);}catch(e){}}
  function sRing(){eRing();beep();rt=setInterval(beep,1400);}
  function eRing(){if(rt){clearInterval(rt);rt=null;}}
  function sTime(){eTime();sc=0;ct=setInterval(function(){sc++;document.getElementById("cs-txt").textContent="Live Call • "+String(Math.floor(sc/60)).padStart(2,"0")+":"+String(sc%60).padStart(2,"0");},1000);}
  function eTime(){if(ct){clearInterval(ct);ct=null;}}
  function clean(){
    eRing();eTime();
    if(activeCall){try{activeCall.close();}catch(e){}activeCall=null;}
    if(incomingCall){try{incomingCall.close();}catch(e){}incomingCall=null;}
    if(ls){ls.getTracks().forEach(function(t){t.stop();});ls=null;}
    document.getElementById("r-vid").srcObject=null;
    document.getElementById("r-aud").srcObject=null;
    document.getElementById("l-vid").srcObject=null;
    o.style.display="none";
  }
  async function getM(v){try{return await navigator.mediaDevices.getUserMedia({audio:true,video:v});}catch(e){try{return await navigator.mediaDevices.getUserMedia({audio:true});}catch(e2){return null;}}}

  function attachStream(call, isVideo) {
    activeCall = call;
    call.on("stream", function(remoteStream) {
      eRing();
      var rv = document.getElementById("r-vid"), ra = document.getElementById("r-aud");
      rv.srcObject = remoteStream; rv.muted = false; rv.play().catch(function(){});
      ra.srcObject = remoteStream; ra.muted = false; ra.play().catch(function(){});
      if (remoteStream.getVideoTracks().length > 0 || isVideo) {
        document.getElementById("vid-box").style.display = "block";
      }
      sTime();
    });
    call.on("close", clean);
    call.on("error", clean);
  }

  function initPeerJS() {
    var u = me();
    if (!u || typeof Peer === "undefined") return;
    var id = cleanId(u);
    if (pjs && myPeerId === id) return;
    if (pjs) { try { pjs.destroy(); } catch(e) {} }
    myPeerId = id;
    pjs = new Peer(id, {
      config: {
        iceServers: [
          { urls: "stun:https://google.com" },
          { urls: "stun:https://google.com" }
        ]
      }
    });
    pjs.on("call", function(call) {
      incomingCall = call;
      var callerName = (call.metadata && call.metadata.from) ? call.metadata.from : (peerName() || "Incoming Caller");
      var isVid = call.metadata && call.metadata.callType === "video";
      document.getElementById("cp-name").textContent = callerName;
      document.getElementById("cs-txt").textContent = "Incoming " + (isVid ? "Video" : "Voice") + " Call...";
      document.getElementById("inc-act").style.display = "flex";
      document.getElementById("act-act").style.display = "none";
      document.getElementById("vid-box").style.display = isVid ? "block" : "none";
      o.style.display = "flex";
      sRing();
    });
  }

  var scTag = document.createElement("script");
  scTag.src = "https://unpkg.com";
  scTag.onload = function() {
    initPeerJS();
    setInterval(initPeerJS, 1500);
  };
  document.head.appendChild(scTag);

  async function goCall(t) {
    var target = peerName();
    if (!target) return; if (!pjs) { initPeerJS(); }
    var isVid = (t === "video");
    document.getElementById("cp-name").textContent = target;
    document.getElementById("cs-txt").textContent = "Ringing " + target + "...";
    document.getElementById("inc-act").style.display = "none";
    document.getElementById("act-act").style.display = "flex";
    document.getElementById("vid-box").style.display = isVid ? "block" : "none";
    o.style.display = "flex";
    sRing();
    ls = await getM(isVid);
    var lv = document.getElementById("l-vid");
    lv.srcObject = ls;
    lv.style.display = (ls && isVid) ? "block" : "none";
    var call = pjs.call(cleanId(target), ls || new MediaStream(), { metadata: { from: me() || "Caller", callType: t } });
    if (call) attachStream(call, isVid);
  }

  document.getElementById("b-ac").onclick = function() { goCall("audio"); };
  document.getElementById("b-vc").onclick = function() { goCall("video"); };

  document.getElementById("b-acc").onclick = async function() {
    if (!incomingCall) return;
    eRing();
    var isVid = incomingCall.metadata && incomingCall.metadata.callType === "video";
    document.getElementById("inc-act").style.display = "none";
    document.getElementById("act-act").style.display = "flex";
    document.getElementById("cs-txt").textContent = "Connecting...";
    ls = await getM(isVid);
    var lv = document.getElementById("l-vid");
    lv.srcObject = ls;
    lv.style.display = (ls && isVid) ? "block" : "none";
    incomingCall.answer(ls || undefined);
    attachStream(incomingCall, isVid);
    incomingCall = null;
  };

  document.getElementById("b-dec").onclick = clean;
  document.getElementById("b-end").onclick = clean;
  document.getElementById("b-mic").onclick = function() {
    if (!ls) return;
    var t = ls.getAudioTracks()[0];
    if (t) { t.enabled = !t.enabled; this.textContent = t.enabled ? "Mute" : "Unmute"; }
  };
})();
