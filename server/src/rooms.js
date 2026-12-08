const crypto=require("crypto");
const {MAX_PLAYERS,ROOM_CODE_LENGTH,MODES}=require("./config");
const rooms=new Map();
function code(){let n;do{n=String(Math.floor(10**(ROOM_CODE_LENGTH-1)+Math.random()*9*10**(ROOM_CODE_LENGTH-1)));}while(rooms.has(n));return n;}
function createRoom(socketId,mode="coop"){
  const roomCode=code(),room={code:roomCode,host:socketId,mode:MODES.includes(mode)?mode:"coop",players:new Map(),game:null,createdAt:Date.now()};
  rooms.set(roomCode,room);return room;
}
function joinRoom(room,name,socketId){
  if(!room)return {error:"Комната не найдена"};
  if(room.game)return {error:"Игра уже началась"};
  if(room.players.size>=MAX_PLAYERS)return {error:"В комнате уже 4 игрока"};
  const id=crypto.randomUUID();
  const player={id,name:String(name||`Игрок ${room.players.size+1}`).slice(0,16),socketId};
  room.players.set(id,player);return {player};
}
function getRoom(code){return rooms.get(String(code||""));}
function removePlayer(room,id){if(room)room.players.delete(id);}
function removeRoom(code){rooms.delete(code);}
module.exports={rooms,createRoom,joinRoom,getRoom,removePlayer,removeRoom};