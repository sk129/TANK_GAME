const $=id=>document.getElementById(id),socket=io(window.TANK_PARTY_SERVER,{transports:["websocket","polling"],reconnection:true});
const canvas=$("game"),ctx=canvas.getContext("2d"),T=32,INTERP_DELAY=85;
let snapshots=[],currentMap=null,serverOffset=null,renderTime=null,lastFrame=performance.now(),lastHud="",hasState=false;
socket.on("connect",()=>socket.emit("host:resume",{code:sessionStorage.getItem("tpRoomCode"),hostToken:sessionStorage.getItem("tpHostToken")},res=>{
 if(!res?.ok){$("gameMessage").hidden=false;$("gameMessage").textContent="НЕ УДАЛОСЬ ПОДКЛЮЧИТЬ ХОСТА";return;}
 if(!hasState)$("gameMessage").textContent="ЗАГРУЗКА АРЕНЫ...";
}));
socket.on("disconnect",()=>{$("gameMessage").hidden=false;$("gameMessage").textContent="ПЕРЕПОДКЛЮЧЕНИЕ...";});
socket.on("game:snapshot",s=>{
 if(s.map)currentMap=s.map;
 const now=performance.now(),prev=snapshots[snapshots.length-1];
 if(prev&&s.t<prev.t){snapshots=[];serverOffset=null;renderTime=null;}
 const sampleOffset=s.t-now;
 serverOffset=serverOffset===null?sampleOffset:serverOffset+(sampleOffset-serverOffset)*0.12;
 if(renderTime===null)renderTime=s.t-INTERP_DELAY;
 snapshots.push(s);
 if(snapshots.length>24)snapshots.shift();
 hasState=true;
 $("gameMessage").hidden=true;
 const hud=`${s.mode==="coop"?"КОМАНДА":"PVP"} · ВОЛНА ${s.wave||1}`;
 if(hud!==lastHud){lastHud=hud;$("hud").textContent=hud;}
});
socket.on("game:reset",()=>location.href="index.html");
socket.on("room:closed",()=>{$("gameMessage").hidden=false;$("gameMessage").textContent="КОМНАТА ЗАКРЫТА";});
$("exit").onclick=()=>location.href="index.html";
const colors=["#69d17c","#5bb9ed","#efc34d","#c77be5"];
function interpList(listA,listB,alpha,maxJump=80){
 const mapA=new Map(listA.map(item=>[item.id,item]));
 return listB.map(b=>{
  const a=mapA.get(b.id);
  if(!a||(a.alive===false&&b.alive)||Math.hypot(b.x-a.x,b.y-a.y)>maxJump)return b;
  return {...b,x:a.x+(b.x-a.x)*alpha,y:a.y+(b.y-a.y)*alpha};
 });
}
function getRenderState(now){
 const dtMs=Math.min(now-lastFrame,100);lastFrame=now;
 if(!snapshots.length||!currentMap)return null;
 renderTime+=dtMs;
 const targetTime=now+serverOffset-INTERP_DELAY,drift=targetTime-renderTime;
 if(Math.abs(drift)>250)renderTime=targetTime;else renderTime+=drift*0.06;
 if(snapshots.length===1||renderTime<=snapshots[0].t)return snapshots[0];
 const last=snapshots[snapshots.length-1];
 if(renderTime>=last.t)return last;
 for(let i=0;i<snapshots.length-1;i++){
  const a=snapshots[i],b=snapshots[i+1];
  if(renderTime>=a.t&&renderTime<=b.t){
   const span=b.t-a.t,alpha=span>0?Math.max(0,Math.min(1,(renderTime-a.t)/span)):1;
   if(i>1)snapshots.splice(0,i-1);
   return {...b,players:interpList(a.players,b.players,alpha),enemies:interpList(a.enemies,b.enemies,alpha),bullets:interpList(a.bullets,b.bullets,alpha)};
  }
 }
 return last;
}
function tank(x,y,dir,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[dir]||0);
 ctx.fillStyle="#17212a";ctx.fillRect(-14,-15,6,30);ctx.fillRect(8,-15,6,30);
 ctx.fillStyle=color;ctx.fillRect(-10,-13,20,26);
 ctx.fillStyle="#e9eadf";ctx.fillRect(-3,-21,6,20);
 ctx.fillStyle="#24343e";ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function draw(now=performance.now()){
 ctx.fillStyle="#142b24";ctx.fillRect(0,0,canvas.width,canvas.height);
 const state=getRenderState(now);
 if(!state){requestAnimationFrame(draw);return;}
 for(let y=0;y<currentMap.length;y++)for(let x=0;x<currentMap[y].length;x++){
  const tile=currentMap[y][x],px=x*T,py=y*T;
  if(tile===1){ctx.fillStyle="#a85c39";ctx.fillRect(px,py,T,T);ctx.fillStyle="#d58a5c";ctx.fillRect(px,py+13,T,5);ctx.fillRect(px+13,py,T,5);}
  if(tile===2){ctx.fillStyle="#84939e";ctx.fillRect(px,py,T,T);ctx.fillStyle="#b9c5cb";ctx.fillRect(px+3,py+3,26,26);}
 }
 state.players.forEach(p=>{if(p.alive)tank(p.x,p.y,p.dir,colors[p.colorIndex%4]);});
 state.enemies.forEach(e=>{if(e.alive)tank(e.x,e.y,e.dir,"#dc5c4e");});
 state.bullets.forEach(b=>{ctx.fillStyle=b.team==="player"?"#fff0a4":"#ff796b";ctx.beginPath();ctx.arc(b.x,b.y,4,0,Math.PI*2);ctx.fill();});
 ctx.fillStyle="#fff";ctx.font="bold 14px Rajdhani,Arial,sans-serif";
 state.players.forEach((p,i)=>{ctx.fillText(`${p.name}  ♥ ${p.hp}  ★ ${p.score}`,12+i*200,20);});
 if(state.status==="finished"){$("gameMessage").hidden=false;$("gameMessage").textContent=state.winner?`${state.winner} ПОБЕДИЛ!`:"НИЧЬЯ";}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);