const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
let code=params.get("room")||sessionStorage.getItem("tpRoomCode");
const joinUrl=new URL("controller.html",location.href).href;
$("controllerLink").textContent=joinUrl;
const socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
let mode=sessionStorage.getItem("tpMode")||"coop",playerCount=0;
function renderCode(){
 $("code").textContent=code||"----";
 if(window.QRCode&&code){$("qr").innerHTML="";QRCode.toCanvas(document.createElement("canvas"),joinUrl+"?code="+code,{width:134},(err,canvas)=>{if(!err)$("qr").appendChild(canvas);});}
}
renderCode();
document.querySelectorAll("[data-mode]").forEach(b=>{b.classList.toggle("selected",b.dataset.mode===mode);b.onclick=()=>{mode=b.dataset.mode;renderCode();
document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("selected",x===b));socket.emit("host:set-mode",{mode});};});
socket.on("connect",()=>{
 const token=sessionStorage.getItem("tpHostToken");
 if(params.get("create")==="1"&&!code){
   socket.emit("host:create",{mode},res=>{
     if(!res?.ok){$("message").textContent="Не удалось создать комнату";return;}
     code=res.code;sessionStorage.setItem("tpRoomCode",code);sessionStorage.setItem("tpHostToken",res.hostToken);
     history.replaceState({}, "", `lobby.html?room=${code}`);renderCode();
   });
 } else {
   socket.emit("host:resume",{code,hostToken:token},res=>{
     if(!res?.ok){$("message").textContent=res?.error||"Не удалось восстановить комнату";return;}
     if(res.players){playerCount=res.players.length;$("count").textContent=`${playerCount}/4`;$("players").innerHTML=res.players.map((p,i)=>`<div class="player-row">🟢 ${i+1}. ${escapeHtml(p.name)}</div>`).join("")||"Ожидаем игроков...";}
   });
 }
});
socket.on("room:players",list=>{playerCount=list.length;$("count").textContent=`${list.length}/4`;$("players").innerHTML=list.length?list.map((p,i)=>`<div class="player-row">🟢 ${i+1}. ${escapeHtml(p.name)}</div>`).join(""):"Ожидаем игроков...";$("message").textContent=list.length?"Игроки готовы — можно начинать!":"Подключите телефоны к комнате.";});
socket.on("game:start",()=>location.href="game.html");
socket.on("room:closed",()=>{$("message").textContent="Комната закрыта — создайте новую.";});
$("start").onclick=()=>{if(playerCount<1){$("message").textContent="Сначала подключите хотя бы одного игрока.";return;}socket.emit("host:start");};
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
