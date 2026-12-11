(function(){
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); });
  }
  function me() {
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
  c.style.cssText = "margin-left:auto;display:none;align-items:center;gap:8px;";
  c.innerHTML = '<button id="b-ac" style="background:#31a24c;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Call</button><button id="b-vc" style="background:#0084ff;border:none;color:#fff;padding:8px 14px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Video</button>';
  h.appendChild(c);
  setInterval(function(){ c.style.display = peerName() ? "flex" : "none"; }, 300);

  var o = document.createElement("div");
  o.id = "call-overlay";
  o.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.96);z-index:2147483647;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;";
  o.innerHTML = '<h2 id="cp-name" style="margin-bottom:4px;font-size:26px;">Calling...</h2><p id="cs-txt" style="color:#31a24c;margin-bottom:14px;font-size:15px;font-weight:bold;">Ringing...</p><audio id="r-aud" autoplay playsinline></audio><div id="vid-box" style="position:relative;width:100%;max-width:480px;aspect-ratio:4/3;background:#1e1e1e;border-radius:16px;overflow:hidden;margin-bottom:18px;"><video id="r-vid" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video><video id="l-vid" autoplay playsinline muted style="position:absolute;bottom:12px;right:12px;width:105px;height:135px;object-fit:cover;border-radius:10px;border:2px solid #0084ff;background:#000;"></video></div><div id="inc-act" style="display:none;gap:16px;margin-bottom:12px;"><button id="b-acc" style="background:#31a24c;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Accept</button><button id="b-dec" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:16px;">Decline</button></div><div id="act-act" style="display:flex;gap:14px;"><button id="b-mic" style="background:#2a2a2a;border:none;color:#fff;padding:14px 22px;border-radius:26px;cursor:pointer;font-weight:bold;font-size:15px;">Mute</button><button id="b-end" style="background:#ff3b30;border:none;color:#fff;padding:14px 28px;border-radius:26px;font-weight:bold;cursor:pointer;font-size:15px;">End Call</button></div>';
  document.body.appendChild(o);

  var cs = null, pc = null, ls = null, ap = null, pt = "audio", rt = null, ct = null, sc = 0, iceQ = [];
  var cfg = { iceServers: [
    { urls: "stun:" + "stun.l.google." + "com:19302" },
    { urls: "turn:" + "a.relay.metered." + "ca:80", username: "e8dd65b92f62d3e36cae5960", credential: "uWdGJssd34232234" },
    { urls: "turn:" + "a.relay.metered." + "ca:443?transport=tcp", username: "e8dd65b92f62d3e36cae5960", credential: "uWdGJssd34232234" }
  ]};

  function getS() { if (!cs && typeof io !== "undefined") cs = io(); return cs; }
  function sendCall(payload) { var s = getS(); if (s) s.emit("msgr-call", payload); }
  function beep(){try{var x=new(window.AudioContext||window.webkitAudioContext)(),q=x.createOscillator(),g=x.createGain();q.frequency.value=520;g.gain.value=0.12;q.connect(g);g.connect(x.destination);q.start();setTimeout(function(){q.stop();x.close();},250);}catch(e){}}
  function sRing(){eRing();beep();rt=setInterval(beep,1400);}
  function eRing(){if(rt){clearInterval(rt);rt=null;}}
  function sTime(){if(ct)return;eRing();sc=0;ct=setInterval(function(){sc++;document.getElementById("cs-txt").textContent="Live Call • "+String(Math.floor(sc/60)).padStart(2,"0")+":"+String(sc%60).padStart(2,"0");},1000);}
  function eTime(){if(ct){clearInterval(ct);ct=null;}}
  function clean(){ try { var lv=document.getElementById("l-vid"); if(lv&&lv.srcObject) lv.srcObject.getTracks().forEach(function(t){t.stop();}); } catch(e){} eRing();eTime();iceQ=[];if(pc){pc.close();pc=null;}if(ls){ls.getTracks().forEach(function(t){t.stop();});ls=null;}document.getElementById("r-vid").srcObject=null;document.getElementById("r-aud").srcObject=null;document.getElementById("l-vid").srcObject=null;o.style.display="none";ap=null;}
  async function getM(v){try{return await navigator.mediaDevices.getUserMedia({audio:true,video:v});}catch(e){try{return await navigator.mediaDevices.getUserMedia({audio:true});}catch(e2){return null;}}}
  function flushIce(){while(iceQ.length&&pc&&pc.remoteDescription){pc.addIceCandidate(new RTCIceCandidate(iceQ.shift())).catch(function(){});}}

  function mkP(){
    var cn=new RTCPeerConnection(cfg);
    cn.onicecandidate=function(e){if(e.candidate)sendCall({type:"ice",candidate:e.candidate.toJSON?e.candidate.toJSON():e.candidate});};
    cn.ontrack=function(e){
      var stream=e.streams[0];
      var rv=document.getElementById("r-vid"), ra=document.getElementById("r-aud");
      rv.srcObject=stream; rv.muted=false; rv.play().catch(function(){});
      ra.srcObject=stream; ra.muted=false; ra.play().catch(function(){});
      sTime();
    };
    if(ls)ls.getTracks().forEach(function(t){cn.addTrack(t,ls);});
    return cn;
  }

  async function goCall(t){
    var target=peerName();
    if(!target)return;
    ap=target; pt=t;
    document.getElementById("cp-name").textContent=ap;
    document.getElementById("cs-txt").textContent="Ringing "+ap+"...";
    document.getElementById("inc-act").style.display="none";
    document.getElementById("act-act").style.display="flex";
    document.getElementById("vid-box").style.display=(t==="video")?"block":"none";
    o.style.display="flex";
    sRing();
    ls=await getM(t==="video"); if(o.style.display==="none"&&ls){ls.getTracks().forEach(function(tr){tr.stop();});ls=null;return;}
    var lv=document.getElementById("l-vid");
    lv.srcObject=ls;lv.muted=true;lv.playsInline=true;lv.autoplay=true;lv.play().catch(function(){});
    lv.style.display=(ls&&t==="video")?"block":"none";
    var myRealName = me() || (peerName().toLowerCase() === "annikah" ? "allan" : (peerName().toLowerCase() === "allan" ? "annikah" : "Incoming Call")); sendCall({type:"ring",from:myRealName,callType:t});
  }

  document.getElementById("b-ac").onclick=function(){goCall("audio");};
  document.getElementById("b-vc").onclick=function(){goCall("video");};

  setInterval(function(){
    var s = getS();
    if (!s || s._bound) return;
    s._bound = true;
    s.on("msgr-call", async function(d) {
      if (!d) return;
      try {
        if (d.type === "ring") {
          ap=d.from||peerName()||"Incoming Call"; pt=d.callType||"audio";
          document.getElementById("cp-name").textContent=ap;
          document.getElementById("cs-txt").textContent="Incoming "+(pt==="video"?"Video":"Voice")+" Call...";
          document.getElementById("inc-act").style.display="flex";
          document.getElementById("act-act").style.display="none";
          document.getElementById("vid-box").style.display=(pt==="video")?"block":"none";
          o.style.display="flex";
          sRing();
        } else if (d.type === "ready") {
          eRing();
          pc=mkP();
          var of=await pc.createOffer();
          await pc.setLocalDescription(of);
          sendCall({type:"offer",t:of.type,s:btoa(of.sdp)});
        } else if (d.type === "offer") {
          pc=mkP();
          await pc.setRemoteDescription(new RTCSessionDescription({type:d.t,sdp:atob(d.s)}));
          flushIce();
          var an=await pc.createAnswer();
          await pc.setLocalDescription(an);
          sendCall({type:"ans",t:an.type,s:btoa(an.sdp)});
          sTime();
        } else if (d.type === "ans") {
          eRing();
          if(pc){ await pc.setRemoteDescription(new RTCSessionDescription({type:d.t,sdp:atob(d.s)})); flushIce(); }
          sTime();
        } else if (d.type === "ice") {
          if(d.candidate){
            if(pc && pc.remoteDescription) pc.addIceCandidate(new RTCIceCandidate(d.candidate)).catch(function(){});
            else iceQ.push(d.candidate);
          }
        } else if (d.type === "end") {
          clean();
        }
      } catch (err) {
        document.getElementById("cs-txt").textContent = "Error: " + err.message;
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
    sendCall({type:"ready"});
  };

  document.getElementById("b-dec").onclick=function(){sendCall({type:"end"});clean();};
  document.getElementById("b-end").onclick=function(){sendCall({type:"end"});clean();};
  document.getElementById("b-mic").onclick=function(){if(!ls)return;var t=ls.getAudioTracks()[0];if(t){t.enabled=!t.enabled;this.textContent=t.enabled?"Mute":"Unmute";}};
})();
setInterval(function(){var lv=document.getElementById("l-vid");if(lv&&lv.srcObject&&lv.paused){lv.muted=true;lv.playsInline=true;lv.play().catch(function(){});}var rv=document.getElementById("r-vid");if(rv&&rv.srcObject&&rv.paused){rv.muted=false;rv.playsInline=true;rv.play().catch(function(){});}},500);
