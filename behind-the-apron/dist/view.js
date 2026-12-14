"use strict";

const $ = id=>document.getElementById(id);
const screen=$("screen");
const canvas2d=screen.getContext("2d");
const mini=$("mini");
const map2d=mini.getContext("2d");
const zoom=1.35;
const palettes={
  wood:["#85705a","#6f5949","#9a7c5d"], rug:["#755244","#604538","#8b6251"],
  tile:["#77796b","#626659","#909285"], checker:["#92907a","#57534b","#b0a68e"],
  cement:["#68665e","#564e46","#79766b"],cold:["#65777c","#506368","#859699"]
};

function box(ctx,x,y,w,h,fill,stroke) {
  ctx.fillStyle=fill;
  ctx.fillRect(x,y,w,h);
  if(stroke) {
    ctx.strokeStyle=stroke;
    ctx.lineWidth=3;
    ctx.strokeRect(x,y,w,h);
  }
}
function oval(ctx,x,y,rx,ry,fill,stroke) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=fill;
  ctx.fill();
  if(stroke) {
    ctx.strokeStyle=stroke;
    ctx.lineWidth=3;
    ctx.stroke();
  }
}
function line(ctx,x,y,xx,yy,color,width=2) {
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(xx,yy);
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}
function text(ctx,label,x,y,size,color,align="center") {
  ctx.font="bold "+size+"px Segoe UI, sans-serif";
  ctx.fillStyle=color;
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  ctx.fillText(label,x,y);
}
function prop(ctx,x,y,w,h,fill) {
  box(ctx,x+5,y+8,w,h,"#1b151671");
  box(ctx,x,y,w,h,fill,"#25201d");
  box(ctx,x+3,y+3,w-6,5,"#fff0c038");
}
function dresser(ctx,x,y,w,h) {
  prop(ctx,x,y,w,h,"#674737");
  for(let i=10;i<h-3;i+=13) {
    line(ctx,x+4,y+i,x+w-4,y+i,"#3c2b23");
    oval(ctx,x+w/2,y+i+4,2,2,"#d3ad6d");
  }
}
function plant(ctx,x,y,size) {
  oval(ctx,x+4,y+6,size,size*.72,"#171b16a8");
  oval(ctx,x,y,size,size*.78,"#3e5036","#292d25");
  oval(ctx,x-5,y-5,size*.64,size*.52,"#67714a");
  oval(ctx,x+4,y+2,size*.5,size*.42,"#506141");
}

const furnishings={
  study:[[186,163,120,61,"books"],[325,291,61,52,"cabinet"],[185,282,79,41,"desk"]],
  dining:[[451,165,76,42,"cabinet"],[500,263,108,63,"banquet"],[616,300,37,43,"cabinet"]],
  kitchen:[[700,171,70,60,"sink"],[799,171,62,60,"stove"],[899,174,75,50,"books"],
    [803,332,103,63,"desk"],[911,410,56,51,"books"],[916,568,59,44,"stairs"]],
  laundry:[[189,414,64,54,"washer"],[190,564,69,52,"cabinet"],[346,414,52,60,"books"]],
  foyer:[[570,400,76,65,"stairs"],[453,562,65,42,"desk"],[596,563,63,45,"rug"]],
  garage:[[837,741,72,55,"books"],[937,736,61,58,"desk"]],
  bedroom:[[199,183,62,46,"cabinet"],[273,171,115,111,"bed"],[419,182,68,65,"cabinet"],[202,306,103,42,"rug"]],
  quarters:[[571,178,74,74,"bed"],[573,251,62,35,"cabinet"],[744,171,79,44,"desk"]],
  hall:[[490,409,76,62,"stairs"],[783,420,48,50,"stairs"],[195,426,110,32,"rug"],[664,423,63,26,"desk"]],
  bath:[[193,565,78,52,"sink"],[248,596,80,57,"sink"],[408,562,78,61,"cabinet"]],
  trophy:[[548,566,75,60,"books"],[726,606,74,56,"cabinet"],[774,553,65,39,"books"]],
  landing:[[184,368,73,62,"stairs"],[268,456,62,52,"cabinet"]],
  workshop:[[496,377,114,58,"desk"],[416,285,74,42,"stove"],[592,282,91,49,"books"],[608,458,80,49,"desk"]],
  locker:[[879,371,88,66,"cold"],[759,285,74,46,"cold"],[932,463,64,49,"books"]],
  roof:[[352,399,73,58,"stairs"],[688,325,98,55,"desk"],[292,275,98,53,"rug"]]
};

function furnish(ctx,[x,y,w,h,type]) {
  if(type==="cabinet") return dresser(ctx,x,y,w,h);
  const color={books:"#715441",desk:"#92694b",banquet:"#825e44",sink:"#a0a296",stove:"#414143",washer:"#b0ada0",stairs:"#72524c",rug:"#8b4d49",bed:"#a28c79",cold:"#839397"}[type];
  prop(ctx,x,y,w,h,color);
  if(["books","stairs","rug"].includes(type)) {
    for(let i=8;i<h-4;i+=8) line(ctx,x+5,y+i,x+w-5,y+i,"#38282b9c");
  }
  if(type==="bed") {
    box(ctx,x+7,y+7,w-14,h*.28,"#d0bbc1","#6e565b");
    box(ctx,x+6,y+h*.41,w-12,h*.50,"#77545d","#5e4246");
  }
  if(type==="banquet"||type==="desk") {
    oval(ctx,x+w*.3,y+h*.47,7,6,"#d1b699","#624737");
    oval(ctx,x+w*.75,y+h*.47,7,6,"#a78567","#624737");
  }
  if(["sink","washer","stove"].includes(type)) oval(ctx,x+w/2,y+h/2,w*.27,h*.27,"#4d5153","#292726");
  if(type==="cold") box(ctx,x+8,y+8,w-16,h-16,"#60737d","#b4c1b8");
}

const floorArt=floors.map((floor,index)=>{
  const layer=document.createElement("canvas");
  layer.width=WORLD.w;
  layer.height=WORLD.h;
  const ctx=layer.getContext("2d");
  box(ctx,0,0,WORLD.w,WORLD.h,index===0?"#4b5140":"#100e10");
  if(index===0) {
    box(ctx,509,650,101,200,"#7c7060");
    box(ctx,605,676,548,51,"#786b57");
    box(ctx,1000,477,155,68,"#80705c");
    box(ctx,1059,545,90,180,"#736553");
    box(ctx,1048,249,93,149,"#645545","#3a332a");
    for(let x=30;x<1180;x+=35) for(let y=58;y<835;y+=31) {
      if((x<150||x>1015||y<130||y>650) && (x*7+y*11)%23<6) oval(ctx,x,y,6,3,"#7f805649");
    }
    for(const [x,y,r] of [[56,218,34],[91,350,29],[56,504,36],[106,690,33],[389,754,30],[698,769,32],[1120,153,35],[1093,320,21],[1095,364,19],[1141,789,29]]) plant(ctx,x,y,r);
    for(let x=80;x<1155;x+=35) box(ctx,x,85,28,10,"#82745a","#353029");
    prop(ctx,1093,595,38,40,"#81847a");
  }
  for(const r of floor.rooms) {
    const [base,dark,light]=palettes[r.type];
    box(ctx,r.x+8,r.y+10,r.w,r.h,"#17141988");
    box(ctx,r.x,r.y,r.w,r.h,base);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x,r.y,r.w,r.h);
    ctx.clip();
    const cell=r.type==="wood"?18:25;
    for(let y=r.y;y<r.y+r.h;y+=cell) {
      for(let x=r.x;x<r.x+r.w;x+=r.type==="wood"?72:cell) {
        const alternating=(Math.floor((y-r.y)/cell)+Math.floor((x-r.x)/cell))%2;
        box(ctx,x,y,r.type==="wood"?71:cell-1,cell-1,alternating?base:dark);
      }
      line(ctx,r.x,y+2,r.x+r.w,y+2,light+"55",1);
    }
    for(const item of furnishings[r.id]) furnish(ctx,item);
    ctx.restore();
  }
  for(const [x,y,xx,yy] of floor.walls) {
    line(ctx,x+2,y+5,xx+2,yy+5,"#1210139c",13);
    line(ctx,x,y,xx,yy,"#271e1b",10);
    line(ctx,x,y-2,xx,yy-2,"#9a8266",3);
  }
  return layer;
});

function human(ctx,x,y,npc,direction,walking,t) {
  const sway=walking?Math.sin(t*22)*3:0;
  oval(ctx,x+4,y+9,16,9,"#120f12ab");
  oval(ctx,x-5,y+9+sway,5,6,"#2d2827","#1d181b");
  oval(ctx,x+5,y+9-sway,5,6,"#2d2827","#1d181b");
  oval(ctx,x,y+1,13,npc?13:11,npc?"#7d3f3c":"#506b65","#20181c");
  box(ctx,x-5,y-3,10,11,npc?"#b9a18b":"#d4bd96");
  oval(ctx,x+direction.x*3,y-8+direction.y*2,8,8,npc?"#c68c79":"#c7a28d","#231d1d");
  oval(ctx,x+direction.x*3,y-12+direction.y*2,9,5,npc?"#4c3836":"#374b47","#211b1e");
}

function sightPath(ctx,player,radius,night) {
  ctx.beginPath();
  for(let i=0;i<=100;i++) {
    const theta=i/100*Math.PI*2;
    const dx=Math.cos(theta),dy=Math.sin(theta);
    const reach=night?radius*(.67+.33*Math.max(0,dx*player.dir.x+dy*player.dir.y)**4):radius;
    let length=9;
    while(length<reach && !blocked(player.floor,player.x+dx*length,player.y+dy*length,3)) length+=9;
    const x=player.x+dx*length,y=player.y+dy*length;
    if(i===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  ctx.closePath();
}

function drawWorld(state,now) {
  const ctx=canvas2d;
  const player=state.player;
  const night=state.night||player.floor===2;
  const vw=screen.width/zoom,vh=screen.height/zoom;
  const cameraX=clamp(player.x-vw/2,0,WORLD.w-vw);
  const cameraY=clamp(player.y-vh/2,0,WORLD.h-vh);
  ctx.setTransform(1,0,0,1,0,0);
  box(ctx,0,0,screen.width,screen.height,"#100d10");
  ctx.setTransform(zoom,0,0,zoom,-cameraX*zoom,-cameraY*zoom);
  ctx.globalAlpha=night?.035:.065;
  ctx.drawImage(floorArt[player.floor],0,0);
  ctx.globalAlpha=1;
  const radius=night?195:246;
  ctx.save();
  sightPath(ctx,player,radius,night);
  ctx.clip();
  ctx.drawImage(floorArt[player.floor],0,0);
  box(ctx,0,0,WORLD.w,WORLD.h,night?"#1b23344d":"#edb36b12");
  for(const s of stations) {
    if(s.floor!==player.floor || distance(s,player)>radius+10) continue;
    const active=distance(s,player)<43;
    const revealed=state.finished.includes(s.id);
    oval(ctx,s.x,s.y,active?11:7,active?8:6,active?"#ffd69b":"#bb9867c2","#34251e");
    if(revealed) oval(ctx,s.x,s.y,3,3,"#76a785");
    if(active) text(ctx,s.name,s.x,s.y+19,11,"#fff0cd");
  }
  if(state.npc.floor===player.floor) human(ctx,state.npc.x,state.npc.y,true,state.npc.dir,state.npc.moving,now);
  const light=ctx.createRadialGradient(player.x,player.y,42,player.x,player.y,radius);
  light.addColorStop(0,"#0000");
  light.addColorStop(.65,night?"#100b1422":"#130b0920");
  light.addColorStop(1,"#130e15ba");
  ctx.fillStyle=light;
  ctx.fillRect(player.x-radius,player.y-radius,radius*2,radius*2);
  ctx.restore();
  for(const ripple of state.ripples) {
    if(ripple.floor!==player.floor) continue;
    const a=clamp(1-(state.time-ripple.at)/.75,0,1);
    const r=5+(1-a)*ripple.radius;
    ctx.globalAlpha=a*.54;
    oval(ctx,ripple.x,ripple.y,r,r*.63,"#0000",ripple.npc?"#e28b75":"#ebd2a4");
    ctx.globalAlpha=1;
  }
  if(player.hidden) oval(ctx,player.x,player.y,15,9,"#1b2026aa","#94aa9e");
  else human(ctx,player.x,player.y,false,player.dir,player.moving,now);
  ctx.setTransform(1,0,0,1,0,0);
}

function drawMini(state) {
  const ctx=map2d;
  const {floor,x,y}=state.player;
  const level=floors[floor];
  const sx=mini.width/WORLD.w,sy=mini.height/WORLD.h;
  box(ctx,0,0,mini.width,mini.height,"#151311");
  for(const r of level.rooms) {
    if(!state.explored.includes(r.id)) continue;
    const current=roomAt(floor,x,y)?.id===r.id;
    box(ctx,r.x*sx,r.y*sy,r.w*sx-1,r.h*sy-1,current?"#956d4c":"#51453c");
  }
  if(floor===0 && state.explored.includes("yard")) {
    const path="#6b6d4f";
    line(ctx,555*sx,661*sy,555*sx,712*sy,path,3);
    line(ctx,555*sx,712*sy,1109*sx,712*sy,path,3);
    line(ctx,1109*sx,712*sy,1109*sx,460*sy,path,3);
  }
  for(const s of stations) {
    if(s.floor===floor && (s.travel||s.drop) && state.explored.includes(roomAt(floor,s.x,s.y)?.id??"yard")) {
      oval(ctx,s.x*sx,s.y*sy,2.5,2.5,s.drop?"#a8c8a4":"#d5a26c");
    }
  }
  oval(ctx,x*sx,y*sy,3.6,3.6,"#fff2ba","#765437");
}

function drawStory(panel) {
  const ctx=canvas2d;
  ctx.setTransform(1,0,0,1,0,0);
  const sky=ctx.createLinearGradient(0,0,0,screen.height);
  sky.addColorStop(0,"#332b2d");
  sky.addColorStop(1,"#171318");
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,900,590);
  oval(ctx,700,116,59,59,"#dbb68535");
  oval(ctx,700,116,43,43,"#d9b38a");
  box(ctx,0,392,900,198,"#242621");
  if(panel===0) {
    for(let i=0;i<7;i++) {
      const x=49+i*132,y=210+(i*41)%85;
      prop(ctx,x,y,99,190,"#3c3031");
      box(ctx,x+24,y+35,25,38,"#dcb47c");
      box(ctx,x+64,y+87,17,22,"#87694e");
    }
  } else if(panel===1) {
    prop(ctx,283,149,334,225,"#785843");
    for(let i=0;i<3;i++) {
      const x=312+i*91;
      box(ctx,x,175,72,116,"#c4a884","#39282b");
      oval(ctx,x+36,211,17,20,"#776257");
      box(ctx,x+17,229,38,25,"#776257");
      line(ctx,x+9,272,x+63,272,"#856656");
    }
  } else {
    prop(ctx,235,201,430,211,"#59443d");
    ctx.fillStyle="#33282b";
    ctx.beginPath();
    ctx.moveTo(199,212);
    ctx.lineTo(449,100);
    ctx.lineTo(701,212);
    ctx.fill();
    for(const x of [281,394,499,588]) box(ctx,x,244,37,56,"#b88f62","#332927");
    box(ctx,426,307,52,103,"#32292b","#9b7355");
    plant(ctx,208,396,47);
    plant(ctx,690,396,46);
    if(panel===3) human(ctx,485,402,true,{x:0,y:1},false,0);
  }
}
