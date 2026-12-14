'use strict';

const canvas = document.querySelector('main canvas');
const view = canvas.getContext('2d', { alpha: false });
const W = 448, H = 304;
const referenceAspect = 16/9;
const viewportHeight = 176;

function cameraHeight(aspect){
  // Keep desktop framing at 16:9, reveal more at narrow ratios,
  // and pull in slightly on wide phone displays.
  return clamp(viewportHeight+(referenceAspect-aspect)*(aspect<referenceAspect?40:52),148,230);
}
const ground = document.createElement('canvas');
ground.width = W;
ground.height = H;
const scene = ground.getContext('2d');
const trees = [
  {x:74,y:171,h:92,w:48,seed:28,lean:-7},
  {x:152,y:117,h:82,w:45,seed:7,lean:5},
  {x:383,y:139,h:112,w:55,seed:51,lean:8},
  {x:51,y:264,h:124,w:68,seed:42,lean:-9},
  {x:382,y:254,h:130,w:67,seed:4,lean:2}
];
const building = [[263,106],[345,106],[357,153],[268,167],[250,143]];
const rocks = [[197,136,11],[92,216,8],[349,185,9],[311,244,12],[405,204,6],[173,252,8]];
const road = [[102,304],[145,273],[183,248],[196,218],[212,205],[260,187],[278,166],[312,161],[294,193],[265,211],[235,227],[218,259],[163,304]];
const player = {x:trailStart[0],y:trailStart[1],phase:0,moving:false,look:[.94,-.34]};
const camera = {x:0,y:0,w:W,h:H,followX:player.x,followY:player.y};
const mastBeacon = {x:330,y:27};

function stationReveal(x,y){
  // Start on the lower access road and reach full framing near the entrance.
  const progress=clamp(Math.min((x-135)/120,(284-y)/78),0,1);
  return progress*progress*(3-2*progress);
}

const keys = new Set();
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
let waypoints = [], target = null, time = 0, previous = 0;

function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function poly(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.closePath();
  g.fill();
}

function line(g, color, width, points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.stroke();
}

function rect(g,color,x,y,w,h) {
  g.fillStyle = color;
  g.fillRect(Math.round(x),Math.round(y),w,h);
}

function inside(x,y,polygon) {
  let hit = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,b]=polygon[i], [c,d]=polygon[j];
    if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) hit=!hit;
  }
  return hit;
}

function glow(g,x,y,r,inner,outer='transparent') {
  const gradient = g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,inner);
  gradient.addColorStop(1,outer);
  g.fillStyle=gradient;
  g.fillRect(x-r,y-r,r*2,r*2);
}

function paintGround() {
  const rng = random(146);
  rect(scene,'#111f22',0,0,W,H);
  glow(scene,237,147,211,'#314740');
  const moss = ['#33463b','#2a3c33','#233631','#293932'];
  // Irregular mats of moss, needles and exposed soil.
  for(let i=0;i<160;i++){
    const x=(rng()*W)|0,y=(rng()*H)|0,r=4+rng()*24;
    const outline=Array.from({length:10},(_,k)=>{
      const angle=k*Math.PI/5, reach=r*(.62+rng()*.52);
      return [Math.round(x+Math.cos(angle)*reach),Math.round(y+Math.sin(angle)*reach*.43)];
    });
    poly(scene,moss[i%4]+'95',outline);
  }
  scene.save();
  scene.lineJoin='round';
  line(scene,'#252e2a',26,trailPath.slice(-4));
  line(scene,'#3c3d34',19,trailPath.slice(-4));
  line(scene,'#47463b',8,trailPath.slice(-4));
  scene.restore();
  poly(scene,'#252c29',road.map(([x,y])=>[x-8,y+2]));
  poly(scene,'#4b4840',road);
  for(let i=0;i<12100;i++){
    const x=(rng()*W)|0,y=(rng()*H)|0;
    const onRoad=inside(x,y,road)||(x<158&&y>265&&pathDistance(x,y)<10);
    const palette=onRoad?['#93877a50','#262b2b91','#b1a37c4d','#60645650']
      :['#5a6c4c44','#0a161e77','#60735941','#8695713c'];
    const width=rng()<(onRoad?.23:.35)?2+(rng()*3|0):1;
    rect(scene,palette[rng()*4|0],x,y,width,1);
    if(onRoad&&width>2&&rng()<.33){
      rect(scene,'#262c2a9c',x,y+1,width-1,1);
      rect(scene,'#ac9a797d',x+1,y,1,1);
    }
  }
  forestFloor(scene,0,W,true);
  weatherTrack(scene,trailPath.slice(-3),10,7246);
  weatherTrack(scene,[[130,305],[173,276],[201,251],[214,222],[238,207],[269,195],[295,169]],16,9364);
  // Narrow, water-darkened tracks where the gravel widens.
  for(const sx of [-7,7]){
    const track=[[137,304],[172,281],[201,251],[214,222],[237,208],[263,196]].map(([x,y])=>[x+sx,y+sx*.55]);
    line(scene,'#151e254b',4,track);
    line(scene,'#8278624c',1,track);
  }
  // Exposed roots, damp leaf litter and clusters of small ferns.
  for(const {x,y,w,seed} of trees){
    const scatter=random(seed);
    for(let i=0;i<150;i++){
      const a=scatter()*Math.PI*2, r=scatter()*w*.67;
      rect(scene,i%5?'#4c473781':'#82704d6f',x+Math.cos(a)*r,y+Math.sin(a)*r*.46,1+(i%3),1);
    }
    for(const [dx,dy] of [[-14,4],[-9,-5],[12,5],[17,-4]]){
      line(scene,'#262825',2,[[x,y-1],[x+dx*.6,y+dy*.6],[x+dx,y+dy]]);
      line(scene,'#4e4d3c',1,[[x-2,y-2],[x+dx*.6,y+dy*.6-1]]);
    }
  }
  // Ground cast shadows and small stone clusters.
  for(const {x,y,h,w} of trees){
    poly(scene,'#07131862',[[x-9,y-3],[x+13,y-6],[x+h*.61,y+24],[x+h*.40,y+22],[x+w*.12,y+15]]);
  }
  for(const [x,y,n] of rocks)lichenStone(scene,rng,x,y,n);
  // The concrete footing sits in wet gravel. Its shadow hugs both faces.
  poly(scene,'#08151ab8',[[243,151],[347,145],[362,153],[372,158],[361,161],[271,173],[252,163]]);
  poly(scene,'#050e11de',[[245,151],[353,149],[358,155],[266,170],[247,156]]);
  for(let n=0;n<160;n++){
    const u=rng()*86,v=40+rng()*6,[x,y]=stationFront(u,v);
    rect(scene,n%4?'#415039ae':'#81755cb3',x,y,1+n%3,1);
  }
  for(const [x,y] of [[244,152],[252,158],[258,164],[269,169],[278,169],[318,163],[346,158],[358,156]]){
    bracken(scene,rng,x,y,4+Math.floor(rng()*6));
  }
  // Diffuse bars of amber from the three panes, broken by the wet grit.
  for(let pane=0;pane<3;pane++){
    const [a,b]=stationFront(50+pane*8,41);
    poly(scene,'#e2943f28',[[a,b],[a+6,b-1],[a+18,b+19],[a+10,b+21]]);
    for(let i=0;i<34;i++){
      const d=rng()*22;
      rect(scene,i%2?'#e7b26648':'#19282a7a',a+rng()*7+d*.53,b+d,1+i%3,1);
    }
  }
  for(let i=0;i<110;i++){
    const d=rng()*27;
    rect(scene,i%4?'#df9f4f50':'#ffd69190',295+(rng()-.5)*(7+d*.55)-d*.26,164+d,1+i%4,1);
  }
  const edge=scene.createRadialGradient(224,150,85,224,150,265);
  edge.addColorStop(0,'#07101600');
  edge.addColorStop(1,'#040b11ba');
  scene.fillStyle=edge;
  scene.fillRect(0,0,W,H);
}

function makeTree({x:worldX,h,w,seed,lean}) {
  const sprite=document.createElement('canvas');
  sprite.width=w+38;
  sprite.height=h+16;
  const g=sprite.getContext('2d'), x=sprite.width>>1, y=h+8, rng=random(seed);
  if(birches.has(worldX)){
    birchSprite(g,x,y,h,seed);
    return sprite;
  }
  poly(g,'#252825',[[x-5,y],[x+5,y],[x+lean+2,12],[x+lean-2,12]]);
  line(g,'#514f40',2,[[x-3,y-1],[x+lean,y-h*.74]]);
  for(let k=0;k<46;k++){
    const yy=y-1-rng()*h*.68, xx=x+lean*(y-yy)/h;
    rect(g,k%3?'#1a2421':'#746853',xx+rng()*6-4,yy,1,2+(rng()*5|0));
  }
  const palette=[
    ['#0c1b21','#11272a','#163134','#234040','#395856','#657d6a'],
    ['#0b1c20','#102824','#193830','#2b4637','#475c3f','#788252'],
    ['#091a1f','#10232a','#183038','#25434a','#39595b','#65807b']
  ][seed%3];
  const needles=random(seed*482);
  // Branches hang outward and downward. Different profiles leave gaps in the crowns.
  const count=10+seed%4;
  for(let band=count-1;band>=0;band--){
    const f=band/(count-1);
    const fork=y-h+9+f*h*(.69+(seed%6)*.014);
    const stem=x+lean*(1-f);
    for(const side of [-1,1]){
      const breadth=(w*.12+w*.43*f)*(.70+rng()*.55);
      const drop=(4+f*11)*(.65+rng()*.65);
      const depth=(4+f*9)*(.72+rng()*.53);
      const silhouette=[[stem-side*3,fork-depth*.63]];
      for(let n=1;n<7;n++){
        const t=n/6;
        const xx=stem+side*t*breadth;
        const yy=fork-depth*(1-t)+drop*t*t;
        silhouette.push([Math.round(xx),Math.round(yy-1-rng()*3)]);
      }
      for(let n=6;n>=0;n--){
        const t=n/6;
        const xx=stem+side*t*breadth;
        const yy=fork+drop*t*t+depth*(1-t);
        silhouette.push([Math.round(xx),Math.round(yy+rng()*4)]);
      }
      poly(g,palette[band%3===1?1:0],silhouette);
      g.save();
      g.beginPath();g.moveTo(...silhouette[0]);
      for(const point of silhouette.slice(1))g.lineTo(...point);
      g.closePath();g.clip();
      for(let n=0;n<Math.round(breadth*8);n++){
        const u=rng(), v=rng();
        const xx=stem+side*(u*breadth);
        const yy=fork+drop*u*u+(v-.52)*depth*2.1;
        const illumination=(1-v)*2+(side===-1?.5:0)+rng()*1.7;
        const shade=Math.min(5,Math.floor(illumination)+(seed%5===1?1:0));
        rect(g,palette[shade]+(shade>3?'82':'d9'),xx,yy,1+(rng()*4|0),1+(n%11===0));
      }
      g.restore();
      // Let the outer sprays droop beyond the main silhouette.
      for(let j=0;j<breadth*.44;j++){
        const u=.29+needles()*.73;
        const a=stem+side*u*breadth,b=fork+drop*u*u;
        const n=2+Math.floor(needles()*(2+5*f));
        for(let k=0;k<n;k++){
          const dx=side*Math.round(k*.44);
          rect(g,palette[k>n*.4?0:1],a+dx,b+k,2,1);
          if(k<3)rect(g,palette[3],a+dx+side*2,b+k-2,1,1);
        }
        if(needles()<.56)rect(g,palette[side<0?5:3],a,b-2,2,1);
      }
    }
  }
  const tip=x+lean;
  poly(g,palette[2],[[tip,y-h],[tip+4,y-h+13],[tip-5,y-h+17],[tip-2,y-h+8]]);
  rect(g,palette[4],tip-1,y-h+5,1,5);
  return sprite;
}

// The front wall and the roof share the same long axis. The other roof axis
// follows the side wall, so fixtures and seams sit flush with their surface.
const stationFront=(u,v)=>[268+u,126+Math.round(u*(-14/86))+v];

function station(g) {
  const rise = -14/86;
  const front = stationFront;
  const side = (u,v) => [247+u,113+Math.round(u*13/21)+v];
  const roof = (u,v) => [265+u-24*v,123+Math.round(u*rise-15*v)];
  const surface = (map,color,u,v,width,height) => poly(g,color,[
    map(u,v),map(u+width,v),map(u+width,v+height),map(u,v+height)
  ]);
  const edge = (map,color,u,v,u2,v2) => line(g,color,1,[map(u,v),map(u2,v2)]);

  surface(side,'#41494a',0,0,21,39);
  surface(front,'#59615c',0,0,86,39);
  surface(side,'#333e40',0,33,21,7);
  surface(front,'#363f3d',0,33,86,7);
  surface(roof,'#273239',0,0,92,1);
  surface(roof,'#445052',2,.08,88,.84);

  // Subtle patches on each face, clipped by its projection.
  const rng = random(99);
  for(let i=0;i<250;i++){
    const u=2+rng()*81,v=2+rng()*34;
    surface(front,rng()<.55?'#1e292447':'#b8b9a132',u,Math.round(v),1+(rng()*3|0),1);
  }
  // Concrete formwork seams, rust from fasteners and dark rain run-off.
  for(const [plane,width] of [[side,21],[front,86]]){
    surface(plane,'#101d2196',0,0,width,4);
    surface(plane,'#202a2d5a',0,4,width,3);
    for(let u=2;u<width-1;u+=10){
      edge(plane,'#1b2b3096',u,5,u,34);
      edge(plane,'#a8b49b55',u+1,7,u+1,33);
      for(const v of [10,23,31])surface(plane,'#2937378f',u+2,v,1,1);
    }
    for(let n=0;n<width*.68;n++){
      const u=Math.floor(rng()*width);
      surface(plane,n%3?'#131d1e40':'#543b2955',u,3,1,2+Math.floor(rng()*15));
    }
    for(let row=0;row<3;row++){
      const v=33+2*row;
      edge(plane,'#1e2b2c',0,v,width,v);
      for(let u=1+3*(row%2);u<width-4;u+=6){
        surface(plane,rng()>.5?'#69513f':'#564538',u,v,5,1);
      }
    }
    edge(plane,'#909080',0,32,width,32);
    edge(plane,'#172525',0,39,width,39);
  }
  for(let i=0;i<135;i++){
    const u=3+rng()*84,v=.08+rng()*.8;
    const [x,y]=roof(u,v);
    rect(g,rng()<.55?'#1b272b51':'#9aa69b35',x,y,1+(rng()*3|0),1);
  }
  for(const v of [.17,.42,.67,.9]){
    edge(roof,'#26343a',3,v,89,v);
    edge(roof,'#536160',3,v+.05,89,v+.05);
  }
  for(const [u,v,u2,v2] of [[0,1,92,1],[0,1,0,0],[0,0,92,0],[92,0,92,1]]){
    edge(roof,'#819088',u,v,u2,v2);
  }
  for(let u=4;u<91;u+=9){
    edge(roof,'#202f34',u,.02,u,.98);
    edge(roof,'#80928b',u+1,.02,u+1,.98);
  }
  // Coax from the feed and mast, clipped along a raised seam.
  line(g,'#0b171b',1.5,[[280,107],[288,112],[299,113],[318,110],[321,105],[321,99]]);
  for(const x of [293,302,312])rect(g,'#8b9892',x,112-(x-293)*.14,1,2);
  const eave = (u,v) => [265+u,123+Math.round(u*rise)+v];
  const sideEave = (u,v) => [241+u,108+Math.round(u*15/24)+v];
  surface(eave,'#273336',0,0,92,4);
  surface(sideEave,'#273336',0,0,24,4);
  edge(eave,'#677571',1,0,91,0);
  edge(sideEave,'#62716f',0,0,24,0);
  edge(eave,'#17262a',0,4,92,4);
  edge(sideEave,'#17262a',0,4,24,4);

  for(let u=2;u<92;u+=11){
    surface(eave,'#141e23',u,1,2,3);
    surface(eave,'#8c8268',u,1,1,2);
    surface(front,'#50392768',u-2,1,1,3+(u%5));
  }
  // Zinc rainwater pipe at the corner and the side-wall service feed.
  surface(side,'#1d2a2d',16,1,4,36);
  surface(side,'#6b7872',16,1,2,35);
  edge(side,'#a2ad96',16,1,16,36);
  for(const v of [6,19,33])surface(side,'#43372b',15,v,5,2);
  line(g,'#243134',3,[side(17,35),side(15,38),side(12,39)]);
  line(g,'#859285',1,[side(16,35),side(14,37),side(12,38)]);
  line(g,'#19282a',1.5,[side(1,30),side(1,11),side(6,11),side(6,17)]);
  surface(side,'#232e2e',2,27,4,6);
  surface(side,'#856141',2,28,3,3);
  edge(front,'#aab09b',0,4,0,31);

  // Entry, sill and steps all use the front wall angle.
  surface(front,'#263031',13,12,26,28);
  surface(front,'#7b7358',16,13,21,27);
  surface(front,'#1a2528',18,14,17,26);
  edge(front,'#3e4948',19,15,34,15);
  surface(front,'#354442',19,16,15,22);
  surface(front,'#253534',20,17,13,20);
  for(const u of [19,26,33])edge(front,'#647064',u,16,u,37);
  for(const v of [17,23,35]){
    surface(front,'#45514a',20,v,13,1);
    surface(front,'#111f22',17,v,3,2);
  }
  for(let u=21;u<33;u+=2)surface(front,'#132122',u,18,1,4);
  surface(front,'#172326',29,25,4,6);
  surface(front,'#baa16b',29,26,3,1);
  surface(front,'#9b7952',30,29,1,1);
  surface(front,'#141e21',15,11,23,2);
  edge(front,'#b09f7d',15,11,38,11);
  surface(front,'#343f3c',17,39,20,1);
  const step = (u,v) => [front(u,40)[0]+v,front(u,40)[1]+Math.round(v*.6)];
  surface(step,'#262b28',13,1,26,7);
  surface(step,'#847558',13,0,26,5);
  surface(step,'#37362e',13,3,26,1);
  for(const u of [16,22,32,36])surface(step,'#574d40',u,0,1,3);
  edge(step,'#ae9062',13,2,39,2);
  edge(step,'#978361',13,5,39,5);
  // A pale sheet of paper held to the wall by two strips of tape.
  surface(front,'#343a35',5,21,8,10);
  surface(front,'#d4c59c',5,20,7,9);
  surface(front,'#a18f65',4,20,4,2);
  surface(front,'#ab9970',9,27,4,2);
  surface(front,'#665c48',6,23,4,1);
  surface(front,'#665c48',6,25,3,1);
  surface(front,'#142124',17,6,12,4);
  edge(front,'#94a096',17,6,29,6);
  surface(front,'#685343',18,7,10,3);
  surface(front,'#f1b556',20,8,6,2);
  surface(front,'#ffebaa',21,8,4,1);

  surface(front,'#263335',48,12,27,16);
  surface(front,'#816646',50,14,23,12);
  surface(front,'#eebc6e',51,15,21,5);
  surface(front,'#af824e',51,20,21,5);
  surface(front,'#633f2c',51,18,21,1);
  surface(front,'#ffe09a',51,16,21,1);
  for(const [u,v,w] of [[51,21,2],[55,22,2],[59,24,4],[62,21,2],[68,23,2],[71,20,1]]){
    surface(front,'#4a3123ab',u,v,w,25-v);
  }
  edge(front,'#100f11',48,12,75,12);
  for(const u of [48,57,65,73])edge(front,'#34302c',u,12,u,27);
  for(const u of [57,65])surface(front,'#514d3f',u,14,2,12);
  const sill=(u,v)=>[front(u,28)[0]+v,front(u,28)[1]+Math.round(v*.6)];
  surface(sill,'#a59b7e',47,0,29,2);
  edge(sill,'#4b5149',47,2,76,2);

  // The display and the individual keys follow the same plane as the housing.
  glow(g,312,144,7,'#6faeee42');
  surface(front,'#29363e',40,20,8,12);
  edge(front,'#748491',40,31,40,20);
  edge(front,'#84959b',40,20,48,20);
  surface(front,'#78b4dd',42,22,5,2);
  for(let row=0;row<3;row++){
    for(let col=0;col<3;col++)surface(front,'#708d9c',41+col*2,26+row*2,1,1);
  }

  surface(side,'#2c393a',4,17,9,12);
  edge(side,'#7b8680',4,17,13,17);
  for(let v=19;v<28;v+=2)edge(side,'#69756e',5,v,12,v);
  surface(front,'#264044',4,13,8,4);
  surface(front,'#a4ac98',6,14,4,1);
  surface(front,'#8b775e',6,16,2,1);
  line(g,'#2a3435',2,[front(81,1),front(81,22),front(77,25),front(77,32)]);
  line(g,'#7a8378',1,[front(80,1),front(80,22),front(76,25),front(76,32)]);
  surface(front,'#697467',74,27,8,6);
  surface(front,'#aa8c50',76,28,2,2);
  for(const [u,v] of [[5,30],[43,30],[64,33],[80,12],[84,35]]){
    edge(front,'#8c9280',u,v,u+3,v);
    edge(front,'#3c4744',u+1,v+1,u+4,v+1);
  }

  // Remnants of creeper along the damp end of the facade.
  for(let j=0;j<53;j++){
    const u=69+rng()*17;
    const v=38-Math.pow(rng(),2)*(u>81?21:6);
    surface(front,['#172821','#38482c','#566139','#70683a'][j%4],u,Math.floor(v),1+j%2,1+j%3);
  }
  // A small roof vent and the dish's bolted mounting plate.
  surface(roof,'#303b40',38,.40,6,.24);
  const [ventX,ventY]=roof(41,.45);
  rect(g,'#2c383c',ventX-2,ventY-6,5,7);
  rect(g,'#798681',ventX-3,ventY-7,7,2);
  surface(roof,'#292e31',21,.32,14,.39);
  surface(roof,'#5c6b69',21,.50,11,.25);

  // Upright offset dish with a dark rolled rim and its feed below center.
  line(g,'#263236',4,[[280,110],[280,96],[276,91]]);
  line(g,'#7c8a85',1,[[279,109],[279,97],[275,92]]);
  line(g,'#566864',1,[[274,111],[279,103],[285,108]]);

  // Sample the tilted reflector on the scene's native pixel grid.
  for(let y=67;y<=100;y++){
    for(let x=258;x<=288;x++){
      const dx=x-273, dy=y-83;
      const across=(dx*.95-dy*.31)/10.5;
      const vertical=(dx*.31+dy*.95)/14;
      const radius=across*across+vertical*vertical;
      if(radius>1)continue;
      let color='#263135';
      if(radius>.80){
        if(across<-.45 || vertical<-.67)color='#536366';
      }else{
        const shade = .52-across*.23-vertical*.13-radius*.15;
        color = shade>.57?'#727f80':shade>.43?'#657274':shade>.30?'#59686c':'#4c5c61';
      }
      rect(g,color,x,y,1,1);
    }
  }
  for(let i=0;i<13;i++){
    const angle=i*2*Math.PI/13;
    rect(g,i<6?'#18282f':'#a2b3ad',273+9*Math.cos(angle)+3*Math.sin(angle),83-3*Math.cos(angle)+12*Math.sin(angle),1,1);
  }
  line(g,'#304448',1,[[265,81],[268,87],[275,93]]);
  line(g,'#243237',1,[[288,88],[288,96],[282,99],[281,108]]);
  rect(g,'#899596',272,83,1,1);
  rect(g,'#899596',275,84,1,1);
  poly(g,'#202b30',[[275,94],[278,91],[288,87],[289,89],[278,95]]);
  line(g,'#89989a',1,[[277,93],[288,88]]);
  poly(g,'#202c32',[[287,86],[289,83],[292,83],[293,85],[292,88],[288,89]]);
  rect(g,'#85979b',289,84,2,2);
  rect(g,'#4c5e65',288,86,2,1);
}

function drawMastStructure(g) {
  const tiers=[];
  for(let level=0;level<=7;level++){
    const y=40+level*9;
    const span=2+level*.88;
    tiers.push([[Math.round(329-span),y],[Math.round(330+span*.6),y+2],[Math.round(331+span),y-1]]);
  }
  // Draw each face separately so the tower reads as a lattice with depth.
  for(let i=0;i<tiers.length-1;i++){
    const [left,front,right]=tiers[i];
    const [nextLeft,nextFront,nextRight]=tiers[i+1];
    line(g,'#435a5e',1,[front,right,nextRight,nextFront,front]);
    line(g,'#51696b',1,i%2===0?[front,nextRight]:[right,nextFront]);
    line(g,'#667b7b',1,[left,front,nextFront,nextLeft,left]);
    line(g,'#657c7e',1,i%2===0?[left,nextFront]:[front,nextLeft]);
  }
  for(const [leg,color] of [[2,'#4c6364'],[0,'#899b96'],[1,'#718782']]){
    line(g,'#192a30',3,[tiers[0][leg],tiers.at(-1)[leg]]);
    line(g,color,1,[tiers[0][leg],tiers.at(-1)[leg]]);
    const [x,y]=tiers.at(-1)[leg];
    rect(g,'#34474a',x-2,y-1,5,3);
  }
  line(g,'#7d9190',1,[[330,42],[330,31]]);
  line(g,'#5f7576',1,[[321,61],[340,58]]);
  line(g,'#81918e',1,[[323,69],[338,67]]);
  rect(g,'#a1aaa1',339,57,1,2);
  rect(g,'#a1aaa1',322,68,1,2);
  // Ladder rungs and the two ceramic insulators on the cross arm.
  for(let y=44;y<98;y+=4)rect(g,'#80918a',329,y,3,1);
  for(const x of [321,339]){
    rect(g,'#2a3739',x-1,55,3,6);
    for(const y of [55,57,59])rect(g,'#bcbaa0',x-1,y,3,1);
  }
  rect(g,'#45585a',327,32,7,2);
}

function drawStationWindows(g,t,watched){
  const pulse=.5+.5*Math.sin(t*1.25+.20*Math.sin(t*.47));
  const paint=(color,left,top,right,bottom)=>poly(g,color,[
    stationFront(left,top),stationFront(right,top),
    stationFront(right,bottom),stationFront(left,bottom)
  ]);

  g.save();
  g.globalCompositeOperation='screen';
  g.globalAlpha=.19+.12*pulse;
  glow(g,329,135,20,'#e49f4777');
  glow(g,292,130,9,'#e49f4777');
  paint('#f9ba57',20,8,26,10);
  for(const [left,right] of [[51,57],[59,65],[67,72]]){
    paint('#f9ba57',left,15,right,25);
  }
  g.restore();

  // A soft, irregular darkening traverses the glass behind its mullions.
  const pass=((watched-12)%23)/1.85;
  if(watched<12||pass>=1)return;
  const center=48+27*pass;
  for(const [left,right] of [[51,57],[59,65],[67,72]]){
    for(let u=left;u<right;u++){
      const shade=Math.max(0,1-Math.abs(u-center)/4.5);
      if(shade===0)continue;
      g.globalAlpha=shade*.28;
      const top=15+Math.round(Math.abs(u-center)*.65);
      paint('#34352d',u,top,u+1,25);
    }
  }
  g.globalAlpha=1;
}

function mast(g,blink) {
  // The western end clamps onto a tree at the edge of the clearing.
  rect(g,'#1b2626',149,51,5,6);
  rect(g,'#7d8270',152,52,2,1);
  rect(g,'#7d8270',152,55,2,1);
  // The aerial hangs behind the reflector and dips under its own weight.
  for(const offset of [0,3]){
    line(g,'#101a1fd1',1,[[321,56+offset],[296,65+offset],[267,71+offset],[237,73+offset],[202,70+offset],[170,61+offset],[151,52+offset]]);
  }
  g.drawImage(mastSprite,311,30);
  rect(g,'#633a36',328,29,5,3);
  rect(g,'#9c5750',329,28,3,1);
  if(blink){
    g.save();
    g.globalCompositeOperation='screen';
    glow(g,330,29,48,'#d51d28a0');
    glow(g,330,29,25,'#ef312cbc');
    glow(g,330,29,9,'#ff6841d0');
    g.restore();
    rect(g,'#a62528',327,28,7,4);
    rect(g,'#ff5439',328,27,5,4);
    rect(g,'#ffac78',329,27,3,2);
    rect(g,'#ffe4b6',330,27,1,1);
  }
}

const puddle = [[252,205],[255,200],[265,195],[272,192],[280,192],[286,194],
  [283,197],[276,199],[269,204],[259,208],[253,208]];
const pond = [[78,189],[80,183],[87,180],[91,175],[101,173],[112,175],[121,173],
  [132,178],[136,183],[145,187],[144,194],[137,198],[126,199],[118,205],
  [105,204],[99,202],[90,202],[84,198],[79,196]];
const frogs = [[94,179],[125,194],[109,201]];
let ripples = [];
let wetDistance = 0;
let wasWet = false;

function updatePuddle(x,y,distance,t) {
  ripples = ripples.filter(ripple=>t-ripple.time<.95);
  const wet = inside(x,y,puddle);
  wetDistance = wet ? wetDistance+distance : 0;
  if(wet && ((!wasWet && distance>0)||wetDistance>=6)) {
    ripples.push({x,y,time:t});
    wetDistance=0;
  }
  wasWet=wet;
}

const rainRandom = random(731);
const rainDrops = Array.from({length:292},()=>({
  x:rainRandom()*W, y:rainRandom()*H,
  speed:62+rainRandom()*38, length:2+Math.floor(rainRandom()*4)
}));
const waterDrops = [
  [[258,204],[271,196],[277,196],[267,201]],
  [[92,188],[103,196],[106,182],[121,187],[131,190],[116,197]]
];

function drawRain(ctx,t,startX,width) {
  for(let i=0;i<rainDrops.length;i++){
    const drop=rainDrops[i];
    const advance=drop.speed*t;
    const x=Math.round(startX+(drop.x/W*width+advance*.23)%width);
    const y=Math.round((drop.y+advance)%H);
    const nearestLamp=trailLamps.find(lamp=>Math.abs(x-lamp.x)<34);
    const dx=(x-(nearestLamp?.x??298))/39,dy=(y-(nearestLamp?.y??160))/61;
    const lit=1/(1+dx*dx+dy*dy);
    const downpour=1-clamp((x-trailStart[0])/(260-trailStart[0]),0,1);
    const visibility=i<88?1:clamp((88+204*downpour-i)/16,0,1);
    if(visibility===0)continue;
    ctx.globalAlpha=(.055+.20*lit)*(.75+.86*downpour)*visibility;
    const length=Math.round(drop.length*(.70+1.05*downpour));
    line(ctx,lit>.48?'#ebd1a6':'#a4b9c8',1,[[x,y],[x+1,y+length]]);
  }
  ctx.globalAlpha=1;
}

function waterRing(ctx,x,y,radius,color,opacity) {
  // A fading ripple must never dim the next puddle or the scenery.
  ctx.save();
  ctx.globalAlpha=opacity;
  const ring=Array.from({length:13},(_,i)=>{
    const angle=i*Math.PI/6;
    return [Math.round(x+radius*Math.cos(angle)),Math.round(y+radius*.42*Math.sin(angle))];
  });
  line(ctx,color,1,ring);
  ctx.restore();
}

function drawWater(ctx,shape,t,isPuddle) {
  const x=isPuddle?269:111, y=isPuddle?200:189;
  const extent=isPuddle?20:37;
  const highlight=isPuddle?'#c6a16b':'#799c9e';
  poly(ctx,isPuddle?'#262c29':'#303f34',shape.map(([a,b])=>[x+(a-x)*1.10,y+(b-y)*1.16]));
  poly(ctx,isPuddle?'#202d30':'#162e31',shape);
  line(ctx,isPuddle?'#74726072':'#66816a91',1,shape.slice(0,9));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...shape[0]);
  for(const point of shape.slice(1))ctx.lineTo(...point);
  ctx.closePath();
  ctx.clip();
  const rng = random(isPuddle?152:828);
  for(let i=0;i<(isPuddle?22:46);i++) {
    const px=x+(rng()*2-1)*extent,py=y+(rng()-.5)*(isPuddle?20:33);
    const phase=rng()*Math.PI*2;
    const flow=Math.sin(t*.9+phase+py*.19);
    const shimmer=.24+.16*flow;
    ctx.globalAlpha=shimmer;
    rect(ctx,i%4===0?'#0c151b':highlight,px+Math.round(flow*2),py,2+(rng()*9|0),1);
  }
  ctx.globalAlpha=1;
  if(isPuddle) {
    for(const [offset,length] of [[-5,8],[-3,12],[-1,8],[1,5],[3,4]]) {
      const drift=wind(x,y,t)*2;
      ctx.globalAlpha=.50-Math.abs(offset)*.047;
      rect(ctx,'#f0bd77',274+Math.round(drift)-length/2,y+offset,length,1);
    }
    for(const {x:rx,y:ry,time:born} of ripples) {
      const age=t-born;
      const radius=1+age*17;
      waterRing(ctx,rx,ry,radius,'#d3c8a0',(1-age/.95)*.77);
    }
  }
  for(const [i,[rx,ry]] of waterDrops[isPuddle?0:1].entries()){
    const age=(t+i*.37)%(1.7+i*.13);
    if(age<.56)waterRing(ctx,rx,ry,1+age*9,highlight,.34*(1-age/.56));
  }
  ctx.restore();
}

function drawPondLife(ctx,t) {
  const reeds = [[83,183],[143,192],[133,179],[98,204],[114,176],[137,199]];
  for(const [x,y] of reeds) {
    const bend=Math.round(wind(x,y,t)*3);
    for(const [offset,h] of [[-4,6],[0,11],[3,8]]) {
      line(ctx,'#5a6d55',1,[[x+offset,y],[x+offset+bend*.35,y-h*.55],[x+offset+bend,y-h]]);
      if(offset===0)rect(ctx,'#78674e',x+bend,y-h-2,2,3);
    }
  }
  frogs.forEach(([x,y],i)=>{
    const blink=(t+1.9*i)%(5.3+i*.8)<.23;
    const breath=Math.sin(t*1.5+i*2)>.42?1:0;
    poly(ctx,'#192526',[[x-7,y],[x-4,y-3],[x+4,y-3],[x+7,y],[x+5,y+2],[x-6,y+2]]);
    rect(ctx,'#52664c',x-5,y-4-breath,11,4+breath);
    rect(ctx,'#788568',x-3,y-3,7,2);
    rect(ctx,'#344b40',x-6,y-1,3,2);
    rect(ctx,'#344b40',x+4,y-1,3,2);
    for(const ex of [x-4,x+3]) {
      rect(ctx,'#6e8060',ex-1,y-6,4,3);
      rect(ctx,blink?'#4c6149':'#c2b577',ex,y-5,2,blink?1:2);
      if(!blink)rect(ctx,'#252b26',ex+1,y-5,1,1);
    }
  });
}

const trailGround=document.createElement('canvas');
const terrainOverlap=68;
trailGround.width=-sceneryWest+terrainOverlap;
trailGround.height=H;
const trailContext=trailGround.getContext('2d');
trailContext.translate(-sceneryWest,0);
paintTrail(trailContext,terrainOverlap);
const joint=trailContext.createLinearGradient(0,0,terrainOverlap,0);
joint.addColorStop(0,'#fff');
joint.addColorStop(1,'#fff0');
trailContext.globalCompositeOperation='destination-in';
trailContext.fillStyle=joint;
trailContext.fillRect(sceneryWest,0,terrainOverlap-sceneryWest,H);
trailContext.globalCompositeOperation='source-over';

function isWalkable(x,y) {
  if(x<west+12||x>W-27||y<65||y>H-18) return false;
  if(x<16&&!trailWalkable(x,y)) return false;
  if(building.some(([a,b])=>Math.hypot(a-x,b-y)<5) || inside(x,y,building)) return false;
  if(inside(x-4,y,building)||inside(x+4,y,building)||inside(x,y-4,building)||inside(x,y+4,building)) return false;
  if(inside(x,y,pond)) return false;
  if(trees.some(t=>Math.hypot(t.x-x,(t.y-y)*1.25)<10)) return false;
  return !rocks.some(([a,b,n])=>Math.hypot(a-x,(b-y)*1.5)<n*.80+4);
}

const cell=5,cols=Math.ceil((W-west)/cell),rows=Math.ceil(H/cell);
const grid=Array.from({length:cols*rows},(_,i)=>isWalkable(west+i%cols*cell,Math.floor(i/cols)*cell));
const neighbors=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function nearest(x,y) {
  let best=-1,distance=Infinity;
  grid.forEach((ok,i)=>{
    if(!ok)return;
    const d=(west+i%cols*cell-x)**2+(Math.floor(i/cols)*cell-y)**2;
    if(d<distance){distance=d;best=i;}
  });
  return best;
}
function canCross(x,y,a,b) {
  const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/2));
  for(let i=1;i<=n;i++){
    const t=i/n;
    if(!isWalkable(x+(a-x)*t,y+(b-y)*t))return false;
  }
  return true;
}
function findRoute(x,y) {
  if(canCross(player.x,player.y,x,y))return [[x,y]];
  const start=nearest(player.x,player.y), end=nearest(x,y);
  const cost=new Float32Array(grid.length).fill(Infinity);
  const parent=new Int32Array(grid.length).fill(-1);
  const open=new Set([start]);cost[start]=0;
  const estimate=new Float32Array(grid.length);
  const endX=end%cols,endY=Math.floor(end/cols);
  for(let i=0;i<estimate.length;i++){
    const dx=Math.abs(i%cols-endX),dy=Math.abs(Math.floor(i/cols)-endY);
    estimate[i]=Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy);
  }
  while(open.size) {
    let current=-1,best=Infinity;
    for(const i of open){
      const score=cost[i]+estimate[i];
      if(score<best){best=score;current=i;}
    }
    if(current===end)break;
    open.delete(current);
    const cx=current%cols,cy=Math.floor(current/cols);
    for(const [dx,dy] of neighbors){
      const nx=cx+dx,ny=cy+dy,id=ny*cols+nx;
      if(nx<0||nx>=cols||ny<0||ny>=rows||!grid[id])continue;
      if(!canCross(west+cx*cell,cy*cell,west+nx*cell,ny*cell))continue;
      const next=cost[current]+Math.hypot(dx,dy);
      if(next+0.0001>=cost[id])continue;
      cost[id]=next;parent[id]=current;open.add(id);
    }
  }
  if(!Number.isFinite(cost[end]))return [];
  const route=[];
  for(let i=end;i!==start;i=parent[i])route.push([west+i%cols*cell,Math.floor(i/cols)*cell]);
  route.reverse();
  const [lastX,lastY]=route.at(-1)??[player.x,player.y];
  if(canCross(lastX,lastY,x,y))route.push([x,y]);
  const smooth=[];
  let a=player.x,b=player.y;
  while(route.length){
    let index=route.length-1;
    while(index>0&&!canCross(a,b,...route[index]))index--;
    [a,b]=route[index];smooth.push([a,b]);route.splice(0,index+1);
  }
  return smooth;
}

const reading = document.querySelector('#reading');
const notebookDialog=document.querySelector('#notebook');
const notebookSubtitle=notebookDialog.querySelector('p');
const notebookCloseButton=notebookDialog.querySelector('button');
const notebookToggle=document.querySelector('#notebook-toggle');
const gameTools=document.querySelector('#game-tools');
let notebookReactionTimer,notebookVoice,collectingNotebook=false;
const notebookSubtitleCues=[
  [0,'Wait… did Ralph write this?'],
  [2820,'R. H. Those are his initials.'],
  [5720,'Looks like some kind of, experimental audio device.']
];
const notebookSubtitleTimers=[];

const signTitle=document.querySelector('#sign-title');
const signText=document.querySelector('#sign-text');
const signWood=reading.querySelector('#sign-wood');
const signHeading=reading.querySelector('.sign-heading');
const signLayout=new ResizeObserver(()=>{
  if(!reading.open||reading.dataset.tone==='paper')return;
  const scale=Math.max(1.6,signWood.clientWidth/306);
  signWood.width=Math.round(signWood.clientWidth/scale);
  signWood.height=Math.round(signWood.clientHeight/scale);
  paintTimberSign(signWood,trailSigns.indexOf(lastReadSign),reading.dataset.tone,
    Math.round(signHeading.offsetHeight/scale));
});
signLayout.observe(signHeading);
signLayout.observe(signWood);
const keypad=document.querySelector('#keypad');
const hatchConfirm=document.querySelector('#hatch-confirm');
const tunnelExit=document.querySelector('#tunnel-exit');
const stationPanel=document.querySelector('#station-panel');
const hatchBlackout=document.querySelector('#hatch-blackout');
const hatchFade=3000;
hatchBlackout.style.setProperty('--hatch-fade',`${hatchFade}ms`);
const keypadDisplay=keypad.querySelector('output');
const doorNote={x:277,y:174,mount:stationFront(8,24),tone:'paper',
  title:'Note by the door',text:'Code lock broken. Sorry. Use the alternative entrance.'};
const doorKeypad={x:313,y:171,mount:stationFront(44,25)};
let code='',doorNoteRead=false,enteredHatch=false;
let tunnelScene,stationRoom,basementScene,workshopScene,machineScene,tunnelRevealing=false,tunnelEnding=false;
let previousDialogDirection=0,previousCancel=false;
const signColors={
  guide:['#30554a','#e1dfbd'],heritage:['#3c5762','#e1dfbd'],
  warning:['#d4a557','#392f1c'],danger:['#984534','#eee0bb']
};
const readables=[...trailSigns,forestHatch,doorNote,doorKeypad];
let lastReadSign=null;
let previousConfirm = false;

function drawTrailSign(g,sign){
  const {x,y,tone}=sign;
  const [plate,ink]=signColors[tone];
  // One world pixel per stroke, with the same symbols as the close-ups.
  const glyph={
    owl:['#     #','#######','# # # #',' #####','  ###'],
    drop:['   #','  ###',' #####',' # ###','  ###'],
    guide:['    #','     #','#######','     #','    #'],
    warning:['   #','  ###',' ## ##','#######','### ###'],
    danger:[' #####','#######','#     #','#######',' #####'],
    heritage:['#  #  #','#  #  #','  # #','  ###',' #   #']
  }[sign.icon||tone];
  rect(g,'#0b1718a6',x-3,y,9,2);
  rect(g,'#242a24',x-1,y-11,3,12);
  rect(g,'#786b50',x-1,y-10,1,10);
  rect(g,'#141e1c',x-7,y-17,15,11);
  rect(g,'#8e734e',x-7,y-17,14,9);
  rect(g,plate,x-6,y-16,13,8);
  for(const [row,pixels] of glyph.entries()){
    for(let i=0;i<pixels.length;i++)if(pixels[i]==='#')rect(g,ink,x+i-3,y+row-15,1,1);
  }
  rect(g,'#5d482e',x-7,y-8,14,1);
  rect(g,'#616d39',x-7,y-17,4,2);
  rect(g,'#404a28',x+2,y-8,4,1);
}

function activeDialog(){
  return [reading,notebookDialog,keypad,hatchConfirm,tunnelExit,stationPanel,clarenceCallDialog,signalLocatorDialog,basementPosterDialog,acidPanel,workshopReading,modularDialog].find(dialog=>dialog.open);
}

function interactionsPaused(){
  return introActive()||(enteredHatch&&!tunnelScene&&!stationRoom&&!basementScene&&!workshopScene&&!machineScene)||tunnelRevealing||tunnelEnding||Boolean(activeDialog());
}

function openReadable(sign){
  lastReadSign=sign;
  if(sign===forestHatch&&!doorNoteRead){
    // A passing observation. Preserve held keys and a click-to-walk destination.
    if(!lockedHatchThought.played){
      lockedHatchThought.played=true;
      thoughtQueue.push(lockedHatchThought);
    }
    return;
  }
  keys.clear();
  waypoints=[];
  target=null;
  player.moving=false;
  if(sign===doorKeypad){
    setCode('');
    keypad.showModal();
    return;
  }
  if(sign===forestHatch&&doorNoteRead){
    hatchConfirm.returnValue='no';
    hatchConfirm.showModal();
    return;
  }
  reading.dataset.tone=sign.tone;
  reading.dataset.icon=sign.icon||sign.tone;
  signTitle.classList.toggle('sr-only',sign===doorNote);
  signTitle.textContent=sign.title;
  signText.textContent=sign.text;
  reading.showModal();
}

function openNotebook(collect=false){
  collectingNotebook=collect;
  keys.clear();
  stopJohn();
  showThought('');
  notebookSubtitle.textContent='';
  notebookDialog.showModal();
  notebookCloseButton.focus({preventScroll:true});
  playInteractionSound('notebookPage',.22);
  if(!collect)return;
  const isReading=()=>notebookDialog.open&&collectingNotebook;
  notebookReactionTimer=window.setTimeout(()=>{
    if(!isReading())return;
    for(const [delay,line] of notebookSubtitleCues){
      const show=()=>{notebookSubtitle.textContent=`John: ${line}`;};
      if(delay)notebookSubtitleTimers.push(window.setTimeout(show,delay));
      else show();
    }
    playInteractionSound('tunnelNotebookJohn',.8,isReading).then(voice=>{
      if(isReading())notebookVoice=voice;
      else voice?.stop();
    });
  },3000);
}

notebookToggle.addEventListener('click',()=>{
  if(!interactionsPaused()&&(tunnelScene?.canReadNotebook()??true))openNotebook();
});

notebookDialog.addEventListener('click',()=>notebookDialog.close());
notebookDialog.addEventListener('close',()=>{
  window.clearTimeout(notebookReactionTimer);
  for(const timer of notebookSubtitleTimers)window.clearTimeout(timer);
  notebookSubtitleTimers.length=0;
  if(collectingNotebook){
    tunnelScene?.closeNotebook();
    notebookToggle.hidden=false;
    collectingNotebook=false;
  }
  notebookVoice?.stop();
  notebookVoice=null;
  playInteractionSound('notebookPage',.22);
});

function checkReadables(){
  if(lastReadSign&&Math.hypot(player.x-lastReadSign.x,player.y-lastReadSign.y)<25)return;
  lastReadSign=null;
  const sign=readables.find(s=>Math.hypot(player.x-s.x,player.y-s.y)<(s===forestHatch?17:12));
  if(sign)openReadable(sign);
}

function setCode(value){
  code=value.slice(0,4);
  keypadDisplay.textContent=code.padEnd(4,'·');
}

function rejectCode(){
  playInteractionSound('keypadDenied',.22);
  if(code.length===4)setCode('');
}

keypad.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.type==='submit')return;
  playInteractionSound('keypadBeep',.19);
  const digit=button.dataset.digit;
  if(digit!==undefined)setCode(code+digit);
});
keypad.querySelector('[data-clear]').addEventListener('click',()=>setCode(''));
keypad.querySelector('.keypad-back').addEventListener('click',()=>keypad.close());
keypad.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  rejectCode();
});
keypad.addEventListener('keydown',event=>{
  if(/^\d$/.test(event.key)){
    setCode(code+event.key);
    playInteractionSound('keypadBeep',.19);
  }else if(event.key==='Backspace'){
    setCode(code.slice(0,-1));
    playInteractionSound('keypadBeep',.19);
  }else if(event.key==='Enter'&&code.length&&event.target.matches('[data-digit]')){
    rejectCode();
  }else return;
  event.preventDefault();
});

reading.addEventListener('close',()=>{
  if(reading.dataset.tone!=='paper'||doorNoteRead)return;
  doorNoteRead=true;
  thoughtQueue.unshift(hatchThought);
});

hatchConfirm.addEventListener('close',async()=>{
  if(hatchConfirm.returnValue!=='yes')return;
  enteredHatch=true;
  activeThought=null;
  showThought('');
  const fadeMs=reducedIntroMotion?0:hatchFade;
  endForestSound(fadeMs/1000);
  document.querySelector('main').inert=true;
  hatchBlackout.hidden=false;
  hatchBlackout.focus({preventScroll:true});
  window.setTimeout(()=>playInteractionSound('hatchOpen',.50),1000);
  await waitIntro(hatchFade);
  await playLadderClimb();
  enterTunnel();
  hatchBlackout.classList.add('revealing');
  if(!reducedIntroMotion)await waitIntro(sceneFade);
  hatchBlackout.hidden=true;
  tunnelRevealing=false;
  document.querySelector('main').inert=false;
  canvas.focus({preventScroll:true});
});

hatchConfirm.querySelector('button[value=yes]').addEventListener('click',()=>{
  startSoundscape();
  prepareSceneVoice();
});

async function playLadderClimb(){
  const descent=await playInteractionSound('hatchDescent',.60);
  if(descent){
    const finished=new Promise(resolve=>descent.addEventListener('ended',()=>resolve(true),{once:true}));
    const playedThrough=await Promise.race([finished,waitIntro(5200).then(()=>false)]);
    if(!playedThrough)descent.stop();
  }else{
    await waitIntro(5000);
  }
}

function openTunnelExit(){
  keys.clear();
  tunnelExit.returnValue='no';
  tunnelExit.showModal();
}

tunnelExit.querySelector('button[value=yes]').addEventListener('click',prepareSceneVoice);

tunnelExit.addEventListener('close',async()=>{
  if(tunnelExit.returnValue!=='yes')return;
  tunnelEnding=true;
  keys.clear();
  showThought('');
  document.querySelector('main').inert=true;
  hatchBlackout.classList.remove('revealing');
  hatchBlackout.setAttribute('aria-label','Climbing out of the tunnel');
  hatchBlackout.hidden=false;
  hatchBlackout.focus({preventScroll:true});
  const fadeMs=reducedIntroMotion?0:hatchFade;
  tunnelScene.fadeOut(fadeMs/1000);
  await waitIntro(fadeMs);
  await playLadderClimb();
  enterStationRoom();
  hatchBlackout.setAttribute('aria-label','Entering the radio station');
  hatchBlackout.classList.add('revealing');
  if(!reducedIntroMotion)await waitIntro(sceneFade);
  hatchBlackout.hidden=true;
  tunnelEnding=false;
  document.querySelector('main').inert=false;
  canvas.focus({preventScroll:true});
});

let courtyardRalph=null;
function returnToStation(){
  fadeBetweenRooms('Climbing the stairs','Radio station',()=>{
    basementScene=null;
    enterStationRoom(true);
  });
}

function enterCourtyard(){
  stationRoom=null;enteredHatch=false;keys.clear();
  stopJohn();showThought('');
  gameTools.hidden=true;
  jumpToStation();
  player.y=camera.followY=185;
  player.look=[0,1];player.moving=false;
  courtyardRalph=Object.assign(companionAt(player),{x:292,y:171,look:[0,1]});
  waypoints=[];target=null;
  canvas.dataset.scene='courtyard';
  canvas.setAttribute('aria-label','Outside the radio station with Ralph.');
  document.querySelector('header p').textContent='Station courtyard';
  resumeCourtyardSound();
}

function enterStationRoom(returning=false){
  keys.clear();
  stationRoom=createStationRoom(returning);
  // The chapter shortcut gives John the clue collected on the full route.
  gameTools.hidden=false;
  notebookToggle.hidden=returning;
  if(returning){
    canvas.dataset.scene='station';
    for(const id of ['locator-use','basement-door-use','basement-poster-use'])document.getElementById(id).hidden=true;
  }
  tunnelScene=null;
  canvas.setAttribute('aria-label',returning?'Radio station. The door to the courtyard is open on the upper right.':'Inside the radio station. Use E near equipment or tap an object to inspect it.');
  document.querySelector('header p').textContent='Radio station';
}

function enterBasement(exitAudio,companion=false){
  keys.clear();
  stopJohn();
  showThought('');
  if(companion){
    workshopScene.dispose();workshopScene=null;
    basementInventory.rhythmPoster??=basementRhythmPoster;
    canvas.dataset.scene='basement';
  }
  basementScene=createBasement(exitAudio,fadeOutBasement,companion);
  stationRoom=null;
  gameTools.hidden=false;
  gameTools.querySelector('[data-station-use]').hidden=true;
  notebookToggle.hidden=true;
  canvas.setAttribute('aria-label',companion?'Basement. Walk left with Ralph to the signal locator.':'A concrete stairway leading to the basement');
  document.querySelector('header p').textContent='Basement';
  if(!introActive())canvas.focus({preventScroll:true});
}

function enterWorkshop(){
  keys.clear();
  stopJohn();
  showThought('');
  basementScene=null;
  workshopScene=createWorkshop(()=>fadeBetweenRooms('Leaving the experiment workshop','Entering Ralph’s Machine Room',enterMachineRoom));
  gameTools.hidden=false;
  for(const id of ['locator-use','basement-door-use','basement-poster-use','notebook-toggle']){
    document.getElementById(id).hidden=true;
  }
  canvas.dataset.scene='workshop';
  canvas.setAttribute('aria-label','Experiment workshop. Use E near fixtures or tap them to interact.');
  document.querySelector('header p').textContent='Experiment workshop';
}

function enterMachineRoom(){
  keys.clear();
  stopJohn();
  showThought('');
  workshopScene?.dispose();
  workshopScene=null;
  gameTools.hidden=true;
  machineScene=createMachineRoom(()=>{
    fadeBetweenRooms('Leaving Ralph’s Machine Room','Returning to the experiment workshop',()=>{
      machineScene.dispose();machineScene=null;
      workshopScene=createWorkshop(()=>fadeBetweenRooms('Leaving the workshop','Returning to the signal locator',()=>enterBasement(null,true)),true);
      canvas.dataset.scene='workshop';
      canvas.setAttribute('aria-label','Experiment workshop. Walk left with Ralph to the basement.');
      document.querySelector('header p').textContent='Experiment workshop';
    });
  });
  canvas.dataset.scene='machine-room';
  canvas.setAttribute('aria-label','Ralph’s Machine Room. Walk along a wall of modular synthesizers and power equipment.');
  document.querySelector('header p').textContent='Ralph’s Machine Room';
}

function fadeOutBasement(){
  return fadeBetweenRooms('Leaving the basement','Entering the experiment workshop',enterWorkshop);
}

async function fadeBetweenRooms(outgoing,incoming,enter){
  tunnelEnding=true;
  hatchBlackout.setAttribute('aria-label',outgoing);
  hatchBlackout.classList.remove('revealing');
  hatchBlackout.hidden=false;
  document.querySelector('main').inert=true;
  hatchBlackout.focus({preventScroll:true});
  if(!reducedIntroMotion)await waitIntro(hatchFade);
  enter();
  hatchBlackout.setAttribute('aria-label',incoming);
  hatchBlackout.classList.add('revealing');
  if(!reducedIntroMotion)await waitIntro(sceneFade);
  hatchBlackout.hidden=true;
  tunnelEnding=false;
  document.querySelector('main').inert=false;
  canvas.focus({preventScroll:true});
}

function enterTunnel(){
  enableJohnVoice(true);
  enteredHatch=true;
  tunnelRevealing=true;
  keys.clear();
  const distance=(1-stationRouteProgress(forestHatch.x,forestHatch.y))*stationRouteLength;
  tunnelScene=createTunnel(distance);
  gameTools.hidden=false;
  notebookToggle.hidden=true;
  canvas.setAttribute('aria-label','A narrow earthen tunnel beneath the relay station');
  document.querySelector('header p').textContent='Underground';
}

for(const dialog of [reading,notebookDialog,keypad,hatchConfirm,tunnelExit,stationPanel,clarenceCallDialog,signalLocatorDialog,basementPosterDialog,acidPanel,workshopReading,modularDialog]){
  dialog.addEventListener('close',()=>{
    if(!tunnelEnding&&!activeDialog()&&(!enteredHatch||tunnelScene||stationRoom||basementScene||workshopScene||machineScene))canvas.focus({preventScroll:true});
  });
}

canvas.addEventListener('pointerdown',event=>{
  if(interactionsPaused()||!event.isPrimary||event.button!==0)return;
  const box=canvas.getBoundingClientRect();
  if(machineScene||workshopScene){
    (machineScene??workshopScene).pointAt((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
    return;
  }
  if(basementScene){
    basementScene.pointAt((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
    return;
  }
  if(stationRoom){
    stationRoom.pointAt((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
    return;
  }
  if(tunnelScene){
    tunnelScene.pointAt((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
    return;
  }
  const x=camera.x+(event.clientX-box.left)*camera.w/box.width;
  const y=camera.y+(event.clientY-box.top)*camera.h/box.height;
  // Tapping the face of a sign should lead to its base even when its
  // top edge is outside the normal proximity radius.
  const fixture=!courtyardRalph&&(
    [doorNote,doorKeypad].find(({mount})=>Math.hypot(x-mount[0],y-mount[1])<7)||
    trailSigns.find(sign=>Math.abs(x-sign.x)<=8&&y>=sign.y-18&&y<=sign.y-6)
  );
  if(fixture&&Math.hypot(player.x-fixture.x,player.y-fixture.y)<16){
    openReadable(fixture);
    return;
  }
  waypoints=fixture?findRoute(fixture.x,fixture.y):findRoute(x,y);
  target=waypoints.at(-1)??null;
  if(target)target={x:target[0],y:target[1],until:time+1};
});
window.addEventListener('keydown',event=>{
  if((stationRoom||basementScene||workshopScene)&&!event.repeat&&!interactionsPaused()&&['KeyE','Enter'].includes(event.code)){
    if(event.target instanceof HTMLButtonElement)return;
    event.preventDefault();
    (stationRoom??basementScene??workshopScene).interact();
  }
});

const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',event=>{
  if(interactionsPaused()||!movementKeys.has(event.code)||event.altKey||event.ctrlKey||event.metaKey)return;
  keys.add(event.code);event.preventDefault();
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>keys.clear());
const pressed=(...codes)=>Number(codes.some(code=>keys.has(code)));
function controls(){
  const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
  const axis=i=>{
    const n=pad?.axes[i]??0;
    return Math.sign(n)*Math.max(0,(Math.abs(n)-.22)/.78);
  };
  const button=i=>Number(pad?.buttons[i]?.pressed??false);
  return [pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+axis(0)+button(15)-button(14),
    pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+axis(1)+button(13)-button(12)];
}

const baseWalkSpeed=47*.8*.9;
const forestWalkSpeed=baseWalkSpeed*1.25;

function advanceGait(actor,distance,stepLength){
  const stride=actor.phase/Math.PI+.5;
  const next=stride+distance/stepLength;
  actor.phase=(next-.5)*Math.PI;
  return Math.floor(next)!==Math.floor(stride);
}

function update(dt){
  const x0=player.x,y0=player.y;
  let [dx,dy]=controls();
  const pace=forestWalkSpeed*dt;
  if(dx||dy){waypoints=[];target=null;}
  else if(waypoints.length){
    const [x,y]=waypoints[0];
    const distance=Math.hypot(x-player.x,y-player.y);
    if(distance<=pace){
      if(canCross(player.x,player.y,x,y)){player.x=x;player.y=y;}
      waypoints.shift();
    }else{dx=(x-player.x)/distance;dy=(y-player.y)/distance;}
  }
  const scale=pace/Math.max(1,Math.hypot(dx,dy));
  const nx=player.x+dx*scale,ny=player.y+dy*scale;
  if(canCross(player.x,player.y,nx,ny)){
    player.x=nx;player.y=ny;
  }else{
    if(canCross(player.x,player.y,nx,player.y))player.x=nx;
    if(canCross(player.x,player.y,player.x,ny))player.y=ny;
  }
  const distance=Math.hypot(player.x-x0,player.y-y0);
  if(waypoints.length&&(dx||dy)&&distance<.00001){waypoints=[];target=null;}
  player.moving=distance>.01;
  if(player.moving)player.look=[(player.x-x0)/distance,(player.y-y0)/distance];
  const {x,y}=player;
  const step=advanceGait(player,distance,16);
  updatePuddle(x,y,distance,time);
  const trailWet=updateTrailPuddles(x,y,distance,time);
  if(step){
    const wet=wasWet||trailWet;
    const gravel=inside(x,y,road)||onParkingGravel(x,y)||pathDistance(x,y)<10;
    playFootstep(wet?'mud':gravel?'gravel':'leaves',forestBus);
  }
  updateTrailSound(player.x,player.y,trailCabinets,owlTrees);
  const stationDistance=Math.hypot(player.x-stationEntrance[0],player.y-stationEntrance[1]);
  if(courtyardRalph){followPath(courtyardRalph,player,dt);return;}
  updateStationSound(stationRouteProgress(player.x,player.y),radioStartProgress,stationDistance);
  checkReadables();

}

// Slow gusts travel through the clearing. Stems and trunks stay rooted.
function wind(x,y,t) {
  return .65*Math.sin(t*1.12-x*.023-y*.012)
    + .25*Math.sin(t*1.93-x*.042+y*.017)
    + .10*Math.sin(t*3.23+x*.028);
}

function crownOffset(tree,height,t) {
  const bend = Math.max(0,height/tree.h);
  return Math.round(wind(tree.x,tree.y,t)*3.1*bend*bend);
}

function drawTree(ctx,tree,t) {
  const {sprite,x,y,h} = tree;
  const left = Math.round(x-sprite.width/2);
  const top = y-h-8;
  const sliceHeight = 4;
  for(let row=0;row<sprite.height;row+=sliceHeight) {
    const height = Math.min(sliceHeight,sprite.height-row);
    const offset = crownOffset(tree,h+8-row-height/2,t);
    ctx.drawImage(sprite,0,row,sprite.width,height,left+offset,top+row,sprite.width,height);
  }
}

const plants = [];
for(const [x,y] of [[121,238],[177,191],[231,265],[371,183],[102,141],
  [327,212],[407,272],[173,118],[65,208]]) {
  plants.push({x,y,fern:true,stems:[[-9,-5],[-7,-9],[-2,-11],[4,-9],[8,-6]]});
}
const grassRandom = random(1731);
for(const [x,y] of [[105,266],[119,258],[204,286],[161,253],[180,228],[234,248],
  [210,199],[262,224],[270,177],[316,200],[344,159],[371,211],[82,244],[359,235]]) {
  const stems = Array.from({length:8},(_,i)=>[(i-4)*1.4+grassRandom()*3,-(5+grassRandom()*9)]);
  plants.push({x,y,fern:false,stems});
}

function drawPlant(ctx,{x,y,fern,stems},t) {
  const gust = wind(x,y,t);
  for(const [dx,dy] of stems) {
    const bend = dy*-.36*gust;
    const base = x+(fern?0:dx*.26);
    const knee = Math.round(x+dx*.62+bend*.31);
    const tip = Math.round(x+dx+bend);
    const midY = Math.round(y+dy*.58);
    line(ctx,fern?'#6d8066a3':'#4f6552b0',1,[[Math.round(base),y],[knee,midY],[tip,Math.round(y+dy)]]);
    if(fern) {
      rect(ctx,'#51654b',knee-2,midY,4,1);
      rect(ctx,'#637654',Math.round((knee+tip)*.5)-2,Math.round(y+dy*.80),4,1);
    }
  }
}

const owl = {tree:trees[1],perchHeight:26,scale:.68,tucked:true};
const trailOwls=[[-1233,165],[-233,156]].map(([x,y])=>({
  tree:westTrees.reduce((nearest,tree)=>Math.hypot(tree.x-x,tree.y-y)<Math.hypot(nearest.x-x,nearest.y-y)?tree:nearest),
  perchHeight:24,scale:.62
}));
const trailCabinets=trailObjects.filter(object=>object.kind==='cabinet');
const owlTrees=[owl,...trailOwls].map(perch=>perch.tree);

function drawOwl(ctx,t,observer,perch=owl) {
  const x = perch.tree.x+(perch.tucked?6:10)+crownOffset(perch.tree,perch.perchHeight,t);
  const y = perch.tree.y-perch.perchHeight;
  const angle = Math.atan2(observer.y-y,observer.x-x);
  const turn = Math.round(Math.cos(angle)*1.5);
  const pupilY = Math.round(Math.sin(angle)*.8);
  const blink = (t+1.7)%7.9 < .15;
  const scale=perch.scale??1;
  ctx.save();
  ctx.translate(x*(1-scale),y*(1-scale));
  ctx.scale(scale,scale);
  line(ctx,'#282e29',3,[[x-15,y+12],[x-6,y+10],[x+10,y+8]]);
  line(ctx,'#555442',1,[[x-13,y+11],[x-6,y+9],[x+9,y+7]]);
  poly(ctx,'#262a25',[[x-6,y-3],[x-7,y+4],[x-3,y+9],[x+4,y+9],[x+7,y+3],[x+5,y-4]]);
  rect(ctx,'#504b3e',x-3,y,6,7);
  rect(ctx,'#65594a',x-2,y+2,4,3);
  rect(ctx,'#413c30',x-1,y+3,3,1);
  rect(ctx,'#78634a',x-3,y+8,2,1);
  rect(ctx,'#78634a',x+2,y+8,2,1);
  const head = x+turn;
  poly(ctx,'#4b4233',[[head-8,y-9],[head-7,y-14],[head-3,y-12],[head+4,y-12],
    [head+7,y-14],[head+8,y-9],[head+7,y-3],[head+4,y],[head-4,y],[head-7,y-3]]);
  rect(ctx,'#96795a',head-5,y-10,11,7);
  for(const eye of [head-4,head+3]) {
    rect(ctx,'#39352c',eye-2,y-10,5,5);
    rect(ctx,blink?'#987c56':'#e7bd66',eye-1,blink?y-7:y-9,4,blink?1:4);
    if(!blink) {
      rect(ctx,'#221d1b',eye+Math.sign(turn),y-8+pupilY,2,2);
      rect(ctx,'#fff1b7',eye+Math.sign(turn),y-8+pupilY,1,1);
    }
  }
  rect(ctx,'#c7a06b',head,y-5,2,2);
  if(perch.tucked){
    poly(ctx,'#203431',[[x-11,y+3],[x-6,y+4],[x-2,y+7],[x-8,y+9]]);
    line(ctx,'#364840',1,[[x-11,y+3],[x-6,y+5],[x-3,y+7]]);
  }
  ctx.restore();
}

// Brief passes separated by longer periods of stillness.
const flights = [
  {start:4.5,duration:3.9,y:123,direction:1},
  {start:24,duration:4.7,y:197,direction:-1},
  {start:49,duration:3.6,y:98,direction:1}
];
function drawBat(ctx,t) {
  const elapsed = t%67;
  const flight = flights.find(({start,duration})=>elapsed>=start&&elapsed<start+duration);
  if(!flight)return;
  const age = elapsed-flight.start;
  const progress = age/flight.duration;
  const x = Math.round((flight.direction>0?progress:1-progress)*(W+28)-14);
  const y = Math.round(flight.y+Math.sin(progress*Math.PI)*-29+Math.sin(age*4.2)*8);
  const flap = Math.sin(age*39);
  const width = flap>.45?6:9;
  const wingY = Math.round(flap*7);
  for(const direction of [-1,1]) {
    poly(ctx,'#10181f',[[x,y],[x+4*direction,y-wingY*.55-2],[x+width*direction,y-wingY],
      [x+6*direction,y+2],[x+4*direction,y],[x+2*direction,y+3]]);
  }
  rect(ctx,'#10171d',x-1,y-2,3,5);
  rect(ctx,'#313a3e',x-1,y-2,2,1);
}

paintGround();
for(const tree of trees)tree.sprite=makeTree(tree);
const world=document.createElement('canvas');world.width=W-sceneryWest;world.height=H;
const g=world.getContext('2d');
const stationSprite=document.createElement('canvas');
stationSprite.width=140;
stationSprite.height=126;
const stationContext=stationSprite.getContext('2d');
stationContext.translate(-241,-67);
station(stationContext);
const mastSprite=document.createElement('canvas');
mastSprite.width=39;
mastSprite.height=82;
const mastContext=mastSprite.getContext('2d');
mastContext.translate(-311,-30);
drawMastStructure(mastContext);
const atmosphere=createAtmosphere(W,H,trees);
const gateLayers=makeGateLayers();
const border=woodlandBorder();
const johnThought=document.querySelector('#john-thought');
const openingThoughts=[
  'John: It’s raining. Typically.',
  'John: I need to walk the last bit.',
  'John: Wonder what happened with Ralph.',
  'John: He was my best friend.'
];

const trailDialogue=[
  [
    'John: It’s weird… this radio station has been shut down for many years.',
    'John: Its power was cut completely. It can’t operate.',
    'John: But recently, it started receiving a strange signal.',
    'John: I need to check it out.'
  ],
  [
    // 'John: I can hear the signal from here.',
    'John: Impossible.',
    'John: Where is the signal coming from?'
  ],
  [
    'John: I wish my friend Ralph could be here.',
    'John: He disappeared suddenly.',
    'John: I really miss him.'
  ],
  [
    'John: The signal is getting stronger.',
    'John: Am I getting crazy?',
    'John: It sounds like distorted music and weird voices.'
  ]
];

const atCarThought={sound:'atCar',lines:openingThoughts,cues:[0,3.68,5.98,8.09]};
const lockedHatchThought={sound:'lockedHatch',lines:[forestHatch.text],cues:[0],played:false};
const hatchThought={sound:'hatchThought',lines:['John: Hmm. Didn’t I see a hatch somewhere in the forest?'],cues:[0]};
const hatchDiscovery={
  sound:'hatchDiscovery',played:false,cues:[0],
  lines:['John: A hidden hatch… I wonder if it leads into the station.']
};
const hatchSightCanvas=document.createElement('canvas');
hatchSightCanvas.width=10;
hatchSightCanvas.height=4;
const hatchSight=hatchSightCanvas.getContext('2d',{willReadFrequently:true});
const hatchCoverTrees=westTrees.filter(tree=>
  tree.y>forestHatch.y&&tree.y-tree.h-8<=forestHatch.y+2
  &&Math.abs(tree.x-forestHatch.x)<=tree.sprite.width/2+10
);

function queueHatchDiscovery(){
  if(!doorNoteRead||hatchDiscovery.played)return;
  const left=forestHatch.x-5,top=forestHatch.y-3;
  const {width,height}=hatchSightCanvas;
  if(left<camera.x||left+width>camera.x+camera.w
    ||top<camera.y||top+height>camera.y+camera.h)return;

  // Sample the middle of the hatch using the same moving tree sprites as the scene.
  hatchSight.clearRect(0,0,width,height);
  hatchSight.save();
  hatchSight.translate(-left,-top);
  for(const tree of hatchCoverTrees)drawTree(hatchSight,tree,time);
  hatchSight.restore();
  const {data}=hatchSight.getImageData(0,0,width,height);
  let uncovered=0;
  for(let alpha=3;alpha<data.length;alpha+=4){
    if(data[alpha]<200)uncovered++;
  }
  if(uncovered<width*height/2)return;
  hatchDiscovery.played=true;
  thoughtQueue.push(hatchDiscovery);
}

const returnThought={
  x:-62,y:270,sound:'point5',played:false,cues:[0,6.69,10.71],
  lines:[
    'John: First Ralph disappears. Then Clarence stops answering my calls.',
    'John: I need to get this job out of the way so I can get back to looking for them.',
    'John: Now, how the hell do I get into this station?'
  ]
};
const trailThoughts=[
  {sound:'point1',cues:[0,5.34,9.14,12.65]},
  // To restore the first line, uncomment its text and use the original cue sheet:
  // {sound:'point2',cues:[0,2.65,4.78]},
  {sound:'point2',offset:2.55,cues:[0,4.78-2.55]},
  {sound:'point3',cues:[0,2.83,5.39]},
  {sound:'point4',cues:[0,2.5,4.22]}
];

const dialoguePath=[...trailPath,[190,249]];
const trailSegments=dialoguePath.slice(1).map(([x,y],index)=>{
  const [startX,startY]=dialoguePath[index];
  return {x:startX,y:startY,dx:x-startX,dy:y-startY,length:Math.hypot(x-startX,y-startY)};
});
const trailLength=trailSegments.reduce((length,segment)=>length+segment.length,0);
const thoughtTriggerRadius=24;
const dialoguePoints=trailDialogue.map((lines,index)=>{
  let remaining=trailLength*(index+1)/trailDialogue.length;
  const segment=trailSegments.find(({length})=>{
    if(remaining<=length)return true;
    remaining-=length;
    return false;
  });
  const progress=remaining/segment.length;
  return {x:segment.x+segment.dx*progress,y:segment.y+segment.dy*progress,lines,...trailThoughts[index],played:false,onStationRoad:index===trailDialogue.length-1};
});
const stationEntrance=[294,173];
const stationRoute=[...trailSegments];
let stationRouteLength=trailLength;
let [stationRouteX,stationRouteY]=dialoguePath.at(-1);
for(const [x,y] of [[234,215],[263,190],stationEntrance]){
  const dx=x-stationRouteX,dy=y-stationRouteY;
  const length=Math.hypot(dx,dy);
  stationRoute.push({x:stationRouteX,y:stationRouteY,dx,dy,length});
  stationRouteLength+=length;
  stationRouteX=x;
  stationRouteY=y;
}

// Leave a short audible lead before entering the second dialogue trigger.
const radioStartProgress=(trailLength*2/trailDialogue.length-thoughtTriggerRadius-45)/stationRouteLength;

function stationRouteProgress(x,y){
  let nearestDistance=Infinity,walked=0,segmentStart=0;
  for(const segment of stationRoute){
    const offsetX=x-segment.x,offsetY=y-segment.y;
    const fraction=clamp((offsetX*segment.dx+offsetY*segment.dy)/segment.length**2,0,1);
    const distance=(offsetX-fraction*segment.dx)**2+(offsetY-fraction*segment.dy)**2;
    if(distance<nearestDistance){
      nearestDistance=distance;
      walked=segmentStart+fraction*segment.length;
    }
    segmentStart+=segment.length;
  }
  return walked/stationRouteLength;
}

const thoughtQueue=[];
let activeThought=null,openingQueued=false,openingThoughtAt;

function jumpToStation(){
  player.x=stationEntrance[0];
  player.y=stationEntrance[1]+22;
  camera.followX=player.x;
  camera.followY=player.y;
  openingQueued=true;
  for(const point of dialoguePoints)point.played=true;
}

function updateThoughts(){
  if(doorNoteRead&&!returnThought.played&&Math.hypot(player.x-returnThought.x,player.y-returnThought.y)<=34){
    returnThought.played=true;
    thoughtQueue.push(returnThought);
  }
  openingThoughtAt??=time+2;
  if(!openingQueued&&time>=openingThoughtAt){
    thoughtQueue.push(atCarThought);
    openingQueued=true;
  }
  for(const point of dialoguePoints){
    if(point.played||point.lines.length===0||Math.hypot(player.x-point.x,player.y-point.y)>thoughtTriggerRadius)continue;
    if(point.onStationRoad&&!inside(player.x,player.y,road))continue;
    point.played=true;
    thoughtQueue.push(point);
  }
}

async function startThought(beat){
  const thought={beat,line:-1};
  activeThought=thought;
  const isActive=()=>activeThought===thought;
  const playback=prototypeSpeech?null:await playForestDialogue(beat.sound,isActive,beat.offset);
  if(!isActive())return;
  thought.playback=playback;
  thought.startedAt=performance.now();
  if(playback){
    await playback.ended;
    if(isActive())finishThought();
  }
}

function finishThought(){
  activeThought=null;
  showThought('');
}

function updateThoughtPlayback(canStart){
  if(!activeThought){
    if(canStart&&thoughtQueue.length)startThought(thoughtQueue.shift());
    return;
  }
  const {beat,playback,startedAt}=activeThought;
  if(startedAt===undefined)return;
  const elapsed=playback?playback.elapsed():(performance.now()-startedAt)/1000;
  let line=activeThought.line;
  while(line+1<beat.cues.length&&elapsed>=beat.cues[line+1])line++;
  if(line!==activeThought.line){
    activeThought.line=line;
    showThought(beat.lines[line]);
    if(prototypeSpeech)speakJohn(beat.lines[line].slice('John: '.length));
  }
  if(!playback&&elapsed>=beat.cues.at(-1)+3&&!johnIsSpeaking())finishThought();
}

function showThought(currentThought){
  if(johnThought.textContent!==currentThought)johnThought.textContent=currentThought;
  johnThought.hidden=!currentThought;
}

let stationObservedSince=null;
function frame(ms){
  const dt=previous?Math.min(.033,(ms-previous)/1000):0;
  previous=ms;
  const box=canvas.getBoundingClientRect(),aspect=box.width/Math.max(1,box.height);
  const pixelRatio=Math.min(window.devicePixelRatio||1,2);
  const outputWidth=Math.max(1,Math.round(box.width*pixelRatio));
  const outputHeight=Math.max(1,Math.round(box.height*pixelRatio));
  if(canvas.width!==outputWidth||canvas.height!==outputHeight){
    canvas.width=outputWidth;
    canvas.height=outputHeight;
    view.imageSmoothingEnabled=false;
  }
  const pad=Array.from(navigator.getGamepads?.()??[]).find(candidate=>candidate?.connected);
  const pressedConfirm=Boolean(pad?.buttons[0]?.pressed);
  const pressedCancel=Boolean(pad?.buttons[1]?.pressed);
  const confirm=pressedConfirm&&!previousConfirm;
  const cancel=pressedCancel&&!previousCancel;
  previousConfirm=pressedConfirm;
  previousCancel=pressedCancel;
  const dialog=activeDialog();
  if(introActive()&&confirm&&!introSound.hidden)requestIntroAudio();
  if(dialog){
    const vertical=pad?.axes[1]??0;
    const horizontal=pad?.axes[0]??0;
    const direction=pad?.buttons[12]?.pressed||vertical<-.65?-2
      :pad?.buttons[13]?.pressed||vertical>.65?2
      :pad?.buttons[14]?.pressed||horizontal<-.65?-1
      :pad?.buttons[15]?.pressed||horizontal>.65?1:0;
    if(direction&&direction!==previousDialogDirection){
      const movedInGrid=dialog===stationPanel&&stationRoom?.navigateSequencer(
        Math.abs(direction)===1?direction:0,Math.abs(direction)===2?Math.sign(direction):0);
      const movedInLocator=dialog===signalLocatorDialog&&basementScene?.navigateLocator(
        Math.abs(direction)===1?direction:0,Math.abs(direction)===2?Math.sign(direction):0);
      const movedInAcid=dialog===acidPanel&&workshopScene?.navigatePanel(
        Math.abs(direction)===1?direction:0,Math.abs(direction)===2?Math.sign(direction):0);
      if(!movedInGrid&&!movedInLocator&&!movedInAcid){
        const buttons=[...dialog.querySelectorAll('button')].filter(button=>!button.disabled&&button.getClientRects().length);
        const index=buttons.indexOf(document.activeElement);
        const step=dialog===keypad&&Math.abs(direction)===2?Math.sign(direction)*3:Math.sign(direction);
        buttons[(index+step+buttons.length)%buttons.length]?.focus();
      }
    }
    previousDialogDirection=direction;
    if(cancel&&!(dialog===clarenceCallDialog&&!dialog.querySelector('[data-answer-call]').hidden))dialog.close();
    else if(confirm&&dialog.contains(document.activeElement))document.activeElement.click();
  }else{
    previousDialogDirection=0;
  }
  if(stationRoom){
    const canMove=!interactionsPaused();
    if(canMove&&confirm&&!dialog)stationRoom.interact();
    stationRoom?.update(dt,!interactionsPaused());
    stationRoom?.render(view,outputWidth,outputHeight,dt);
    requestAnimationFrame(frame);
    return;
  }
  if(machineScene||workshopScene){
    const room=machineScene??workshopScene;
    if(confirm&&!interactionsPaused())room.interact();
    room.update(dt,!interactionsPaused());
    room.render(view,outputWidth,outputHeight,dt);
    requestAnimationFrame(frame);
    return;
  }
  if(basementScene){
    if(confirm&&!interactionsPaused())basementScene.interact();
    basementScene.update(dt,!interactionsPaused());
    basementScene.render(view,outputWidth,outputHeight,dt);
    requestAnimationFrame(frame);
    return;
  }
  if(tunnelScene){
    tunnelScene.update(dt,!interactionsPaused());
    tunnelScene.render(view,outputWidth,outputHeight,dt);
    requestAnimationFrame(frame);
    return;
  }
  const canPlay=!dialog&&!interactionsPaused();
  // Start the environment clock during the reveal, before controls unlock.
  if(canPlay||(introActive()&&intro.classList.contains('fade-out')))time+=dt;
  if(canPlay){
    update(dt);
    if(!courtyardRalph&&!activeDialog())updateThoughts();
  }
  const reveal=stationReveal(camera.followX,camera.followY);
  const height=cameraHeight(aspect)+42*reveal;
  const width=Math.max(1,height*aspect);
  if(!interactionsPaused()){
    const follow=1-Math.exp(-dt/.16);
    camera.followX+=(player.x-camera.followX)*follow;
    camera.followY+=(player.y-camera.followY)*follow;
  }
  camera.w=width;camera.h=height;
  // Lift the framing toward the beacon so a modest zoom keeps the entrance in view.
  const centerX=camera.followX+(mastBeacon.x-camera.followX)*.45*reveal;
  const groundCenter=camera.followY-13;
  const revealCenter=(mastBeacon.y+camera.followY+20)/2;
  const centerY=groundCenter+(revealCenter-groundCenter)*reveal;
  camera.x=centerX-width/2;
  camera.y=centerY-height/2;
  const canStartThought=canPlay&&!activeDialog();
  if(canStartThought&&!courtyardRalph)queueHatchDiscovery();
  if(!courtyardRalph&&!introActive()&&!enteredHatch)updateThoughtPlayback(canStartThought);
  const trailVisible=camera.x<terrainOverlap;
  const stationVisible=camera.x+width>0;
  g.save();
  g.translate(-sceneryWest,0);
  const draws=[];
  if(Math.hypot(player.x-311,player.y-164)<105){
    stationObservedSince??=time;
  }else{
    stationObservedSince=null;
  }
  if(stationVisible)g.drawImage(ground,0,0);
  if(trailVisible){
    g.drawImage(trailGround,sceneryWest,0);
    drawTrailWater(g,time);
    for(const tree of westTrees){
      if(tree.x<camera.x-58||tree.x>camera.x+width+58)continue;
      draws.push({y:tree.y,draw:()=>drawTree(g,tree,time)});
    }
    for(const plant of undergrowth)draws.push({y:plant.y,draw:()=>drawPlant(g,plant,time)});
    for(const lamp of trailLamps)draws.push({y:lamp.y,draw:()=>trailLamp(g,lamp,time)});
    for(const object of trailObjects)draws.push({y:object.y,draw:()=>trailProp(g,object)});
    for(const perch of trailOwls)draws.push({y:perch.tree.y+.1,draw:()=>drawOwl(g,time,player,perch)});
    draws.push(...gateLayers);
    for(const sign of trailSigns){
      if(sign.x>=camera.x-16&&sign.x<=camera.x+width+16)draws.push({y:sign.y,draw:()=>drawTrailSign(g,sign)});
    }
  }
  if(stationVisible){
    drawWater(g,pond,time,false);
    drawWater(g,puddle,time,true);
    atmosphere.drawGroundLight(g,time);
    for(const tree of trees)draws.push({y:tree.y,draw:()=>drawTree(g,tree,time)});
    for(const plant of plants)draws.push({y:plant.y,draw:()=>drawPlant(g,plant,time)});
    draws.push({y:owl.tree.y+.1,draw:()=>drawOwl(g,time,player)});
    draws.push({y:146,draw:()=>mast(g,time%2.7<.76)});
    draws.push({y:160,draw:()=>{
      g.drawImage(stationSprite,241,67);
      if(courtyardRalph){
        poly(g,'#101d20',[stationFront(18,14),stationFront(35,14),stationFront(35,39),stationFront(18,39)]);
        poly(g,'#514c37',[stationFront(18,14),stationFront(22,16),stationFront(22,37),stationFront(18,39)]);
        line(g,'#b69c66',1,[stationFront(22,16),stationFront(22,37)]);
      }
      drawStationWindows(g,time,time-(stationObservedSince??time));
    }});
    draws.push({y:200,draw:()=>drawPondLife(g,time)});
  }
  const pose=johnPose(player,time,'hand',2);
  const power=flashlightPower(time);
  drawFlashlight(g,pose,power);
  if(courtyardRalph)draws.push({y:courtyardRalph.y,draw:()=>drawRalph(g,courtyardRalph)});
  draws.push({y:player.y,draw:()=>drawJohn(g,pose,power)});
  draws.sort((a,b)=>a.y-b.y).forEach(entry=>entry.draw(g));
  if(trailVisible){
    forestLight(g,time,camera.x,camera.x+width);
    drawStreamMist(g,time);
    drawTrailAtmosphere(g,time);
    drawForestFireflies(g,time,camera.x,camera.x+width);
  }
  if(stationVisible){
    drawBat(g,time);
    atmosphere.drawFog(g,time);
  }
  drawRain(g,time,camera.x,width);
  if(target&&time<target.until){
    g.globalAlpha=clamp((target.until-time)*2,0,1);
    line(g,'#e1c093',1,[[target.x-4,target.y],[target.x,target.y-2],[target.x+4,target.y],[target.x,target.y+2],[target.x-4,target.y]]);
    g.globalAlpha=1;
  }
  for(const [edgeX,edgeY,innerX,innerY,x,y,w,h] of [
    [sceneryWest,0,sceneryWest+55,0,sceneryWest,0,55,H],[W,0,W-22,0,W-22,0,22,H],
    [0,0,0,20,sceneryWest,0,W-sceneryWest,20],[0,H,0,H-18,sceneryWest,H-18,W-sceneryWest,18]
  ]){
    const fade=g.createLinearGradient(edgeX,edgeY,innerX,innerY);
    fade.addColorStop(0,'#081114');
    fade.addColorStop(1,'#08111400');
    g.fillStyle=fade;
    g.fillRect(x,y,w,h);
  }
  g.restore();
  view.fillStyle='#081114';
  view.fillRect(0,0,outputWidth,outputHeight);
  // Keep the artwork on the world pixel grid and pan at display resolution.
  const scaleX=outputWidth/width,scaleY=outputHeight/height;
  view.drawImage(world,(sceneryWest-camera.x)*scaleX,-camera.y*scaleY,world.width*scaleX,H*scaleY);
  view.drawImage(border.image,(border.x-camera.x)*scaleX,(border.y-camera.y)*scaleY,
    border.image.width*scaleX,border.image.height*scaleY);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
