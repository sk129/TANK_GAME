const $=id=>document.getElementById(id),socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
const params=new URLSearchParams(location.search),paramCode=params.get("code");
if(paramCode)$("roomCode").value=paramCode;
let keys={up:false,down:false,left:false,right:false,fire:false},joined=false;
function loadSession(){try{return JSON.parse(sessionStorage.getItem("tpPlayerSession")||"null");}catch{return null;}}
function saveSession(s){sessionStorage.setItem("tpPlayerSession",JSON.stringify(s));}
function clearSession(){sessionStorage.removeItem("tpPlayerSession");}
let playerSession=loadSession();
function showPad(name){joined=true;$("joinPanel").hidden=true;$("padPanel").hidden=false;$("playerLabel").textContent=name.toUpperCase();}
function showJoin(err=""){joined=false;$("padPanel").hidden=true;$("joinPanel").hidden=false;$("joinError").textContent=err;}

$("join").onclick=()=>{
 socket.emit("player:join",{code:$("roomCode").value.trim(),name:$("playerName").value.trim()},res=>{
  if(!res?.ok){$("joinError").textContent=res?.error||"Не удалось подключиться";return;}
  playerSession={code:res.code||$("roomCode").value.trim(),playerId:res.playerId,playerToken:res.playerToken,name:res.name};
  saveSession(playerSession);
  showPad(res.name);
 });
};
function send(){if(joined&&socket.connected)socket.emit("player:input",keys);}
document.querySelectorAll("[data-key]").forEach(btn=>{
 const k=btn.dataset.key;
 const down=e=>{e.preventDefault();try{btn.setPointerCapture(e.pointerId);}catch{}if(!keys[k]){keys[k]=true;btn.classList.add("active");send();}};
 const up=e=>{e.preventDefault();if(keys[k]){keys[k]=false;btn.classList.remove("active");send();}};
 btn.addEventListener("pointerdown",down);["pointerup","pointercancel"].forEach(ev=>btn.addEventListener(ev,up));
});
socket.on("connect",()=>{
 $("connection").textContent="ПОДКЛЮЧЕНО";
 const canResume=playerSession&&(joined||!paramCode||paramCode===playerSession.code);
 if(!canResume)return;
 socket.emit("player:resume",{code:playerSession.code,playerId:playerSession.playerId,playerToken:playerSession.playerToken},res=>{
  if(res?.ok){showPad(res.name);return;}
  const wasJoined=joined;
  playerSession=null;clearSession();
  if(wasJoined)showJoin("Соединение потеряно — войдите заново");
 });
});
socket.on("disconnect",()=>{$("connection").textContent="ПЕРЕПОДКЛЮЧЕНИЕ";keys={up:false,down:false,left:false,right:false,fire:false};});
socket.on("room:closed",()=>{playerSession=null;clearSession();showJoin("Хост закрыл комнату");});
