(function(){
  var s = document.createElement("style");
  s.textContent = "@media(max-width:700px){html,body{height:100%!important;overflow:hidden!important}#app,#chat-area,#sidebar{height:100%!important;max-height:100%!important}}";
  document.head.appendChild(s);

  var inp = document.getElementById("photo-input");
  if (inp) {
    inp.onchange = function(e) {
      var f = e.target.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function(ev) {
        var img = new Image();
        img.onload = function() {
          var c = document.createElement("canvas"), max = 1024, w = img.width, h = img.height;
          if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
          c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
          socket.emit("chat message", { fromUser: currentUser, to: currentChat, text: "", image: c.toDataURL("image/jpeg", 0.8) });
          inp.value = "";
        };
        img.src = ev.target.result;
      };
      r.readAsDataURL(f);
    };
  }

  var h = document.getElementById("chat-header");
  if (!h || document.getElementById("call-controls")) return;
  var c = document.createElement("div");
  c.id = "call-controls";
  c.style.cssText = "margin-left:auto;display:none;align-items:center;gap:8px;";
  c.innerHTML = '<button id="b-ac" style="background:#2a2a2a;border:none;color:#fff;padding:8px 12px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Call</button><button id="b-vc" style="background:#0084ff;border:none;color:#fff;padding:8px 12px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:bold;">Video</button>';
  h.appendChild(c);

  setInterval(function(){
    c.style.display = (typeof currentChat !== "undefined" && currentChat !== "global") ? "flex" : "none";
  }, 300);

  var o = document.createElement("div");
  o.id = "call-overlay";
  o.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.94);z-index:9999;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;";
  o.innerHTML = '<h2 id="cp-name" style="margin-bottom:4px;font-size:24px;">Calling...</h2><p id="cs-txt" style="color:#31a24c;margin-bottom:14px;font-size:14px;font-weight:bold;">Ringing...</p><div style="position:relative;width:100%;max-width:480px;aspect-ratio:4/3;background:#1e1e1e;border-radius:16px;overflow:hidden;margin-bottom:18px;"><video id="r-vid" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video><video id="l-vid" autoplay playsinline muted style="position:absolute;bottom:12px;right:12px;width:105px;height:135px;object-fit:cover;border-radius:10px;border:2px solid #0084ff;background:#000;"></video></div><div id="inc-act" style="display:none;gap:14px;margin-bottom:12px;"><button id="b-acc" style="background:#31a24c;border:none;color:#fff;padding:12px 24px;border-radius:24px;font-weight:bold;cursor:pointer;font-size:15px;">Accept</button><button id="b-dec" style="background:#ff3b30;border:none;color:#fff;padding:12px 24px;border-radius:24px;font-weight:bold;cursor:pointer;font-size:15px;">Decline</button></div><div id="act-act" style="display:flex;gap:12px;"><button id="b-mic" style="background:#2a2a2a;border:none;color:#fff;padding:12px 18px;border-radius:24px;cursor:pointer;font-weight:bold;">Mute</button><button id="b-end" style="background:#ff3b30;border:none;color:#fff;padding:12px 24px;border-radius:24px;font-weight:bold;cursor:pointer;">End Call</button></div>';
  document.body.appendChild(o);

  var pc=null, ls=null, ap=null, po=null, pt="video", rt=null, ct=null, sc=0;
  var cfg={iceServers:[{urls:"stun:https://google.com"}]};

  function beep(){try{var x=new(window.AudioContext||window.webkitAudioContext)(),q=x.createOscillator(),g=x.createGain();q.frequency.value=440;g.gain.value=0.08;q.connect(g);g.connect(x.destination);q.start();setTimeout(function(){q.stop();x.close();},250);}catch(e){}}
  function sRing(){eRing();beep();rt=setInterval(beep,1500);}
  function eRing(){if(rt){clearInterval(rt);rt=null;}}
  function sTime(){eTime();sc=0;ct=setInterval(function(){sc++;document.getElementById("cs-txt").textContent="Live Call • "+String(Math.floor(sc/60)).padStart(2,"0")+":"+String(sc%60).padStart(2,"0");},1000);}
  function eTime(){if(ct){clearInterval(ct);ct=null;}}
  function clean(){eRing();eTime();if(pc){pc.close();pc=null;}if(ls){ls.getTracks().forEach(function(t){t.stop();});ls=null;}document.getElementById("r-vid").srcObject=null;document.getElementById("l-vid").srcObject=null;o.style.display="none";ap=null;po=null;}
  async function getM(v){try{return await navigator.mediaDevices.getUserMedia({audio:true,video:v});}catch(e){try{return await navigator.mediaDevices.getUserMedia({audio:true});}catch(e2){return null;}}}
  function mkP(p,v){var cn=new RTCPeerConnection(cfg);cn.onicecandidate=function(e){if(e.candidate)socket.emit("ice-candidate",{to:p,candidate:e.candidate});};cn.ontrack=function(e){eRing();var rv=document.getElementById("r-vid");rv.srcObject=e.streams[0];rv.play().catch(function(){});sTime();};if(ls)ls.getTracks().forEach(function(t){cn.addTrack(t,ls);});else{cn.addTransceiver("audio",{direction:"recvonly"});if(v)cn.addTransceiver("video",{direction:"recvonly"});}return cn;}

  async function goCall(t){
    if(currentChat==="global")return;
    ap=currentChat;
    document.getElementById("cp-name").textContent=ap;
    document.getElementById("cs-txt").textContent="Ringing...";
    document.getElementById("inc-act").style.display="none";
    document.getElementById("act-act").style.display="flex";
    o.style.display="flex";
    sRing();
    ls=await getM(t==="video");
    var lv=document.getElementById("l-vid");
    lv.srcObject=ls;
    lv.style.display=(ls&&t==="video")?"block":"none";
    pc=mkP(ap,t==="video");
    var of=await pc.createOffer();
    await pc.setLocalDescription(of);
    socket.emit("call-user",{from:currentUser,to:ap,offer:of,callType:t});
  }

  document.getElementById("b-ac").onclick=function(){goCall("audio");};
  document.getElementById("b-vc").onclick=function(){goCall("video");};

  socket.on("incoming-call",function(d){
    if(!d.to || d.to.toLowerCase()!==currentUser.toLowerCase()) return;
    ap=d.from;po=d.offer;pt=d.callType||"video";
    document.getElementById("cp-name").textContent=d.from;
    document.getElementById("cs-txt").textContent="Incoming "+pt+" call...";
    document.getElementById("inc-act").style.display="flex";
    document.getElementById("act-act").style.display="none";
    o.style.display="flex";
    sRing();
  });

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
    socket.emit("answer-call",{to:ap,answer:an});
    sTime();
  };

  document.getElementById("b-dec").onclick=function(){if(ap)socket.emit("end-call",{to:ap});clean();};
  document.getElementById("b-end").onclick=function(){if(ap)socket.emit("end-call",{to:ap});clean();};
  document.getElementById("b-mic").onclick=function(){if(!ls)return;var t=ls.getAudioTracks()[0];if(t){t.enabled=!t.enabled;this.textContent=t.enabled?"Mute":"Unmute";}};
  socket.on("call-answered",async function(d){if(d.to&&d.to.toLowerCase()!==currentUser.toLowerCase())return;eRing();if(pc)await pc.setRemoteDescription(new RTCSessionDescription(d.answer));sTime();});
  socket.on("ice-candidate",async function(d){if(d.to&&d.to.toLowerCase()!==currentUser.toLowerCase())return;if(pc&&d.candidate)try{await pc.addIceCandidate(new RTCIceCandidate(d.candidate));}catch(e){}});
  socket.on("call-ended",function(d){if(d&&d.to&&d.to.toLowerCase()!==currentUser.toLowerCase())return;clean();});
})();
