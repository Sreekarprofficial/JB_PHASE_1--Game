"use strict";

const $ = id=>document.getElementById(id);
const screen=$("screen");
const VIEW_W=900,VIEW_H=590;
const DPR=Math.min(2,window.devicePixelRatio||1);
screen.width=Math.round(VIEW_W*DPR);
screen.height=Math.round(VIEW_H*DPR);
const canvas2d=screen.getContext("2d");
const mini=$("mini");
const map2d=mini.getContext("2d");
const zoom=1.34;
const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
const palettes={
  wood:["#b28d66","#9c7753","#d2b189"], rug:["#a68070","#8c6657","#c99b83"],
  tile:["#a9b8a1","#93a38e","#c9d6be"], checker:["#cac4aa","#837e6e","#e2d8ba"],
  cement:["#9b968f","#86837c","#bab3a9"],cold:["#97b4c1","#7899a8","#c4d8e0"]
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
function rrect(ctx,x,y,w,h,r,fill,stroke,width=3) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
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
  study:[[186,163,120,61,"books"],[325,291,61,52,"filing"],[185,282,79,41,"desk"],[300,215,42,49,"chair"]],
  dining:[[451,165,76,42,"hutch"],[475,239,158,113,"rug"],[500,263,108,63,"banquet"],[616,300,37,43,"cabinet"]],
  kitchen:[[700,171,70,60,"sink"],[799,171,62,60,"stove"],[899,174,75,50,"books"],
    [803,332,103,63,"prep"],[911,410,56,51,"books"],[916,568,59,44,"hatch"]],
  laundry:[[189,414,64,54,"washer"],[190,564,69,52,"cabinet"],[346,414,52,60,"books"],[176,491,45,33,"basket"],[352,579,52,38,"rack"]],
  foyer:[[570,400,76,65,"stairs"],[453,562,65,42,"desk"],[596,563,63,45,"rug"]],
  garage:[[837,741,72,55,"books"],[937,736,61,58,"desk"]],
  bedroom:[[199,183,62,46,"nightstand"],[261,167,138,130,"rug"],[273,171,115,111,"bed"],[419,182,68,65,"cabinet"],[202,306,103,42,"rug"],[446,309,41,42,"chair"]],
  quarters:[[571,178,74,74,"bed"],[573,251,62,35,"cabinet"],[744,171,79,44,"desk"]],
  hall:[[490,409,76,62,"stairs"],[783,420,48,50,"stairs"],[195,426,110,32,"rug"],[664,423,63,26,"desk"]],
  bath:[[193,565,78,52,"sink"],[248,596,80,57,"tub"],[408,562,78,61,"hutch"]],
  trophy:[[548,566,75,60,"hutch"],[726,606,74,56,"chest"],[774,553,65,39,"books"]],
  landing:[[184,368,73,62,"stairs"],[268,456,62,52,"crate"],[152,457,58,54,"crate"]],
  workshop:[[496,377,114,58,"prep"],[416,285,74,42,"stove"],[592,282,91,49,"books"],[608,458,80,49,"prep"],[422,471,61,44,"crate"]],
  locker:[[879,371,88,66,"chest"],[759,285,74,46,"cold"],[932,463,64,49,"books"],[764,468,59,49,"crate"]],
  roof:[[352,399,73,58,"stairs"],[688,325,98,55,"desk"],[292,275,98,53,"rug"]]
};

function furnish(ctx,[x,y,w,h,type]) {
  if(type==="cabinet") return dresser(ctx,x,y,w,h);
  const color={books:"#72604c",desk:"#b2865a",banquet:"#8b614d",sink:"#d8dcda",stove:"#525354",washer:"#e0ddd3",stairs:"#866251",rug:"#af5f59",bed:"#a98671",cold:"#8dacc0",filing:"#63777d",hutch:"#77574a",prep:"#c18b55",hatch:"#816243",nightstand:"#ab754c",tub:"#e5e2d8",chest:"#906046",chair:"#986c59",crate:"#88694b",basket:"#9e845b",rack:"#939c91"}[type];
  prop(ctx,x,y,w,h,color);
  if(type==="books") {
    for(let shelf=6;shelf<h-10;shelf+=22) {
      for(let book=5;book<w-7;book+=8) {
        const colors=["#d08c64","#7e9a90","#ccb17a","#a46e72","#9da275"];
        box(ctx,x+book,y+shelf+3+(book%3),6,13-(book%3),colors[(book+shelf)%colors.length]);
      }
      line(ctx,x+4,y+shelf+18,x+w-4,y+shelf+18,"#412e28",3);
    }
  }
  if(["stairs","rug","hatch"].includes(type)) {
    for(let i=8;i<h-4;i+=8) line(ctx,x+5,y+i,x+w-5,y+i,"#38282b9c");
  }
  if(type==="stairs") {
    line(ctx,x+5,y+3,x+5,y+h-3,"#d5ae7e",4);
    line(ctx,x+w-5,y+3,x+w-5,y+h-3,"#d5ae7e",4);
    for(const dx of [4,w-4]) for(const dy of [5,h-5]) oval(ctx,x+dx,y+dy,4,4,"#684c39","#c7a174");
  }
  if(type==="rug") {
    box(ctx,x+6,y+6,w-12,h-12,"#935d56","#d6ae82");
    for(let dy=15;dy<h-12;dy+=17) for(let dx=13;dx<w-10;dx+=20) {
      line(ctx,x+dx-4,y+dy,x+dx,y+dy-4,"#d3a8828c",1);
      line(ctx,x+dx,y+dy-4,x+dx+4,y+dy,"#d3a8828c",1);
    }
  }
  if(type==="crate") {
    box(ctx,x+5,y+5,w-10,h-10,"#a5855e","#594531");
    line(ctx,x+7,y+7,x+w-7,y+h-7,"#5e4834",4);
    line(ctx,x+w-7,y+7,x+7,y+h-7,"#6f5439",4);
  }
  if(type==="basket"||type==="rack") {
    for(let i=5;i<w-3;i+=5) line(ctx,x+i,y+5,x+i,y+h-4,"#d8c6a08f",1.4);
    for(let i=7;i<h-4;i+=7) line(ctx,x+4,y+i,x+w-4,y+i,"#594f3b75",1.4);
    box(ctx,x+9,y+7,w-18,h*.43,"#b4b8ae","#676f69");
  }
  if(type==="chair") {
    box(ctx,x+8,y+10,w-16,h-19,"#ac7864","#6b4e40");
    line(ctx,x+5,y+7,x+5,y+h-9,"#5c4539",4);
    line(ctx,x+w-5,y+7,x+w-5,y+h-9,"#5c4539",4);
  }
  if(type==="hatch"||type==="chest") {
    box(ctx,x+6,y+5,w-12,h-11,"#0000","#50382b");
    box(ctx,x+w/2-5,y+h*.66,10,7,"#e5bd76","#472c21");
  }
  if(type==="bed") {
    box(ctx,x+7,y+7,w-14,h*.28,"#d0bbc1","#6e565b");
    box(ctx,x+6,y+h*.41,w-12,h*.50,"#77545d","#5e4246");
  }
  if(type==="banquet") {
    box(ctx,x+w/2-10,y+3,20,h-6,"#aa7269");
    for(const dx of [.22,.78]) for(const dy of [.22,.63]) {
      oval(ctx,x+w*dx,y+h*dy,10,8,"#e9dfc9","#594438");
      oval(ctx,x+w*dx,y+h*dy,4,3,"#c8aa88");
    }
    for(let i=12;i<w-6;i+=23) {
      box(ctx,x+i,y-7,13,7,"#6b4a36","#402e26");
      box(ctx,x+i,y+h,13,7,"#6b4a36","#402e26");
    }
  }
  if(type==="desk") {
    box(ctx,x+12,y+11,w*.31,h*.44,"#e9d6ac","#735c47");
    line(ctx,x+16,y+18,x+25,y+18,"#8e755b");
    oval(ctx,x+w*.77,y+h*.45,7,6,"#b4c5b0","#594438");
  }
  if(type==="prep") {
    box(ctx,x+14,y+10,38,h-22,"#e7bf84","#734b31");
    for(let i=0;i<3;i++) oval(ctx,x+23+i*8,y+h*.48,4,4,"#94a660");
    box(ctx,x+w-32,y+14,20,5,"#b9bebd","#34343a");
  }
  if(type==="washer") {
    oval(ctx,x+w/2,y+h*.56,16,15,"#546c78","#30393e");
    oval(ctx,x+w/2,y+h*.56,10,9,"#96bec6");
    oval(ctx,x+w/2-3,y+h*.58,5,4,"#cdc5ad");
    line(ctx,x+w/2-5,y+h*.44,x+w/2+3,y+h*.42,"#d9e3da",1.4);
    line(ctx,x+7,y+13,x+w-7,y+13,"#8d999c");
    oval(ctx,x+w-23,y+8,3,3,"#697778");
    oval(ctx,x+w-12,y+8,2,2,"#72a991");
  }
  if(type==="sink"||type==="tub") {
    oval(ctx,x+w*.49,y+h*.54,w*.36,h*.31,"#9baeb1","#6b8186");
    oval(ctx,x+w*.49,y+h*.54,w*.28,h*.23,"#b6cccb");
    line(ctx,x+w*.5,y+5,x+w*.5,y+15,"#5e797c",4);
    oval(ctx,x+w*.56,y+h*.64,3,2,"#677e83");
    if(type==="tub") box(ctx,x+9,y+h-12,10,5,"#d4ad8a","#9a7d67");
  }
  if(type==="stove") {
    for(const dx of [.30,.70]) for(const dy of [.27,.60]) {
      oval(ctx,x+w*dx,y+h*dy,8,7,"#22282a","#889192");
      oval(ctx,x+w*dx,y+h*dy,4,3,"#51595a");
    }
    for(let i=0;i<4;i++) oval(ctx,x+15+i*10,y+h-6,2,2,"#e0b36c");
  }
  if(type==="hutch"||type==="filing") {
    for(let i=9;i<h-6;i+=13) {
      line(ctx,x+4,y+i,x+w-4,y+i,"#384248");
      if(type==="filing") box(ctx,x+w/2-5,y+i+3,10,4,"#c8ceb7");
      else for(let j=12;j<w-5;j+=12) oval(ctx,x+j,y+i+5,4,3,"#c8c6a6");
    }
  }
  if(type==="nightstand") {
    oval(ctx,x+17,y+16,10,9,"#efcd85","#6a4d34");
    oval(ctx,x+w-25,y+h-16,4,4,"#6e5235","#e4c780");
    line(ctx,x+w-21,y+h-16,x+w-11,y+h-16,"#ffe2a2",2);
    line(ctx,x+w-14,y+h-16,x+w-14,y+h-12,"#ffe2a2",2);
  }
  if(type==="cold") {
    box(ctx,x+8,y+8,w-16,h-16,"#60737d","#b4c1b8");
    for(let i=15;i<h-13;i+=7) line(ctx,x+15,y+i,x+w-15,y+i,"#a5b7be63",1);
    box(ctx,x+w-24,y+h/2-5,11,8,"#9aa4a6","#3c454a");
  }
}

const choreArt={
  sink:{wall:"#22343a",bench:"#3d5359",edge:"#8fb6ba",glow:"#7fe0ef",accent:"#bff0f6",prop:"basin"},
  hamper:{wall:"#262a38",bench:"#3d4757",edge:"#93a8c4",glow:"#8fb8ff",accent:"#cfe2ff",prop:"drum"},
  linen:{wall:"#332a2b",bench:"#5a4a45",edge:"#b79a7e",glow:"#ffd9a0",accent:"#ffe9c4",prop:"board"},
  shelf:{wall:"#2b2620",bench:"#4c3e30",edge:"#a98a63",glow:"#ffd08a",accent:"#ffe4b5",prop:"shelf"},
  filing:{wall:"#252b31",bench:"#3f4a52",edge:"#8fa6b4",glow:"#a9dbef",accent:"#d6ecf7",prop:"drawers"},
  stove:{wall:"#2b2323",bench:"#43393c",edge:"#8d7a72",glow:"#ff9b57",accent:"#ffc48f",prop:"stove"},
  island:{wall:"#252f2b",bench:"#3f5147",edge:"#9db3a1",glow:"#c9f0cd",accent:"#e2f6d7",prop:"island"},
  trap:{wall:"#272630",bench:"#443f54",edge:"#9c92b8",glow:"#c1aaff",accent:"#e4dbff",prop:"hatch"},
  hutch:{wall:"#2c2722",bench:"#4d3f31",edge:"#b9a184",glow:"#ffe0ad",accent:"#fff0cf",prop:"hutch"},
  table:{wall:"#2b262c",bench:"#4b3f43",edge:"#b09592",glow:"#ffc9a8",accent:"#ffe3cf",prop:"table"},
  foyer:{wall:"#252b31",bench:"#47504e",edge:"#aab6ad",glow:"#dff0d4",accent:"#f0f7e4",prop:"tiles"},
  roses:{wall:"#1f2a24",bench:"#33453a",edge:"#8cb294",glow:"#ffb0bd",accent:"#ffd6dd",prop:"garden"},
  bin:{wall:"#242b29",bench:"#3c4844",edge:"#93a99f",glow:"#b6f0c3",accent:"#dcffe2",prop:"bin"},
  bath:{wall:"#232f36",bench:"#3d5159",edge:"#8fb6c6",glow:"#9fe6ff",accent:"#d4f6ff",prop:"tub"}
};
const grimeSpots={
  plate:[[188,150,16],[250,138,20],[330,152,17],[400,140,14],[300,172,13],[222,166,11]],
  shelf:[[168,116,19],[240,110,15],[316,118,20],[396,108,16],[466,116,18],[204,168,16],[286,170,19],[382,164,15],[452,170,17]],
  board:[[234,140,22],[316,152,18],[388,132,16],[274,170,20],[352,172,14]],
  hatch:[[240,140,20],[330,128,22],[384,164,16],[268,174,18],[428,148,14]],
  silver:[[236,148,17],[310,136,20],[382,158,15],[348,174,12]],
  cloth:[[228,136,21],[318,154,17],[392,130,18]],
  tiles:[[160,150,22],[250,124,18],[330,166,20],[412,134,17],[474,158,15],[200,178,14]],
  table:[[266,140,20],[346,158,18],[404,136,14]],
  path:[[190,172,20],[286,148,18],[386,168,22],[452,150,15]],
  tub:[[228,136,21],[318,148,18],[392,126,16],[270,170,15]]
};
const grimeColor={plate:"#6c5a3c",shelf:"#7c6a52",board:"#7a6248",hatch:"#6a5a44",silver:"#8d9098",
  cloth:"#6d5d51",tiles:"#5c5b4e",table:"#6d5c4d",path:"#4e5c42",tub:"#7f8b86"};

function drawChore(task,time) {
  const ctx=task.canvas.getContext("2d");
  const step=task.steps[task.step];
  if(!step) return;
  const art=choreArt[task.station.id]||choreArt.sink;
  drawChoreBackdrop(ctx,art,time);
  if(step.act==="rub") drawRubStep(ctx,task,step,art,time);
  else if(step.act==="hold") drawHoldStep(ctx,task,step,art,time);
  else if(step.act==="sort") drawSortStep(ctx,task,step,art,time);
  else if(step.act==="stack") drawStackStep(ctx,task,step,art,time);
  else if(step.act==="fold") drawFoldStep(ctx,task,step,art,time);
  else if(step.act==="crank") drawCrankStep(ctx,task,step,art,time);
  else drawWaterStep(ctx,task,step,art,time);
  drawSparks(ctx,task);
  if(task.finish) drawStepDone(ctx,time);
}
function drawChoreBackdrop(ctx,art,time) {
  const w=600,h=300;
  const wall=ctx.createLinearGradient(0,0,0,h);
  wall.addColorStop(0,art.wall);
  wall.addColorStop(1,"#0a0d12");
  ctx.fillStyle=wall;
  ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=.07;
  for(let x=0;x<w;x+=44) line(ctx,x,0,x,h,"#dff3ff",1);
  for(let y=0;y<h;y+=44) line(ctx,0,y,w,y,"#dff3ff",1);
  ctx.globalAlpha=1;
  const glow=ctx.createRadialGradient(300,18,8,300,18,275);
  glow.addColorStop(0,art.glow+"8c");
  glow.addColorStop(1,art.glow+"00");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,w,h);
  line(ctx,300,0,300,22,"#0d1116",3);
  oval(ctx,300,28,16,10,"#fff3cf","#101418");
  oval(ctx,300,28,8,5,"#fff9e2");
  rrect(ctx,26,194,548,92,10,art.bench,"#080b0f",4);
  rrect(ctx,26,194,548,13,6,art.edge,"#080b0f",3);
  oval(ctx,300,196,190,15,"#04060866");
  drawChoreProp(ctx,art.prop,art,time);
}
function drawChoreProp(ctx,prop,art,time) {
  const o="#0a0f14";
  if(prop==="basin") {
    rrect(ctx,116,96,368,102,16,"#5d767c",o,4);
    rrect(ctx,128,106,344,80,12,"#20343a",o,3);
    oval(ctx,300,148,156,30,"#3f5b60",o);
    oval(ctx,300,150,142,22,"#1c3238");
    ctx.globalAlpha=.55;
    oval(ctx,300,146,134,15,"#79c3d1");
    ctx.globalAlpha=1;
    rrect(ctx,462,60,16,56,7,"#a8bdc0",o,3);
    rrect(ctx,444,54,46,14,7,"#c6d6d6",o,3);
    line(ctx,480,62,480,84,"#9fd8e2",6);
    for(let i=0;i<3;i++) oval(ctx,116,120+i*11,30,9,"#dcd3c0",o);
    for(let i=0;i<5;i++) oval(ctx,236+i*30,140,7,4,"#e8f6f6aa");
  } else if(prop==="drum") {
    rrect(ctx,140,48,320,146,18,"#c9d4dc",o,4);
    rrect(ctx,154,62,292,118,14,"#8ea3b2",o,3);
    oval(ctx,300,122,86,86,"#223442",o,4);
    oval(ctx,300,122,72,72,"#2f4a5c",o);
    oval(ctx,300,122,60,60,"#3d5f74");
    oval(ctx,278,114,20,13,"#e7dfd0");
    oval(ctx,316,130,17,11,"#b9554e");
    oval(ctx,300,98,13,9,"#6f8fa8");
    oval(ctx,478,78,15,15,"#e9dfc8",o);
    line(ctx,478,78,488,68,"#3b4550",3);
    rrect(ctx,186,174,228,12,6,"#a1b4c2",o,2);
    text(ctx,"WASH",300,180,9,"#43515d");
  } else if(prop==="board") {
    rrect(ctx,150,104,300,88,8,"#a4865f",o,4);
    rrect(ctx,158,112,284,72,5,"#c3a87f",o,2);
    for(let i=0;i<8;i++) line(ctx,166+i*36,114,166+i*36,182,"#a98d6822",1);
    rrect(ctx,150,96,300,12,6,"#d8c7a4",o,2);
  } else if(prop==="shelf") {
    rrect(ctx,120,66,360,130,8,"#3c2f24",o,4);
    for(const sy of [96,146]) {
      rrect(ctx,128,sy,344,8,3,"#8a6a47",o,2);
      for(let i=0;i<9;i++) {
        const bx=136+i*37;
        rrect(ctx,bx,sy-26,26,24,2,["#a4553f","#7d8f6d","#b08a4f","#6f7f95","#9c6a72"][i%5],o,2);
      }
    }
  } else if(prop==="drawers") {
    rrect(ctx,150,62,300,132,8,"#5a646d",o,4);
    for(let i=0;i<3;i++) {
      const dy=70+i*42;
      rrect(ctx,160,dy,280,36,5,"#7c8791",o,2);
      rrect(ctx,272,dy+13,56,10,4,"#c7d2d8",o,2);
      text(ctx,["A–F","G–M","N–Z"][i],300,dy+8,11,"#f2f8fa");
    }
  } else if(prop==="stove") {
    rrect(ctx,152,78,296,116,12,"#3a4145",o,4);
    rrect(ctx,170,94,260,84,8,"#171c1f",o,3);
    const fire=.5+.5*Math.sin(time*7);
    for(let i=0;i<3;i++) oval(ctx,206+i*94,146,26,12,("#ff"+Math.round(90+60*fire).toString(16).padStart(2,"0")+"38"),"#ffb066");
    text(ctx,"IRON STOVE",300,86,10,"#c3ccc8");
    oval(ctx,478,120,18,18,"#c3bdb1",o,3);
    line(ctx,478,120,492,108,"#2d3236",3);
  } else if(prop==="island") {
    rrect(ctx,138,104,324,86,8,"#a9855c",o,4);
    rrect(ctx,146,112,308,70,5,"#cfae7f",o,2);
    for(let i=0;i<12;i++) line(ctx,150+i*26,114,150+i*26,180,"#b08f6533",2);
    oval(ctx,400,104,10,10,"#8f9a6a",o,2);
    line(ctx,408,96,420,78,"#5d6a52",4);
  } else if(prop==="hatch") {
    rrect(ctx,140,78,320,116,8,"#6a553c",o,4);
    for(let i=0;i<4;i++) line(ctx,150,92+i*26,450,92+i*26,"#8d7452",2);
    oval(ctx,300,136,64,44,"#4a3b2b",o,3);
    oval(ctx,300,136,52,33,"#6b563e",o,2);
    oval(ctx,300,136,16,16,"#2b2620",o,3);
    text(ctx,"CELLAR",300,110,11,"#d6c2a0");
  } else if(prop==="hutch") {
    rrect(ctx,138,58,324,136,8,"#4b3a2a",o,4);
    rrect(ctx,148,66,304,120,5,"#8fa8ad22",o,2);
    for(const sy of [86,128,170]) line(ctx,152,sy,448,sy,"#b99b74",3);
    for(let i=0;i<8;i++) oval(ctx,178+i*36,80,13,10,"#e8ecdf",o,2);
    for(let i=0;i<7;i++) line(ctx,190+i*36,126,190+i*36,164,"#cdd6d2",4);
  } else if(prop==="table") {
    rrect(ctx,130,108,340,80,14,"#d6c3a4",o,4);
    rrect(ctx,130,108,340,20,10,"#e6d6b9",o,2);
    oval(ctx,214,132,34,14,"#e8e2d1",o,2);
    oval(ctx,300,146,34,14,"#e8e2d1",o,2);
    oval(ctx,386,130,34,14,"#e8e2d1",o,2);
    for(let i=0;i<6;i++) line(ctx,150+i*52,190,150+i*52,196,"#9c876a",3);
  } else if(prop==="tiles") {
    for(let y=0;y<3;y++) for(let x=0;x<8;x++) {
      box(ctx,140+x*42,110+y*28,40,26,(x+y)%2?"#8d9591":"#5f6b67",o);
    }
    rrect(ctx,150,66,150,20,5,"#7b5a41",o,3);
    rrect(ctx,160,86,130,8,3,"#a37f5c",o,2);
  } else if(prop==="garden") {
    rrect(ctx,120,120,360,64,10,"#5c4a35",o,4);
    for(let i=0;i<4;i++) {
      const px=choreLayout.pots[i];
      rrect(ctx,px-32,116,64,56,8,"#8c5a45",o,3);
      rrect(ctx,px-28,120,56,14,4,"#5b4030",o,2);
      line(ctx,px,116,px,84,"#4d6b45",4);
      oval(ctx,px,80,13,10,"#c2606f",o,2);
      oval(ctx,px-10,96,9,7,"#c2606f",o,2);
    }
  } else if(prop==="bin") {
    rrect(ctx,214,84,172,112,12,"#7d8c86",o,4);
    for(let i=0;i<6;i++) line(ctx,232+i*26,96,232+i*26,188,"#5b6b65",3);
    rrect(ctx,202,78,196,16,7,"#a6b2aa",o,3);
    oval(ctx,300,86,12,5,"#4b5852");
  } else {
    rrect(ctx,128,96,344,104,20,"#e2dcd0",o,4);
    rrect(ctx,144,108,312,80,16,"#c9c3b6",o,3);
    rrect(ctx,158,120,284,56,12,"#f2ede2",o,2);
    rrect(ctx,452,86,16,36,7,"#b8c6c9",o,3);
    line(ctx,300,96,300,112,"#b8c6c9",5);
  }
}
function drawTool(ctx,tool,kind,time) {
  const speed=Math.hypot(tool.vx||0,tool.vy||0);
  const tilt=clamp((tool.vx||0)*.014,-.45,.45);
  ctx.save();
  ctx.translate(tool.x,tool.y);
  ctx.rotate(tilt);
  const o="#0b0f13";
  if(kind==="sponge") {
    rrect(ctx,-27,-17,54,34,7,"#e6c65f",o,3);
    rrect(ctx,-27,-17,54,12,6,"#93b46a",o,3);
    for(let i=0;i<8;i++) oval(ctx,-20+(i%4)*13,-2+Math.floor(i/4)*11,2,1.6,"#9c8240");
  } else if(kind==="duster") {
    rrect(ctx,-8,-30,16,32,6,"#a8763f",o,3);
    for(let i=0;i<7;i++) oval(ctx,-22+i*7,6,8,14,"#d9c48f",o,2);
  } else if(kind==="broom") {
    line(ctx,-34,24,12,-26,"#a9805a",8);
    ctx.beginPath();
    ctx.moveTo(6,-30);
    ctx.lineTo(30,-16);
    ctx.lineTo(22,10);
    ctx.lineTo(-6,-4);
    ctx.closePath();
    ctx.fillStyle="#d3b06c";
    ctx.fill();
    ctx.lineWidth=3;
    ctx.strokeStyle=o;
    ctx.stroke();
    for(let i=0;i<5;i++) line(ctx,2+i*5,-6+i*2,20,-16+i*5,"#a98a4e",1.6);
  } else if(kind==="rag") {
    ctx.beginPath();
    ctx.moveTo(-30,-12);
    ctx.lineTo(10,-18);
    ctx.lineTo(30,-2);
    ctx.lineTo(18,16);
    ctx.lineTo(-12,18);
    ctx.lineTo(-32,4);
    ctx.closePath();
    ctx.fillStyle="#b6c9ae";
    ctx.fill();
    ctx.lineWidth=3;
    ctx.strokeStyle=o;
    ctx.stroke();
    for(let i=-20;i<20;i+=8) line(ctx,i,-8,i+4,12,"#8ea487",1.6);
  } else {
    rrect(ctx,-16,-22,32,40,7,"#8fb1a4",o,3);
    line(ctx,10,-12,32,-28,"#7f9d92",6);
    line(ctx,28,-32,36,-24,"#b7d3c6",5);
  }
  oval(ctx,-32,14,8,7,"#dfe6e3",o);
  oval(ctx,32,14,8,7,"#dfe6e3",o);
  if(speed>14&&Math.random()<.4) taskSpark(ctx,tool.x,tool.y,"#ffffff88");
  ctx.restore();
}
function taskSpark(ctx,x,y,color) {
  ctx.beginPath();
  ctx.arc(x+(Math.random()-.5)*14,y+(Math.random()-.5)*14,1.4+Math.random()*2,0,Math.PI*2);
  ctx.fillStyle=color;
  ctx.fill();
}
function drawRubStep(ctx,task,step,art,time) {
  const spots=grimeSpots[step.area]||grimeSpots.board;
  const left=Math.max(0,1-task.phase);
  for(let i=1;i<task.trail.length;i++) {
    const a=task.trail[i-1],b=task.trail[i];
    ctx.globalAlpha=.13;
    line(ctx,a.x,a.y,b.x,b.y,art.accent,11);
  }
  ctx.globalAlpha=1;
  ctx.globalAlpha=Math.min(1,left*1.1);
  for(const [x,y,r] of spots) {
    oval(ctx,x,y,r,r*.64,grimeColor[step.area]||"#6d5b44","#2a231b");
    oval(ctx,x-r*.28,y-r*.22,r*.24,r*.16,"#00000055");
  }
  ctx.globalAlpha=1;
  if(task.phase>.35) {
    ctx.globalAlpha=(task.phase-.35)*.6;
    for(const [x,y,r] of spots) oval(ctx,x,y,r*.9,r*.5,art.accent);
    ctx.globalAlpha=1;
  }
  if(!task.finish) drawTool(ctx,task.tool,step.tool,time);
  else drawTool(ctx,{x:300,y:130,vx:0,vy:0},step.tool,time);
  if(!task.down&&!task.finish) {
    ctx.globalAlpha=.4+.3*Math.sin(time*3);
    ctx.beginPath();
    ctx.ellipse(300,150,140,52,0,0,Math.PI*2);
    ctx.setLineDash([9,10]);
    ctx.lineWidth=2;
    ctx.strokeStyle=art.accent;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha=1;
  }
}
function holdControl(task) {
  return {x:300,y:150,r:82};
}
function drawHoldStep(ctx,task,step,art,time) {
  const c=holdControl(task);
  const p=task.phase;
  oval(ctx,c.x,c.y,c.r+14,c.r+14,"#0a1014aa");
  oval(ctx,c.x,c.y,c.r,c.r,"#1b262c","#0a0f14");
  ctx.beginPath();
  ctx.arc(c.x,c.y,c.r-10,-Math.PI/2,-Math.PI/2+Math.PI*2*p);
  ctx.lineWidth=11;
  ctx.strokeStyle=art.accent;
  ctx.lineCap="round";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x,c.y,c.r-10,0,Math.PI*2);
  ctx.lineWidth=3;
  ctx.strokeStyle="#ffffff1f";
  ctx.stroke();
  const turn=p*Math.PI*3;
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.rotate(turn);
  oval(ctx,0,0,34,34,"#d8c49c","#0a0f14");
  line(ctx,0,0,0,-26,"#4a3a2a",6);
  oval(ctx,0,0,10,10,"#8a6a4a","#0a0f14");
  ctx.restore();
  const verb={tap:"HOLD TO RINSE",detergent:"HOLD TO POUR",bellows:"HOLD TO PUMP",lid:"HOLD TO LATCH"}[step.tool]||"HOLD";
  text(ctx,verb,c.x,c.y+c.r+2,12,"#f3e6cd");
  if(task.holding) {
    ctx.globalAlpha=.7;
    for(let i=0;i<16;i++) {
      const a=time*2.4+i*.7;
      oval(ctx,c.x+Math.cos(a)*(c.r-24),c.y+Math.sin(a)*(c.r-24),3,3,art.accent);
    }
    ctx.globalAlpha=1;
  }
  if(step.tool==="tap") {
    ctx.globalAlpha=.6;
    for(let i=0;i<8;i++) {
      const d=((time*150+i*22)%90);
      oval(ctx,468+Math.sin(i+time*3)*3,86+d,2.2,4.4,"#c6f2ff");
    }
    ctx.globalAlpha=1;
  }
  if(step.tool==="detergent"&&task.holding) {
    for(let i=0;i<7;i++) oval(ctx,300+Math.sin(time*4+i)*20,150+((time*90+i*15)%60),3,7,"#bfe6ff");
  }
}
function drawSortStep(ctx,task,step,art,time) {
  task.slots.forEach((label,i)=>{
    const x=slotX(i,task.slots.length),y=choreLayout.slotY;
    rrect(ctx,x-74,y-46,148,92,12,"#1b2932",art.accent,3);
    text(ctx,label,x,y-20,14,"#f2fbff");
    text(ctx,"DROP HERE",x,y+22,10,"#9ab3ba");
  });
  task.items.forEach((item,i)=>{
    if(item.done) return;
    const picked=task.picked===i;
    const x=picked?task.tool.x:choreLayout.trayX[i%3];
    const y=picked?task.tool.y:choreLayout.trayY+(picked?-18:0);
    rrect(ctx,x-58,y-30,116,60,9,picked?"#3c4d58":"#26323a","#0a0f13",3);
    drawSortIcon(ctx,step.tool,x-34,y-2);
    text(ctx,item.name,x+14,y+2,11,"#f4ecdc");
    text(ctx,item.group,x+14,y+16,9,art.accent);
  });
  if(task.picked>=0) text(ctx,"DROP IT IN THE MATCHING SLOT",300,286,10,"#cfe3e8");
}
function drawSortIcon(ctx,kind,x,y) {
  const o="#0a0f14";
  if(kind==="cloth") rrect(ctx,x-16,y-14,32,28,5,"#c8c2af",o,2);
  else if(kind==="book") rrect(ctx,x-14,y-16,28,32,3,"#a4553f",o,2);
  else if(kind==="paper") {
    rrect(ctx,x-14,y-16,28,32,3,"#ded0af",o,2);
    line(ctx,x-8,y-6,x+8,y-6,"#8a7659",1.4);
    line(ctx,x-8,y+2,x+6,y+2,"#8a7659",1.4);
  } else if(kind==="knife") {
    line(ctx,x-8,y+12,x+6,y-14,"#c8d2d4",5);
    line(ctx,x+2,y-8,x-6,y+8,"#6b4a36",4);
  } else {
    line(ctx,x-6,y+12,x-6,y-12,"#c8d2d4",3);
    oval(ctx,x-6,y-14,4,5,"#dbe4e2",o,2);
  }
}
function drawStackStep(ctx,task,step,art,time) {
  const s=choreLayout.stack;
  const pulse=.5+.5*Math.sin(time*3);
  ctx.setLineDash([10,9]);
  ctx.beginPath();
  ctx.ellipse(s.x,s.y,86,44,0,0,Math.PI*2);
  ctx.lineWidth=2.4;
  ctx.strokeStyle=art.accent;
  ctx.globalAlpha=.5+.35*pulse;
  ctx.stroke();
  ctx.globalAlpha=1;
  ctx.setLineDash([]);
  text(ctx,"PLACE HERE",s.x,s.y+58,11,"#e6f3f2");
  for(let i=0;i<task.placed;i++) drawStackItem(ctx,step.tool,s.x,s.y-i*13,art);
  task.items.forEach((item,i)=>{
    if(item.done) return;
    const picked=task.picked===i;
    const x=picked?task.tool.x:choreLayout.trayX[i%3];
    const y=picked?task.tool.y:choreLayout.trayY;
    if(picked) drawStackItem(ctx,step.tool,x,y,art);
    else {
      oval(ctx,x,y+26,30,8,"#05080a66");
      drawStackItem(ctx,step.tool,x,y,art);
    }
  });
}
function drawStackItem(ctx,kind,x,y,art) {
  const o="#0a0f14";
  if(kind==="plate") {
    for(const dy of [-6,0,6]) oval(ctx,x,y+dy,30,9,"#e6dfcd",o,2);
  } else if(kind==="wood") {
    for(const dy of [-7,0,7]) rrect(ctx,x-30,y+dy-4,60,8,4,"#8b6545",o,2);
  } else if(kind==="bag") {
    ctx.beginPath();
    ctx.moveTo(x-16,y-14);
    ctx.quadraticCurveTo(x-28,y+10,x-14,y+16);
    ctx.quadraticCurveTo(x,y+22,x+14,y+16);
    ctx.quadraticCurveTo(x+28,y+10,x+16,y-14);
    ctx.closePath();
    ctx.fillStyle="#3f4a46";
    ctx.fill();
    ctx.lineWidth=2.6;
    ctx.strokeStyle=o;
    ctx.stroke();
    rrect(ctx,x-8,y-20,16,8,3,"#596963",o,2);
  } else if(kind==="folder") {
    rrect(ctx,x-26,y-12,52,26,3,"#c9b98f",o,2);
    rrect(ctx,x-20,y-18,26,10,3,"#e0d2ab",o,2);
  } else if(kind==="dust") {
    oval(ctx,x,y,24,12,"#6b5c46",o,2);
    oval(ctx,x-8,y-6,8,5,"#857454");
  } else if(kind==="folded") {
    rrect(ctx,x-28,y-13,56,26,4,"#d5cfbd",o,2);
    line(ctx,x,y-13,x,y+13,"#a9a08c",1.6);
  } else if(kind==="towel") {
    rrect(ctx,x-26,y-14,52,28,5,"#dfe6ea",o,2);
    line(ctx,x-18,y+6,x+18,y+6,"#b7c4c9",2);
  } else {
    ctx.beginPath();
    ctx.moveTo(x-26,y-8);
    ctx.lineTo(x-6,y-16);
    ctx.lineTo(x+28,y-10);
    ctx.lineTo(x+24,y+14);
    ctx.lineTo(x-22,y+16);
    ctx.closePath();
    ctx.fillStyle=art.accent;
    ctx.fill();
    ctx.lineWidth=2.4;
    ctx.strokeStyle=o;
    ctx.stroke();
  }
}
function drawFoldStep(ctx,task,step,art,time) {
  const fold=step.fold??0;
  ctx.save();
  ctx.translate(300,140);
  ctx.rotate(-.03);
  let w=250,h=140;
  if(fold===1) w=170;
  if(fold===2) h=110;
  rrect(ctx,-w/2,-h/2,w,h,6,"#ded6c4","#0a0f14",3);
  line(ctx,0,-h/2,0,h/2,"#c0b7a2",2);
  line(ctx,-w/2,0,w/2,0,"#c0b7a2",2);
  ctx.globalAlpha=.35;
  rrect(ctx,-w/4,-h/4,w/2,h/2,3,"#ffffff");
  ctx.globalAlpha=1;
  ctx.restore();
  const zone=foldZone(fold);
  ctx.globalAlpha=.35+.35*(.5+.5*Math.sin(time*4));
  rrect(ctx,zone.x,zone.y,zone.w,zone.h,8,art.accent+"44",art.accent,2.6);
  ctx.globalAlpha=1;
  ctx.setLineDash([9,9]);
  line(ctx,300,70,300,214,art.accent,2.2);
  ctx.setLineDash([]);
  const label=["DRAG THE LEFT EDGE TO THE LINE","DRAG THE RIGHT EDGE OVER","DRAG THE BOTTOM UP"][fold];
  text(ctx,label,300,270,11,"#f2e9d8");
  drawTool(ctx,task.tool,"rag",time);
}
function drawCrankStep(ctx,task,step,art,time) {
  const c=choreLayout.dial;
  const p=Math.min(1,task.angle/step.need);
  ctx.beginPath();
  ctx.arc(c.x,c.y,c.r,0,Math.PI*2);
  ctx.lineWidth=14;
  ctx.strokeStyle="#0a0f14";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x,c.y,c.r,-Math.PI/2,-Math.PI/2+p*Math.PI*2);
  ctx.lineWidth=10;
  ctx.strokeStyle=art.accent;
  ctx.lineCap="round";
  ctx.stroke();
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.rotate(task.angle);
  oval(ctx,0,0,c.r-22,c.r-22,"#cfc3a8","#0a0f14");
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    oval(ctx,Math.cos(a)*(c.r-22),Math.sin(a)*(c.r-22),3,3,"#6b5c46");
  }
  rrect(ctx,-6,-c.r+30,12,44,5,"#8a6a4a","#0a0f14",2);
  oval(ctx,0,0,9,9,"#8a6a4a","#0a0f14");
  ctx.restore();
  text(ctx,step.tool==="washer"?"TURN THE DIAL IN CIRCLES":"OPEN THE FLUE IN CIRCLES",c.x,c.y+c.r+6,11,"#f2e9d8");
  if(step.tool==="stove") {
    ctx.globalAlpha=.35+.4*p;
    const fire=ctx.createRadialGradient(300,150,6,300,150,90);
    fire.addColorStop(0,"#ffd08a");
    fire.addColorStop(1,"#ff7a2a00");
    ctx.fillStyle=fire;
    ctx.fillRect(180,60,240,180);
    ctx.globalAlpha=1;
  }
}
function drawWaterStep(ctx,task,step,art,time) {
  choreLayout.pots.forEach((x,i)=>{
    const level=task.pots[i]||0;
    rrect(ctx,x-32,116,64,56,8,"#8c5a45","#0a0f14",3);
    rrect(ctx,x-26,124,52,44,4,"#4b382b","#0a0f14",2);
    if(level>0) {
      rrect(ctx,x-26,168-40*level,52,40*level,4,"#4e7f9a","#2e4d5f",2);
      ctx.globalAlpha=.5;
      oval(ctx,x,168-40*level+4,20,4,"#9fd8e6");
      ctx.globalAlpha=1;
    }
    line(ctx,x,116,x,82,"#4d6b45",5);
    oval(ctx,x,78,14,11,"#c2606f","#0a0f14");
    oval(ctx,x-11,96,10,7,"#c2606f","#0a0f14");
    oval(ctx,x+10,100,9,7,"#c2606f","#0a0f14");
    if(task.pot===i&&!task.finish) {
      ctx.globalAlpha=.4+.3*Math.sin(time*4);
      oval(ctx,x,140,38,34,"#0000",art.accent);
      ctx.globalAlpha=1;
    }
  });
  const tool={x:task.tool.x,y:task.tool.y,vx:task.tool.vx,vy:task.tool.vy};
  drawTool(ctx,tool,"watering",time);
  if(task.holding) {
    ctx.globalAlpha=.85;
    for(let i=0;i<10;i++) oval(ctx,task.tool.x+18+Math.sin(i)*3,140+((time*110+i*11)%44),2.4,5,"#a9e2f2");
    ctx.globalAlpha=1;
  }
  text(ctx,"HOLD THE CAN OVER EACH POT",300,268,11,"#f2e9d8");
}
function drawSparks(ctx,task) {
  if(!task.sparks) return;
  task.sparks.forEach(spark=>{
    const age=state.time-spark.at;
    if(age<0||age>.6) return;
    const fade=1-age/.6;
    ctx.globalAlpha=fade;
    ctx.beginPath();
    ctx.arc(spark.x,spark.y,(spark.wrong?30:16)*(1.4-fade*.6),0,Math.PI*2);
    ctx.strokeStyle=spark.wrong?"#ff8d7d":"#9df7bd";
    ctx.lineWidth=3;
    ctx.stroke();
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3+age*4;
      oval(ctx,spark.x+Math.cos(a)*20,spark.y+Math.sin(a)*20,2.2,2.2,spark.wrong?"#ff9d8d":"#c6ffe0");
    }
    ctx.globalAlpha=1;
  });
}
function drawStepDone(ctx,time) {
  ctx.globalAlpha=.22;
  oval(ctx,300,150,260,120,"#9df7bd");
  ctx.globalAlpha=1;
  ctx.beginPath();
  ctx.arc(300,150,34,0,Math.PI*2);
  ctx.fillStyle="#d8fbe4";
  ctx.fill();
  ctx.lineWidth=4;
  ctx.strokeStyle="#0a0f14";
  ctx.stroke();
  line(ctx,284,150,296,164,"#1d6c46",7);
  line(ctx,296,164,320,132,"#1d6c46",7);
  text(ctx,"DONE",300,208,14,"#eafff2");
}
function drawClueScene(task,time) {
  const ctx=task.art.getContext("2d");
  const w=560,h=200;
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,"#1a1b24");
  sky.addColorStop(1,"#07070a");
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,w,h);
  for(let i=0;i<34;i++) {
    const x=(i*97+(time*26)%w)%w,y=(i*61+(time*140)%h)%h;
    line(ctx,x,y,x-4,y-11,"#9db4cf55",1);
  }
  ctx.globalAlpha=.55;
  ctx.beginPath();
  ctx.moveTo(96,0);
  ctx.lineTo(96,116);
  ctx.lineTo(38,196);
  ctx.lineTo(190,196);
  ctx.lineTo(150,116);
  ctx.lineTo(150,0);
  ctx.closePath();
  ctx.fillStyle="#2f3644";
  ctx.fill();
  ctx.lineWidth=4;
  ctx.strokeStyle="#0a0c10";
  ctx.stroke();
  ctx.globalAlpha=1;
  rrect(ctx,196,150,300,34,5,"#2c2622","#0b0d11",3);
  const glow=ctx.createRadialGradient(340,146,4,340,146,120);
  glow.addColorStop(0,"#ffbe7a88");
  glow.addColorStop(1,"#ffbe7a00");
  ctx.fillStyle=glow;
  ctx.fillRect(220,40,240,160);
  const item=task.station.clue?.[0];
  if(item==="watch"||item==="locket") {
    oval(ctx,340,142,15,15,"#e3c07a","#0b0d11");
    oval(ctx,340,142,8,8,"#8e6b3d");
    line(ctx,336,128,344,126,"#c9a15e",3);
  } else if(item==="certificates"||item==="ledger"||item==="receipt"||item==="route") {
    rrect(ctx,314,124,54,36,3,"#e2d4b4","#0b0d11",2);
    for(let i=0;i<3;i++) line(ctx,322,132+i*9,360,132+i*9,"#8d7a5f",1.5);
  } else if(item==="cold") {
    rrect(ctx,318,124,46,36,4,"#93b6c4","#0b0d11",2);
    line(ctx,323,132,359,132,"#5b7e8c",3);
  } else {
    oval(ctx,340,142,17,13,"#c8cfd2","#0b0d11");
    line(ctx,328,152,352,132,"#0b0d11",4);
  }
  ctx.save();
  ctx.translate(452,150);
  ctx.rotate(-.12);
  ctx.globalAlpha=.5;
  ctx.beginPath();
  ctx.ellipse(0,0,34,76,0,0,Math.PI*2);
  ctx.fillStyle="#05070b";
  ctx.fill();
  oval(ctx,-4,-74,24,26,"#05070b");
  line(ctx,22,-58,64,-16,"#05070b",10);
  ctx.globalAlpha=1;
  ctx.restore();
  ctx.globalAlpha=.35+.2*Math.sin(time*2.2);
  box(ctx,0,0,w,h,"#ff3a2a");
  ctx.globalAlpha=1;
  const vig=ctx.createRadialGradient(w/2,h/2,60,w/2,h/2,320);
  vig.addColorStop(0,"#00000000");
  vig.addColorStop(1,"#040406ee");
  ctx.fillStyle=vig;
  ctx.fillRect(0,0,w,h);
}

const floorArt=floors.map((floor,index)=>{
  const layer=document.createElement("canvas");
  layer.width=WORLD.w;
  layer.height=WORLD.h;
  const ctx=layer.getContext("2d");
  box(ctx,0,0,WORLD.w,WORLD.h,index===0?"#788463":"#424449");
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
    for(const [x,y] of [[1073,288],[1105,308],[1080,352],[1114,369],[1068,374]]) {
      line(ctx,x,y,x+4,y+11,"#324d3b",3);
      oval(ctx,x,y,6,5,"#c6717c","#67424b");
    }
    for(let x=80;x<1155;x+=35) box(ctx,x,85,28,10,"#82745a","#353029");
    prop(ctx,1093,595,38,40,"#81847a");
    for(let i=7;i<34;i+=7) line(ctx,1093+i,605,1093+i,630,"#4e5b57");
    box(ctx,1090,592,44,10,"#a0a89a","#434b46");
  }
  for(const r of floor.rooms) {
    const [base,dark,light]=palettes[r.type];
    box(ctx,r.x+8,r.y+10,r.w,r.h,"#17141988");
    box(ctx,r.x,r.y,r.w,r.h,base);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x,r.y,r.w,r.h);
    ctx.clip();
    const cell=r.type==="wood"?17:25;
    for(let y=r.y;y<r.y+r.h;y+=cell) {
      for(let x=r.x;x<r.x+r.w;x+=r.type==="wood"?72:cell) {
        const alternating=(Math.floor((y-r.y)/cell)+Math.floor((x-r.x)/cell))%2;
        const blockWidth=r.type==="wood"?71:cell-1;
        box(ctx,x,y,blockWidth,cell-1,alternating?base:dark);
        if(r.type==="wood") {
          const offset=(x*13+y*7)%23;
          line(ctx,x+offset,y+6,x+offset+26,y+6,"#47332640",1);
          line(ctx,x+3,y+12,x+blockWidth-4,y+12,"#eee0b426",1);
        }
      }
      line(ctx,r.x,y+2,r.x+r.w,y+2,light+"55",1);
    }
    box(ctx,r.x+5,r.y+5,r.w-10,15,index===2?"#5a5e5d":"#6b5140","#3c352e");
    for(let px=r.x+13;px<r.x+r.w-28;px+=42) {
      box(ctx,px,r.y+7,29,10,index===2?"#747f7e":"#886e55","#463d32");
    }
    if(index===2) {
      line(ctx,r.x+17,r.y+26,r.x+r.w-18,r.y+26,"#333b3c",7);
      line(ctx,r.x+17,r.y+24,r.x+r.w-18,r.y+24,"#849490",2);
      if(r.id==="locker") for(let i=20;i<r.w-12;i+=29) {
        line(ctx,r.x+i,r.y+19,r.x+i+2,r.y+34+(i%13),"#a9cad8",2);
      }
    }
    for(const item of furnishings[r.id]) furnish(ctx,item);
    const lampX=r.x+r.w*.64,lampY=r.y+32;
    const lamp=ctx.createRadialGradient(lampX,lampY,4,lampX,lampY,index===2?63:49);
    lamp.addColorStop(0,r.id==="locker"?"#c4e5ef8c":"#ffe0a87f");
    lamp.addColorStop(1,"#f6d1a000");
    ctx.fillStyle=lamp;
    ctx.fillRect(lampX-65,lampY-50,130,120);
    oval(ctx,lampX,lampY,4,5,r.id==="locker"?"#d5f3fa":"#ffe1ac","#715747");
    ctx.restore();
  }
  for(const [x,y,xx,yy] of floor.walls) {
    line(ctx,x+2,y+6,xx+2,yy+6,"#0d0b0eb0",15);
    line(ctx,x,y,xx,yy,"#241d1a",11);
    line(ctx,x,y-1,xx,yy-1,"#b08d69",3.4);
    line(ctx,x,y-4,xx,yy-4,"#e6c89b66",1.6);
  }
  return layer;
});

function silhouette(ctx,fill,trace) {
  ctx.beginPath();
  trace(ctx);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle="#18191c";
  ctx.lineWidth=1.7;
  ctx.stroke();
}

const looks={
  woman:{suit:"#5f7d8f",suitDark:"#3d5567",apron:"#ece5d5",hair:"#332b2c",skin:"#c9a58b"},
  man:{suit:"#5a7289",suitDark:"#38495c",apron:"#ece5d5",hair:"#30291f",skin:"#c3a081"},
  nonbinary:{suit:"#6b7389",suitDark:"#464d60",apron:"#ece5d5",hair:"#3b2f33",skin:"#c8a58a"},
  voss:{suit:"#8f3f39",suitDark:"#5b2621",apron:"#d8ccba",hair:"#392b27",skin:"#b58f74"}
};
function human(ctx,x,y,npc,direction,walking,t,profile) {
  const look=npc?looks.voss:(looks[profile?.gender]||looks.woman);
  const gender=profile?.gender||"woman";
  const swing=walking?Math.sin(t*13):0;
  const bob=walking?Math.abs(Math.sin(t*13))*2.4:0;
  const squash=walking?1+Math.sin(t*26)*.035:1;
  const face=direction||{x:0,y:-1};
  const outline="#0b0f13";
  const skin=npc?"#b58f74":look.skin;
  oval(ctx,x+2,y+11,15,8,"#0a0c0f9c");
  ctx.save();
  ctx.translate(x,y-bob);
  ctx.rotate((face.x||0)*.12);
  ctx.scale(1.05,1.05*squash);
  ctx.lineJoin="round";
  ctx.lineCap="round";
  for(const side of [-1,1]) {
    const step=swing*side*3.4;
    rrect(ctx,side*4.6+step*.5,6,7,9,3,look.suitDark,outline,2.4);
    rrect(ctx,side*4.6+step,12,8,5.5,2.4,"#241f1e",outline,2.2);
  }
  rrect(ctx,-10.5,-8,21,19,6,look.suit,outline,2.8);
  const shade=ctx.createLinearGradient(-10,-8,10,10);
  shade.addColorStop(0,"#ffffff18");
  shade.addColorStop(1,"#00000038");
  ctx.fillStyle=shade;
  ctx.fillRect(-10,-8,20,19);
  for(const side of [-1,1]) {
    const arm=swing*side*3.2;
    rrect(ctx,side*10.5-2.6,-5+arm,5.4,15,2.6,look.suitDark,outline,2.4);
    oval(ctx,side*11.4,10+arm,3.2,3.4,skin,outline);
  }
  ctx.beginPath();
  ctx.moveTo(-8.4,-3);
  ctx.lineTo(8.4,-3);
  ctx.lineTo(9.6,11);
  ctx.quadraticCurveTo(0,14.5,-9.6,11);
  ctx.closePath();
  ctx.fillStyle=look.apron;
  ctx.fill();
  ctx.lineWidth=2.2;
  ctx.strokeStyle=outline;
  ctx.stroke();
  line(ctx,-8.4,-3,8.4,-3,"#cfc6b6",1.6);
  line(ctx,-6,1,6,1,"#d9d1c1",1.4);
  line(ctx,0,-2,0,12,"#d9d1c1",1.2);
  if(npc) {
    oval(ctx,-3,6,3.4,3,"#8f2f2a");
    oval(ctx,4.5,4,2.4,2.4,"#8f2f2a");
    line(ctx,-7,2,-2,7,"#8f2f2a",1.6);
  }
  line(ctx,0,-1,0,-5,skin,4);
  oval(ctx,0,-13,7.4,7,skin,outline);
  if(npc) {
    rrect(ctx,-8.4,-19,16.8,4.4,2.2,"#332826",outline,2.2);
    rrect(ctx,-5.4,-21,10.8,4,2,"#4a3a33",outline,2);
    oval(ctx,0,-8.6,5.4,2.6,"#5a463c66");
  } else {
    ctx.beginPath();
    ctx.ellipse(0,-16.4,7.8,6.4,0,Math.PI,Math.PI*2);
    ctx.fillStyle=look.hair;
    ctx.fill();
    ctx.lineWidth=1.8;
    ctx.strokeStyle=outline;
    ctx.stroke();
    if(gender==="woman") {
      ctx.beginPath();
      ctx.ellipse(-7.4,-11.4,3.4,6.2,.2,0,Math.PI*2);
      ctx.fillStyle=look.hair;
      ctx.fill();
      ctx.strokeStyle=outline;
      ctx.lineWidth=1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(7.4,-11.4,3.4,6.2,-.2,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
    } else if(gender==="nonbinary") {
      ctx.beginPath();
      ctx.ellipse(0,-16,8,5.4,0,Math.PI,Math.PI*2);
      ctx.fillStyle=look.hair;
      ctx.fill();
      oval(ctx,7.6,-12,2.6,3.4,look.hair,outline);
    } else {
      oval(ctx,-2.4,-17.6,3.4,2,look.hair);
    }
  }
  const ex=(face.x||0)*1.1,ey=(face.y||0)*.7;
  oval(ctx,-2.6+ex,-13.4+ey,1.25,1.5,"#2a2320");
  oval(ctx,2.6+ex,-13.4+ey,1.25,1.5,"#2a2320");
  line(ctx,-1.6+ex,-9.6+ey,1.8+ex,-9.6+ey,"#6b4b40",1.2);
  ctx.restore();
}

function flashlight(ctx,player) {
  const direction=Math.atan2(player.dir.y,player.dir.x);
  const source={x:player.x+player.dir.x*11-player.dir.y*13,y:player.y+player.dir.y*11+player.dir.x*13};
  const range=112;
  const glow=ctx.createRadialGradient(source.x,source.y,3,source.x,source.y,range);
  glow.addColorStop(0,"#ffe2a86a");
  glow.addColorStop(.45,"#ffe1a44c");
  glow.addColorStop(1,"#ffdb9200");
  ctx.beginPath();
  ctx.moveTo(source.x,source.y);
  for(let ray=0;ray<=14;ray++) {
    const angle=direction+(ray/14-.5)*.60;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let reach=4;
    while(reach<range&&!blocked(player.floor,source.x+dx*reach,source.y+dy*reach,3)) reach+=4;
    ctx.lineTo(source.x+dx*reach,source.y+dy*reach);
  }
  ctx.closePath();
  ctx.fillStyle=glow;
  ctx.fill();
}

function drawWorld(state,now) {
  const ctx=canvas2d;
  const player=state.player;
  const night=state.night||player.floor===2;
  const vw=VIEW_W/zoom,vh=VIEW_H/zoom;
  const cameraX=clamp(player.x-vw/2,0,Math.max(0,WORLD.w-vw));
  const cameraY=clamp(player.y-vh/2,0,Math.max(0,WORLD.h-vh));
  ctx.setTransform(DPR,0,0,DPR,0,0);
  box(ctx,0,0,VIEW_W,VIEW_H,"#0b0a0d");
  ctx.setTransform(zoom*DPR,0,0,zoom*DPR,-cameraX*zoom*DPR,-cameraY*zoom*DPR);
  ctx.drawImage(floorArt[player.floor],0,0);
  const light=ctx.createRadialGradient(player.x,player.y,70,player.x,player.y,night?385:460);
  light.addColorStop(0,night?"#242d4a13":"#ffe3a318");
  light.addColorStop(.55,night?"#26345731":"#21161808");
  light.addColorStop(1,night?"#20294464":"#261b2638");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,WORLD.w,WORLD.h);
  const current=roomAt(player.floor,player.x,player.y);
  for(const r of floors[player.floor].rooms) {
    if(r===current) continue;
    box(ctx,r.x+5,r.y+5,r.w-10,r.h-10,night?"#24305124":"#1f183021");
  }
  if(night&&!player.hidden) flashlight(ctx,player);
  let label;
  let labelDistance=98;
  for(const s of stations) {
    if(s.floor!==player.floor || distance(s,player)>275) continue;
    const d=distance(s,player);
    const accessible=d<98&&lineOfSight(player.floor,player,s);
    const active=d<47&&accessible;
    const revealed=state.finished.includes(s.id);
    oval(ctx,s.x,s.y,active?10:6,active?8:5,active?"#ffe1a1":revealed?"#a0d6ac":"#deb981","#3c302d");
    if(accessible&&d<labelDistance) {
      label=s;
      labelDistance=d;
    }
  }
  if(state.npc.floor===player.floor&&lineOfSight(player.floor,player,state.npc)) {
    human(ctx,state.npc.x,state.npc.y,true,state.npc.dir,state.npc.moving,now,state.profile);
  }
  for(const ripple of state.ripples) {
    if(ripple.floor!==player.floor) continue;
    const a=clamp(1-(state.time-ripple.at)/.75,0,1);
    const r=5+(1-a)*ripple.radius;
    ctx.globalAlpha=a*.54;
    oval(ctx,ripple.x,ripple.y,r,r*.63,"#0000",ripple.npc?"#e28b75":"#ebd2a4");
    ctx.globalAlpha=1;
  }
  const duty=nextDuty(state);
  if(duty&&!player.hidden&&distance(duty,player)>150) {
    const angle=Math.atan2(duty.y-player.y,duty.x-player.x);
    const ax=player.x+Math.cos(angle)*110,ay=player.y+Math.sin(angle)*110;
    ctx.save();
    ctx.translate(ax,ay);
    ctx.rotate(angle);
    ctx.globalAlpha=.72;
    ctx.beginPath();
    ctx.moveTo(13,0);
    ctx.lineTo(-8,-9);
    ctx.lineTo(-3,0);
    ctx.lineTo(-8,9);
    ctx.closePath();
    ctx.fillStyle="#f7d39a";
    ctx.fill();
    ctx.lineWidth=2;
    ctx.strokeStyle="#241c16";
    ctx.stroke();
    ctx.restore();
  }
  if(player.hidden) oval(ctx,player.x,player.y,15,9,"#1b2026aa","#94aa9e");
  else human(ctx,player.x,player.y,false,player.dir,player.moving,now,state.profile);
  if(label) {
    const width=label.name.length*7.4+18;
    rrect(ctx,label.x-width/2,label.y-30,width,21,5,"#1a1c20ee","#e2bc7c",2);
    text(ctx,label.name,label.x,label.y-19,13,"#fff3d9");
  }
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const vig=ctx.createRadialGradient(VIEW_W/2,VIEW_H/2,VIEW_H*.32,VIEW_W/2,VIEW_H/2,VIEW_W*.7);
  vig.addColorStop(0,"#00000000");
  vig.addColorStop(1,night?"#04070dcc":"#0a0806a6");
  ctx.fillStyle=vig;
  ctx.fillRect(0,0,VIEW_W,VIEW_H);
}
function nextDuty(state) {
  const p=state.player;
  let best=null,bestD=Infinity;
  for(const id of dutyIds) {
    if(state.finished.includes(id)) continue;
    const s=stations.find(station=>station.id===id);
    if(!s||s.floor!==p.floor) continue;
    const d=distance(s,p);
    if(d<bestD){bestD=d;best=s;}
  }
  return best;
}

const mapNames={
  kitchen:"Kitchen",dining:"Dining",laundry:"Laundry",garage:"Garage",bedroom:"Master Bed",
  quarters:"Quarters",hall:"Hallway",bath:"Bathroom",trophy:"Trophy Room",landing:"Cellar Stairs",
  locker:"Cold Storage",roof:"Roof Terrace"
};
const mapColors={wood:"#6d5742",rug:"#7d514c",tile:"#3f5b57",checker:"#4f5c58",cement:"#474d53",cold:"#3b6474"};
function renderMap(state,ctx,width,height,full) {
  const {floor,x,y}=state.player;
  const level=floors[floor];
  const inset=full?30:16;
  const left=level.exterior?136:Math.min(...level.rooms.map(r=>r.x))-16;
  const right=level.exterior?1155:Math.max(...level.rooms.map(r=>r.x+r.w))+16;
  const top=Math.min(...level.rooms.map(r=>r.y))-16;
  const bottom=level.exterior?832:Math.max(...level.rooms.map(r=>r.y+r.h))+16;
  const scale=Math.min((width-inset*2)/(right-left),(height-inset*2)/(bottom-top));
  const mapX=value=>(value-left)*scale+(width-(right-left)*scale)/2;
  const mapY=value=>(value-top)*scale+(height-(bottom-top)*scale)/2;
  box(ctx,0,0,width,height,"#0d1a22");
  ctx.globalAlpha=.16;
  for(let gx=0;gx<width;gx+=26) for(let gy=0;gy<height;gy+=26) oval(ctx,gx,gy,1.2,1.2,"#9dd4e2");
  ctx.globalAlpha=1;
  if(level.exterior) {
    line(ctx,mapX(555),mapY(641),mapX(555),mapY(703),"#2c3d3a",full?18:10);
    line(ctx,mapX(555),mapY(703),mapX(1109),mapY(703),"#2c3d3a",full?18:10);
    line(ctx,mapX(1109),mapY(703),mapX(1109),mapY(460),"#2c3d3a",full?18:10);
    text(ctx,"YARD",mapX(1070),mapY(410),full?20:13,"#8fb59a");
  }
  for(const r of level.rooms) {
    const known=state.explored.includes(r.id);
    const current=roomAt(floor,x,y)?.id===r.id;
    const rx=mapX(r.x),ry=mapY(r.y),rw=r.w*scale,rh=r.h*scale;
    rrect(ctx,rx,ry,rw,rh,full?8:5,current?"#2f6a5c":known?mapColors[r.type]:"#253239","#091117",full?3.5:2.6);
    if(current) {
      ctx.globalAlpha=.22;
      rrect(ctx,rx+2,ry+2,rw-4,rh-4,6,"#9dfbd0");
      ctx.globalAlpha=1;
    }
    const name=full&&r.w>=245?r.name:mapNames[r.id]??r.name;
    const size=Math.min(full?19:13,rw/(name.length*.6+1));
    text(ctx,name,mapX(r.x+r.w/2),mapY(r.y+r.h/2),size,known?"#f4fff9":"#8ba0a4");
  }
  for(const [x1,y1,x2,y2] of level.walls) line(ctx,mapX(x1),mapY(y1),mapX(x2),mapY(y2),"#cfe6e2",full?2.6:1.8);
  for(const s of stations) {
    if(s.floor!==floor) continue;
    if(!s.travel&&!s.drop&&!s.save) continue;
    const marker=full?7:4.5;
    box(ctx,mapX(s.x)-marker/2,mapY(s.y)-marker/2,marker,marker,s.drop?"#ff9d94":"#7fe2b4","#072027");
  }
  const px=mapX(x),py=mapY(y);
  const pulse=(Math.sin(performance.now()/400)+1)/2;
  ctx.globalAlpha=.28+.25*pulse;
  oval(ctx,px,py,full?20:13,full?20:13,"#0000","#77f7c4");
  ctx.globalAlpha=1;
  const dir=state.player.dir;
  line(ctx,px,py,px+dir.x*(full?15:10),py+dir.y*(full?15:10),"#a9ffd6",3);
  oval(ctx,px,py,full?7:5,full?7:5,"#5cf0ad","#06231b");
  oval(ctx,px-dir.x*2,py-dir.y*2,full?3.4:2.4,full?3.4:2.4,"#eafff4");
  if(state.npc.floor===floor&&distance(state.npc,state.player)<340) {
    oval(ctx,mapX(state.npc.x),mapY(state.npc.y),full?7:5,full?7:5,"#ff6f63","#2a0d0b");
  }
}
function drawMini(state) {
  renderMap(state,map2d,mini.width,mini.height,false);
}
function drawFloorPlan(state,canvas) {
  renderMap(state,canvas.getContext("2d"),canvas.width,canvas.height,true);
}

function storyPortrait(ctx,x,y,person,expression) {
  const uniform={hale:"#626d69",ellis:"#38434e",voss:"#59423d"}[person];
  const skin=person==="hale"?"#be9780":"#b1947b";
  ctx.save();
  ctx.translate(x,y);
  silhouette(ctx,uniform,path=>{
    path.moveTo(-83,92);
    path.bezierCurveTo(-71,37,-67,26,-28,13);
    path.lineTo(28,13);
    path.bezierCurveTo(67,26,71,37,83,92);
  });
  silhouette(ctx,skin,path=>{
    path.moveTo(-31,-26);
    path.bezierCurveTo(-34,-69,28,-73,32,-29);
    path.quadraticCurveTo(26,22,1,23);
    path.quadraticCurveTo(-25,19,-31,-26);
  });
  if(person==="ellis") {
    oval(ctx,0,-37,43,9,"#23282b","#17181a");
    silhouette(ctx,"#42494e",path=>{
      path.moveTo(-30,-39);
      path.lineTo(-22,-68);
      path.quadraticCurveTo(0,-81,22,-67);
      path.lineTo(30,-39);
    });
    line(ctx,-28,-43,27,-43,"#8d8072",4);
  } else {
    silhouette(ctx,person==="hale"?"#504440":"#392f2c",path=>{
      path.moveTo(-34,-33);
      path.quadraticCurveTo(-39,-73,0,-72);
      path.quadraticCurveTo(34,-72,34,-35);
      path.lineTo(15,-52);
      path.lineTo(-27,-39);
    });
  }
  if(expression) {
    const {severity,blink}=expression;
    line(ctx,-21,-28-severity,-7,-22,"#332722",3);
    line(ctx,7,-22,21,-28-severity,"#332722",3);
    oval(ctx,-13,-18,5.6,blink?1:2.5,"#e0c8ac");
    oval(ctx,13,-18,5.6,blink?1:2.5,"#e0c8ac");
    if(!blink) {
      oval(ctx,-11,-18,2.4,2.5,"#2c2928");
      oval(ctx,15,-18,2.4,2.5,"#2c2928");
    }
    line(ctx,-2,-14,-4,-1,"#755749",2);
    line(ctx,-9,8,1,4-severity*.25,"#533b33",2);
    line(ctx,1,4-severity*.25,9,8,"#533b33",2);
  } else {
    line(ctx,-19,-21,-8,-21,"#463c39",2.5);
    line(ctx,9,-21,20,-22,"#463c39",2.5);
    line(ctx,-6,3,7,3,"#59473e",2);
  }
  if(person==="hale") {
    box(ctx,-57,50,17,8,"#ccb280","#292b2a");
    oval(ctx,45,53,7,10,"#b4a36c","#343534");
  }
  if(person==="voss") {
    box(ctx,-34,34,68,58,"#c7b49c","#4d3f39");
    line(ctx,-31,37,-22,14,"#c7b49c",4);
    line(ctx,31,37,22,14,"#c7b49c",4);
  }
  if(person==="ellis") {
    line(ctx,-26,31,-8,57,"#94877c",3);
    line(ctx,26,31,8,57,"#94877c",3);
  }
  ctx.restore();
}

function drawSuspicionPortrait(canvas,age,alert) {
  const ctx=canvas.getContext("2d");
  const motion=reduceMotion?.matches?0:age;
  const reaction=motion>0?Math.exp(-motion*4):0;
  const bg=ctx.createLinearGradient(0,0,144,144);
  bg.addColorStop(0,alert?"#814033":"#674936");
  bg.addColorStop(1,"#221717");
  box(ctx,0,0,144,144,bg);
  ctx.save();
  ctx.translate(72+Math.sin(motion*19)*reaction*5,99);
  ctx.scale(1.03+reaction*.08,1.03+reaction*.08);
  storyPortrait(ctx,0,0,"voss",{severity:alert?7:3,blink:motion>0&&motion%2.4>2.25});
  ctx.restore();
}

function newspaper(ctx,age) {
  ctx.save();
  ctx.translate(455,225+48*Math.exp(-age*2.7));
  ctx.rotate(-.075+Math.sin(age*.9)*Math.exp(-age)*.1);
  box(ctx,-216,-142,432,323,"#cebda0","#484038");
  box(ctx,-201,-128,402,292,"#d9c9ab","#918068");
  text(ctx,"THE HOLLOW CHRONICLE",0,-104,27,"#302827");
  line(ctx,-178,-82,178,-82,"#4e3c35",2);
  text(ctx,"TWO MORE FOUND DEAD",0,-56,28,"#512e2c");
  text(ctx,"POLICE REPORT NO IDENTIFIED SUSPECT",-177,-28,12,"#4b3b34","left");
  box(ctx,-177,-5,164,102,"#716a61","#4d443c");
  for(let i=0;i<3;i++) {
    oval(ctx,-151+i*55,25,15,19,"#a1998a");
    box(ctx,-170+i*55,45,37,38,"#a1998a");
  }
  for(let i=0;i<10;i++) {
    const y=-3+i*10;
    line(ctx,3,y,172-(i*13)%31,y,"#796d60",2);
  }
  for(let i=0;i<4;i++) line(ctx,-176,114+i*10,176-(i*29)%74,114+i*10,"#796d60",2);
  ctx.restore();
}

const storyIllustrations={
  "case-board":{crop:[0,78,1344,505]},
  "denied-warrant":{crop:[0,0,1344,618]},
  "classified":{crop:[0,82,1344,528]},
  "hallway":{crop:[39,40,1266,590]}
};
for(const [name,scene] of Object.entries(storyIllustrations)) {
  scene.image=new Image();
  scene.image.src="story/"+name+".jpg";
}

function drawStoryIllustration(ctx,scene,thunderAge) {
  const [left,top,width,height]=scene.crop;
  const scale=Math.min(900/width,445/height);
  const insetX=(900-width*scale)/2;
  const insetY=22+(445-height*scale)/2;
  ctx.fillStyle="#181512";
  ctx.fillRect(0,0,900,590);
  ctx.drawImage(scene.image,left,top,width,height,insetX,insetY,width*scale,height*scale);
  const shade=ctx.createLinearGradient(0,270,0,530);
  shade.addColorStop(0,"#0c0a0900");
  shade.addColorStop(1,"#0c0a09b8");
  ctx.fillStyle=shade;
  ctx.fillRect(0,270,900,260);
  if(!reduceMotion?.matches&&thunderAge<.34) {
    box(ctx,0,0,900,480,"rgba(183,197,226,"+(.13*(1-thunderAge/.34))+")");
  }
}

function drawStory(panel,now,age,thunderAge,art) {
  const ctx=canvas2d;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const scene=storyIllustrations[art];
  if(scene?.image.complete&&scene.image.naturalWidth) {
    drawStoryIllustration(ctx,scene,thunderAge);
    return;
  }
  const day=panel===5;
  const sky=ctx.createLinearGradient(0,0,0,590);
  sky.addColorStop(0,day?"#5d554f":"#242834");
  sky.addColorStop(1,day?"#2b2b27":"#100e15");
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,900,590);
  if(panel===1) {
    box(ctx,0,110,900,480,"#342925");
    for(let i=115;i<590;i+=20) line(ctx,0,i,900,i,"#4d3b34",2);
    newspaper(ctx,age);
  } else if(panel===2||panel===3||panel===4) {
    for(let x=0;x<900;x+=58) box(ctx,x,100,28,490,"#2d272c");
    const pool=ctx.createRadialGradient(467,165,18,467,165,275);
    pool.addColorStop(0,"#d4ad7070");
    pool.addColorStop(1,"#d4ad7000");
    ctx.fillStyle=pool;
    ctx.fillRect(0,0,900,500);
    if(panel===3) {
      for(let index=0;index<4;index++) {
        box(ctx,151+index*135,110,68,92,"#978067","#42342d");
        line(ctx,163+index*135,155,205+index*135,156,"#c2a688");
      }
      storyPortrait(ctx,455,225,"hale");
      prop(ctx,258,297,392,90,"#755745");
      box(ctx,407,312,71,38,"#ccbc9d","#594538");
      line(ctx,422,325,465,325,"#887157");
    } else if(panel===2) {
      text(ctx,"VOSS FAMILY BUTCHER",450,99,26,"#dfc29a");
      storyPortrait(ctx,450,246,"voss");
      prop(ctx,264,321,369,82,"#79604d");
      box(ctx,317,335,113,48,"#b99774","#392d29");
      line(ctx,342,358,398,352,"#c5c0b2",6);
    } else {
      storyPortrait(ctx,450,215,"ellis");
      prop(ctx,283,301,334,75,"#73533d");
      box(ctx,367,309,164,54,"#cab895","#564435");
      text(ctx,"HOUSEKEEPER WANTED",449,333,12,"#392c25");
    }
  } else {
    box(ctx,0,385,900,205,"#252526");
    for(let i=0;i<5;i++) oval(ctx,210+i*156,425+((i*19)%40),65,5,"#61637138");
    for(const x of [35,732,819]) {
      prop(ctx,x,195+(x%43),91,202,"#332e34");
      box(ctx,x+25,249,21,28,"#a38b60");
    }
    prop(ctx,235,201,430,211,day?"#70584c":"#4e3d3b");
    ctx.fillStyle="#2f282d";
    ctx.beginPath();
    ctx.moveTo(199,212);
    ctx.lineTo(449,100);
    ctx.lineTo(701,212);
    ctx.fill();
    for(const x of [281,394,499,588]) {
      box(ctx,x,244,37,56,panel===0&&age>2.1?"#363339":"#bba079","#332927");
      line(ctx,x+18,244,x+18,300,"#534236",3);
    }
    box(ctx,426,307,52,103,"#32292b","#9b7355");
    plant(ctx,208,396,47);
    plant(ctx,690,396,46);
    if(panel===5) {
      human(ctx,456,372,true,{x:0,y:1},false,now);
      human(ctx,455,405,false,{x:0,y:-1},false,now);
    }
    if(panel===0) {
      const approach=Math.min(42,age*15);
      human(ctx,484-approach,410,false,{x:-1,y:0},age<2.8,now);
      const shadow=ctx.createRadialGradient(520,411,4,520,411,90);
      shadow.addColorStop(0,"#141318c2");
      shadow.addColorStop(1,"#14131800");
      ctx.fillStyle=shadow;
      ctx.fillRect(430,322,180,180);
    }
  }
  if(!day) {
    const rainOpacity=panel===1||panel===2||panel===3||panel===4?.13:.32;
    const motionTime=reduceMotion?.matches?0:now;
    ctx.globalAlpha=rainOpacity;
    for(let i=0;i<128;i++) {
      const rx=(i*149+motionTime*(78+i%31))%930;
      const ry=(i*97+motionTime*(390+i%89))%620;
      line(ctx,rx,ry,rx-8,ry-(i%15+12),"#a8b7ce",1);
    }
    ctx.globalAlpha=1;
    if(!reduceMotion?.matches&&thunderAge<.34) box(ctx,0,0,900,590,"rgba(183,197,226,"+(.19*(1-thunderAge/.34))+")");
  }
  if(panel===0) {
    const flash=Math.max(0,1-age/2.4);
    if(flash>0) box(ctx,0,0,900,590,"rgba(150,32,28,"+(.14*flash)+")");
    if(!reduceMotion?.matches) {
      const glint=(Math.sin(now*1.4)+1)/2;
      ctx.globalAlpha=.2+.6*glint;
      line(ctx,512,300,556,352,"#ffe6b0",2.4);
      ctx.globalAlpha=1;
    }
  }
  const vig=ctx.createRadialGradient(450,295,180,450,295,560);
  vig.addColorStop(0,"#00000000");
  vig.addColorStop(1,"#070608d9");
  ctx.fillStyle=vig;
  ctx.fillRect(0,0,900,590);
  ctx.globalAlpha=.05;
  for(let i=0;i<70;i++) {
    const gx=(i*137+(now*90)%900)%900,gy=(i*219+(now*47)%590)%590;
    oval(ctx,gx,gy,1.4,1.4,"#ffffff");
  }
  ctx.globalAlpha=1;
}
