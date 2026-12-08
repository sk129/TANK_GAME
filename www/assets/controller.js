const $=id=>document.getElementById(id),socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
const params=new URLSearchParams(location.search);if(params.get("code"))$("roomCode").value=params.get("code");
let keys={up:false,down:false,left:false,right:false,fire:false},joined=false;
$("join").onclick=()=>{
 socket.emit("player:join",{code:$("roomCode").value.trim(),name:$("playerName").value.trim()},res=>{
  if(!res?.ok){$("joinError").textContent=res?.error||"Не удалось подключиться";return;}
  joined=true;$("joinPanel").hidden=true;$("padPanel").hidden=false;$("playerLabel").textContent=res.name.toUpperCase();
 });
};
function send(){if(joined&&socket.connected)socket.emit("player:input",keys);}
document.querySelectorAll("[data-key]").forEach(btn=>{
 const k=btn.dataset.key;
 const down=e=>{e.preventDefault();keys[k]=true;btn.classList.add("active");send();};
 const up=e=>{e.preventDefault();keys[k]=false;btn.classList.remove("active");send();};
 btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(ev=>btn.addEventListener(ev,up));
});
socket.on("connect",()=>$("connection").textContent="ПОДКЛЮЧЕНО");
socket.on("disconnect",()=>{$("connection").textContent="ПЕРЕПОДКЛЮЧЕНИЕ";keys={up:false,down:false,left:false,right:false,fire:false};});
socket.on("room:closed",()=>{joined=false;$("padPanel").hidden=true;$("joinPanel").hidden=false;$("joinError").textContent="Хост закрыл комнату";});
