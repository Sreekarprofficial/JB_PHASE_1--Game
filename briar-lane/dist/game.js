"use strict";

const byId = id => document.getElementById(id);
const canvas = byId("map");
const ctx = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;
const radius = 11;
const requiredClues = 3;

// Room edges leave one or more walkable door openings.
const floors = [
  { name: "GROUND FLOOR", rooms: [
    ["Kitchen",100,115,260,200,"#5e5640",[["e",215]]],
    ["Dining room",360,115,235,200,"#624739",[["w",215],["s",470]]],
    ["Study",595,115,160,200,"#484e41",[["s",670]]],
    ["Laundry",100,315,190,170,"#405654",[["e",408]]],
    ["Entry hall",290,315,255,170,"#575143",[["w",408],["n",470],["e",400],["s",420]]],
    ["Sitting room",545,315,210,170,"#575040",[["w",400],["n",670]]],
    ["Garage",785,320,145,165,"#484d47",[["s",855]]]
  ] },
  { name: "FIRST FLOOR", rooms: [
    ["Bedroom",140,140,290,210,"#624744",[["s",310]]],
    ["Office",430,140,320,210,"#494f43",[["s",580]]],
    ["Landing",140,350,610,165,"#575143",[["n",310],["n",580]]]
  ] },
  { name: "ROOFTOP", rooms: [
    ["Roof terrace",170,145,620,365,"#504f48",[]]
  ] }
];

const stations = [
  { floor:0, x:151, y:180, name:"Sink", clue:"Stained serving cloth", swap:"a matching clean cloth", chores:["Washing dishes","Cleaning the kitchen sink","Washing cooking vessels","Washing vegetables"] },
  { floor:0, x:235, y:178, name:"Stove", chores:["Scrubbing the stove","Preparing breakfast","Preparing lunch","Preparing dinner","Making tea or coffee","Cleaning the chimney or exhaust hood"] },
  { floor:0, x:299, y:245, name:"Counter", chores:["Cutting vegetables","Cleaning kitchen countertops","Organizing kitchen utensils","Cleaning the microwave"] },
  { floor:0, x:159, y:260, name:"Cold storage", chores:["Cleaning the refrigerator","Filling water bottles"] },
  { floor:0, x:260, y:275, name:"Kitchen floor", chores:["Sweeping the kitchen floor","Mopping the floor"] },
  { floor:0, x:410, y:170, name:"Pantry", chores:["Organizing food items","Restocking groceries","Checking food supplies","Organizing pantry shelves"] },
  { floor:0, x:519, y:235, name:"Dining table", chores:["Arranging plates and glasses","Cleaning the dining table"] },
  { floor:0, x:850, y:451, name:"Recycling", clue:"Shredded receipt", chores:["Taking out kitchen garbage"] },
  { floor:0, x:175, y:395, name:"Laundry basket", clue:"Bloodstained work shirt", swap:"a matching work shirt", duty:"Wash, fold and iron laundry" },
  { floor:0, x:710, y:260, name:"Display cabinet", clue:"Numbered key hidden behind a trophy", duty:"Dust the display cabinet" },
  { floor:0, x:610, y:440, name:"Hall runner", clue:"Drag marks under the rug", duty:"Vacuum the hall runner" },
  { floor:1, x:610, y:235, name:"Locked drawer", clue:"Missing person's ID" },
  { floor:2, x:665, y:285, name:"Roof trunk", clue:"Photograph linking the butcher to a missing person" }
];
const stairs = [{x:482,y:385},{x:400,y:430},{x:425,y:425}];
const gate = {x:420,y:594};
const totalChores = stations.reduce((total, station) => total + (station.chores?.length ?? 0), 0);
const held = new Set();
const movement = [{KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}, {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}];
const colors = ["#9ce5ba","#ffa39c"];
const keys = new Set([...movement.flatMap(Object.keys),"KeyE","KeyQ","KeyR","KeyF","Enter","Period","Slash"]);
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

for (const floor of floors) {
  floor.walls = floor.rooms.flatMap(([,x,y,w,h,,doors]) => {
    const edges = [["n",x,x+w,y],["s",x,x+w,y+h],["w",y,y+h,x],["e",y,y+h,x+w]];
    return edges.flatMap(([side,start,end,fixed]) => {
      const horizontal = side === "n" || side === "s";
      const openings = doors.filter(([edge]) => edge === side).map(([,center]) => center).sort((a,b) => a-b);
      const spans = [];
      let from = start;
      for (const center of openings) {
        spans.push([from,center-24]);
        from = center+24;
      }
      spans.push([from,end]);
      return spans.map(([a,b]) => horizontal ? [a,fixed,b,fixed] : [fixed,a,fixed,b]);
    });
  });
}

const listItems = new Map();
for (const station of stations) {
  for (const chore of station.chores ?? []) {
    const row = document.createElement("li");
    row.textContent = chore;
    byId("list").append(row);
    listItems.set(chore,row);
  }
}

let game;
function setup(active) {
  held.clear();
  game = {
    active, elapsed:0, closeAt:60+Math.random()*30, returnedAt:null, suspicion:0,
    players:[{x:420,y:551,floor:0},{x:420,y:569,floor:0}],
    states:stations.map(() => ({done:0, spotted:false, recorded:false, swapped:false, checked:false})),
    evidence:0, chores:0, message:"", messageUntil:0, inspectAt:0, nextAudit:0
  };
  listItems.forEach(row => row.classList.remove("done"));
  byId("overlay").hidden = active;
  byId("reset").hidden = !active;
  updateDashboard();
}

function notice(message) {
  game.message = message;
  game.messageUntil = game.elapsed+4;
  updateDashboard();
}

function end(title,message,tag) {
  game.active = false;
  held.clear();
  byId("briefTag").textContent = tag;
  byId("briefTitle").textContent = title;
  byId("briefText").textContent = message;
  byId("start").textContent = "Play another shift";
  byId("overlay").hidden = false;
  byId("reset").hidden = true;
  updateDashboard();
}

function nearby(player) {
  let best = -1;
  let nearest = 49;
  stations.forEach((station,index) => {
    const distance = dist(player,station);
    if (station.floor === player.floor && distance < nearest) {
      best = index;
      nearest = distance;
    }
  });
  return best;
}

function coverDone(station,state) {
  return state.done > 0 && Boolean(station.duty || station.chores?.length);
}

function coverCount() {
  return stations.reduce((total,station,index) => total+Number(coverDone(station,game.states[index])),0);
}

function addSuspicion(amount) {
  game.suspicion = clamp(game.suspicion+amount,0,100);
}

function obstructed(floor,x,y,padding) {
  return floors[floor].walls.some(([x1,y1,x2,y2]) =>
    Math.hypot(x-clamp(x,x1,x2),y-clamp(y,y1,y2)) < padding);
}

function visible(from,to) {
  if (from.floor !== to.floor) return false;
  const steps = Math.ceil(dist(from,to)/4);
  for (let i=1; i<steps; i++) {
    if (obstructed(from.floor,from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps,2)) return false;
  }
  return true;
}

function useStairs(player) {
  if (dist(player,stairs[player.floor]) > 50) return;
  player.floor = (player.floor+1)%floors.length;
  Object.assign(player,stairs[player.floor]);
}

function investigatorAction(code) {
  const player = game.players[0];
  if (code === "KeyF") return useStairs(player);
  if (code === "KeyE" && player.floor === 0 && dist(player,gate) < 54) {
    if (game.evidence < requiredClues) return notice("Collect three clues before leaving.");
    if (coverCount() < 5) return notice("Finish duties at five stations to keep your cover intact.");
    return end("Evidence delivered.", "The investigator made it to the gate with the case file.", "INVESTIGATOR WINS");
  }
  const index = nearby(player);
  if (index < 0) return notice("Move closer to a marked station.");
  const station = stations[index];
  const state = game.states[index];
  if (code === "KeyE") {
    const task = station.chores?.[state.done] ?? (state.done === 0 ? station.duty : undefined);
    if (!task) return notice("There’s no chore left here.");
    state.done++;
    state.checked = false;
    if (station.chores) {
      game.chores++;
      listItems.get(task).classList.add("done");
    }
    addSuspicion(-3);
    return notice(task+" complete.");
  }
  if (code === "KeyR") {
    if (!station.swap || !state.spotted || state.recorded) return notice("Inspect a portable clue before attempting a swap.");
    state.recorded = true;
    state.swapped = true;
    state.checked = false;
    game.evidence++;
    return notice("Bagged "+station.clue.toLowerCase()+" and left "+station.swap+".");
  }
  if (!station.clue) return notice("You find nothing unusual here.");
  if (state.recorded) return notice("This clue is already in the case file.");
  if (!state.spotted) {
    state.spotted = true;
    return notice("Found "+station.clue.toLowerCase()+". Q photographs it"+(station.swap ? " or R swaps it." : "."));
  }
  state.recorded = true;
  game.evidence++;
  const butcher = game.players[1];
  if (game.returnedAt !== null && dist(player,butcher) < 135 && visible(player,butcher)) addSuspicion(24);
  notice("Photographed "+station.clue.toLowerCase()+".");
}

function butcherAction(code) {
  if (game.returnedAt === null) {
    if (code === "Enter" && game.elapsed >= game.closeAt) {
      game.returnedAt = game.elapsed;
      game.nextAudit = game.elapsed+9;
      notice("The butcher is back. Stay out of reach.");
    }
    return;
  }
  const butcher = game.players[1];
  if (code === "Slash") return useStairs(butcher);
  if (code === "Period") {
    const investigator = game.players[0];
    if (game.suspicion >= 60 && dist(butcher,investigator) < 45 && visible(butcher,investigator)) {
      end("Cover blown.", "The butcher caught the investigator before the case file reached the gate.", "BUTCHER WINS");
    }
    return;
  }
  if (game.elapsed < game.inspectAt) return;
  const index = nearby(butcher);
  if (index < 0) return;
  const station = stations[index];
  const state = game.states[index];
  if (state.checked) return;
  game.inspectAt = game.elapsed+1;
  state.checked = true;
  const incomplete = state.done < (station.chores?.length ?? Number(Boolean(station.duty)));
  if (incomplete) addSuspicion(19);
  if (state.swapped) addSuspicion(4);
}

document.addEventListener("keydown", event => {
  if (!game.active || !keys.has(event.code)) return;
  event.preventDefault();
  held.add(event.code);
  if (event.repeat) return;
  if (["KeyE","KeyQ","KeyR","KeyF"].includes(event.code)) investigatorAction(event.code);
  if (["Enter","Period","Slash"].includes(event.code)) butcherAction(event.code);
  updateDashboard();
});
document.addEventListener("keyup",event => held.delete(event.code));
window.addEventListener("blur",() => held.clear());
document.addEventListener("visibilitychange",() => held.clear());
byId("start").addEventListener("click",() => {
  setup(true);
  byId("start").blur();
});
byId("reset").addEventListener("click",() => {
  setup(false);
  end("Shift ended.", "Start a new match to reset the clues, duties and return time.", "BRIAR LANE");
});

function move(player,controls,dt) {
  let dx=0, dy=0;
  for (const [key,[x,y]] of Object.entries(controls)) {
    if (held.has(key)) {
      dx += x;
      dy += y;
    }
  }
  const speed = 157*dt/(Math.hypot(dx,dy)||1);
  const x = clamp(player.x+dx*speed,22,width-22);
  const y = clamp(player.y+dy*speed,66,height-20);
  if (!obstructed(player.floor,x,player.y,radius+3)) player.x = x;
  if (!obstructed(player.floor,player.x,y,radius+3)) player.y = y;
}

function tick(dt) {
  game.elapsed += dt;
  move(game.players[0],movement[0],dt);
  if (game.returnedAt === null) {
    if (game.elapsed >= game.closeAt+12) butcherAction("Enter");
  } else {
    move(game.players[1],movement[1],dt);
    if (game.elapsed >= game.nextAudit) {
      game.nextAudit = game.elapsed+9;
      addSuspicion(Math.max(0,5-coverCount())*3);
    }
    if (game.elapsed-game.returnedAt >= 95) {
      end("The window closed.", "The shift ended before the investigator could get the case file out.", "BUTCHER WINS");
    }
  }
}

function updateDashboard() {
  const minutes = game.returnedAt === null
    ? 9*60+Math.min(539,Math.floor(game.elapsed/game.closeAt*539))
    : 18*60+Math.floor((game.elapsed-game.returnedAt)*2);
  const hour = Math.floor(minutes/60);
  byId("shift").textContent = (hour%12||12)+":"+String(minutes%60).padStart(2,"0")+(hour<12 ? " AM" : " PM");
  byId("phase").textContent = !game.active ? "Off duty" : game.returnedAt === null ? "Butcher at work" : "Butcher home";
  byId("evidence").textContent = game.evidence+" / "+requiredClues;
  byId("cover").textContent = Math.min(5,coverCount())+" / 5";
  byId("chores").textContent = game.chores+" / "+totalChores;
  byId("suspicion").textContent = game.suspicion+"%";
  byId("danger").value = game.suspicion;
  const player = game.players[0];
  const index = nearby(player);
  const station = stations[index];
  const state = game.states[index];
  let prompt = "Investigate marked stations. Extract at the front gate.";
  if (player.floor === 0 && dist(player,gate) < 54) prompt = "Front gate · E to extract with three clues and five cover duties.";
  else if (dist(player,stairs[player.floor]) < 50) prompt = "Stairs · F to change floors.";
  else if (station) {
    const task = station.chores?.[state.done] ?? (state.done === 0 ? station.duty : undefined);
    prompt = station.name+" · "+[task ? "E "+task : "",state.recorded ? "clue logged" : "Q inspect"].filter(Boolean).join(" / ");
  }
  byId("prompt").textContent = game.active && game.elapsed < game.messageUntil ? game.message : prompt;
  const butcher = game.players[1];
  const target = nearby(butcher);
  if (game.returnedAt === null) {
    byId("butcher").textContent = game.elapsed >= game.closeAt ? "Shop closed. Press Enter to return." : "At the shop. Watch for your return cue.";
  } else {
    const seconds = Math.max(0,Math.ceil(95-game.elapsed+game.returnedAt));
    let action = "Enter inspects nearby stations.";
    if (target >= 0) action = "Enter inspects "+stations[target].name.toLowerCase()+".";
    if (dist(butcher,stairs[butcher.floor]) < 50) action = "/ changes floors.";
    byId("butcher").textContent = seconds+"s left. "+action+" Confront in reach at 60% suspicion.";
  }
}

function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}

function line(x1,y1,x2,y2,color,size) {
  ctx.strokeStyle=color;
  ctx.lineWidth=size;
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.stroke();
}

function circle(x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

function label(text,x,y,color,size=13,align="center") {
  ctx.fillStyle=color;
  ctx.font="700 "+size+"px Segoe UI, sans-serif";
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  ctx.fillText(text,x,y);
}

function furniture(floor) {
  const pieces = [
    [[119,151,88,19,"#827864"],[213,151,51,18,"#343531"],[110,236,33,47,"#828a7d"],
     [474,191,88,82,"#825d43"],[487,181,17,13,"#52372b"],[526,181,17,13,"#52372b"],
     [487,273,17,13,"#52372b"],[526,273,17,13,"#52372b"],[687,144,51,82,"#827052"],
     [117,361,32,72,"#828a7d"],[566,353,64,24,"#7c7760"],[706,372,32,77,"#8a6b56"],
     [573,417,77,45,"#83544b"],[800,337,37,49,"#6a6b59"],[308,363,82,72,"#726044"]],
    [[164,178,108,126,"#9c7770"],[170,184,43,31,"#c1a393"],[220,184,43,31,"#c1a393"],
     [610,194,113,60,"#816343"],[686,159,36,28,"#535345"],[350,400,185,60,"#76634f"]],
    [[208,200,129,65,"#6e6c5b"],[214,206,117,54,"#525d4a"],[583,348,148,28,"#7a644d"],
     [624,224,82,40,"#6b5845"],[220,381,94,45,"#72624e"]]
  ];
  for (const [x,y,w,h,color] of pieces[floor]) {
    rect(x+4,y+6,w,h,"#242a24aa");
    rect(x,y,w,h,color);
    line(x+2,y+2,x+w-2,y+2,"#e4d7b440",2);
  }
}

function drawPlayer(player,index) {
  const {x,y} = player;
  circle(x,y+5,15,"#101812aa");
  circle(x,y,13,"#172219");
  circle(x,y-1,10,colors[index]);
  rect(x-6,y-6,12,6,"#e9f1de");
  rect(x-1,y-5,7,4,"#637d75");
  label(index === 0 ? "P1" : "P2",x,y+20,colors[index],12);
}

function drawWorld(floor) {
  rect(0,0,width,height,floor === 0 ? "#29382e" : "#232d27");
  for (let x=13; x<width; x+=26) {
    for (let y=12; y<height; y+=26) {
      const grain = (x*19+y*13)%31;
      circle(x+grain%11,y+grain%7,1+grain%2,"#c7d9ab13");
    }
  }
  if (floor === 0) {
    rect(377,485,86,175,"#535144");
    rect(462,542,442,72,"#535144");
    rect(816,484,88,73,"#535144");
    rect(38,72,887,14,"#586347");
    rect(43,86,12,448,"#586347");
    rect(914,94,12,184,"#586347");
    for (const [x,y] of [[67,129],[62,225],[68,334],[65,438],[821,139],[872,205],[798,260],[153,579],[259,564],[704,578]]) {
      circle(x+5,y+5,22,"#17271f");
      circle(x,y,22,"#394e39");
      circle(x-5,y-6,13,"#516045");
    }
    label("FRONT GATE",gate.x,gate.y+30,"#f6d698");
    line(gate.x-39,gate.y+16,gate.x+39,gate.y+16,"#ceac73",3);
  }
  for (const [name,x,y,w,h,color] of floors[floor].rooms) {
    rect(x+6,y+8,w,h,"#141b17b0");
    rect(x,y,w,h,color);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.clip();
    for (let offset=12; offset<h; offset+=14) line(x,y+offset,x+w,y+offset,"#e9dcb214",1);
    ctx.restore();
    label(name.toUpperCase(),x+13,y+20,"#f1dfbc",14,"left");
  }
  furniture(floor);
  for (const [x1,y1,x2,y2] of floors[floor].walls) {
    line(x1,y1,x2,y2,"#242720",9);
    line(x1,y1,x2,y2,"#908069",3);
  }
  const stair = stairs[floor];
  rect(stair.x-22,stair.y-17,44,34,"#272e27");
  for (let i=-12; i<=12; i+=6) line(stair.x-16,stair.y+i,stair.x+16,stair.y+i,"#9b9b7c",2);
  label("STAIRS",stair.x,stair.y+28,"#f1dfbc");
  for (let i=0; i<stations.length; i++) {
    const {floor:level,x,y,name} = stations[i];
    if (floor !== level) continue;
    const state = game.states[i];
    circle(x,y,10,state.done || state.recorded ? "#abc49a" : "#f1c984");
    circle(x,y,3,"#333a31");
    label(name,x,y+19,"#fff0d4",12);
  }
  if (game.returnedAt !== null) rect(0,0,width,height,"#14233135");
  game.players.forEach((player,index) => {
    if (player.floor === floor && (index === 0 || game.returnedAt !== null)) drawPlayer(player,index);
  });
}

function drawView(player,x,w,caption) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,0,w,height);
  ctx.clip();
  const camera = clamp(player.x-w/2,0,width-w);
  ctx.translate(x-camera,0);
  drawWorld(player.floor);
  ctx.restore();
  rect(x,0,w,47,"#19231df5");
  label(caption+floors[player.floor].name,x+18,24,"#ece1ca",15,"left");
}

function draw() {
  const [investigator,butcher] = game.players;
  if (game.returnedAt !== null && investigator.floor !== butcher.floor) {
    drawView(investigator,0,width/2,"P1 · ");
    drawView(butcher,width/2,width/2,"P2 · ");
    line(width/2,0,width/2,height,"#c9ab76",2);
  } else {
    drawView(investigator,0,width,"");
  }
}

let previousTime = performance.now();
let dashboardAt = 0;
function frame(time) {
  const dt = Math.min((time-previousTime)/1000,0.05);
  previousTime = time;
  if (game.active) tick(dt);
  if (time >= dashboardAt) {
    updateDashboard();
    dashboardAt = time+160;
  }
  draw();
  requestAnimationFrame(frame);
}
setup(false);
requestAnimationFrame(frame);
