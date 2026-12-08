const $=id=>document.getElementById(id);
const canvas=$("preview"),ctx=canvas.getContext("2d");
function drawPreview(){
 const s=32;ctx.fillStyle="#173127";ctx.fillRect(0,0,640,420);
 for(let y=0;y<13;y++)for(let x=0;x<20;x++){
  if((x*7+y*11)%13===0){ctx.fillStyle="#a85d3b";ctx.fillRect(x*s,y*s,s,s);ctx.fillStyle="#d38a5a";ctx.fillRect(x*s,y*s+13,s,5);}
 }
 function tank(x,y,c){ctx.fillStyle=c;ctx.fillRect(x-12,y-14,24,28);ctx.fillStyle="#17212a";ctx.fillRect(x-16,y-15,5,30);ctx.fillRect(x+11,y-15,5,30);ctx.fillStyle="#e8e9dc";ctx.fillRect(x-3,y-23,6,22);ctx.fillStyle="#24323a";ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill();}
 tank(155,300,"#6bd27b");tank(250,300,"#e8bd4e");tank(470,115,"#d75d50");tank(530,230,"#d75d50");
 ctx.fillStyle="#fff2a8";[[190,275],[285,275],[470,160]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();});
}
drawPreview();
if(window.TANK_PARTY_SERVER)fetch(window.TANK_PARTY_SERVER+"/health",{mode:"no-cors"}).catch(()=>{});
$("create").onclick=()=>{location.href="lobby.html?create=1";};
