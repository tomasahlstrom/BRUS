'use strict';

const west = -1452;
const sceneryWest = west-65;
const trailStart = [-1374,251];
const trailPath = [
  [-1371,247],[-1317,242],[-1265,226],[-1227,238],[-1179,251],[-1133,218],
  [-1049,178],[-984,131],[-915,125],[-848,162],[-788,210],[-726,236],
  [-656,219],[-592,171],[-527,150],[-469,179],[-429,171],[-384,173],[-343,176],[-303,207],[-249,226],
  [-199,206],[-147,216],[-102,256],[-50,274],[0,281],[86,284],[154,281]
];
const trailSigns=[
  {x:-1294,y:221,tone:'guide',title:'Relay Station',text:'Follow the path to the creek. Cross at the plank.'},
  {x:-1069,y:202,tone:'heritage',title:'Historic Radio Intercept Station',text:'During the war, this station intercepted encrypted enemy radio transmissions.'},
  {x:-945,y:73,hidden:true,tone:'guide',icon:'owl',title:'Protected Wildlife',text:'Night owls are protected under the Animal Protection Act, § 143:23. Do not disturb nesting or roosting birds.'},
  {x:-930,y:253,hidden:true,tone:'warning',title:'Report Suspicious Activity',text:'Contact the police to report suspicious activity in this area.'},
  {x:-579,y:78,hidden:true,tone:'danger',title:'Prohibited Area',text:'No entry beyond this point.'},
  {x:-429,y:184,tone:'warning',title:'Creek Crossing',text:'Use the designated crossing. The plank may be slippery when wet.'},
  {x:-237,y:276,hidden:true,tone:'guide',icon:'drop',title:'Drinking Water Notice',text:'Stream water is untreated and unsuitable for drinking.'},
  {x:-63,y:191,hidden:true,tone:'warning',title:'Buried Cables',text:'Underground telecommunications cables. No excavation.'},
  {x:-31,y:262,tone:'danger',title:'Restricted Area',text:'Abandoned radio receiving station. No public access. Keep out.'}
];
const creekCenter = y => -383 + Math.sin((y-173)*.039)*10;
const bridge = {left:-402,right:-364,top:164,bottom:182};
const gateX = -1316;
const fenceX = y => gateX+Math.round((240-y)*.34);
const gateTop = 225;
const gateBottom = 253;
const trailLamps = [
  {x:-1410,y:224,height:41,radius:57},
  {x:-1173,y:228,height:31,radius:44},
  {x:-919,y:145,height:29,radius:42},
  {x:-676,y:247,height:29,radius:39},
  {x:-269,y:200,height:29,radius:38},
  {x:-94,y:242,height:26,radius:32}
];
const trailPuddles = [
  {x:-1368,y:254,width:15,height:5},
  {x:-1227,y:239,width:14,height:6},
  {x:-1125,y:211,width:10,height:5},
  {x:-311,y:201,width:14,height:5},
  {x:-139,y:222,width:11,height:5}
];
const forestHatch={x:-706,y:139,rx:12,ry:8,kind:'hatch',tone:'guide',
  title:'Locked Hatch',text:'John: It’s locked. What’s a hatch doing out here?'};
const trailObjects = [
  forestHatch,
  {x:-1404,y:240,rx:21,ry:9,kind:'van'},
  {x:-1199,y:224,rx:15,ry:9,kind:'cabinet',variant:'vent'},
  {x:-465,y:205,rx:15,ry:10,kind:'cabinet'},
  {x:-171,y:189,rx:16,ry:9,kind:'cable'},
];
const westTrees = [];
const undergrowth = [];
const insects = [];
const trailRipples = [];
let trailWetDistance = 0;
let previousPuddle;

function pathDistance(x,y,path=trailPath) {
  let distance = Infinity;
  for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1], [bx,by]=path[i];
    const dx=bx-ax,dy=by-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
    distance=Math.min(distance,Math.hypot(x-ax-t*dx,y-ay-t*dy));
  }
  return distance;
}

function trailWalkable(x,y) {
  if(Math.abs(x-fenceX(y))<4 && (y<gateTop || y>gateBottom))return false;
  if(Math.abs(x-creekCenter(y))<14 && (y<bridge.top+2 || y>bridge.bottom-2))return false;
  if(trailObjects.some(o=>Math.hypot((x-o.x)/(o.rx+2),(y-o.y)/(o.ry+2))<1))return false;
  return !westTrees.some(tree=>Math.abs(tree.x-x)<8 && Math.abs(tree.y-y)<7);
}

function treeObscuresFixtures(tree){
  const {x,y,h,w}=tree;
  const overlaps=(px,base,padding)=>
    y>=base && y-h-8<=base && Math.abs(x-px)<w/2+16+padding;
  return trailSigns.some(sign=>overlaps(sign.x,sign.y,7))
    ||trailLamps.some(lamp=>overlaps(lamp.x+6,lamp.y,10));
}

const trailTurnaround=[[-1446,283],[-1445,242],[-1434,222],[-1410,214],[-1381,216],
    [-1360,225],[-1349,246],[-1368,275],[-1391,286]];
const trailApproach=[[sceneryWest,266],[-1493,259],[-1469,258],[-1451,253],[-1439,247],[-1427,247],
    [-1416,255],[-1411,267],[-1430,277],[-1445,278],[-1469,285],[-1491,286],[sceneryWest,298]];
const onParkingGravel=(x,y)=>inside(x,y,trailTurnaround)||inside(x,y,trailApproach);

function paintTrail(ctx,overlap) {
  const rnd=random(4181);
  rect(ctx,'#162729',sceneryWest,0,overlap-sceneryWest,H);
  for(const [x,y,r,color] of [
    [-1395,247,105,'#424334'],[-1254,223,72,'#344139'],[-1175,240,96,'#343e33'],
    [-450,159,100,'#263735'],[-350,166,96,'#233630'],[-263,223,106,'#354235'],
    [-141,197,100,'#233736'],[-30,243,82,'#2a3d33']
  ])glow(ctx,x,y,r,color);
  poly(ctx,'#242e2c',trailApproach.map(([x,y])=>[x,y+3]));
  poly(ctx,'#383932',trailTurnaround);
  poly(ctx,'#3c3c34',trailApproach);
  line(ctx,'#5c574560',1,[[-1494,260],[-1470,259],[-1451,254],[-1439,248],[-1427,248]]);
  line(ctx,'#252e287a',1,[[-1508,295],[-1491,286],[-1471,285],[-1444,278],[-1430,277]]);
  const vergeRandom=random(231);
  for(let i=0;i<980;i++){
    const x=sceneryWest+vergeRandom()*65,y=vergeRandom()*H;
    const colors=inside(x,y,trailApproach)
      ? ['#79746350','#212b2a88','#4c5042','#555449']
      : ['#263d3155','#44604b44','#12212380','#344a3d54'];
    rect(ctx,colors[i%4],x,y,1+(vergeRandom()*4|0),1);
  }
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  line(ctx,'#252e2a',26,trailPath);
  line(ctx,'#3c3d34',19,trailPath);
  line(ctx,'#47463b',8,trailPath);
  ctx.restore();

  for(let i=0;i<25000;i++){
    const x=west+rnd()*(overlap-west),y=rnd()*H;
    const gravel=onParkingGravel(x,y)||pathDistance(x,y)<10;
    const colors=gravel
      ? ['#79746365','#212b2a88','#4c5042','#555449']
      : ['#263d3155','#44604b44','#12212380','#344a3d54'];
    rect(ctx,colors[i%4],x,y,1+(rnd()*4|0),1);
  }
  forestFloor(ctx,sceneryWest,overlap,false);
  weatherTrack(ctx,trailPath,10,7001);
  groundDetails(ctx);
  for(let i=0;i<175;i++){
    const x=west+rnd()*-west,y=83+rnd()*211;
    if(pathDistance(x,y)<12||onParkingGravel(x,y)||Math.abs(x-creekCenter(y))<22)continue;
    const size=4+rnd()*11;
    floorPatch(ctx,random(i+184),x,y,size,5,'#0d1d1f6c');
    if(i%3===0)undergrowth.push({x,y,fern:false,stems:[[-4,-5],[-2,-8],[2,-8],[5,-5]]});
  }
  for(let i=0;i<310;i++){
    const x=west+1+rnd()*(-west+16),y=15+rnd()*282;
    if(onParkingGravel(x,y)||pathDistance(x,y)<19||trailSigns.some(sign=>Math.hypot(x-sign.x,y-sign.y)<(sign.hidden?8:16))||Math.abs(x-creekCenter(y))<23||
      (Math.abs(x-fenceX(y))<18&&Math.abs(y-240)<43)||
      trailObjects.some(o=>Math.hypot(x-o.x,y-o.y)<29)||
      trailLamps.some(l=>Math.hypot(x-l.x,y-l.y)<18))continue;
    if(y>114 && (x<-1344 || (x>-1220&&x<-1150) || (x>-307&&x<-226)) && i%4!==0)continue;
    if(westTrees.some(tree=>Math.hypot(tree.x-x,tree.y-y)<19))continue;
    const h=49+(rnd()*72|0),w=22+(rnd()*33|0);
    const tree={x:Math.round(x),y:Math.round(y),h,w,seed:100+i,lean:(rnd()*13|0)-6};
    if(treeObscuresFixtures(tree))continue;
    tree.sprite=makeTree(tree);
    westTrees.push(tree);
    poly(ctx,'#06151b94',[[x-5,y],[x+5,y-1],[x+h*.49,y+h*.24],[x+h*.26,y+h*.21]]);
    glow(ctx,x,y,w*.55,'#021116a1');
  }

  // Frame the last bend and leave a narrow sightline up the creek.
  for(const [x,y,h,w,seed] of [[-447,157,52,29,814],[-434,202,50,25,815],
    [-404,150,55,27,816],[-356,138,46,26,817]]){
    if(westTrees.some(tree=>Math.hypot(tree.x-x,tree.y-y)<9))continue;
    const tree={x,y,h,w,seed,lean:1};
    if(treeObscuresFixtures(tree))continue;
    tree.sprite=makeTree(tree);
    westTrees.push(tree);
  }
  creekBanks(ctx);
  const gleam=random(149);
  for(const lamp of trailLamps){
    glow(ctx,lamp.x+9,lamp.y+8,lamp.radius,'#ad86486c');
    glow(ctx,lamp.x+8,lamp.y+4,lamp.radius*.65,'#c18f4265');
    for(let i=0;i<86;i++){
      const d=gleam()*27-6;
      rect(ctx,i%3?'#d4974c49':'#ffce8082',lamp.x+10+(gleam()-.5)*(10+Math.abs(d)),lamp.y+d,1+i%3,1);
    }
  }
  // Wet gravel breaks up the pool of light into short, horizontal glints.
  ctx.save();
  ctx.translate(-1399,244);
  ctx.scale(1,.49);
  glow(ctx,0,0,63,'#edb26068');
  ctx.restore();
  const gravelRandom=random(923);
  for(let i=0;i<720;i++){
    const x=-1469+gravelRandom()*136,y=210+gravelRandom()*75;
    if(!onParkingGravel(x,y))continue;
    const light=Math.max(0,1-Math.hypot((x+1399)/58,(y-244)/28));
    rect(ctx,light>.4?'#b4956666':'#212d3080',x,y,1+Math.floor(gravelRandom()*3),1);
    if(light>.6&&i%5===0)rect(ctx,'#ddbf875e',x+1,y,2,1);
  }
  for(let i=0;i<60;i++){
    insects.push({x:west+rnd()*-west,y:100+rnd()*185,phase:rnd()*Math.PI*2,speed:.46+rnd()*.90});
  }
}

function trailLamp(ctx,lamp,t) {
  const {x,y,height}=lamp;
  if(lamp===trailLamps[0]){
    // Wisps drift through the underside of the hood.
    for(let i=0;i<8;i++){
      const depth=(i+1)/9;
      const flicker=.5+.5*Math.sin(t*.82+i*1.6);
      ctx.save();
      ctx.translate(x+11+Math.sin(t*.48+i)*3,y-height+depth*34);
      ctx.scale(1,.28);
      ctx.globalAlpha=.075+.055*flicker;
      glow(ctx,0,0,5+depth*13,'#cfad73');
      ctx.restore();
    }
    poly(ctx,'#151c1da0',[[x-2,y],[x+2,y],[x-6,y+6],[x-11,y+7]]);
    rect(ctx,'#3c4139',x-2,y-3,5,5);
  }
  rect(ctx,'#152223a0',x-2,y,5,1);
  rect(ctx,'#1d2a29',x-1,y-height,3,height+2);
  rect(ctx,'#5d6352',x-1,y-height+2,1,height-3);
  line(ctx,'#363d34',2,[[x,y-height],[x+6,y-height-3],[x+12,y-height-2]]);
  rect(ctx,'#262f29',x+8,y-height-3,7,3);
  rect(ctx,'#616659',x+9,y-height-4,5,1);
  rect(ctx,'#171f20',x+7,y-height-1,9,1);
  rect(ctx,'#945836',x-1,y-9,3,2);
  rect(ctx,'#c7af77',x-1,y-9,1,1);
  for(let j=0;j<5;j++){
    const w=2+j*4;
    poly(ctx,'#ffb64b09',[[x+9,y-height],[x+14,y-height],[x+14+w,y+8],[x+9-w,y+8]]);
  }
  glow(ctx,x+11,y-height,27,'#de94434f');
  rect(ctx,'#fff0ae',x+9,y-height,5,1);
  rect(ctx,'#ffe389',x+10,y-height+1,3,1);
  glow(ctx,x+11,y-height,18,'#e4ac5b60');
  for(let i=0;i<10;i++){
    const phase=t*(2+i*.17)+i*2.399;
    const dx=Math.sin(phase*1.9)*12,dy=Math.cos(phase)*8;
    ctx.globalAlpha=.32+.26*Math.sin(phase*3);
    rect(ctx,'#dfc88b',x+11+dx,y-height+6+dy,1,1);
  }
  ctx.globalAlpha=1;
}

function makeGateLayers() {
  const layers=[];
  let ctx;
  const post=(x,y)=>{
    poly(ctx,'#152020bb',[[x-1,y],[x+2,y-1],[x+10,y+3],[x+7,y+4]]);
    rect(ctx,'#283433',x-1,y-19,3,20);
    rect(ctx,'#7e8070',x-1,y-18,1,17);
    rect(ctx,'#9a9880',x-1,y-19,2,1);
  };
  function mesh(x,y,x2,y2,sag=0){
    const dx=x2-x,dy=y2-y+sag;
    const point=(u,h)=>[x+u*dx,y+u*dy-h];
    // Clip each diagonal strand in panel space before projecting it.
    const cells=Math.max(3,Math.round(Math.hypot(dx,dy)/5));
    for(const slope of [-1,1]){
      for(let row=-cells-4;row<=cells+4;row++){
        const a=(0-row)/slope,b=(4-row)/slope;
        const start=Math.max(0,Math.min(a,b)),end=Math.min(cells,Math.max(a,b));
        if(end<=start)continue;
        line(ctx,slope>0?'#78847977':'#54696188',.65,[
          point(start/cells,2+3.5*(row+slope*start)),point(end/cells,2+3.5*(row+slope*end))]);
      }
    }
    line(ctx,'#657368',1,[point(0,16),point(1,16)]);
    line(ctx,'#3e504c',1,[point(0,2),point(1,2)]);
  }
  function panel(x,y,x2,y2,paint){
    const left=Math.floor(Math.min(x,x2))-2,top=Math.min(y,y2)-24;
    const sprite=document.createElement('canvas');
    sprite.width=Math.ceil(Math.abs(x2-x))+5;
    sprite.height=Math.abs(y2-y)+32;
    ctx=sprite.getContext('2d');
    ctx.translate(-left,-top);
    paint();
    for(let column=0;column<sprite.width;column++){
      const worldX=left+column;
      const u=clamp((worldX+.5-x)/(x2-x),0,1);
      layers.push({y:y+u*(y2-y),draw:g=>g.drawImage(sprite,column,0,1,sprite.height,worldX,top,1,sprite.height)});
    }
  }
  for(const [a,b] of [[76,110],[110,145],[145,180],[180,225],[253,286]]){
    panel(fenceX(a),a,fenceX(b),b,()=>mesh(fenceX(a),a,fenceX(b),b));
  }
  for(const y of [76,110,145,180,225,253,286]){
    layers.push({y,draw:g=>{ctx=g;post(fenceX(y),y);}});
  }
  panel(fenceX(gateTop),gateTop,gateX+24,gateTop-19,()=>{
    mesh(fenceX(gateTop),gateTop,gateX+24,gateTop-19,4);
    line(ctx,'#535d53',2,[[gateX+24,gateTop-35],[gateX+24,gateTop-23],[gateX+21,gateTop-19]]);
  });
  const hinge=fenceX(gateTop),latch=fenceX(gateBottom);
  layers.push({y:gateTop,draw:g=>{
    for(const dy of [6,15]){
      rect(g,'#958261',hinge-1,gateTop-dy,4,2);
      rect(g,'#dcc48e',hinge,gateTop-dy,1,1);
    }
  }});
  layers.push({y:gateBottom,draw:g=>{
    rect(g,'#726955',latch-1,gateBottom-9,4,2);
    line(g,'#6f776a',1,[[latch+1,gateBottom-8],[latch+3,gateBottom],[latch+10,gateBottom+2],[latch+15,gateBottom+1]]);
    for(let i=0;i<4;i++)rect(g,'#b1aa83',latch+2+i*3,gateBottom+(i?1:-2),1,1);
    rect(g,'#a57d45',latch+14,gateBottom,3,3);
  }});
  return layers;

}

function trailProp(ctx,{x,y,kind,variant}) {
  ctx.save();ctx.translate(x,y);
  if(kind==='hatch'){
    // A square on the ground plane, with a low steel lip and a recessed seam.
    const project=(u,v,z=0)=>[u+.52*v,-.16*u+.53*v-z];
    const panel=(color,inset,z)=>poly(ctx,color,[
      project(-inset,-inset,z),project(inset,-inset,z),
      project(inset,inset,z),project(-inset,inset,z)
    ]);
    panel('#15201e',10,0);
    panel('#626758',9,1);
    panel('#202b29',7.8,1);
    panel('#414e49',7,1);
    line(ctx,'#747e6c',1,[project(-7,7,1),project(-7,-7,1),project(7,-7,1)]);
    line(ctx,'#283633',1,[project(-6,6,1),project(6,6,1),project(6,-6,1)]);
    for(const u of [-4,4]){
      const [hx,hy]=project(u,-7,1);
      rect(ctx,'#7c7762',hx-1,hy-1,3,2);
    }
    line(ctx,'#989477',1,[project(-2,3,1),project(-2,2,3),project(2,2,3),project(2,3,1)]);
    const [lockX,lockY]=project(0,7,1);
    rect(ctx,'#7f6b4d',lockX-1,lockY-1,3,3);
    rect(ctx,'#24302b',lockX,lockY,1,1);
    for(const [u,v,span] of [[-7,5,3],[-8,2,2],[4,-8,4],[6,-7,2]]){
      const [mx,my]=project(u,v,1);
      rect(ctx,'#515c3e',mx,my,span,1);
      rect(ctx,'#343f2d',mx+1,my+1,span-1,1);
    }
  }else if(kind==='van'){
    // Longitudinal, transverse and vertical axes shared by every panel.
    const project=([l,w,h])=>[l+.55*w,.20*l-.48*w-h];
    const face=(color,...vertices)=>poly(ctx,color,vertices.map(project));
    const edge=(color,width,...vertices)=>line(ctx,color,width,vertices.map(project));
    const near=-7,far=7;
    face('#18202370',[-21,far,0],[23,far,0],[24,-10,0],[20,-12,0],[-19,-12,0],[-23,-9,0]);
    face('#111a1cd9',[-20,far,0],[22,far,0],[22,near,0],[-21,near,0]);
    const axles=[-13,14];
    for(const axle of axles){
      face('#0e171a', [axle-2,near-1,0],[axle+2,near-1,0],[axle+3,near+4,0],[axle-2,near+4,0]);
    }
    face('#293331',[-21,near,4],[22,near,4],[22,near,15],[16,near,16],[9,near,23],[-21,near,23]);
    face('#9d9d87',[-21,near,6],[22,near,6],[22,near,14],[16,near,15],[9,near,22],[-21,near,22]);
    edge('#425e55',2,[-21,near,10],[19,near,10]);
    edge('#656e60',1,[2,near,21],[2,near,6]);
    face('#334b50',[4,near,15],[14,near,15],[8,near,21],[4,near,21]);
    edge('#384238',1,[4,near,13],[7,near,13]);
    edge('#667667',1,[-16,near,15],[-10,near,15]);
    face('#ccb892',[-21,near,23],[9,near,23],[9,far,23],[-21,far,23]);
    face('#566e71',[9,near,23],[16,near,16],[16,far,16],[9,far,23]);
    edge('#8c9990',1,[10,-6,22],[10,5,22]);
    edge('#2d4144',1,[15,-6,17],[15,2,17]);
    face('#aea78e',[16,near,16],[22,near,14],[22,far,14],[16,far,16]);
    face('#626e65',[22,near,14],[22,near,5],[22,far,5],[22,far,14]);
    edge('#303e3b',2,[22,-5,10],[22,5,10]);
    edge('#d4c9a3',2,[22,-7,12],[22,-4,12]);
    edge('#c1bda3',2,[22,4,12],[22,7,12]);
    edge('#38443f',2,[22,near,6],[22,far,6]);
    edge('#975e48',2,[-20,near,9],[-20,near,12]);
    for(const axle of axles){
      // Extrude the tyre along the axle, on the same transverse axis as the body.
      const section=[[-2,0],[2,0],[3.5,2],[3.5,5],[2,8],[-1.5,8],[-3.5,6],[-3.5,2]];
      const rimAt=w=>section.map(([l,h])=>[axle+l,w,h]);
      const outer=rimAt(near-.6),inner=rimAt(near+3.6);
      face('#111b1e',...inner);
      for(let i=0;i<section.length;i++){
        const next=(i+1)%section.length;
        face(i>=2&&i<=4?'#384341':'#1f2a2b',outer[i],inner[i],inner[next],outer[next]);
      }
      face('#1b2628',...outer);
      const [x,y]=project([axle,near-.6,4]);
      ctx.beginPath();ctx.ellipse(x,y,1.85,2.2,.12,0,Math.PI*2);
      ctx.fillStyle='#68736d';ctx.fill();
      rect(ctx,'#899188',x-1,y-1,1,1);
    }
    for(const l of [-17,-11,-5,1]){
      edge('#797f70',1,[l,-4,25],[l,4,25]);
    }
    for(const w of [-4,4])edge('#647365',1,[-19,w,25],[4,w,25]);
    edge('#536255',1,[7,4,23],[6,4,28]);
  }else if(kind==='cabinet'){
    // Rectangular steel enclosures with common door and roof geometry.
    const front=variant==='vent'?'#4a5b54':'#4e584c';
    poly(ctx,'#1420229e',[[-16,4],[9,1],[21,7],[-12,11]]);
    poly(ctx,'#394742',[[-14,-21],[6,-25],[14,-21],[14,-1],[-13,6]]);
    poly(ctx,'#626c58',[[-14,-21],[6,-25],[14,-21],[-10,-17]]);
    poly(ctx,front,[[-12,-18],[9,-21],[9,-2],[-12,3]]);
    line(ctx,'#82907c',1,[[-11,2],[-11,-17],[8,-20]]);
    rect(ctx,'#1b2927',5,-7,2,4);
    poly(ctx,'#262e2b',[[-7,-14],[3,-16],[3,-9],[-7,-7]]);
    poly(ctx,'#b2ae8e',[[-6,-13],[2,-14],[2,-10],[-6,-9]]);
    line(ctx,'#665448',1,[[-3,-10],[0,-13]]);
    for(let i=0;i<(variant==='vent'?4:3);i++)line(ctx,'#34413b',1,[[-8,-6+i*2],[-1,-7+i*2]]);
    line(ctx,'#805842',2,[[-13,-6],[-14,1],[-10,3]]);
  }else{
    // Cable reel with wood cheeks, a dark winding and a trailing cable.
    poly(ctx,'#17262299',[[-13,4],[8,0],[17,6],[-8,9]]);
    poly(ctx,'#75674d',[[-1,-13],[7,-14],[12,-9],[12,-3],[7,2],[0,1],[-4,-5]]);
    poly(ctx,'#2b3634',[[-9,-10],[4,-13],[8,-9],[8,-3],[3,1],[-9,4],[-13,-1]]);
    for(let i=0;i<5;i++){
      const y=-10+i*2;
      line(ctx,i%2?'#4b5852':'#3b4a46',1,[[-10,y],[1,y-2],[6,y-2]]);
    }
    poly(ctx,'#8a7956',[[-15,-7],[-12,-11],[-7,-11],[-3,-7],[-3,0],[-6,4],[-11,4],[-15,0]]);
    poly(ctx,'#625a45',[[-14,-6],[-10,-9],[-6,-8],[-4,-4],[-5,1],[-9,3],[-13,1]]);
    line(ctx,'#ae9466',1,[[-15,-6],[-12,-10],[-8,-10]]);
    line(ctx,'#453f32',1,[[-12,0],[-9,2],[-6,0]]);
    rect(ctx,'#232d29',-10,-5,4,3);
    rect(ctx,'#aaa287',-10,-5,3,1);
    rect(ctx,'#b19a71',-12,-3,1,1);
    rect(ctx,'#b19a71',-6,-5,1,1);
    line(ctx,'#1a2729',2,[[1,1],[8,5],[15,3],[20,6],[17,9]]);
    rect(ctx,'#778174',16,9,3,1);
  }
  ctx.restore();
}

function drawTrailWater(ctx,t) {
  for(let i=0;i<90;i++){
    const y=(i*19+t*(14+i%4*2))%H;
    const x=creekCenter(y)+(i%11-5)*1.8;
    rect(ctx,i%3?'#63867e71':'#9eaba174',x,y,2+i%3,1);
  }
  bridgeDeck(ctx);
  for(const puddle of trailPuddles){
    const {x,y,width,height}=puddle;
    const shape=[[x-width,y],[x-width+4,y-3],[x-3,y-height+1],[x-1,y-height],[x+6,y-height],
      [x+width,y-1],[x+width-4,y],[x+width-1,y+2],[x+3,y+height],[x-5,y+height-1],[x-7,y+2],[x-width+1,y+1]];
    poly(ctx,'#252b29',shape.map(([a,b])=>[a,b+1]));
    const parking=puddle===trailPuddles[0];
    poly(ctx,parking?'#383e38':'#203438',shape);
    line(ctx,'#7682746f',1,shape.slice(0,6));
    line(ctx,'#111f23b0',1,shape.slice(7));
    const age=(t+width)%(1.7+height*.09);
    if(age<.75)waterRing(ctx,x+3,y-1,1+age*7,parking?'#e7c592':'#93adac',.52-age*.68);
    for(let i=0;i<4;i++){
      const offset=Math.round(Math.sin(t+i*2.8)*2);
      rect(ctx,parking?(i%2?'#bda378a0':'#dcc18baf'):(i%2?'#7a8d806a':'#95876778'),x-7+i*3+offset,y-3+i*2,5-i%2,1);
    }
  }
  for(const ring of trailRipples){
    const age=t-ring.time;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ring.puddle.x,ring.puddle.y,ring.puddle.width-1,ring.puddle.height,0,0,Math.PI*2);
    ctx.clip();
    waterRing(ctx,ring.x,ring.y,1+age*15,'#aabcb0',Math.max(0,1-age/.8)*.65);
    ctx.restore();
  }
}

function updateTrailPuddles(x,y,distance,t){
  while(trailRipples.length && t-trailRipples[0].time>.8)trailRipples.shift();
  const wet=trailPuddles.find(p=>Math.hypot((x-p.x)/p.width,(y-p.y)/p.height)<.92);
  trailWetDistance=wet?trailWetDistance+distance:0;
  if(wet&&distance>0&&(wet!==previousPuddle||trailWetDistance>6)){
    trailRipples.push({x,y,time:t,puddle:wet});
    trailWetDistance=0;
  }
  previousPuddle=wet;
  return wet;
}

function drawStreamMist(ctx,t){
  for(const [y,offset,phase] of [[103,-21,.2],[156,13,2.1],[207,-12,3.4],[250,20,4.8]]){
    ctx.save();
    ctx.translate(creekCenter(y)+offset+Math.round(Math.sin(t*.22+phase)*13),y+Math.sin(t*.38+phase)*1.6);
    ctx.scale(1,.28);
    glow(ctx,0,0,54,'#95b5ac24');
    ctx.restore();
  }
}

const fireflyGroves=[[-1054,146],[-828,185],[-654,245],[-222,248]];

function drawForestFireflies(ctx,t,left,right){
  for(const [x,y] of fireflyGroves){
    if(x+28<left||x-28>right)continue;
    for(let i=0;i<6;i++){
      const phase=i*2.4+x*.09;
      const light=Math.pow(Math.max(0,Math.sin(t*(1.1+i*.13)+phase)),4);
      if(light<.04)continue;
      const px=x+Math.round(Math.sin(t*.54+phase)*(8+i*3));
      const py=y+Math.round(Math.sin(t*.81+phase*2)*(4+i))-i*3;
      ctx.save();
      ctx.globalAlpha=light*.72;
      glow(ctx,px,py,4,'#b5c76170');
      rect(ctx,'#d1d988',px,py,1,1);
      ctx.restore();
    }
  }
}

function drawTrailAtmosphere(ctx,t){
  for(const bug of insects){
    const phase=t*bug.speed+bug.phase;
    const intensity=Math.max(0,Math.sin(phase*.68+bug.phase))**6;
    if(intensity<.15)continue;
    const x=bug.x+Math.sin(phase)*9,y=bug.y+Math.cos(phase*.71)*6;
    ctx.globalAlpha=intensity*.55;
    rect(ctx,'#c5d182',x,y,1,1);
    if(intensity>.76)glow(ctx,x,y,4,'#b9ca6458');
  }
  ctx.globalAlpha=1;
  const cycle=t%17.4;
  const x=west+((t*50)%(-west+40))-15;
  if(cycle>4 && cycle<10){
    const y=108+Math.sin(t*2.3)*10, wings=Math.round(Math.sin(t*32)*5);
    poly(ctx,'#101c24',[[x-10,y+wings],[x-6,y-2],[x,y+1],[x+5,y-3],[x+10,y+wings],[x+4,y],[x,y+4],[x-5,y]]);
  }
}

// The light is tied to the last movement direction. The repeatable battery
// sequence includes two contact flickers before a brief outage.
function flashlightPower(t){
  const phase=t%24;
  if(phase>=16.1&&phase<18.15)return 0;
  if((phase>=15.70&&phase<15.79)||(phase>=15.93&&phase<16.04))return .15;
  return .92+Math.sin(t*8.3)*.04;
}

function drawFlashlight(ctx,{lensX,lensY},power){
  if(!power)return;
  const [dx,dy]=player.look;
  const length=55;
  ctx.save();
  ctx.translate(lensX+.5,lensY+.5);
  ctx.rotate(Math.atan2(dy,dx));
  const light=ctx.createRadialGradient(13,0,1,13,0,length-12);
  light.addColorStop(0,'#dfd6a32b');
  light.addColorStop(.44,'#dfd6a32b');
  light.addColorStop(1,'#dfd6a300');
  ctx.globalAlpha=power;
  ctx.globalCompositeOperation='screen';
  ctx.scale(1,.47);
  poly(ctx,light,[[0,-1],[15,-13],[35,-17],[55,-12],[55,12],[35,17],[15,13],[0,1]]);
  ctx.restore();
}
