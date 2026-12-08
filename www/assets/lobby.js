const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
let code=params.get("room")||(params.get("create")==="1"?null:sessionStorage.getItem("tpRoomCode"));
const joinUrl=new URL("controller.html",location.href).href;
$("controllerLink").textContent=joinUrl;
if(!code)$("message").textContent="Подключение к серверу (первый запуск может занять до 60 сек)...";
const socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
let mode=sessionStorage.getItem("tpMode")||"coop",playerCount=0;
function renderCode(){
 $("code").textContent=code||"----";
 if(window.QRCode&&code){$("qr").innerHTML="";QRCode.toCanvas(document.createElement("canvas"),joinUrl+"?code="+code,{width:134},(err,canvas)=>{if(!err)$("qr").appendChild(canvas);});}
}
function syncModeButtons(){
 document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("selected",b.dataset.mode===mode));
}
function renderPlayers(list){
 playerCount=list.length;$("count").textContent=`${list.length}/4`;
 $("players").innerHTML=list.length?list.map((p,i)=>`<div class="player-row">🟢 ${i+1}. ${escapeHtml(p.name)}</div>`).join(""):"Ожидаем игроков...";
 $("message").textContent=list.length?"Игроки готовы — можно начинать!":"Подключите телефоны к комнате.";
}
renderCode();
syncModeButtons();
document.querySelectorAll("[data-mode]").forEach(b=>{b.onclick=()=>{mode=b.dataset.mode;sessionStorage.setItem("tpMode",mode);renderCode();
syncModeButtons();socket.emit("host:set-mode",{mode});};});
socket.on("connect",()=>{
 const token=sessionStorage.getItem("tpHostToken");
 if(params.get("create")==="1"&&!code){
   socket.emit("host:create",{mode},res=>{
     if(!res?.ok){$("message").textContent="Не удалось создать комнату";return;}
     code=res.code;mode=res.mode||mode;
     sessionStorage.setItem("tpRoomCode",code);sessionStorage.setItem("tpHostToken",res.hostToken);sessionStorage.setItem("tpMode",mode);
     history.replaceState({}, "", `lobby.html?room=${code}`);renderCode();syncModeButtons();
     $("message").textContent="Подключите телефоны к комнате.";
   });
 } else {
   socket.emit("host:resume",{code,hostToken:token},res=>{
     if(!res?.ok){$("message").textContent=res?.error||"Не удалось восстановить комнату";return;}
     mode=res.mode||mode;sessionStorage.setItem("tpMode",mode);syncModeButtons();
     if(res.players)renderPlayers(res.players);
   });
 }
});
socket.on("room:players",renderPlayers);
socket.on("game:start",()=>location.href="game.html");
socket.on("room:closed",()=>{$("message").textContent="Комната закрыта — создайте новую.";});
$("start").onclick=()=>{if(playerCount<1){$("message").textContent="Сначала подключите хотя бы одного игрока.";return;}socket.emit("host:start");};
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
