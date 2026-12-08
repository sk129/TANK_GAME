const $=id=>document.getElementById(id),socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
const canvas=$("game"),ctx=canvas.getContext("2d"),T=32;
let state=null;
socket.on("connect",()=>socket.emit("host:resume",{code:sessionStorage.getItem("tpRoomCode"),hostToken:sessionStorage.getItem("tpHostToken")},res=>{
 if(!res?.ok){$("gameMessage").hidden=false;$("gameMessage").textContent="НЕ УДАЛОСЬ ПОДКЛЮЧИТЬ ХОСТА";return;}
 if(!state)$("gameMessage").textContent="ЗАГРУЗКА АРЕНЫ...";
}));
socket.on("disconnect",()=>{$("gameMessage").hidden=false;$("gameMessage").textContent="ПЕРЕПОДКЛЮЧЕНИЕ...";});
socket.on("game:snapshot",s=>{state=s;$("gameMessage").hidden=true;$("hud").textContent=`${s.mode==="coop"?"КОМАНДА":"PVP"} · ВОЛНА ${s.wave||1}`;});
socket.on("game:reset",()=>location.href="index.html");
socket.on("room:closed",()=>{$("gameMessage").hidden=false;$("gameMessage").textContent="КОМНАТА ЗАКРЫТА";});
$("exit").onclick=()=>location.href="index.html";
const colors=["#69d17c","#5bb9ed","#efc34d","#c77be5"];
function tank(x,y,dir,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[dir]||0);
 ctx.fillStyle="#17212a";ctx.fillRect(-14,-15,6,30);ctx.fillRect(8,-15,6,30);
 ctx.fillStyle=color;ctx.fillRect(-10,-13,20,26);
 ctx.fillStyle="#e9eadf";ctx.fillRect(-3,-21,6,20);
 ctx.fillStyle="#24343e";ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function draw(){
 ctx.fillStyle="#142b24";ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!state){requestAnimationFrame(draw);return;}
 for(let y=0;y<state.map.length;y++)for(let x=0;x<state.map[y].length;x++){
  const tile=state.map[y][x],px=x*T,py=y*T;
  if(tile===1){ctx.fillStyle="#a85c39";ctx.fillRect(px,py,T,T);ctx.fillStyle="#d58a5c";ctx.fillRect(px,py+13,T,5);ctx.fillRect(px+13,py,T,5);}
  if(tile===2){ctx.fillStyle="#84939e";ctx.fillRect(px,py,T,T);ctx.fillStyle="#b9c5cb";ctx.fillRect(px+3,py+3,26,26);}
 }
 state.players.forEach(p=>{if(p.alive)tank(p.x,p.y,p.dir,colors[p.colorIndex%4]);});
 state.enemies.forEach(e=>{if(e.alive)tank(e.x,e.y,e.dir,"#dc5c4e");});
 state.bullets.forEach(b=>{ctx.fillStyle=b.team==="player"?"#fff0a4":"#ff796b";ctx.beginPath();ctx.arc(b.x,b.y,4,0,Math.PI*2);ctx.fill();});
 state.players.forEach((p,i)=>{ctx.fillStyle="#fff";ctx.font="bold 14px Rajdhani";ctx.fillText(`${p.name}  ♥ ${p.hp}  ★ ${p.score}`,12+i*200,20);});
 if(state.status==="finished"){$("gameMessage").hidden=false;$("gameMessage").textContent=state.winner?`${state.winner} ПОБЕДИЛ!`:"НИЧЬЯ";}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);