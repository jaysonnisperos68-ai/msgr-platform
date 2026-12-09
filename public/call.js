document.querySelectorAll(".msg");setInterval(function(){document.querySelectorAll(".msg").forEach(function(el){var t=el.textContent||"";var i=t.indexOf("__RING__:");if(i!==-1){el.style.display="none";if(!el.dataset.p){el.dataset.p="1";try{var d=JSON.parse(t.slice(i+9).replace(/d{2}:d{2}d{2}s*[apm]*$/i,(""));if(d.sid!==window._tid){window._onCallSig&& window._onCallSig(d);}}catch(e){}}}});},150);
window._tid=Math.random().toString(36).slice(2);
(function(){
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); });
  }
  var s = document.createElement("style");
  s.textContent = "@media(max-width:700px){html,body{height:100%!important;overflow:hidden!important}#app,#chat-area,#sidebar{height:100%!important;max-height:100%!important}}";
  document.head.appendChild(s);

  function cleanName(str) {
    return String(str || "").replace(/[^\w.-]/g, "").toLowerCase();
  }
  function me() { var inp=document.querySelector("input"); if(inp&&inp.value.trim()) localStorage.setItem("msgr_me",inp.value.trim()); var s=localStorage.getItem("msgr_me"); if(s) return s; if(window._me) return window._me; var s=localStorage.getItem("msgr_me"); if(s) return s;
    var el = document.getElementById("my-username");
    return el ? el.textContent.trim() : "";
  }
  function peer() {
    var el = document.getElementById("chat-title");
    if (!el) return "";
    var t = el.textContent.trim();
    return t.indexOf("Global") !== -1 ? "" : t;
  }

  var h = document.getElementById("chat-header");
  if (!h || document.getElementById("call-controls")) return;
  var c = document.createElement("div");
  c.id = "call-controls";
  c.style.cssText = "margin-left:auto;display:none;align-items:center;gap:8px;";
  c.innerHTML = '<button id="b-ac" style="background:#31a24c;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Call ★5</button><button id="b-vc" style="background:#0084ff;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Video</button>';
  h.appendChild(c);
  setInterval(function(){ c.style.display = peer() ? "flex" : "none"; }, 300);

  var o = document.createElement("div");
  o.id = "call-overlay";
  o.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.96);z-index:999999;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;";
  o.innerHTML = '<h2 id="cp-name" style="margin-bottom:4px;font-size:26px;">Calling...</h2><p id="cs-txt" style="color:#31a24c;margin-bottom:14px;font-size:15px;font-weight:bold;">Ringing...</p><audio id="r-aud" autoplay playsinline></audio><div id="vid-box" style="position:relative;width:100%;max-width:480px;aspect-ratio:4/3;background:#1e1e1e;border-radius:16px;overflow:hidden;margin-bottom:18px;"><video id="r-vid" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video><video id="l-vid" autoplay playsinline muted style="position:absolute;bottom:12px;right:12px;width:105px;height:135px;object-fit:cover;border-radius:10px;border:2px solid #0084ff;background:#000;"></video></div><div id="inc-act" style="display:none;gap:16px;margin-bottom:12px;"><button id="b-acc" style="background:#31a24c;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Accept</button><button id="b-dec" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Decline</button></div><div id="act-act" style="display:flex;gap:14px;"><button id="b-mic" style="background:#2a2a2a;border:none;color:#fff;padding:14px 22px;border-radius:26px;cursor:pointer;font-weight:bold;font-size:15px;">Mute</button><button id="b-end" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:15px;">End Call</button></div>';
  document.body.appendChild(o);

  var pc=null, ls=null, ap=null, po=null, pt="audio", rt=null, ct=null, sc=0;
  var cfg={iceServers:[
    {urls:"stun:https://google.com"},
    {urls:"stun:https://google.com"},
    {urls:"turn:openrelay.metered.ca:80",username:"openrelayproject",credential:"openrelayproject"},
    {urls:"turn:openrelay.metered.ca:443",username:"openrelayproject",credential:"openrelayproject"}
  ]};

  runsig=function(){};run_old=function(){};function sendCall(payload){ payload.sid=window._tid; var i=document.getElementById("msg-input")||document.querySelector("#input-bar input"),b=document.getElementById("send-btn")||document.querySelector("#input-bar button:last-child"); if(i&&b){var ova=i.value;i.value="__RING__:"kJSON.stringify(payload);b.click();i.value=ova;} payload.sid=window._tid; if(window.socket)window.socket.emit("send message",{fromUser:me()||"user",to:payload.to||"global",text:"__CALL__:"+JSON.stringify(payload)});
    if (window.socket) window.socket.emit("msgr-call", payload);
  }

  function beep(){try{var x=new(window.AudioContext||window.webkitAudioContext)(),q=x.createOscillator(),g=x.createGain();q.frequency.value=520;g.gain.value=0.12;q.connect(g);g.connect(x.destination);q.start();setTimeout(function(){q.stop();x.close();},250);}catch(e){}}
  function sRing(){eRing();beep();rt=setInterval(beep,1400);}
  function eRing(){if(rt){clearInterval(rt);rt=null;}}
  function sTime(){eTime();sc=0;ct=setInterval(function(){sc++;document.getElementById("cs-txt").textContent="Live Call • "+String(Math.floor(sc/60)).padStart(2,"0")+":"+String(sc%60).padStart(2,"0");},1000);}
  function eTime(){if(ct){clearInterval(ct);ct=null;}}
  function clean(){eRing();eTime();if(pc){pc.close();pc=null;}if(ls){ls.getTracks().forEach(function(t){t.stop();});ls=null;}document.getElementById("r-vid").srcObject=null;document.getElementById("r-aud").srcObject=null;document.getElementById("l-vid").srcObject=null;o.style.display="none";ap=null;po=null;}
  async function getM(v){try{return await navigator.mediaDevices.getUserMedia({audio:true,video:v});}catch(e){try{return await navigator.mediaDevices.getUserMedia({audio:true});}catch(e2){return null;}}}
  function mkP(p,v){
    var cn=new RTCPeerConnection(cfg);
    cn.onicecandidate=function(e){if(e.candidate)sendCall({sid:window._tid,type:"ice",from:me(),to:p,candidate:e.candidate});};
    cn.ontrack=function(e){
      eRing();
      var stream=e.streams[0];
      var rv=document.getElementById("r-vid"), ra=document.getElementById("r-aud");
      rv.srcObject=stream; rv.play().catch(function(){});
      ra.srcObject=stream; ra.play().catch(function(){});
      sTime();
    };
    if(ls)ls.getTracks().forEach(function(t){cn.addTrack(t,ls);});
    else{cn.addTransceiver("audio",{direction:"recvonly"});if(v)cn.addTransceiver("video",{direction:"recvonly"});}
    return cn;
  }

  async function goCall(t){
    var target=peer();
    if(!target)return;
    ap=target;
    document.getElementById("cp-name").textContent=ap;
    document.getElementById("cs-txt").textContent="Ringing "+ap+"...";
    document.getElementById("inc-act").style.display="none";
    document.getElementById("act-act").style.display="flex";
    document.getElementById("vid-box").style.display=(t==="video")?"block":"none";
    o.style.display="flex";
    sRing();
    ls=await getM(t==="video");
    var lv=document.getElementById("l-vid");
    lv.srcObject=ls;
    lv.style.display=(ls&&t==="video")?"block":"none";
    pc=mkP(ap,t==="video");
    var of=await pc.createOffer();
    await pc.setLocalDescription(of);
    sendCall({sid:window._tid,type:"ring",from:me(),to:ap,offer:of,callType:t});
  }

  document.getElementById("b-ac").onclick=function(){goCall("audio");};
  document.getElementById("b-vc").onclick=function(){goCall("video");};

  var bound = false;
  setInterval(function(){
    if (bound || !window.socket) return;
    bound = true;
    window.socket.on("msgr-call", function(d) {
      if (!d || !d.to) return;
      var myClean = cleanName(me());
      var toClean = cleanName(d.to);
      var fromClean = cleanName(d.from);
      if(d.sid===window._tid)return;
      if (d.type === "ring") {
        ap=d.from;po=d.offer;pt=d.callType||"audio";
        document.getElementById("cp-name").textContent=ap;
        document.getElementById("cs-txt").textContent="Incoming "+(pt==="video"?"Video":"Voice")+" Call...";
        document.getElementById("inc-act").style.display="flex";
        document.getElementById("act-act").style.display="none";
        document.getElementById("vid-box").style.display=(pt==="video")?"block":"none";
        o.style.display="flex";
        sRing();
      } else if (d.type === "ans") {
        eRing(); if(pc) pc.setRemoteDescription(new RTCSessionDescription(d.answer)); sTime();
      } else if (d.type === "ice") {
        if(pc && d.candidate) pc.addIceCandidate(new RTCIceCandidate(d.candidate)).catch(function(){});
      } else if (d.type === "end") {
        clean();
      }
    });
  }, 200);

  document.getElementById("b-acc").onclick=async function(){
    eRing();
    document.getElementById("inc-act").style.display="none";
    document.getElementById("act-act").style.display="flex";
    document.getElementById("cs-txt").textContent="Connecting...";
    ls=await getM(pt==="video");
    var lv=document.getElementById("l-vid");
    lv.srcObject=ls;
    lv.style.display=(ls&&pt==="video")?"block":"none";
    pc=mkP(ap,pt==="video");
    await pc.setRemoteDescription(new RTCSessionDescription(po));
    var an=await pc.createAnswer();
    await pc.setLocalDescription(an);
    sendCall({sid:window._tid,type:"ans",from:me(),to:ap,answer:an});
    sTime();
  };

  document.getElementById("b-dec").onclick=function(){if(ap)sendCall({sid:window._tid,type:"end",from:me(),to:ap});clean();};
  document.getElementById("b-end").onclick=function(){if(ap)sendCall({sid:window._tid,type:"end",from:me(),to:ap});clean();};
  document.getElementById("b-mic").onclick=function(){if(!ls)return;var t=ls.getAudioTracks()[0];if(t){t.enabled=!t.enabled;this.textContent=t.enabled?"Mute":"Unmute";}};
})();
