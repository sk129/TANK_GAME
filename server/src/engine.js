const { WORLD, PLAYER, BULLET, ENEMY } = require("./config");
const { createMap } = require("./maps");

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dirs = { up: [0,-1], right: [1,0], down: [0,1], left: [-1,0] };
const now = () => Date.now();

function makeTank(id, name, index, isBot = false) {
  const { cols, rows, tile } = WORLD;
  const spots = [
    { x: 3, y: rows - 3 }, { x: 6, y: rows - 3 },
    { x: cols - 4, y: rows - 3 }, { x: cols - 7, y: rows - 3 }
  ];
  const p = spots[index % spots.length];
  return {
    id, name, x: p.x * tile + tile/2, y: p.y * tile + tile/2,
    dir: "up", hp: PLAYER.maxHp, maxHp: PLAYER.maxHp,
    alive: true, isBot, colorIndex: index, lastShot: 0,
    respawnAt: 0, score: 0, input: { up:false,down:false,left:false,right:false,fire:false },
    aiAt: 0, aiDir: "down"
  };
}
function makeGame(room) {
  room.game = {
    mode: room.mode, status: "playing", map: createMap(),
    players: [...room.players.values()].map((p,i)=>makeTank(p.id,p.name,i)),
    enemies: room.mode === "coop" ? Array.from({length:6},(_,i)=>makeTank("bot"+i,"BOT",i,true)) : [],
    bullets: [], startedAt: now(), simTime: 0, mapDirty: true, wave: 1, nextEnemyAt: now()+5000, winner: null
  };
  // Enemies spawn from top edge, not from player spawn locations.
  room.game.enemies.forEach((e,i)=>{e.x=(3+i*3)*WORLD.tile+16;e.y=2*WORLD.tile+16;e.dir="down";});
}
function solidAt(game, x, y) {
  const tx = Math.floor(x / WORLD.tile), ty = Math.floor(y / WORLD.tile);
  if (ty < 0 || tx < 0 || ty >= WORLD.rows || tx >= WORLD.cols) return true;
  return game.map[ty][tx] === 1 || game.map[ty][tx] === 2;
}
function collidesMap(game, x, y, size) {
  const h=size/2;
  return [[-h,-h],[h,-h],[-h,h],[h,h]].some(([dx,dy])=>solidAt(game,x+dx,y+dy));
}
function collidesTank(game, tank, x, y) {
  return [...game.players,...game.enemies].some(other =>
    other !== tank && other.alive && Math.abs(other.x-x)<(PLAYER.size+1) &&
    Math.abs(other.y-y)<(PLAYER.size+1)
  );
}
function moveTank(game,tank,dt) {
  if (!tank.alive) return;
  let input=tank.input, direction=null;
  if(tank.isBot) {
    if(now()>tank.aiAt) {
      tank.aiAt=now()+450+Math.random()*700;
      tank.aiDir=["up","down","left","right"][Math.floor(Math.random()*4)];
      if(Math.random()<0.55) tank.input.fire=true;
      else tank.input.fire=false;
    }
    direction=tank.aiDir;
  } else {
    direction=input.up?"up":input.down?"down":input.left?"left":input.right?"right":null;
  }
  if(direction && dirs[direction]) {
    tank.dir=direction;
    const [dx,dy]=dirs[direction], speed=tank.isBot?ENEMY.speed:PLAYER.speed;
    const nx=clamp(tank.x+dx*speed*dt,16,WORLD.cols*WORLD.tile-16);
    const ny=clamp(tank.y+dy*speed*dt,16,WORLD.rows*WORLD.tile-16);
    if(!collidesMap(game,nx,tank.y,tank.isBot?ENEMY.size:PLAYER.size) && !collidesTank(game,tank,nx,tank.y)) tank.x=nx;
    if(!collidesMap(game,tank.x,ny,tank.isBot?ENEMY.size:PLAYER.size) && !collidesTank(game,tank,tank.x,ny)) tank.y=ny;
  }
  if(input.fire && now()-tank.lastShot>(tank.isBot?ENEMY.reload:PLAYER.reload)) {
    shoot(game,tank); tank.lastShot=now();
  }
}
function shoot(game,tank) {
  const [dx,dy]=dirs[tank.dir], size= tank.isBot?ENEMY.size:PLAYER.size;
  game.bullets.push({
    id:Math.random().toString(36).slice(2), x:tank.x+dx*(size/2+7), y:tank.y+dy*(size/2+7),
    vx:dx*BULLET.speed, vy:dy*BULLET.speed, owner:tank.id,
    team:tank.isBot?"enemy":"player", born:now()
  });
}
function damageTank(room, target, owner) {
  const game=room.game;
  if(!target.alive) return;
  if(game.mode==="coop" && target.isBot===false && owner && owner.team==="player") return;
  target.hp-=BULLET.damage;
  if(target.hp<=0) {
    target.alive=false;
    if(owner) {
      const attacker=[...game.players,...game.enemies].find(t=>t.id===owner.owner);
      if(attacker) attacker.score++;
    }
    if(!target.isBot) target.respawnAt=now()+2500;
  }
}
function updateBullets(room,dt) {
  const game=room.game, keep=[];
  for(const b of game.bullets) {
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(now()-b.born>BULLET.life || solidAt(game,b.x,b.y)) {
      const tx=Math.floor(b.x/WORLD.tile),ty=Math.floor(b.y/WORLD.tile);
      if(game.map[ty]?.[tx]===1) { game.map[ty][tx]=0; game.mapDirty=true; }
      continue;
    }
    let hit=false;
    const targets=b.team==="player"
      ? (game.mode==="coop" ? game.enemies : game.players.filter(p=>p.id!==b.owner))
      : game.players;
    for(const t of targets) {
      if(t.alive && Math.abs(t.x-b.x)<14 && Math.abs(t.y-b.y)<14) {
        damageTank(room,t,b); hit=true; break;
      }
    }
    if(!hit) keep.push(b);
  }
  game.bullets=keep;
}
function respawnPlayers(game) {
  game.players.forEach((p,i)=>{
    if(!p.alive && p.respawnAt && now()>=p.respawnAt) {
      const spot=[{x:3,y:WORLD.rows-3},{x:6,y:WORLD.rows-3},{x:WORLD.cols-4,y:WORLD.rows-3},{x:WORLD.cols-7,y:WORLD.rows-3}][i];
      p.x=spot.x*WORLD.tile+16;p.y=spot.y*WORLD.tile+16;p.hp=PLAYER.maxHp;p.alive=true;p.respawnAt=0;
    }
  });
}
function tick(room,dt) {
  const g=room.game;if(!g || g.status!=="playing")return;
  g.simTime=(g.simTime||0)+dt*1000;
  [...g.players,...g.enemies].forEach(t=>moveTank(g,t,dt));
  updateBullets(room,dt);respawnPlayers(g);
  if(g.mode==="coop" && g.enemies.every(e=>!e.alive)) {
    g.wave++;g.enemies=Array.from({length:Math.min(4+g.wave*2,14)},(_,i)=>makeTank("bot"+g.wave+"_"+i,"BOT",i,true));
    g.enemies.forEach((e,i)=>{e.x=(2+i*2.5)*WORLD.tile+16;e.y=2*WORLD.tile+16;e.dir="down";});
  }
  if(g.mode==="pvp") {
    const alive=g.players.filter(p=>p.alive);
    if(g.players.length>1 && alive.length<=1){g.status="finished";g.winner=alive[0]?.name||"Ничья";}
  }
}
function snapshot(room,forceMap=false) {
  const g=room.game;if(!g)return null;
  const snap={
    t:Math.round(g.simTime||0),mode:g.mode,status:g.status,wave:g.wave,winner:g.winner,
    players:g.players.map(({id,name,x,y,dir,hp,maxHp,alive,score,colorIndex})=>({id,name,x,y,dir,hp,maxHp,alive,score,colorIndex})),
    enemies:g.enemies.map(({id,x,y,dir,hp,alive})=>({id,x,y,dir,hp,alive})),
    bullets:g.bullets.map(({id,x,y,team})=>({id,x,y,team}))
  };
  if(forceMap||g.mapDirty)snap.map=g.map;
  return snap;
}
module.exports={makeGame,tick,snapshot};