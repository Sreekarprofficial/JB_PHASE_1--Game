"use strict";

const story = [
  ["HOLLOW HOUSE POLICE • 07","Three names. No charges.","A market porter, a delivery driver, and a bookkeeper vanished. Each had a reason to visit Rowan Voss, the butcher everyone in town trusts."],
  ["THE CASE WENT COLD","Someone moved the records.","The official search found no link to the house. Then a date in the butcher’s paperwork changed. Investigator Ellis Ward needs proof from inside."],
  ["THE HOUSEHOLD NOTICE","Help wanted.","Voss needs somebody to keep his house while he works at the market. Ellis answers the ad under a false name. The police will check the yard bin for the case file."],
  ["DAY ONE • MR. VOSS","Everything in its place.","“Follow the work list. Keep the house tidy. The cellar is private. I’ll be back when the shop closes.”"]
];
const moves={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const held=new Set();
const saveKey="behind-the-apron-checkpoint-v1";
const proofGroups=[
  ["Victim identified",["watch","locket","trophy"]],
  ["Workshop connection",["ledger","certificates","trace","receipt","rack"]]
];
const tasks={
  clean:{description:"Clean the marked spots in order.",options:["Left","Center","Right"],order:[0,1,2]},
  sort:{description:"Work through the items in the displayed order.",options:["First item","Middle item","Last item"],order:[1,0,2]},
  lock:{description:"Match the three markings on the drawer latch.",options:["Circle","Diamond","Square"],order:[2,0,1]}
};
let state;
let storyIndex=0;
let storyStarted=performance.now();
let dialog=null;
let lastFrame=performance.now();
let uiAt=0;

function fresh() {
  return {
    status:"intro",time:0,closeAt:77+Math.random()*28,night:false,returned:false,attempts:3,
    suspicion:0,key:false,finished:[],found:[],linked:[],explored:["foyer"],disturbed:[],ripples:[],
    player:{floor:0,x:560,y:577,dir:{x:0,y:-1},moving:false,hidden:null,nextStep:0},
    npc:{floor:-1,x:557,y:720,dir:{x:0,y:-1},moving:false,mode:"At the market",nextStep:0,
      index:0,route:[],routeAt:0,wait:0,interest:null,holdUntil:0,rest:false},
    message:"",messageUntil:0,penalties:0,transition:false
  };
}
function readSave() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey));
    return data?.status==="playing"&&data.player&&data.attempts>0 ? data : null;
  } catch { return null; }
}
function setup(saved) {
  state=saved??fresh();
  state.status="playing";
  state.transition=false;
  state.player.hidden=null;
  state.player.moving=false;
  state.npc.route=[];
  state.npc.routeAt=0;
  state.ripples=[];
  sound.unlock();
  sound.atmosphere(state.night,true);
  $("intro").hidden=true;
  for(const id of ["notebookButton","location","prompt","restart"]) $(id).hidden=false;
  closeModal();
  held.clear();
  if(!saved) notify("Explore the house and finish chores before Voss returns.");
  updateHud();
}
function notify(message) {
  state.message=message;
  state.messageUntil=state.time+4.6;
}
function changeSuspicion(amount) {
  const previous=state.suspicion;
  state.suspicion=clamp(state.suspicion+amount,0,100);
  if(previous<68&&state.suspicion>=68) sound.play("alert");
}
function storyPanel() {
  const [label,title]=story[storyIndex];
  $("storyLabel").textContent=label;
  $("storyTitle").textContent=title;
  $("nextStory").textContent=storyIndex===story.length-1?"Begin shift":"Continue";
  $("resume").hidden=!readSave();
  storyStarted=performance.now();
  drawStory(storyIndex);
}
function addButton(target,label,fn,primary=false) {
  const button=document.createElement("button");
  button.type="button";
  button.textContent=label;
  if(primary) button.className="primary";
  button.addEventListener("click",fn);
  target.append(button);
  return button;
}
function paragraph(target,value) {
  const item=document.createElement("p");
  item.textContent=value;
  target.append(item);
}
function showModal(type,label,title) {
  dialog={type};
  held.clear();
  $("modalLabel").textContent=label;
  $("modalTitle").textContent=title;
  $("modalContent").replaceChildren();
  $("modalButtons").replaceChildren();
  $("modal").hidden=false;
  $("modal").querySelector(".dialog").focus({preventScroll:true});
  return {body:$("modalContent"),buttons:$("modalButtons")};
}
function closeModal() {
  dialog=null;
  $("modal").hidden=true;
  if(state.status==="playing") screen.focus({preventScroll:true});
}
function cancelModal() {
  if(dialog?.type==="task" && dialog.progress>0) {
    changeSuspicion(3);
    notify("The task is unfinished.");
  }
  closeModal();
}
function hiding(s) {
  if(state.player.hidden) {
    state.player.hidden=null;
    notify("You step out.");
  } else {
    const npc=state.npc;
    if(npc.floor===s.floor&&distance(npc,state.player)<135&&lineOfSight(s.floor,npc,state.player)) {
      npc.interest={x:s.x,y:s.y};
      npc.holdUntil=state.time+3;
      npc.wait=0;
      changeSuspicion(17);
    }
    state.player.hidden=s.id;
    notify("Hidden. Listen for footsteps. E to leave.");
  }
  sound.play("door");
  closeModal();
}
function positionPlayer(floor,x,y) {
  Object.assign(state.player,{floor,x,y,hidden:null,moving:false});
}
function travel(s) {
  if(s.gated&&!state.key) return notify("The trapdoor is locked. Search the bedroom nightstand.");
  if(s.gated&&!state.night) return notify("Wait for night before opening the trapdoor.");
  closeModal();
  state.transition=true;
  $("fade").classList.add("on");
  sound.play("door");
  const shift=state;
  setTimeout(()=>{
    if(state!==shift||state.status!=="playing") return;
    positionPlayer(...s.travel);
    state.transition=false;
    $("fade").classList.remove("on");
    updateHud();
  },175);
}
function saveCheckpoint() {
  try {
    localStorage.setItem(saveKey,JSON.stringify(state));
    notify("Checkpoint saved. You can resume it from the intro.");
    sound.play("good");
  } catch {
    notify("Checkpoint storage is unavailable in this browser.");
  }
}
function deliver() {
  const supporting=state.found.filter(id=>important.has(id)).length;
  if(!state.found.includes("cold")) return notify("Find the sealed evidence in cold storage.");
  if(supporting<2) return notify("The file needs two supporting clues. Check the notebook.");
  finish(true);
}
function record(s,method) {
  const [id,name]=s.clue;
  if(!state.found.includes(id)) state.found.push(id);
  if(method==="take"&&!state.disturbed.includes(s.id)) state.disturbed.push(s.id);
  if(method==="swap"||method==="photo") changeSuspicion(method==="swap"?2:0);
  if(method==="take") changeSuspicion(7);
  sound.play("good");
  closeModal();
  notify(name+" logged"+(method==="swap"?" • matching item left in place.":"."));
}
function investigate(s) {
  if(s.key) {
    if(state.key) return notify("You already have the bedroom key.");
    state.key=true;
    changeSuspicion(7);
    sound.play("good");
    closeModal();
    return notify("Bedroom Key acquired. It opens the kitchen trapdoor at night.");
  }
  if(!s.clue) return notify("There’s nothing to investigate here.");
  if(state.found.includes(s.clue[0])) return notify("This clue is already logged.");
  if(s.night) {
    if(!state.night) return notify("The drawer stays closed until night.");
    return runTask(s,"lock");
  }
  if(!s.portable) return record(s,s.photo?"photo":"collect");
  const {body,buttons}=showModal("evidence","EVIDENCE FOUND",s.clue[1]);
  paragraph(body,s.clue[2]);
  addButton(buttons,"Photograph",()=>record(s,"photo"),true);
  addButton(buttons,"Take and swap",()=>record(s,"swap"));
  addButton(buttons,"Take item",()=>record(s,"take"));
  addButton(buttons,"Back",closeModal);
}
function runTask(s,mode=s.mode) {
  const puzzle=tasks[mode];
  const {body,buttons}=showModal("task",mode==="lock"?"RESTRICTED DRAWER":"COVER DUTY",mode==="lock"?"Match the latch":s.task);
  dialog.station=s;
  dialog.mode=mode;
  dialog.progress=0;
  dialog.started=state.time;
  dialog.clean=true;
  paragraph(body,puzzle.description);
  paragraph(body,"Order: "+puzzle.order.map(i=>puzzle.options[i]).join(" · "));
  const progress=document.createElement("p");
  body.append(progress);
  dialog.readout=progress;
  const choices=document.createElement("div");
  choices.className="task-options";
  body.append(choices);
  puzzle.options.forEach((label,index)=>addButton(choices,(index+1)+" · "+label,()=>stepTask(index)));
  addButton(buttons,"Leave task",cancelModal);
  updateTaskReadout();
}
function updateTaskReadout() {
  if(dialog?.type==="task") {
    dialog.readout.textContent=dialog.progress+" / 3 • "+Math.max(0,Math.ceil(15-state.time+dialog.started))+"s";
  }
}
function stepTask(index) {
  if(dialog?.type!=="task") return;
  const {station:s,mode}=dialog;
  const puzzle=tasks[mode];
  if(index!==puzzle.order[dialog.progress]) {
    dialog.clean=false;
    changeSuspicion(2);
    noise(state.player,65);
    sound.play("alert");
    return;
  }
  dialog.progress++;
  sound.play("click");
  noise(state.player,35);
  if(dialog.progress<3) return updateTaskReadout();
  if(mode==="lock") return record(s,"collect");
  if(!state.finished.includes(s.id)) state.finished.push(s.id);
  changeSuspicion(dialog.clean?-8:-3);
  sound.play("good");
  closeModal();
  notify(s.task+" complete.");
}
function closestStation() {
  const p=state.player;
  let nearest=null;
  let best=47;
  for(const s of stations) {
    const d=distance(s,p);
    if(s.floor===p.floor&&d<best&&lineOfSight(p.floor,p,s)) {
      nearest=s;
      best=d;
    }
  }
  return nearest;
}
function optionsFor(s) {
  const choices=[];
  if(s.task&&!state.finished.includes(s.id)) choices.push([s.task,()=>runTask(s)]);
  if(s.key||s.clue) choices.push([s.key?"Take key":"Investigate",()=>investigate(s)]);
  if(s.hide) choices.push(["Hide",()=>hiding(s)]);
  if(s.travel) choices.push([s.gated?"Open trapdoor":"Change level",()=>travel(s)]);
  if(s.save) choices.push(["Save checkpoint",()=>{closeModal();saveCheckpoint();}],["Open notebook",openNotebook]);
  if(s.drop) choices.push(["Deposit evidence",()=>{closeModal();deliver();}]);
  return choices;
}
function interact(quickSearch=false) {
  if(state.transition) return;
  if(state.player.hidden) return hiding(null);
  const s=closestStation();
  if(!s) return notify("Move closer to an object marked in gold.");
  if(quickSearch) return investigate(s);
  const options=optionsFor(s);
  if(options.length===1) return options[0][1]();
  if(!options.length) return notify("This station is already tidy.");
  const {body,buttons}=showModal("actions","NEARBY OBJECT",s.name);
  paragraph(body,"Choose an action. The shift keeps moving.");
  options.forEach(([name,action],index)=>addButton(buttons,name,action,index===0));
  addButton(buttons,"Back",closeModal);
}

function openNotebook() {
  if(dialog?.type==="notebook") return closeModal();
  if(dialog) cancelModal();
  const {body,buttons}=showModal("notebook","ELLIS WARD • CASE FILE","Investigation Notebook");
  paragraph(body,"Dead-drop checklist: Cold Storage Evidence and any two supporting clues marked ★.");
  if(state.key) paragraph(body,"Keyring: Bedroom Key.");
  const list=document.createElement("ul");
  list.className="notes";
  for(const id of state.found) {
    const [,name,summary]=clues.get(id);
    const row=document.createElement("li");
    row.textContent=(important.has(id)?"★ ":"")+name+" — "+summary;
    list.append(row);
  }
  if(!state.found.length) paragraph(body,"No clues recorded yet.");
  body.append(list);
  for(const [name,ids] of proofGroups) {
    if(state.linked.includes(name)) paragraph(body,"Linked: "+name);
    else if(state.found.includes("cold")&&ids.some(id=>state.found.includes(id))) {
      addButton(buttons,"Link "+name.toLowerCase(),()=>{
        state.linked.push(name);
        sound.play("good");
        dialog=null;
        openNotebook();
      });
    }
  }
  const remaining=dutyIds.filter(id=>!state.finished.includes(id));
  paragraph(body,remaining.length?"Remaining duties: "+remaining.map(id=>stations.find(s=>s.id===id).task).join(", ")+".":"Assigned duties complete.");
  addButton(buttons,"Close notebook",closeModal,true);
}

function capture() {
  if(state.status!=="playing") return;
  state.transition=false;
  $("fade").classList.remove("on");
  state.attempts--;
  sound.play("alert");
  if(state.attempts===0) return finish(false);
  state.status="captured";
  const {body,buttons}=showModal("capture","COVER BLOWN","Voss caught you.");
  paragraph(body,"You shook him off and reached the servant quarters. Your notebook stays with you, but Voss will be more watchful.");
  addButton(buttons,"Return to the quarters",()=>{
    state.status="playing";
    positionPlayer(safe.floor,safe.x,safe.y);
    state.suspicion=32+(3-state.attempts)*9;
    Object.assign(state.npc,{floor:0,x:556,y:611,mode:"On patrol",route:[],routeAt:0,wait:state.time+7,rest:false,interest:null,index:0});
    closeModal();
    notify("Stay quiet. You have "+state.attempts+" attempt"+(state.attempts===1?"":"s")+" left.");
  },true);
}
function finish(won) {
  state.status="ended";
  sound.atmosphere(false,false);
  sound.play(won?"good":"alert");
  const {body,buttons}=showModal("end",won?"CASE COMPLETE":"CASE CLOSED",""+(won?"The file is out.":"Your cover is gone."));
  paragraph(body,won?"The police recovered the case file from the yard. The cold storage records give them grounds to reopen the disappearances.":"Voss recognized the investigator. The evidence never reached the police.");
  paragraph(body,state.found.length+" clues recorded • "+state.finished.length+" chores completed.");
  addButton(buttons,"New investigation",newGame,true);
}
function newGame() {
  state=fresh();
  held.clear();
  closeModal();
  $("fade").classList.remove("on");
  $("intro").hidden=false;
  for(const id of ["notebookButton","location","prompt","restart","toast"]) $(id).hidden=true;
  sound.atmosphere(false,false);
  storyIndex=0;
  storyPanel();
  updateHud();
}

const grid=16;
const columns=Math.ceil(WORLD.w/grid);
const rows=Math.ceil(WORLD.h/grid);
const grids=floors.map((_,floor)=>Uint8Array.from({length:columns*rows},(_,id)=>{
  const point=gridPoint(id);
  return Number(!blocked(floor,point.x,point.y));
}));
function gridPoint(id) {
  return {x:(id%columns)*grid+grid/2,y:Math.floor(id/columns)*grid+grid/2};
}
function closestGrid(floor,point) {
  const col=Math.floor(point.x/grid),row=Math.floor(point.y/grid);
  let result=-1,best=Infinity;
  for(let y=Math.max(0,row-2);y<=Math.min(rows-1,row+2);y++) {
    for(let x=Math.max(0,col-2);x<=Math.min(columns-1,col+2);x++) {
      const id=y*columns+x;
      if(!grids[floor][id]) continue;
      const node=gridPoint(id);
      const d=distance(node,point);
      if(d<best&&lineOfSight(floor,point,node)) {
        best=d;
        result=id;
      }
    }
  }
  return result;
}
function routeTo(floor,from,to) {
  const start=closestGrid(floor,from),end=closestGrid(floor,to);
  if(start<0||end<0) return [];
  const parents=new Int32Array(columns*rows).fill(-1);
  const queue=[start];
  parents[start]=start;
  for(let i=0;i<queue.length;i++) {
    const id=queue[i];
    if(id===end) break;
    const col=id%columns;
    const nearby=[id-columns,id+columns];
    if(col>0) nearby.push(id-1);
    if(col<columns-1) nearby.push(id+1);
    for(const next of nearby) {
      if(grids[floor][next]&&parents[next]===-1) {
        parents[next]=id;
        queue.push(next);
      }
    }
  }
  if(parents[end]===-1) return [];
  const points=[to];
  for(let id=end;id!==start;id=parents[id]) points.push(gridPoint(id));
  points.push(gridPoint(start));
  return points.reverse();
}
function motion(actor,dx,dy,speed,dt) {
  actor.moving=false;
  const length=Math.hypot(dx,dy);
  if(length<.001) return;
  actor.dir={x:dx/length,y:dy/length};
  const step=Math.min(speed*dt,length)/length;
  const x=actor.x+dx*step,y=actor.y+dy*step;
  if(!blocked(actor.floor,x,actor.y)) {
    actor.moving ||= x!==actor.x;
    actor.x=x;
  }
  if(!blocked(actor.floor,actor.x,y)) {
    actor.moving ||= y!==actor.y;
    actor.y=y;
  }
}
function noise(source,radius,npcNoise=false) {
  state.ripples.push({x:source.x,y:source.y,floor:source.floor,radius,at:state.time,npc:npcNoise});
  const npc=state.npc;
  if(npcNoise||npc.floor!==source.floor||distance(source,npc)>radius) return;
  if(npc.rest && radius<57) return;
  npc.rest=false;
  npc.interest={x:source.x,y:source.y};
  npc.holdUntil=state.time+4;
  npc.wait=0;
  changeSuspicion(radius>=70?4:1);
}
function movePlayer(dt) {
  const p=state.player;
  p.moving=false;
  if(dialog||p.hidden||state.transition) return;
  let dx=0,dy=0;
  for(const [key,[x,y]] of Object.entries(moves)) {
    if(held.has(key)) {
      dx+=x;
      dy+=y;
    }
  }
  // Supply a direction vector longer than any one frame's travel.
  const sneak=held.has("ShiftLeft")||held.has("ShiftRight");
  motion(p,dx*20,dy*20,sneak?84:168,dt);
  if(p.moving && state.time>=p.nextStep) {
    p.nextStep=state.time+(sneak?.46:.30);
    const creak=roomAt(p.floor,p.x,p.y)?.id==="hall";
    noise(p,sneak?22:creak?105:74);
    sound.play(sneak?"sneak":"step");
  }
}
function canSee(npc,p,range) {
  if(p.hidden||npc.floor!==p.floor||npc.rest) return false;
  const d=distance(npc,p);
  if(d>range || !lineOfSight(p.floor,npc,p)) return false;
  const facing=((p.x-npc.x)*npc.dir.x+(p.y-npc.y)*npc.dir.y)/Math.max(1,d);
  return d<61||facing>-.25||npc.mode==="Alert";
}
const visits={
  "0:1":{x:607,y:455,in:[528,466]},
  "1:0":{x:528,y:454,in:[607,470]},
  "0:2":{x:945,y:572,in:[225,402]},
  "2:0":{x:225,y:398,in:[944,548]}
};
function plannedFloor() {
  const cycle=Math.floor((state.time-state.closeAt)/24)%6;
  return [0,1,1,0,2,0][cycle];
}
function crossFloor(npc,destination) {
  const next=npc.floor!==0&&destination!==0?0:destination;
  const portal=visits[npc.floor+":"+next];
  if(distance(npc,portal)>15) return portal;
  [npc.x,npc.y]=portal.in;
  npc.floor=next;
  npc.route=[];
  npc.routeAt=0;
  npc.index=0;
  npc.wait=state.time+.45;
  if(state.player.floor===npc.floor) sound.play("door");
  return null;
}
function audit() {
  const missing=dutyIds.filter(id=>!state.finished.includes(id)).length;
  changeSuspicion(Math.min(42,missing*4));
  if(missing) notify("Voss noticed "+missing+" unfinished "+(missing===1?"duty.":"duties."));
}
function moveNpc(dt) {
  const npc=state.npc,p=state.player;
  npc.moving=false;
  if(!state.returned) return;
  const seen=canSee(npc,p,npc.mode==="Alert"?180:137);
  const inRoom=roomAt(p.floor,p.x,p.y)?.id;
  const restricted=p.floor===2||inRoom==="bedroom"||inRoom==="trophy";
  const misplacement=stations.find(s=>npc.floor===s.floor&&state.disturbed.includes(s.id)&&distance(npc,s)<42);
  if(misplacement) {
    state.disturbed=state.disturbed.filter(id=>id!==misplacement.id);
    changeSuspicion(10);
    notify("Voss noticed something out of place.");
  }
  if(seen) {
    changeSuspicion((restricted?34:state.suspicion>=68?16:-3)*dt);
    if(restricted||state.suspicion>=55) {
      npc.interest={x:p.x,y:p.y};
      npc.holdUntil=state.time+5;
      npc.wait=0;
    }
    if(state.suspicion>=68&&distance(npc,p)<39) return capture();
  } else {
    changeSuspicion(-2.1*dt);
  }
  const destination=plannedFloor();
  const sleeping=state.night&&destination===1&&Math.floor((state.time-state.closeAt)/24)%6===2;
  if(npc.interest && npc.holdUntil<state.time) npc.interest=null;
  if(!sleeping||npc.interest) npc.rest=false;
  if(npc.rest) {
    npc.mode="Asleep";
    return;
  }
  let goal;
  let speed=79;
  if(npc.interest) {
    npc.mode=state.suspicion>=68?"Alert":"Investigating";
    goal=npc.interest;
    speed=state.suspicion>=68?146:108;
  } else {
    npc.mode=state.suspicion>=45?"Observant":"On patrol";
    if(state.time<npc.wait) return;
    if(npc.floor!==destination) goal=crossFloor(npc,destination);
    else if(sleeping) {
      goal={x:329,y:286};
      if(distance(npc,goal)<19) {
        npc.rest=true;
        npc.mode="Asleep";
        return;
      }
    } else {
      const points=patrols[npc.floor];
      let [x,y]=points[npc.index%points.length];
      if(distance(npc,{x,y})<19) {
        npc.index++;
        npc.wait=state.time+1.6;
        [x,y]=points[npc.index%points.length];
      }
      goal={x,y};
    }
  }
  if(!goal) return;
  if(state.time>=npc.routeAt || !npc.route.length) {
    npc.route=routeTo(npc.floor,npc,goal);
    npc.routeAt=state.time+.38;
  }
  while(npc.route.length && distance(npc,npc.route[0])<7) npc.route.shift();
  const next=npc.route[0];
  if(next) motion(npc,next.x-npc.x,next.y-npc.y,speed,dt);
  if(npc.moving&&state.time>=npc.nextStep) {
    npc.nextStep=state.time+.42;
    if(npc.floor===p.floor&&distance(npc,p)<270) {
      noise(npc,57,true);
      sound.play("npc");
    }
  }
}

function advance(dt) {
  state.time+=dt;
  const p=state.player;
  const room=roomAt(p.floor,p.x,p.y)?.id??"yard";
  if(!state.explored.includes(room)) state.explored.push(room);
  if(!state.returned&&state.time>=state.closeAt-7&&!state.warned) {
    state.warned=true;
    sound.play("return");
    notify("A vehicle pulls into the driveway. Voss is returning.");
  }
  if(!state.returned&&state.time>=state.closeAt) {
    state.returned=true;
    state.npc.floor=0;
    sound.play("door");
    audit();
  }
  if(!state.night&&state.time>=state.closeAt+8) {
    state.night=true;
    sound.atmosphere(true,true);
    notify("Nightfall. The cellar can now be opened with the Bedroom Key.");
  }
  movePlayer(dt);
  moveNpc(dt);
  state.ripples=state.ripples.filter(r=>state.time-r.at<.75);
  if(dialog?.type==="task" && state.time-dialog.started>=15) {
    changeSuspicion(9);
    closeModal();
    notify("The task timed out. You can try again.");
  }
}

function toggleMap() {
  mini.hidden=!mini.hidden;
  $("toggleMap").textContent=mini.hidden?"Show":"Hide";
  $("toggleMap").setAttribute("aria-expanded",String(!mini.hidden));
  $("mapLabel").hidden=mini.hidden;
  if(!mini.hidden) drawMini(state);
}
let dutySignature="";
function updateHud() {
  const p=state.player;
  const clock=state.returned?1070+Math.floor((state.time-state.closeAt)*1.3):535+Math.floor(state.time/state.closeAt*535);
  const hour=Math.floor(clock/60)%24;
  $("clock").textContent=String(hour%12||12).padStart(2,"0")+":"+String(clock%60).padStart(2,"0")+(hour>=12?" PM":" AM");
  $("phase").textContent="DAY "+(1+Math.floor(clock/1440))+" • "+(state.status==="intro"?"ARRIVAL":state.night?"NIGHT":state.returned?"DUSK":"WORK SHIFT");
  $("lives").textContent=state.attempts+" attempt"+(state.attempts===1?"":"s");
  $("suspicion").textContent=Math.round(state.suspicion)+"%";
  $("meter").value=state.suspicion;
  $("butcherState").textContent="Voss · "+state.npc.mode;
  $("location").textContent=roomAt(p.floor,p.x,p.y)?.name??"Exterior Yard";
  $("mapLabel").textContent=floors[p.floor].name+" • explored rooms";
  const s=closestStation();
  $("prompt").textContent=p.hidden?"E · Leave hiding spot":s?"E · "+s.name+((s.clue||s.key)?"   Q · Investigate":""):"Explore nearby objects";
  $("toast").textContent=state.message;
  $("toast").hidden=state.status!=="playing"||state.time>=state.messageUntil;
  const done=dutyIds.filter(id=>state.finished.includes(id)).length;
  $("count").textContent=done+" / "+dutyIds.length;
  const signature=dutyIds.map(id=>Number(state.finished.includes(id))).join("");
  if(signature!==dutySignature) {
    dutySignature=signature;
    $("duties").replaceChildren();
    for(const id of dutyIds) {
      const row=document.createElement("li");
      const complete=state.finished.includes(id);
      row.textContent=(complete?"✓ ":"○ ")+stations.find(s=>s.id===id).task;
      if(complete) row.className="done";
      $("duties").append(row);
    }
  }
  const supporting=state.found.filter(id=>important.has(id)).length;
  $("objective").textContent=state.found.includes("cold")
    ? (supporting>=2?"Deliver the case file at the yard bin.":"Log two supporting clues ("+supporting+"/2).")
    : state.key?"Open the kitchen trapdoor after nightfall.":"Find the Bedroom Key upstairs and log supporting clues.";
  updateTaskReadout();
}

document.addEventListener("keydown",event=>{
  if(state.status!=="playing") return;
  const code=event.code;
  const number=code.match(/^Digit([1-3])$/);
  const handled=code in moves || ["KeyE","KeyQ","KeyM","Escape","ShiftLeft","ShiftRight"].includes(code) ||
    (code==="Tab"&&!dialog&&!event.shiftKey&&event.target===screen) || (number&&dialog?.type==="task");
  if(!handled) return;
  event.preventDefault();
  if(!dialog) held.add(code);
  if(event.repeat) return;
  if(code==="KeyM") toggleMap();
  if(code==="Escape"&&dialog) cancelModal();
  if(code==="Tab") openNotebook();
  if(number) stepTask(Number(number[1])-1);
  if(!dialog&&code==="KeyE") interact();
  if(!dialog&&code==="KeyQ") interact(true);
});
document.addEventListener("keyup",event=>held.delete(event.code));
window.addEventListener("blur",()=>held.clear());
document.addEventListener("visibilitychange",()=>held.clear());
$("nextStory").addEventListener("click",()=>{
  sound.unlock();
  sound.play("click");
  if(storyIndex===story.length-1) return setup();
  storyIndex++;
  storyPanel();
});
$("skipStory").addEventListener("click",()=>setup());
$("resume").addEventListener("click",()=>setup(readSave()));
$("sound").addEventListener("click",()=>{
  const on=sound.toggle();
  $("sound").textContent=on?"Sound on":"Sound off";
  $("sound").setAttribute("aria-pressed",String(on));
  if(on) sound.play("click");
});
$("toggleMap").addEventListener("click",toggleMap);
$("notebookButton").addEventListener("click",()=>{
  if(state.status==="playing") openNotebook();
});
$("restart").addEventListener("click",newGame);

function frame(now) {
  const dt=Math.min(.05,(now-lastFrame)/1000);
  lastFrame=now;
  if(state.status==="intro") {
    const message=story[storyIndex][2];
    const length=Math.floor((now-storyStarted)/22)+1;
    const visible=message.slice(0,length);
    if($("storyText").textContent!==visible) $("storyText").textContent=visible;
  } else {
    if(state.status==="playing") advance(dt);
    drawWorld(state,now/1000);
  }
  if(now>=uiAt) {
    updateHud();
    if(!mini.hidden) drawMini(state);
    uiAt=now+125;
  }
  requestAnimationFrame(frame);
}
newGame();
requestAnimationFrame(frame);
