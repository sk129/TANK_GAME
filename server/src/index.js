const express=require("express");
const http=require("http");
const {Server}=require("socket.io");
const {TICK_RATE,SNAPSHOT_RATE}=require("./config");
const {createRoom,joinRoom,getRoom,removePlayer,removeRoom}=require("./rooms");
const {makeGame,tick,snapshot}=require("./engine");

const app=express(),server=http.createServer(app);
const allowed=(process.env.SITE_ORIGIN||"*").split(",").map(s=>s.trim());
const io=new Server(server,{cors:{origin:allowed.includes("*")?"*":allowed,methods:["GET","POST"]},transports:["websocket","polling"]});
app.get("/health",(_,res)=>res.json({ok:true,service:"tank-party-server",rooms:require("./rooms").rooms.size}));
app.get("/",(_,res)=>res.send("TANK PARTY game server is online"));

function emitLobby(room){
  io.to(room.host).emit("room:players",[...room.players.values()].map(p=>({id:p.id,name:p.name})));
  io.to(room.code).emit("room:update",{count:room.players.size,mode:room.mode});
}
io.on("connection",socket=>{
  socket.on("host:create",(data={},cb)=>{
    const room=createRoom(socket.id,data.mode);
    socket.join(room.code);socket.data.role="host";socket.data.room=room.code;
    cb?.({ok:true,code:room.code,mode:room.mode,hostToken:room.hostToken});
  });
  socket.on("host:resume",(data={},cb)=>{
    const room=getRoom(data.code);
    if(!room || !data.hostToken || data.hostToken!==room.hostToken) return cb?.({ok:false,error:"Не удалось восстановить комнату"});
    room.host=socket.id;socket.join(room.code);socket.data.role="host";socket.data.room=room.code;
    cb?.({ok:true,code:room.code,mode:room.mode,players:[...room.players.values()].map(p=>({id:p.id,name:p.name}))});
    emitLobby(room);
  });
  socket.on("player:join",(data={},cb)=>{
    const room=getRoom(data.code),result=joinRoom(room,data.name,socket.id);
    if(result.error)return cb?.({ok:false,error:result.error});
    const p=result.player;socket.join(room.code);socket.data.role="player";socket.data.room=room.code;socket.data.playerId=p.id;
    cb?.({ok:true,playerId:p.id,name:p.name,mode:room.mode});
    emitLobby(room);
  });
  socket.on("host:set-mode",({mode}={})=>{
    const room=getRoom(socket.data.room);
    if(!room||room.host!==socket.id||room.game)return;
    if(["coop","pvp"].includes(mode))room.mode=mode;
    emitLobby(room);
  });
  socket.on("host:start",()=>{
    const room=getRoom(socket.data.room);
    if(!room||room.host!==socket.id||room.game)return;
    makeGame(room);io.to(room.code).emit("game:start",{mode:room.mode});emitLobby(room);
  });
  socket.on("player:input",input=>{
    const room=getRoom(socket.data.room);
    if(!room||!room.game||socket.data.role!=="player")return;
    const p=room.game.players.find(p=>p.id===socket.data.playerId);
    if(!p)return;
    p.input={up:!!input?.up,down:!!input?.down,left:!!input?.left,right:!!input?.right,fire:!!input?.fire};
  });
  socket.on("host:restart",()=>{
    const room=getRoom(socket.data.room);
    if(!room||room.host!==socket.id)return;
    room.game=null;io.to(room.code).emit("game:reset");emitLobby(room);
  });
  socket.on("disconnect",()=>{
    const code=socket.data.room,room=getRoom(code);if(!room)return;
    if(room.host===socket.id){room.host=null;return;}
    if(socket.data.playerId){removePlayer(room,socket.data.playerId);if(room.game)room.game.players=room.game.players.filter(p=>p.id!==socket.data.playerId);emitLobby(room);}
  });
});

let last=Date.now(),snapAccumulator=0;
setInterval(()=>{
  const t=Date.now(),dt=Math.min((t-last)/1000,0.05);last=t;snapAccumulator+=dt;
  for(const room of require("./rooms").rooms.values())if(room.game)tick(room,dt);
  if(snapAccumulator>=1/SNAPSHOT_RATE){snapAccumulator=0;for(const room of require("./rooms").rooms.values())if(room.game)io.to(room.code).emit("game:snapshot",snapshot(room));}
},1000/TICK_RATE);

const PORT=process.env.PORT||3000;
server.listen(PORT,"0.0.0.0",()=>console.log(`TANK PARTY server listening on ${PORT}`));