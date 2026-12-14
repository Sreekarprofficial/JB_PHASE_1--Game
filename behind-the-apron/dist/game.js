"use strict";

const story = [
  ["HOLLOW HOUSE POLICE • CASE FILE 07","Seven missing on Briar Lane.","Seven people vanished in six months.","No witnesses came forward. No ransom arrived. Every official search hit a dead end."],
  ["THE LAST NIGHT OF OCTOBER • 11:46 PM","The storm came early.","Rain hit the roof of Voss Family Butcher like handfuls of gravel.","Lenora Pike was closing the shutters when every light in the lane went out.","The shop door was already unlocked. She had not unlocked it.","The storm covered the sound of her. Nobody heard a thing."],
  ["THE HOLLOW CHRONICLE • SPECIAL EDITION","Three dead. One man still smiling.","The delivery driver was found in the canal with his coat neatly folded beside him.","The bookkeeper was found at his own desk, still holding a pen.","Both had carried meat up the lane to Hollow House that week.","The paper printed one suspect's name: none."],
  ["ROWAN VOSS • MARKET BUTCHER","Same hands. Same counter. Same smile.","By morning the shutters were open and the meat was on ice.","He wiped the counter, weighed the cuts, and told the queue a joke.","Then he pinned one note behind the glass, in careful handwriting: HOUSEKEEPER WANTED."],
  ["HOLLOW HOUSE POLICE • WARRANT DENIED","There is no warrant.","Hale lays the rejected paperwork beside a photograph of Hollow House.","Without physical evidence, the court will not authorize a search. If the police go to the cellar too soon, they may lose their only chance to find proof."],
  ["HOLLOW HOUSE POLICE • 2:00 AM","One way into the house.","Captain Mira Hale sets three photographs on the table.","‘Every one of them made a delivery up that lane. We still can’t prove who killed them.’","‘You go in as staff. You keep your cover, and you come out with proof.’"],
  ["THE DAILY GAZETTE • CLASSIFIEDS","A borrowed name.","Voss needs a live-in housekeeper immediately. You answer his classified ad under an alias.","Your badge stays at the station. A spare uniform and a reference letter get you through the door."],
  ["HOLLOW HOUSE • MONDAY MORNING","The door opens before you knock.","Voss steps aside, the cellar keys in his hand. ‘The list is on the table. Follow it exactly.’","Do the chores, keep his suspicion low, and take the evidence to the yard bin before he discovers who you are."]
];
const storyArt=[["case-board",-1],[null,0],[null,1],[null,2],["denied-warrant",3],[null,3],["classified",4],["hallway",5]];
const clueScenes = {
  watch:{title:"The watch is still warm.",lines:["The engraving says L.P. — Lenora Pike. She vanished two weeks ago.","There is no dust on the glass. Somebody wound it this morning.","It is ticking against your palm like a second heartbeat."]},
  ledger:{title:"The ledger has two sets of pages.",lines:["Payments go out on the same nights people disappear.","The last entry is today's date, written in ink that has not dried.","He keeps his orders in two books. One of them is a shopping list."]},
  certificates:{title:"The deaths were written in advance.",lines:["Each certificate is dated two days before the body was found.","A butcher plans his cuts. Somebody planned these too.","Your name is not in the drawer. That only means he has not started your page."]},
  locket:{title:"Somebody buried her photograph.",lines:["The locket was under the roses, wrapped in a dish cloth.","Inside is a woman holding a market bag, smiling at the butcher's sign.","The roses are the only thing in this house he waters."]},
  trophy:{title:"He keeps souvenirs.",lines:["The name tag belongs to a driver who never reached his depot.","It is polished. It sits with the trophies, on a clean shelf.","Somebody in this house is proud of his work."]},
  trace:{title:"The tags read like a calendar.",lines:["Each delivery tag has a date. Each date is a night someone vanished.","One tag is blank and already wired and waiting.","It is your job to make sure he never writes on it."]},
  cold:{title:"The cold room holds more than meat.",lines:["Sealed crates line the back wall: names, clothes, folded wallets.","Every crate is labelled in the same careful handwriting as the notice.","This is the end of the case file, if you can carry it out."]},
  cabinet:{title:"This is not medicine.",lines:["The bottle has a hospital label with the name scratched away.","The dose would put a large man on the floor for an hour.","He is not treating anyone. He is preparing them."]},
  rack:{title:"One slot in the rack is empty.",lines:["A photograph shows the cleaver rack, complete, taken last month.","Now there is a clean gap at hand height, by the cellar door.","Something is always missing from this house. It is never lost."]},
  residue:{title:"The mark is not flour.",lines:["A white line on the pantry floor, drawn with chalk made for carcasses.","It is the size and shape of a person, lying still.","The kitchen is being used to measure something else."]},
  receipt:{title:"The delivery came after closing.",lines:["The receipt is stamped 9:40 PM and signed with a single letter.","No one delivered to the front door. The back lane was used.","The order is small, cold, and paid in cash."]},
  route:{title:"He does not keep a fixed hour.",lines:["The log marks every return: 8:12, 9:40, 11:03, 6:55.","Somebody is watching the lane and writing it down.","The handwriting is not Voss's. Somebody has been up here before you."]}
};
const moves={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const held=new Set();
const saveKey="behind-the-apron-checkpoint-v1";
const nightDelay=13;
const returnWarning=12;
const daytimeSeconds=600;
const suspicionRules={missedDuty:4,missedLimit:36,heardFootstep:3,heardSmallNoise:1,missingItem:10,
  seenHiding:17,unfinished:3,timeout:7,restrictedPerSecond:25,alert:68};
const proofGroups=[
  ["Victim identified",["watch","locket","trophy"]],
  ["Workshop connection",["ledger","certificates","trace","receipt","rack"]]
];
const choreSteps = {
  sink:[{label:"Fill the sink with warm water",act:"hold",tool:"tap",need:1.2},
    {label:"Scrub the grease off the plates",act:"rub",tool:"sponge",need:2100,area:"plate"},
    {label:"Rinse the plates under the tap",act:"hold",tool:"tap",need:1.6},
    {label:"Stack the clean plates in the rack",act:"stack",tool:"plate",need:3}],
  hamper:[{label:"Sort the wash into the right basket",act:"sort",tool:"cloth"},
    {label:"Load the sorted aprons into the drum",act:"stack",tool:"cloth",need:3},
    {label:"Pour detergent into the drawer",act:"hold",tool:"detergent",need:1.5},
    {label:"Turn the wash dial to start the cycle",act:"crank",tool:"washer",need:Math.PI*4},
    {label:"Hang the wet aprons on the line",act:"stack",tool:"cloth",need:3}],
  linen:[{label:"Fold the left edge into the middle",act:"fold",tool:"cloth",fold:0},
    {label:"Fold the right edge over the top",act:"fold",tool:"cloth",fold:1},
    {label:"Fold the linen in half again",act:"fold",tool:"cloth",fold:2},
    {label:"Stack the folded linen in the wardrobe",act:"stack",tool:"folded",need:3}],
  shelf:[{label:"Dust both shelves in long strokes",act:"rub",tool:"duster",need:2000,area:"shelf"},
    {label:"Put the books back in alphabetical order",act:"sort",tool:"book"}],
  filing:[{label:"Sort the bills into the right folders",act:"sort",tool:"paper"},
    {label:"Slide the folders into the cabinet",act:"stack",tool:"folder",need:3}],
  stove:[{label:"Load the wood into the stove",act:"stack",tool:"wood",need:3},
    {label:"Open the flue and wake the fire",act:"crank",tool:"stove",need:Math.PI*3},
    {label:"Pump the bellows until the coal glows",act:"hold",tool:"bellows",need:1.8}],
  island:[{label:"Wipe the butcher block clean",act:"rub",tool:"rag",need:2000,area:"board"},
    {label:"Put the knives back in the right drawer",act:"sort",tool:"knife"}],
  trap:[{label:"Sweep the crumbs off the hatch",act:"rub",tool:"broom",need:2100,area:"hatch"},
    {label:"Tip the sweepings into the bin",act:"stack",tool:"dust",need:2}],
  hutch:[{label:"Polish the silver until it shines",act:"rub",tool:"rag",need:2000,area:"silver"},
    {label:"Set the silverware back in the hutch",act:"sort",tool:"cutlery"}],
  table:[{label:"Clear the plates from the table",act:"stack",tool:"plate",need:3},
    {label:"Wipe the tablecloth down",act:"rub",tool:"rag",need:2000,area:"cloth"}],
  foyer:[{label:"Sweep the front tiles in long strokes",act:"rub",tool:"broom",need:2300,area:"tiles"},
    {label:"Dust the side table",act:"rub",tool:"duster",need:1500,area:"table"}],
  roses:[{label:"Water each rose pot in turn",act:"water",tool:"watering",need:1},
    {label:"Clear the fallen leaves from the path",act:"rub",tool:"broom",need:1700,area:"path"}],
  bin:[{label:"Drop the kitchen bags into the bin",act:"stack",tool:"bag",need:2},
    {label:"Close the lid and latch it",act:"hold",tool:"lid",need:1.2}],
  bath:[{label:"Scrub the ring off the bathtub",act:"rub",tool:"sponge",need:2200,area:"tub"},
    {label:"Rinse the tub and the basin",act:"hold",tool:"tap",need:1.7},
    {label:"Hang the towels on the rail",act:"stack",tool:"towel",need:3}]
};
const sortSets = {
  hamper:[["Clean apron","Light"],["Greasy rag","Dark"],["Work shirt","Light"]],
  shelf:[["Atlas of Hollow","A–F"],["House ledger","G–M"],["Night stories","N–Z"]],
  filing:[["Hale & Sons bill","A–F"],["Moss invoice","G–M"],["Pike receipt","N–Z"]],
  island:[["Carving knife","Drawer A"],["Boning knife","Drawer B"],["Cleaver","Drawer B"]],
  hutch:[["Silver knife","Knives"],["Silver fork","Forks"],["Silver spoon","Spoons"]]
};
const choreLayout={target:{x:300,y:150,rx:156,ry:64},dial:{x:300,y:142,r:72},stack:{x:300,y:118,r:86},
  slotY:78,trayY:246,trayX:[176,300,424],pots:[120,240,360,480],potY:176};
const slotX=(index,count)=>300+(index-(count-1)/2)*168;
const latch = { options:["Circle","Diamond","Square"],order:[2,0,1] };
const workbenchLimit=75;
let state;
let storyIndex=-1;
let storyStarted=performance.now();
let storyComplete=false;
let storyLines=[];
let nextThunder=0;
let lastThunder=-Infinity;
let dialog=null;
let lastFrame=performance.now();
let uiAt=0;
let askingProfile=false;
let pendingProfile={name:"Alex Reed",gender:"woman"};

function readProfile() {
  const name=$("playerName").value.trim().slice(0,18)||"Alex Reed";
  const gender=document.querySelector('input[name="gender"]:checked')?.value||"woman";
  return {name,gender};
}
function identityScreen() {
  $("profile").hidden=false;
  $("storyText").hidden=true;
  $("storyLabel").textContent="HOUSEHOLD REGISTER • NEW HIRE";
  $("storyTitle").textContent="Sign the ledger.";
  $("nextStory").textContent="Begin the shift";
  $("resume").hidden=true;
  screen.setAttribute("aria-label","Sign the household ledger and start the shift");
  $("playerName").focus({preventScroll:true});
}

function fresh(profile={name:"Alex Reed",gender:"woman"}) {
  return {
    status:"intro",time:0,closeAt:daytimeSeconds,night:false,returned:false,attempts:3,profile:{...profile},
    slept:false,sleeping:false,sleepWarn:false,sleepNag:0,clockOffset:0,
    suspicion:0,key:false,finished:[],found:[],linked:[],explored:["foyer"],disturbed:[],ripples:[],
    player:{floor:0,x:560,y:577,dir:{x:0,y:-1},moving:false,hidden:null,nextStep:0},
    npc:{floor:-1,x:557,y:720,dir:{x:0,y:-1},moving:false,mode:"At the market",nextStep:0,
      index:0,route:[],routeAt:0,wait:0,interest:null,holdUntil:0,rest:false},
    message:"",messageUntil:0,transition:false
  };
}
function readSave() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey));
    return data?.status==="playing"&&data.player&&data.attempts>0 ? data : null;
  } catch { return null; }
}
function setup(saved) {
  state=saved??fresh(pendingProfile);
  if(!state.profile) state.profile={...pendingProfile};
  state.status="playing";
  state.transition=false;
  state.player.hidden=null;
  state.player.moving=false;
  state.npc.route=[];
  state.npc.routeAt=0;
  state.ripples=[];
  sound.unlock();
  sound.storm(false);
  sound.atmosphere(state.night,true);
  $("intro").hidden=true;
  $("gameLayout").classList.remove("prologue");
  $("gameHud").hidden=false;
  $("gameControls").hidden=false;
  screen.setAttribute("aria-label","Local view of Hollow House");
  for(const id of ["notebookButton","location","prompt","restart","floorPlan"]) $(id).hidden=false;
  closeModal();
  held.clear();
  if(!saved) notify("Start in the laundry. Doing the wash can uncover your first clue.");
  updateHud();
}
function notify(message) {
  state.message=message;
  state.messageUntil=state.time+4.6;
}
function changeSuspicion(amount,reason) {
  const previous=state.suspicion;
  state.suspicion=clamp(state.suspicion+amount,0,100);
  state.peakSuspicion=Math.max(state.peakSuspicion??previous,state.suspicion);
  if(reason&&state.suspicion>previous) {
    const existing=state.suspicionEvent;
    if(existing?.reason===reason&&state.time-existing.at<1.2) {
      existing.points+=state.suspicion-previous;
      existing.at=state.time;
    } else {
      state.suspicionEvent={reason,points:state.suspicion-previous,at:state.time,started:state.time};
    }
  }
  if(previous<suspicionRules.alert&&state.suspicion>=suspicionRules.alert) sound.play("alert");
}
function storyPanel() {
  const [label,title,...lines]=story[storyIndex]??[
    "HOLLOW HOUSE POLICE • CASE FILE 07","The night the rain came",
    "Start the prologue to hear the storm and follow the investigation."
  ];
  $("storyLabel").textContent=label;
  $("storyTitle").textContent=title;
  $("storyText").hidden=false;
  $("profile").hidden=true;
  $("storyText").replaceChildren();
  storyLines=lines.map(value=>{
    const element=document.createElement("p");
    element.className="story-line";
    $("storyText").append(element);
    return {element,value};
  });
  storyComplete=storyIndex<0;
  $("nextStory").textContent=storyComplete?"Start prologue":"Reveal text";
  $("resume").hidden=storyIndex>=0||askingProfile||!readSave();
  screen.setAttribute("aria-label",title);
  storyStarted=performance.now();
  if(storyComplete) revealStory();
}
function revealStory() {
  for(const {element,value} of storyLines) element.textContent=value;
  storyComplete=true;
  $("nextStory").textContent=storyIndex<0?"Start prologue":storyIndex===story.length-1?"Sign the register":"Continue";
}
function typeStory(now) {
  if(storyComplete) return;
  let remaining=now-storyStarted;
  for(const {element,value} of storyLines) {
    const line=value.slice(0,Math.max(0,Math.floor(remaining/15)));
    if(element.textContent!==line) element.textContent=line;
    remaining-=value.length*15+320;
  }
  if(remaining>=-320) revealStory();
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
  if(dialog?.type==="task" && dialog.mode==="lock"&&dialog.progress>0) {
    if(state.returned) changeSuspicion(suspicionRules.unfinished,"Left a chore unfinished after Voss returned");
    notify("The task is unfinished.");
  } else if(dialog?.type==="task" && (dialog.step>0||dialog.phase>0)) {
    if(state.returned) changeSuspicion(suspicionRules.unfinished,"Left a chore unfinished after Voss returned");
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
      changeSuspicion(suspicionRules.seenHiding,"Voss saw you hide");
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
  if(s.gated&&!state.night&&!state.slept) return notify("Wait for night before opening the trapdoor.");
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
  if(!$("caseNotebook").hidden) renderNotebook();
  sound.play("good");
  closeModal();
  notify(name+" logged"+(method==="swap"?" • matching item left in place.":"."));
}
function investigate(s,fromChore=false) {
  if(s.key) {
    if(state.key) return notify("You already have the bedroom key.");
    state.key=true;
    if(!$("caseNotebook").hidden) renderNotebook();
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
  if(s.id==="cold") return runTask(s,"lock");
  if(!s.portable) {
    record(s,s.photo?"photo":"collect");
    if(fromChore) notify("Found during your chore: "+s.clue[1]+".");
    return;
  }
  showClueScene(s);
}
function showClueScene(s) {
  const [id,,summary]=s.clue;
  const scene=clueScenes[id]||{title:"Something is wrong.",lines:[summary]};
  const {body,buttons}=showModal("scene","SOMETHING IS SUSPICIOUS",scene.title);
  const task=dialog;
  task.station=s;
  const canvas=document.createElement("canvas");
  canvas.width=560;
  canvas.height=200;
  canvas.className="workbench scene";
  canvas.setAttribute("role","img");
  canvas.setAttribute("aria-label",scene.title);
  body.append(canvas);
  task.art=canvas;
  const lines=document.createElement("div");
  lines.className="scene-lines";
  for(const line of scene.lines) paragraph(lines,line);
  body.append(lines);
  paragraph(body,summary);
  sound.play("alert");
  if(!s.portable) {
    addButton(buttons,"Log the evidence",()=>record(s,"collect"),true);
    addButton(buttons,"Step back",closeModal);
    return;
  }
  addButton(buttons,"Photograph it",()=>record(s,"photo"),true);
  addButton(buttons,"Take it and leave a copy",()=>record(s,"swap"));
  addButton(buttons,"Take the item",()=>record(s,"take"));
  addButton(buttons,"Leave it for now",closeModal);
}
function runLock(s) {
  const lockTitle=s.id==="cold"?"Cold Storage Evidence Crate":"Filing Cabinet";
  const {body,buttons}=showModal("task","MATCH THE LATCH",lockTitle);
  Object.assign(dialog,{station:s,mode:"lock",progress:0,started:state.time,clean:true});
  paragraph(body,"Turn the three markings in the right order. A wrong turn makes noise.");
  latch.options.forEach((label,index)=>addButton(buttons,(index+1)+" · "+label,()=>stepTask(index)));
  addButton(buttons,"Leave task",cancelModal);
}
function runTask(s,mode=s.mode) {
  if(mode==="lock") return runLock(s);
  const steps=choreSteps[s.id];
  if(!steps) return;
  lastWorkbench=s.id;
  const {body,buttons}=showModal("task","COVER DUTY",s.task);
  const task=dialog;
  Object.assign(task,{station:s,mode:"chore",steps,step:0,started:state.time,clean:true,
    phase:0,picked:-1,placed:0,angle:0,down:false,holding:false,cranking:false,trail:[],sparks:[]});
  task.canvas=document.createElement("canvas");
  task.canvas.width=600;
  task.canvas.height=300;
  task.canvas.className="workbench";
  task.canvas.setAttribute("aria-label","Chore mini-game. Use the pointer, or press 1 and Space.");
  body.append(task.canvas);
  const bar=document.createElement("p");
  bar.className="task-status";
  body.append(bar);
  task.readout=bar;
  task.instruction=document.createElement("p");
  task.instruction.className="task-instruction";
  body.append(task.instruction);
  task.clock=document.createElement("p");
  task.clock.className="task-clock";
  body.append(task.clock);
  task.action=addButton(buttons,"Do it · 1",()=>choreKey(task),true);
  const position=event=>{
    const rect=task.canvas.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*task.canvas.width/rect.width,
      y:(event.clientY-rect.top)*task.canvas.height/rect.height};
  };
  task.canvas.addEventListener("pointerdown",event=>{
    if(dialog!==task||task.finish||!event.isPrimary) return;
    event.preventDefault();
    task.canvas.setPointerCapture(event.pointerId);
    choreDown(task,position(event));
  });
  task.canvas.addEventListener("pointermove",event=>{
    if(dialog!==task) return;
    choreMove(task,position(event));
  });
  const release=event=>{
    if(dialog!==task) return;
    choreUp(task,position(event));
  };
  task.canvas.addEventListener("pointerup",release);
  task.canvas.addEventListener("pointercancel",()=>{task.down=false;task.holding=false;task.cranking=false;});
  addButton(buttons,"Leave task",cancelModal);
  beginStep(task);
}
function beginStep(task) {
  const step=task.steps[task.step];
  Object.assign(task,{phase:0,picked:-1,placed:0,angle:0,finish:null,holding:false,cranking:false,
    down:false,items:null,slots:[],trail:[],sparks:[],keySlot:0});
  task.tool={x:choreLayout.target.x,y:choreLayout.target.y,px:300,py:150,vx:0,vy:0};
  if(step.act==="sort") {
    const set=sortSets[task.station.id]||[["Item","A"],["Item","B"]];
    task.slots=[...new Set(set.map(item=>item[1]))];
    task.items=set.map(([name,group])=>({name,group,done:false}));
    for(let i=task.items.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [task.items[i],task.items[j]]=[task.items[j],task.items[i]];
    }
  }
  if(step.act==="stack") task.items=Array.from({length:step.need},()=>({done:false}));
  if(step.act==="water") {
    task.pots=[0,0,0,0];
    task.pot=0;
  }
  updateChoreText(task);
  sound.play("click");
}
function updateChoreText(task) {
  const step=task.steps[task.step];
  if(!step) return;
  const hints={rub:"Drag across the work area until it is clean.",hold:"Press and hold on the control.",
    sort:"Pick up an item, then drop it in the matching slot.",stack:"Pick up each item, then place it on the marked spot.",
    fold:"Drag the marked edge over to the dotted fold line.",crank:"Drag around the dial in full circles.",
    water:"Hold the can over a pot until it is full."};
  task.instruction.textContent=step.label;
  task.action.textContent="Do it · 1";
  task.action.disabled=Boolean(task.finish);
  task.readout.textContent="Step "+(task.step+1)+" / "+task.steps.length+(task.finish?" · done":"")+(step.act==="sort"||step.act==="stack"?" · "+task.placed+"/"+task.items.length:"");
  task.hint=hints[step.act]||"";
  task.clock.textContent=task.hint;
}
function updateTaskReadout() {
  if(dialog?.type!=="task") return;
  if(dialog.mode==="lock"||dialog.finish) return;
  if(dialog.clock) dialog.clock.textContent="Time left: "+Math.max(0,Math.ceil(workbenchLimit-(state.time-dialog.started)))+"s · "+(dialog.hint||"");
}
function inEllipse(pt,c) {
  const rx=c.rx??c.r??40,ry=c.ry??c.r??40;
  return Math.pow((pt.x-c.x)/rx,2)+Math.pow((pt.y-c.y)/ry,2)<=1;
}
function inRect(pt,r) {
  return pt.x>=r.x&&pt.x<=r.x+r.w&&pt.y>=r.y&&pt.y<=r.y+r.h;
}
function foldZone(index) {
  if(index===1) return {x:356,y:74,w:96,h:134};
  if(index===2) return {x:200,y:168,w:200,h:46};
  return {x:148,y:74,w:96,h:134};
}
function itemAt(task,pt) {
  for(let i=0;i<task.items.length;i++) {
    if(task.items[i].done) continue;
    if(Math.hypot(pt.x-choreLayout.trayX[i%3],pt.y-choreLayout.trayY)<58) return i;
  }
  return -1;
}
function slotAt(task,pt) {
  for(let i=0;i<task.slots.length;i++) {
    if(Math.abs(pt.x-slotX(i,task.slots.length))<76&&Math.abs(pt.y-choreLayout.slotY)<64) return i;
  }
  return -1;
}
function nearestPot(pt) {
  let best=-1,bestD=110;
  choreLayout.pots.forEach((x,index)=>{
    const d=Math.hypot(pt.x-x,pt.y-choreLayout.potY);
    if(d<bestD){best=index;bestD=d;}
  });
  return best;
}
function rub(task,amount) {
  const step=task.steps[task.step];
  task.phase=Math.min(1,task.phase+amount/step.need);
  task.trail.push({x:task.tool.x,y:task.tool.y,at:state.time});
  if(task.trail.length>80) task.trail.shift();
  if(task.phase>=1) completeStep(task);
}
function choreDown(task,pt) {
  const step=task.steps[task.step];
  if(!step||task.finish) return;
  task.down=true;
  task.start=pt;
  task.tool.x=pt.x;
  task.tool.y=pt.y;
  if(step.act==="hold") {
    if(inEllipse(pt,choreLayout.target)) {
      task.holding=true;
      sound.play(step.tool==="tap"?"water":"click");
    }
  }
  if(step.act==="water") {
    const pot=nearestPot(pt);
    if(pot<0) return;
    task.pot=pot;
    task.holding=true;
    sound.play("water");
  }
  if(step.act==="crank"&&inEllipse(pt,choreLayout.dial)) {
    task.cranking=true;
    task.lastAngle=Math.atan2(pt.y-choreLayout.dial.y,pt.x-choreLayout.dial.x);
  }
  if(step.act==="sort"||step.act==="stack") {
    if(step.act==="stack"&&task.picked>=0&&inEllipse(pt,choreLayout.stack)) return placeStack(task);
    const item=itemAt(task,pt);
    if(item>=0) {
      task.picked=item;
      sound.play("click");
    }
  }
}
function choreMove(task,pt) {
  const step=task.steps[task.step];
  const dx=pt.x-task.tool.x,dy=pt.y-task.tool.y;
  task.tool.vx=dx;
  task.tool.vy=dy;
  task.tool.x=pt.x;
  task.tool.y=pt.y;
  if(!task.down||!step||task.finish) return;
  if(step.act==="rub"&&inEllipse(pt,choreLayout.target)) rub(task,Math.min(44,Math.hypot(dx,dy)));
  if(step.act==="crank"&&task.cranking) {
    const angle=Math.atan2(pt.y-choreLayout.dial.y,pt.x-choreLayout.dial.x);
    let delta=angle-task.lastAngle;
    if(delta>Math.PI) delta-=Math.PI*2;
    if(delta<-Math.PI) delta+=Math.PI*2;
    task.lastAngle=angle;
    task.angle+=Math.abs(delta);
    if(task.angle>=step.need) completeStep(task);
  }
}
function choreUp(task,pt) {
  const wasDown=task.down;
  task.down=false;
  task.holding=false;
  task.cranking=false;
  const step=task.steps[task.step];
  if(!wasDown||!step||task.finish) return;
  if(step.act==="sort"&&task.picked>=0) {
    const slot=slotAt(task,pt);
    if(slot>=0) placeSort(task,slot);
  }
  if(step.act==="stack"&&task.picked>=0&&inEllipse(pt,choreLayout.stack)) placeStack(task);
  if(step.act==="fold") {
    const zone=foldZone(step.fold??0);
    if(inRect(task.start,zone)&&Math.abs(pt.x-300)<78&&pt.y>64&&pt.y<250) {
      sound.play("click");
      completeStep(task);
    }
  }
}
function placeSort(task,slot) {
  const item=task.items[task.picked];
  if(!item) return;
  if(item.group!==task.slots[slot]) {
    task.clean=false;
    noise(state.player,40);
    sound.play("door");
    task.sparks.push({x:slotX(slot,task.slots.length),y:choreLayout.slotY,at:state.time,wrong:true});
    return;
  }
  item.done=true;
  task.placed++;
  task.picked=-1;
  task.sparks.push({x:slotX(slot,task.slots.length),y:choreLayout.slotY,at:state.time});
  sound.play("good");
  if(task.placed===task.items.length) completeStep(task);
  else updateChoreText(task);
}
function placeStack(task) {
  const index=task.items.findIndex(item=>!item.done);
  if(index<0) return;
  task.items[index].done=true;
  task.placed++;
  task.picked=-1;
  task.sparks.push({x:choreLayout.stack.x,y:choreLayout.stack.y,at:state.time});
  sound.play("click");
  if(task.placed===task.items.length) completeStep(task);
  else updateChoreText(task);
}
function nextPot(task) {
  sound.play("good");
  const next=task.pots.findIndex((value,index)=>index>(task.pot??0)&&value<1);
  const any=task.pots.findIndex(value=>value<1);
  if(any<0) return completeStep(task);
  task.pot=next<0?any:next;
}
function completeStep(task) {
  if(task.finish) return;
  const step=task.steps[task.step];
  task.finish={at:state.time,dur:step.act==="crank"?1.1:.65};
  sound.play(step.act==="crank"?"washer":"good");
  if(["crank","hold"].includes(step.act)) noise(state.player,50);
  updateChoreText(task);
}
function choreKey(task) {
  if(dialog!==task||task.finish) return;
  const step=task.steps[task.step];
  if(!step) return;
  if(step.act==="rub") rub(task,120);
  else if(step.act==="fold") {
    sound.play("click");
    completeStep(task);
  } else if(step.act==="crank") {
    task.angle+=Math.PI*.6;
    sound.play("click");
    if(task.angle>=step.need) completeStep(task);
  } else if(step.act==="sort") {
    if(task.picked<0) {
      task.picked=task.items.findIndex(item=>!item.done);
      task.keySlot=0;
      sound.play("click");
    } else {
      placeSort(task,task.keySlot%task.slots.length);
      task.keySlot=(task.keySlot+1)%task.slots.length;
    }
  } else if(step.act==="stack") {
    if(task.picked<0) task.picked=task.items.findIndex(item=>!item.done);
    else placeStack(task);
  } else if(step.act==="water") {
    task.pots[task.pot]=1;
    nextPot(task);
  } else if(step.act==="hold") {
    task.phase=Math.min(1,task.phase+.2);
    if(task.phase>=1) completeStep(task);
  }
}
function finishTask(task) {
  const s=task.station;
  if(!state.finished.includes(s.id)) state.finished.push(s.id);
  changeSuspicion(task.clean?-8:-3);
  sound.play("good");
  closeModal();
  if(s.clue&&!state.found.includes(s.clue[0])&&(!s.night||state.night)) {
    notify("Chore complete. Something in this room is wrong.");
    return showClueScene(s);
  }
  notify(s.task+" complete.");
}
function stepTask(index) {
  if(dialog?.type!=="task"||dialog.mode!=="lock") return;
  if(index!==latch.order[dialog.progress]) {
    dialog.clean=false;
    noise(state.player,65);
    sound.play("door");
    return;
  }
  dialog.progress++;
  sound.play("click");
  noise(state.player,35);
  if(dialog.progress===latch.order.length) showClueScene(dialog.station);
}
function advanceWorkbench(dt) {
  const task=dialog;
  if(task?.type!=="task") return;
  if(task.mode==="lock") {
    if(state.time-task.started>=15) {
      closeModal();
      notify("The latch resets. You can try again.");
    }
    return;
  }
  if(task.finish) {
    if(state.time>=task.finish.at+task.finish.dur) {
      task.step++;
      if(task.step>=task.steps.length) return finishTask(task);
      beginStep(task);
    }
    return;
  }
  const step=task.steps[task.step];
  const active=task.holding||held.has("Space");
  if(step.act==="hold"&&active) {
    task.phase=Math.min(1,task.phase+dt/step.need);
    if(task.phase>=1) completeStep(task);
  }
  if(step.act==="water"&&active&&task.pots[task.pot]<1) {
    task.pots[task.pot]=Math.min(1,task.pots[task.pot]+dt/1.1);
    if(task.pots[task.pot]>=1) nextPot(task);
  }
  task.sparks=task.sparks.filter(spark=>state.time-spark.at<.6);
  if(state.time-task.started>=workbenchLimit) {
    if(state.returned) changeSuspicion(suspicionRules.timeout,"A chore timed out after Voss returned");
    closeModal();
    notify("The task timed out. You can try again.");
  }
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
function bedReady() {
  return !state.slept&&state.night&&clockMinutes()>=1380;
}
function optionsFor(s) {
  const choices=[];
  if(s.sleep&&!state.slept) choices.push([bedReady()?"Sleep until morning":"Too early to sleep",sleepNow]);
  if(s.task&&!state.finished.includes(s.id)) choices.push([s.task,()=>runTask(s)]);
  if(s.key||s.clue) choices.push([s.key?"Take key":s.id==="cold"?"Open evidence crate":"Investigate",()=>investigate(s)]);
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
  if(s.sleep&&!bedReady()) paragraph(body,"The bed is for after 11 PM. Voss is still awake.");
  options.forEach(([name,action],index)=>addButton(buttons,name,action,index===0));
  addButton(buttons,"Back",closeModal);
}

let lastWorkbench=null;
function approachWorkbench() {
  if(state.transition||state.player.hidden||state.status!=="playing") return;
  const s=closestStation();
  if(!s||s.id!==lastWorkbench) lastWorkbench=null;
  if(dialog||!s?.task||distance(state.player,s)>32||s.id===lastWorkbench||state.finished.includes(s.id)) return;
  lastWorkbench=s.id;
  runTask(s);
}

function openNotebook() {
  if(dialog) cancelModal();
  const notebook=$("caseNotebook");
  notebook.hidden=!notebook.hidden;
  $("notebookButton").setAttribute("aria-expanded",String(!notebook.hidden));
  if(!notebook.hidden) {
    renderNotebook();
    notebook.scrollIntoView({block:"nearest"});
  }
}
function renderNotebook() {
  const body=$("caseNotes");
  body.replaceChildren();
  paragraph(body,"Dead-drop: cold storage evidence and two clues marked ★.");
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
      addButton(body,"Link "+name.toLowerCase(),()=>{
        state.linked.push(name);
        sound.play("good");
        renderNotebook();
      });
    }
  }
}

function openFloorPlan() {
  if(state.status!=="playing") return;
  const plan=$("largeMap");
  plan.hidden=!plan.hidden;
  mini.hidden=!plan.hidden;
  $("floorPlan").textContent=plan.hidden?"Enlarge map":"Compact map";
  $("floorPlan").setAttribute("aria-expanded",String(!plan.hidden));
  if(!plan.hidden) drawFloorPlan(state,plan);
  else drawMini(state);
}

function capture() {
  if(state.status!=="playing") return;
  state.transition=false;
  $("fade").classList.remove("on");
  state.attempts--;
  sound.play("alert");
  if(state.attempts===0) return finish(false);
  state.status="captured";
  const {body,buttons}=showModal("capture","COVER BLOWN","Voss caught you, "+state.profile.name+".");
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
  const {body,buttons}=showModal("end",won?"CASE COMPLETE":"CASE CLOSED",(won?"The file is out, ":"Your cover is gone, ")+state.profile.name+".");
  paragraph(body,won?"The police recovered the case file from the yard. The cold storage records give them grounds to reopen the disappearances.":"Voss recognized the investigator. The evidence never reached the police.");
  const assigned=dutyIds.filter(id=>state.finished.includes(id)).length;
  paragraph(body,assigned+" of "+dutyIds.length+" shift duties finished · "+state.found.length+" clues recorded · "+Math.round(state.peakSuspicion??state.suspicion)+"% peak suspicion.");
  const evidence=state.found.map(id=>clues.get(id)?.[1]).filter(Boolean);
  paragraph(body,evidence.length?"Evidence logged: "+evidence.join(", ")+".":"No evidence was logged.");
  if(!won&&state.suspicionEvent) paragraph(body,"Last suspicion increase: "+state.suspicionEvent.reason+".");
  addButton(buttons,"New investigation",newGame,true);
}
function newGame() {
  askingProfile=false;
  pendingProfile={name:"Alex Reed",gender:"woman"};
  state=fresh(pendingProfile);
  $("playerName").value="";
  $("profile").hidden=true;
  $("storyText").hidden=false;
  lastWorkbench=null;
  held.clear();
  closeModal();
  $("fade").classList.remove("on");
  $("intro").hidden=false;
  $("gameLayout").classList.add("prologue");
  $("gameHud").hidden=true;
  $("gameControls").hidden=true;
  $("caseNotebook").hidden=true;
  $("notebookButton").setAttribute("aria-expanded","false");
  $("largeMap").hidden=true;
  mini.hidden=false;
  $("mapLabel").hidden=false;
  $("toggleMap").textContent="Hide";
  $("toggleMap").setAttribute("aria-expanded","true");
  $("floorPlan").textContent="Enlarge map";
  $("floorPlan").setAttribute("aria-expanded","false");
  for(const id of ["notebookButton","location","prompt","restart","toast","floorPlan"]) $(id).hidden=true;
  sound.atmosphere(false,false);
  sound.storm(false);
  storyIndex=-1;
  lastThunder=-Infinity;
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
  changeSuspicion(radius>=70?suspicionRules.heardFootstep:suspicionRules.heardSmallNoise,"Voss heard a nearby noise");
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
  if(!portal) {
    const point=patrols[next]?.[0]??[560,577];
    npc.floor=next;
    [npc.x,npc.y]=point;
    npc.route=[];
    npc.routeAt=0;
    npc.index=0;
    npc.wait=state.time+.5;
    return null;
  }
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
  changeSuspicion(Math.min(suspicionRules.missedLimit,missing*suspicionRules.missedDuty),"Unfinished duties when Voss returned");
  if(missing) notify("Voss noticed "+missing+" unfinished "+(missing===1?"duty.":"duties."));
}
function moveNpc(dt) {
  const npc=state.npc,p=state.player;
  npc.moving=false;
  if(!state.returned) return;
  if(npc.floor<0) {
    npc.floor=0;
    npc.x=557;
    npc.y=720;
    npc.route=[];
    npc.routeAt=0;
  }
  const seen=canSee(npc,p,npc.mode==="Alert"?180:137);
  const inRoom=roomAt(p.floor,p.x,p.y)?.id;
  const restricted=p.floor===2||inRoom==="bedroom"||inRoom==="trophy";
  const misplacement=stations.find(s=>npc.floor===s.floor&&state.disturbed.includes(s.id)&&distance(npc,s)<42);
  if(misplacement) {
    state.disturbed=state.disturbed.filter(id=>id!==misplacement.id);
    changeSuspicion(suspicionRules.missingItem,"Voss noticed a missing item");
    notify("Voss noticed something out of place.");
  }
  if(seen) {
    changeSuspicion((restricted?suspicionRules.restrictedPerSecond:state.suspicion>=suspicionRules.alert?12:-2)*dt,restricted?"Voss saw you in a restricted room":"Voss recognized you while on alert");
    if(restricted||state.suspicion>=55) {
      npc.interest={x:p.x,y:p.y};
      npc.holdUntil=state.time+5;
      npc.wait=0;
    }
    if(state.suspicion>=suspicionRules.alert&&distance(npc,p)<39) return capture();
  } else {
    changeSuspicion(-.3*dt);
  }
  if(state.sleeping) {
    npc.mode="Asleep";
    npc.rest=true;
    return;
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
    npc.mode=state.suspicion>=suspicionRules.alert?"Alert":"Investigating";
    goal=npc.interest;
    speed=state.suspicion>=suspicionRules.alert?146:108;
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

function clockMinutes(s=state) {
  if(!s.returned) {
    const fraction=clamp(s.time/s.closeAt,0,1);
    const time=fraction<=.5 ? 535+fraction*490 : 780+(fraction-.5)*780;
    return Math.floor(time)+(s.clockOffset||0);
  }
  return 1170+Math.floor((s.time-s.closeAt)*1.3)+(s.clockOffset||0);
}
function checkBedtime(dt) {
  if(!state.returned||state.slept||state.sleeping) return;
  const minutes=clockMinutes();
  if(minutes>=1380&&!state.sleepWarn&&!dialog) {
    state.sleepWarn=true;
    state.sleepNag=state.time+52;
    showBedWarning();
  } else if(state.sleepWarn&&!dialog&&state.time>=state.sleepNag) {
    state.sleepNag=state.time+52;
    notify("It is past 11 PM. Go to bed, "+state.profile.name+", or suspicion will rise.");
  }
  if(!dialog&&minutes>=1420) changeSuspicion(.5*dt,"Still awake after 11 PM");
}
function showBedWarning() {
  sound.play("return");
  const {body,buttons}=showModal("sleep","HOLLOW HOUSE • 11:00 PM","Go to bed, "+state.profile.name+".");
  paragraph(body,"Voss is upstairs. He checks the doors before he sleeps.");
  paragraph(body,"If he finds you working after eleven, your cover is gone.");
  paragraph(body,"Your bed is in the servant quarters, on the first floor.");
  addButton(buttons,"I am going to bed",()=>{
    closeModal();
    notify("Take the stairs. The servant quarters are on the first floor.");
  },true);
  addButton(buttons,"Keep working",()=>{
    changeSuspicion(8,"Stayed up after 11 PM");
    closeModal();
  });
}
function wakeUp() {
  state.sleeping=false;
  const now=clockMinutes();
  let target=Math.floor(now/1440)*1440+360;
  if(target<=now) target+=1440;
  state.clockOffset=(state.clockOffset||0)+(target-now);
  state.night=false;
  state.sleepWarn=true;
  Object.assign(state.npc,{rest:false,mode:"On patrol",floor:0,interest:null,route:[],routeAt:0,wait:state.time+2});
  sound.atmosphere(false,true);
  closeModal();
  notify("You are awake. It is six in the morning. Voss is already downstairs.");
}
function sleepNow() {
  closeModal();
  if(!bedReady()) return notify("It is too early to sleep. Come back after 11 PM.");
  state.slept=true;
  state.sleeping=true;
  state.sleepWarn=true;
  positionPlayer(1,602,305);
  Object.assign(state.npc,{rest:true,mode:"Asleep",floor:1,interest:null,route:[],routeAt:0,holdUntil:0,wait:state.time+30});
  changeSuspicion(-20,"Slept before Voss checked the doors");
  sound.play("good");
  const {body,buttons}=showModal("sleep","SERVANT QUARTERS • NIGHT","You sleep.");
  paragraph(body,"Voss climbs the stairs, checks the doors, and closes his bedroom door.");
  paragraph(body,"You sleep until six in the morning. The house is quiet, and Voss is already up.");
  addButton(buttons,"Wake up",wakeUp,true);
}

function advance(dt,elapsed=dt) {
  state.time+=elapsed;
  const p=state.player;
  const room=roomAt(p.floor,p.x,p.y)?.id??"yard";
  if(!state.explored.includes(room)) state.explored.push(room);
  if(!state.returned&&state.time>=state.closeAt-returnWarning&&!state.warned) {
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
  if(!state.slept&&!state.night&&state.time>=state.closeAt+nightDelay) {
    state.night=true;
    sound.atmosphere(true,true);
    notify("Nightfall. The cellar can now be opened with the Bedroom Key.");
  }
  checkBedtime(dt);
  movePlayer(dt);
  moveNpc(dt);
  if(state.status!=="playing") return;
  approachWorkbench();
  advanceWorkbench(dt);
  state.ripples=state.ripples.filter(r=>state.time-r.at<.75);
}

function toggleMap() {
  const plan=$("largeMap");
  const hide=!mini.hidden||!plan.hidden;
  mini.hidden=hide;
  plan.hidden=true;
  $("floorPlan").hidden=hide;
  $("floorPlan").textContent="Enlarge map";
  $("floorPlan").setAttribute("aria-expanded","false");
  $("toggleMap").textContent=hide?"Show":"Hide";
  $("toggleMap").setAttribute("aria-expanded",String(!hide));
  $("mapLabel").hidden=hide;
  if(!mini.hidden) drawMini(state);
}
let dutySignature="";
let caseProgressSignature="";
function updateCaseProgress(supporting) {
  const cold=state.found.includes("cold");
  const signature=[state.key,Math.min(2,supporting),cold].join("/");
  if(signature===caseProgressSignature) return;
  caseProgressSignature=signature;
  const list=$("caseProgress");
  list.replaceChildren();
  for(const [done,label] of [
    [supporting>=2,"Supporting clues ("+Math.min(2,supporting)+"/2)"],
    [state.key,"Bedroom key"],
    [cold,"Cold storage evidence"]
  ]) {
    const row=document.createElement("li");
    row.className=done?"done":"";
    row.textContent=(done?"✓ ":"○ ")+label;
    list.append(row);
  }
}

function updateSuspicionReaction() {
  const event=state.suspicionEvent;
  const panel=$("vossAlert");
  const hidden=state.status!=="playing"||!event||state.time-event.at>4.4;
  if(panel.hidden!==hidden) panel.hidden=hidden;
  if(hidden) return;
  const alerted=state.suspicion>=suspicionRules.alert;
  panel.dataset.level=alerted?"alert":"suspicious";
  const title=alerted?"Voss is on alert":"Voss is suspicious";
  const points="+"+Math.max(1,Math.round(event.points))+" suspicion";
  for(const [id,value] of [["reactionTitle",title],["reactionReason",event.reason],["reactionPoints",points]]) {
    if($(id).textContent!==value) $(id).textContent=value;
  }
  drawSuspicionPortrait($("vossFace"),state.time-(event.started??event.at),alerted);
}

function updateHud() {
  const p=state.player;
  const clock=clockMinutes(state);
  const hour=Math.floor(clock/60)%24;
  $("clock").textContent=String(hour%12||12).padStart(2,"0")+":"+String(clock%60).padStart(2,"0")+(hour>=12?" PM":" AM");
  const phaseName=state.status==="intro"?"ARRIVAL":state.sleeping?"SLEEP":state.night?"NIGHT":state.slept?(hour<12?"MORNING":"DAY"):state.returned?"DUSK":"WORK SHIFT";
  $("phase").textContent="DAY "+(1+Math.floor(clock/1440))+" • "+phaseName;
  $("lives").textContent=state.attempts+" attempt"+(state.attempts===1?"":"s");
  const untilReturn=Math.max(0,Math.ceil(state.closeAt-state.time));
  $("returnTimer").textContent=state.returned?"Voss has returned.":Math.floor(untilReturn/60)+":"+String(untilReturn%60).padStart(2,"0")+" until Voss returns";
  $("suspicion").textContent=Math.round(state.suspicion)+"%";
  $("meter").value=state.suspicion;
  $("butcherState").textContent="Voss · "+state.npc.mode;
  const event=state.suspicionEvent;
  $("suspicionReason").textContent=event
    ? "Last increase: "+event.reason+" (+"+Math.max(1,Math.round(event.points))+"%)."
    : "Unfinished duties, heard noise, missing items, and being seen in restricted rooms raise suspicion.";
  $("location").textContent=roomAt(p.floor,p.x,p.y)?.name??"Exterior Yard";
  $("mapLabel").textContent=floors[p.floor].name+" • explored rooms";
  const s=closestStation();
  $("prompt").textContent=p.hidden?"E · Leave hiding spot":s?"E · "+s.name+((s.clue||s.key)?"   Q · Investigate":""):"Explore nearby objects";
  $("toast").textContent=state.message;
  $("toast").hidden=state.status!=="playing"||state.time>=state.messageUntil;
  const done=dutyIds.filter(id=>state.finished.includes(id)).length;
  $("count").textContent=done+" / "+dutyIds.length;
  $("taskBar").value=done;
  $("whoami").textContent=state.profile.name+" • housekeeper";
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
  updateCaseProgress(supporting);
  $("objective").textContent=clock>=1380&&state.night&&!state.slept
    ? "It is past 11 PM. Sleep in the servant quarters."
    : state.found.includes("cold")
      ? (supporting>=2?"Deliver the case file at the yard bin.":"Log two supporting clues ("+supporting+"/2).")
      : state.key?(state.night||state.slept?"Open the kitchen trapdoor.":"Open the kitchen trapdoor after nightfall."):"Find the Bedroom Key upstairs and log supporting clues.";
  updateTaskReadout();
}

document.addEventListener("keydown",event=>{
  if(state.status!=="playing") return;
  const code=event.code;
  const number=code.match(/^Digit([1-3])$/);
  const inTask=dialog?.type==="task";
  const handled=code in moves || ["KeyE","KeyQ","KeyM","Escape","ShiftLeft","ShiftRight","Space"].includes(code) ||
    (code==="Tab"&&!dialog&&!event.shiftKey&&event.target===screen) || (number&&inTask);
  if(!handled) return;
  event.preventDefault();
  if(!dialog||inTask) held.add(code);
  if(event.repeat) return;
  if(inTask) {
    if(dialog.mode==="lock") {
      if(number) stepTask(Number(number[1])-1);
    } else if(code==="Space"||number) choreKey(dialog);
    return;
  }
  if(code==="KeyM") toggleMap();
  if(code==="Escape"&&dialog) cancelModal();
  if(code==="Tab") openNotebook();
  if(!dialog&&code==="KeyE") interact();
  if(!dialog&&code==="KeyQ") interact(true);
});
document.addEventListener("keyup",event=>held.delete(event.code));
window.addEventListener("blur",()=>held.clear());
document.addEventListener("visibilitychange",()=>{
  held.clear();
  lastFrame=performance.now();
});
$("nextStory").addEventListener("click",()=>{
  sound.unlock();
  sound.play("click");
  if(storyIndex<0) {
    sound.storm(true);
    nextThunder=performance.now()+650;
  } else if(!storyComplete) {
    return revealStory();
  }
  if(storyIndex===story.length-1) {
    if(!askingProfile) {
      askingProfile=true;
      identityScreen();
      return;
    }
    pendingProfile=readProfile();
    return setup();
  }
  storyIndex++;
  if(storyIndex===story.length-1) sound.storm(false);
  storyPanel();
});
$("playerName").addEventListener("keydown",event=>{
  if(event.key==="Enter") $("nextStory").click();
});
$("resume").addEventListener("click",()=>setup(readSave()));
$("sound").addEventListener("click",()=>{
  const on=sound.toggle();
  $("sound").textContent=on?"Sound on":"Sound off";
  $("sound").setAttribute("aria-pressed",String(on));
  if(on) sound.play("click");
});
$("toggleMap").addEventListener("click",toggleMap);
$("floorPlan").addEventListener("click",openFloorPlan);
$("closeNotes").addEventListener("click",openNotebook);
$("notebookButton").addEventListener("click",()=>{
  if(state.status==="playing") openNotebook();
});
$("restart").addEventListener("click",newGame);

for(const rule of [
  "+"+suspicionRules.missedDuty+"% per unfinished assigned chore when Voss returns (up to "+suspicionRules.missedLimit+"%).",
  "+"+suspicionRules.heardSmallNoise+"–"+suspicionRules.heardFootstep+"% if Voss hears a nearby noise. Shift makes footsteps quieter.",
  "+"+suspicionRules.missingItem+"% if Voss notices a missing item, or +"+suspicionRules.seenHiding+"% if he sees you enter a hiding spot.",
  "After his return, an abandoned chore can add +"+suspicionRules.unfinished+"% and a timed-out chore adds +"+suspicionRules.timeout+"%.",
  "Being seen in a restricted room adds up to "+suspicionRules.restrictedPerSecond+"% per second. At "+suspicionRules.alert+"%, he can catch you if he gets close and sees you.",
  "Finish chores or break line of sight to let suspicion fall."
]) {
  const row=document.createElement("li");
  row.textContent=rule;
  $("suspicionRules").append(row);
}

function frame(now) {
  const elapsed=Math.max(0,(now-lastFrame)/1000)||0;
  const dt=Math.min(.05,elapsed);
  lastFrame=now;
  try {
  if(state.status==="intro") {
    typeStory(now);
    if(storyIndex>=0&&storyIndex<story.length-1&&now>=nextThunder) {
      lastThunder=now;
      nextThunder=now+6800+Math.random()*4200;
      sound.thunder();
    }
    const [art,scene]=storyArt[storyIndex]??[null,-1];
    drawStory(scene,now/1000,(now-storyStarted)/1000,(now-lastThunder)/1000,art);
  } else {
    if(state.status==="playing"&&!document.hidden) advance(dt,elapsed);
    drawWorld(state,now/1000);
    if(dialog?.type==="task"&&dialog.canvas) drawChore(dialog,state.time);
    else if(dialog?.type==="scene"&&dialog.art) drawClueScene(dialog,state.time);
  }
  updateSuspicionReaction();
  if(now>=uiAt) {
    updateHud();
    if(!mini.hidden) drawMini(state);
    if(!$("largeMap").hidden) drawFloorPlan(state,$("largeMap"));
    uiAt=now+125;
  }
  } catch(error) {
    console.error("Frame error",error);
  }
  requestAnimationFrame(frame);
}
newGame();
requestAnimationFrame(frame);
