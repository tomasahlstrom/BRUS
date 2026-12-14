'use strict';

// The tunnel is a single cached pixel painting. Keep the original stream for
// the scree, boulders and roots: the next draws determine the playable route.
function paintTunnelRock(g,{length,leftWall,rightWall,ceiling,floor},rng){
  const rand=random(62704),n=k=>Math.floor(rand()*k);
  const r=(c,x,y,w=1,h=1)=>rect(g,c,x,y,w,h);
  const p=(c,...points)=>poly(g,c,points);
  const edge=(c,...points)=>line(g,c,1,points);
  const brown=['#604638','#75533d','#493934','#88654a','#554737'];
  const shale=['#3c4947','#394244','#59635a','#756956','#535751','#6a6153'];
  const ground=['#463d34','#58493a','#776147','#8f7551','#665446'];
  const at=(a,x)=>a[clamp(Math.floor((x-leftWall)/5),0,a.length-1)][1];
  r('#080d11',0,0,g.canvas.width,g.canvas.height);
  // Layers of blasted rock jut out well beyond the lit passage.
  for(let layer=0;layer<3;layer++){
    for(let x=leftWall-4;x<rightWall;x+=9+n(12)){
      const y=4+layer*6+n(8),w=12+n(21);
      p(['#11191c','#1a2224','#292d2b'][layer],[x-3,y+8],[x+5,y],[x+w-6,y+2],[x+w,y+8],[x+w-8,43],[x,45]);
      edge('#080d1180',[x-2,y+9],[x+9,y+6],[x+15,y+3]);
    }
  }
  const roof=ceiling.map(([x,y])=>[x,y-6-Math.round(3*Math.sin(x*.063)+2*Math.cos(x*.019))-n(3)]);
  p('#373630',...roof,...floor.slice().reverse());
  p('#68513e',...floor,[rightWall,68],[leftWall,67]);
  // Large split facets with a shadow side, warm earth near the forest.
  for(let x=leftWall;x<rightWall;x+=6+n(8)){
    const top=at(roof,x),rock=x<274?brown:shale;
    for(let y=top;y<46;y+=6+n(7)){
      const w=9+n(13),h=5+n(9),v=Math.min(y+h,51);
      p(rock[n(rock.length)],[x-2,y+3],[x+3,y],[x+w-3,y+1],[x+w,v-2],[x+4,v],[x-1,v-2]);
      p('#14202358',[x-1,y+3],[x+4,y],[x+6,v-3],[x+12,v-2],[x+4,v],[x-1,v-2]);
      edge('#bcae8752',[x+3,y+1],[x+w-5,y+2],[x+w-1,y+5]);
      if(!n(3))edge('#211f1dd0',[x+6,y],[x+3,y+4],[x+6,y+6],[x+4,v]);
    }
  }
  line(g,'#1c201ed6',3,floor);
  for(let i=0;i<length*5;i++){
    const x=leftWall+3+Math.floor(rng()*(length-6)),top=at(ceiling,x)+2;
    const y=top+Math.floor(rng()*(64-top));
    const tones=y<at(floor,x)?(x<274?brown:shale):ground;
    const c=tones[Math.floor(rng()*tones.length)],w=1+Math.floor(rng()*5),h=1+Number(rng()<.22);
    r(c+'8c',x,y,w,h);
  }
  for(let x=leftWall+10;x<rightWall-12;x+=17+Math.floor(rng()*24)){
    const y=32+Math.floor(rng()*11);
    p('#21282999',[x-5,y],[x,y-3],[x+5,y-2],[x+9,y],[x+3,y+2],[x-3,y+2]);
    edge('#93876e',[x-4,y],[x,y-2],[x+4,y-1]);
  }
  // Seepage paths, mineral crusts and patches of moss under the roots.
  for(let x=leftWall+3;x<rightWall-12;x+=9+n(17)){
    const top=at(roof,x),wet=n(4),w=4+n(11);
    for(let i=0;i<w;i++){
      const y=top-1+n(5),h=3+n(14);
      r(wet?'#172d2994':'#c6c6a363',x+i,y,1,h);
      if(!n(3))r(wet?'#859453':'#d6c9a4',x+i,y+h,1,1+n(3));
      r(['#666e38','#424f30','#86914d','#293624'][n(4)],x+i,y,1+n(3),1+n(5));
      if(!n(3))r('#303f2a',x+i,y,1,3+n(9));
    }
  }
  for(let x=leftWall+42;x<rightWall-10;x+=21+Math.floor(rng()*39)){
    const lean=Math.floor(rng()*13)-6,y=35+Math.floor(rng()*14);
    const top=at(roof,x)-4;
    const root=[[x-5,top],[x+1,top+5],[x,29],[x+lean,35],[x+lean+3,y]];
    line(g,'#201e19',3,root);
    edge('#9c744b',...root);
    for(let i=0;i<6;i++){
      const a=x+n(9)-4,b=top+5+n(6),d=(i%2?1:-1)*(2+n(7));
      edge(i<3?'#654933':'#221d17',[x,top+4],[a,b],[a+d,b+4],[a+d-1,b+8+n(8)]);
    }
    edge('#805733',[x+lean,35],[x+lean-5,38],[x+lean-8,43]);
  }
  for(let x=leftWall;x<rightWall-3;x+=2+n(5)){
    const y=at(floor,x)+n(4);
    r('#282722',x,y,4+n(7),2);
    r('#695e49',x,y-1,2+n(4),2);
    if(n(3))r('#938565',x+1,y-1,2);
    if(!n(2))r('#af967461',x,54+n(10),1+n(6));
  }
}

function paintTunnelWorks(g,{leftWall,rightWall,ladderX,exitLadderX,cableBendX,cableY,
  findX,phoneX,phoneY,deskX,maxX,lamps,lampHeight,drops,sparks,puddles,vents}){
  const rand=random(98465),n=k=>Math.floor(rand()*k);
  const r=(c,x,y,w=1,h=1)=>rect(g,c,x,y,w,h);
  const p=(c,...points)=>poly(g,c,points);
  const l=(c,w,...points)=>line(g,c,w,points);
  const ink='#121b1c',rust='#955135',brass='#d5a362',steel='#9da499';
  // Repaired sections of the drift. Newer concrete replaces brick towards the station.
  function lining(x,w,brick){
    const y=brick?20:17,h=50-y;
    r('#202423',x-1,y-1,w+2,h+2);
    for(let row=0;row<h;row+=brick?4:11){
      for(let u=0;u<w;){
        const span=Math.min(w-u,brick?7+n(6):15+n(12));
        const tone=brick?['#855740','#6d4636','#62463a','#573d33']:['#5d655e','#6a6e64','#525953','#676960'];
        r(tone[n(4)],x+u,y+row,span-1,Math.min(h-row,brick?3:10));
        r('#c2ad8363',x+u,y+row,Math.max(1,span-2));
        if(!brick)r('#282f2c',x+u+1,y+row+2);
        u+=span;
      }
    }
    for(let i=0;i<w;i++){
      const a=x+n(w),b=y+n(20);
      r('#141c1a55',a,b,1+n(3),1+n(5));
      if(!n(3))r('#38291d88',a,y,1+n(2),n(23));
    }
    for(let i=x+6;i<x+w-9;i+=19+n(28)){
      l('#192425',1,[i,y],[i+3,y+6],[i+1,y+10],[i+5,y+14],[i+3,y+20]);
      l('#38342d',1,[i+2,y+8],[i+6,y+7],[i+9,y+10]);
    }
    r('#14191691',x,y,w,4);
    r('#202521',x-1,49,w+2,2);
    r('#706857',x,49,w);
  }
  function strut(x,y,wood){
    const base=wood?'#724f32':'#434e4b',lit=wood?'#b18b5c':'#8c9782';
    r('#10171792',x-5,y,13,51-y);
    for(const d of [-1,1]){
      l(ink,5,[x,y+12],[x+11*d,y+1]);
      l(base,3,[x,y+12],[x+11*d,y+1]);
      l(lit,1,[x,y+11],[x+11*d,y]);
    }
    r(ink,x-4,y,8,52-y);
    r(base,x-3,y,5,50-y);
    r(lit,x-3,y,1,50-y);
    r('#241e1b83',x,y,1,49-y);
    for(let i=0;i<12;i++)r(wood?'#3229228a':'#ab582eab',x-3+n(5),y+n(48-y),1,n(5));
    for(const b of [y+3,45]){
      r('#262b27',x-4,b,8,4);
      r('#5e6558',x-4,b,8);
      for(const a of [-3,1])r(steel,x+a,b+1);
    }
    r(ink,x-6,50,12,3);
    r('#877a63',x-5,50,9);
  }
  function frame(a,b,y,wood){
    r(ink,a-6,y-2,b-a+12,6);
    r(wood?'#775238':'#47524d',a-5,y-1,b-a+10,3);
    r(wood?'#af865c':'#819081',a-4,y-1,b-a+8);
    for(let x=a;x<b;x+=5+n(7))r('#28292787',x,y,n(8));
    strut(a,y+2,wood);strut(b,y+2,wood);
  }
  for(const [a,b,t] of [
    [218,286,17],[464,533,21],[713,741,21],[833,882,17],
    [1066,1145,20],[1284,1329,16],[1830,1885,17],[2031,2118,19]
  ])frame(a,b,t,a<1100);
  for(const [a,b,brick] of [
    [298,456,true],[579,679,false],[phoneX-27,phoneX+31,true],[914,1010,false],
    [1170,1264,true],[1378,1543,true],[1740,1821,false],[1900,2019,false],[2134,rightWall,false]
  ]){
    lining(a,b-a,brick);
    for(let x=a;x<b;x+=50+n(24))strut(x,brick?20:17,brick);
    strut(b,brick?20:17,brick);
  }
  // Iron pipe runs disappear into the roof. Bell joints, oxide and handwheels.
  function pipe(a,b,y,valve){
    const path=[[a,14],[a,y-4],[a+4,y],[b-4,y],[b,y+4],[b,49]];
    l(ink,6,...path);l('#63372a',4,...path);l(rust,2,...path);
    l('#d59761',1,...path.map(([x,v])=>[x-1,v-1]));
    for(let x=a+8;x<b-5;x+=21+n(13)){
      r(ink,x-1,y-4,5,8);r('#835a41',x,y-4,3,7);
      r(brass,x,y-3,3);r('#b07d53',x,y,1,2);
      r('#482a1d9e',x+2,y+4,1,n(10));
    }
    if(!valve)return;
    const c=valve;
    r('#271e1c',c-3,y-5,7,10);
    r('#946f4a',c-2,y-4,5,8);
    for(const d of [-1,1])l('#491f17',2,[c-4,y-4*d],[c+4,y+4*d]);
    const wheel=[[c-3,y-5],[c+3,y-5],[c+5,y-3],[c+5,y+3],[c+3,y+5],
      [c-3,y+5],[c-5,y+3],[c-5,y-3],[c-3,y-5]];
    l('#311b15',3,...wheel);l('#ba5031',1.6,...wheel);
    r('#ed9365',c-3,y-6,5);r(ink,c-1,y-1,3,3);r(brass,c,y);
  }
  for(const [a,b,y,v] of [
    [158,208,23,184],[323,444,24,381],[489,552,22],[680,735,24,724],
    [842,895,24],[1008,1097,24,1028],[1194,1261,27],[1356,1441,25,1414],
    [1543,1638,24],[1725,1827,25,1777],[1945,2020,23],[2103,2208,24,2161]
  ])pipe(a,b,y,v);
  // Light through a few high louvres breaks up long runs of failed lamps.
  for(const x of vents){
    r('#181f20',x-11,14,23,19);
    r('#5c6259',x-10,15,21,17);
    r('#0c1a21',x-9,16,19,15);
    for(let i=0;i<5;i++){
      r(i===1?'#afd6c9':'#6d9a9d',x-8,17+i*3,17);
      r('#364c4e',x-8,18+i*3,17);
    }
    for(const dx of [-5,5])r('#132025',x+dx,16,1,15);
    r('#424d47',x-12,31,25,2);
    r('#8f9b82',x-10,31,20);
    for(let i=0;i<7;i++)r('#3d31268c',x-10+n(19),33,1,n(9));
  }

  // Sagging service line and three separate armoured power cables.
  for(let i=1;i<lamps.length;i++){
    const a=lamps[i-1].x,b=lamps[i].x,d=drops[i-1];
    if(b>=exitLadderX-10)break;
    const wire=[[a,25],[a+9,24+d],[a+26,26+d],[b-8,24+d],[b,25]];
    l('#171a19',2,...wire);
    l('#9c8b69',.75,...wire.map(([x,y])=>[x,y-1]));
    if(i%3===0)l('#151b19',1,[a+1,25],[a+6,30],[a+15,32+d],[a+21,31+d],[a+33,25+d]);
  }
  for(let strand=0;strand<3;strand++){
    const run=[];
    for(let x=leftWall+39;x<=cableBendX;x+=2)run.push([x,cableY(x)+strand*3]);
    const y=cableY(cableBendX)+strand*3,u=exitLadderX+17+strand*3;
    run.push([cableBendX,y],[u-4,y],[u,y-4],[u,16]);
    l('#13181a',3,...run);
    l(['#92836a','#5a706e','#91553c'][strand],1,...run.map(([x,v])=>[x-1,v-1]));
    r('#292925',u-1,14,3,5);r('#ad8760',u-1,18,3);
  }
  for(let x=leftWall+52;x<cableBendX;x+=33){
    const y=cableY(x);
    r(ink,x-2,y-3,4,12);
    r('#756652',x-1,y-3,2,12);
    r('#938971',x-1,y-2,1,8);
    for(const b of [y-3,y+7])r('#d6b788',x-1,b);
  }
  for(const {x,y} of sparks){
    r('#261e1b',x-4,y-3,8,7);
    r('#4f4235',x-3,y-2,6,5);
    for(const a of [-2,1]){
      r('#15191a',x+a,y-1,2,3);
      r('#d4b37b',x+a,y-2,2);
    }
  }
  function panel(x,y,w){
    r('#16201e',x-2,y-1,w+5,18);
    r('#47554e',x-1,y,w+2,15);
    r('#818577',x-1,y,w+2);
    r('#252e29',x,y+2,w,6);
    for(let a=x+1;a<x+w-1;a+=4){
      r('#9b9d88',a,y+3,2,4);r('#e1c097',a,y+3,2);
      r('#734f37',a,y+5,2);
      r('#393328',a,y+9,2,4);
      r(n(2)?'#bf7641':'#788583',a,y+10,2,2);
    }
    for(let i=0;i<6;i++)r('#b4633594',x+n(w),y+11+n(4),1,1+n(3));
  }
  r(ink,52,32,9,16);
  r('#625745',53,33,6,13);
  r('#302f2a',54,34,4,11);
  for(const y of [35,39,43])r('#b59b6c',54,y,3);
  r('#131f2182',50,31,11,17);
  for(const x of [348,617,971,1222,1512,1794,1983,2177])panel(x,30,17);
  for(const {x,index,strength} of lamps){
    if(x>=exitLadderX-10)break;
    const y=lampHeight(index);
    r(ink,x-1,16,3,y-15);
    r('#666456',x-1,18,1,y-17);
    r('#252723',x-3,y-4,7,3);r('#86735b',x-2,y-4,4);
    r(ink,x-4,y-2,9,5);r('#af8760',x-4,y-2,8);
    r(strength?'#ba7843':'#465050',x-3,y-1,7,3);
    r('#1a211e',x-2,y+3,5);
    for(const d of [-2,2])r(ink,x+d,y-1,1,4);
  }

  for(const {x,y,rx,ry,outline} of puddles){
    poly(g,'#2c2823',outline.map(([a,b])=>[x+(a-x)*1.13,b+1]));
    poly(g,'#26383a',outline);
    l('#899690',1,[x-rx+2,y],[x-rx+5,y-ry],[x-1,y-ry-1]);
    l('#455c5b',1,[x+rx-2,y],[x+rx-5,y+ry],[x-3,y+ry]);
    for(let i=0;i<rx;i++){
      const a=x-rx+n(2*rx),b=y-ry+n(2*ry+1);
      if(inside(a,b,outline))r(n(2)?'#627f795c':'#101d255b',a,b,1+n(4));
    }
  }
  for(let x=29,index=0;x<maxX;x+=8+index%3,index++){
    const y=Math.round(56+Math.sin(x*.023)*2)+(index%2?3:-1);
    if(puddles.some(pool=>Math.abs(pool.x-x)<pool.rx+3&&inside(x,y,pool.outline)))continue;
    const mud=n(3)?'#30271f':'#45362c';
    r(mud,x-2,y,2,2);
    r(mud,x+1,y-1,3,2);
    r('#af885b',x-2,y+2,2);r('#937351',x+1,y+1,2);
    r('#44362995',x+4,y+1);
  }
  // Tangled roots in the softer stretches. Some have grown over the old wiring.
  function seep(x,y,w,depth){
    for(let i=0;i<w;i++){
      const a=x+i,b=y+Math.round(Math.sin(i*.27)*2)+n(3);
      const h=2+Math.floor(n(depth)*(1-Math.abs(2*i/w-1)));
      r('#131f1dd9',a,b-3,1,h+3);
      r(['#2c4029','#57633a','#394f2e','#5b6b3b'][n(4)],a,b,1,h);
      if(!n(3))r('#98a259',a,b+h,1,1+n(3));
      if(!n(4)){
        const len=h+3+n(7),end=a+n(5)-2;
        l('#232819',1,[a,b+h-1],[end,b+len],[end-1,b+len+4]);
        r('#7b8751',end,b+len);
        if(n(2))r('#a1b29b',end-1,b+len+4);
      }
    }
    const root=[[x+w*.15,y-4],[x+w*.5,y+5],[x+w*.47,y+12],[x+w*.69,y+18],[x+w*.65,y+24]];
    l('#231f19',3,...root);
    l('#97754a',1,...root);
    l('#5e4d32',1,root[2],[x+w*.36,y+16],[x+w*.42,y+19],[x+w*.31,y+23]);
    l('#97754a',1,root[1],[x+w*.8,y+7],[x+w*.91,y+14]);
  }
  for(const [x,y,w,h] of [
    [44,13,31,9],[65,16,24,11],[103,14,39,19],[137,17,16,12],
    [209,15,28,12],[305,16,22,10],[510,15,35,11],[648,17,24,9],
    [852,14,32,10],[1090,16,21,9],[1298,13,29,8],[1549,15,30,12],
    [1614,14,43,17],[1699,12,22,13],[1854,17,26,8],[2052,14,27,10]
  ])seep(x,y,w,h);
  for(const x of [18,43,73,125,155,203,225,323,529,552,678,861,1044,1153,1307,1381,1616,1675,1700,1884,2108]){
    for(let i=0;i<11;i++){
      const a=x+n(12)-6,b=49+n(4),h=1+n(4);
      r('#253725',a,b-h,2,h+1);r('#677442',a,b-h,1+n(2),h);
      if(n(3))r('#9b9f62',a-1,b-h,2);
    }
  }

  // The earth shaft is open to the forest. Wet wood, iron straps and roots.
  const a=ladderX;
  p('#1b2525',[leftWall-3,18],[a-9,24],[a-7,50],[leftWall+2,61],[leftWall-5,46]);
  r('#192a30',a-10,0,21,49);
  for(let y=2;y<48;y+=5){
    r('#303732',a-10,y,21,4);
    r('#52635b',a-9,y,18);
    r('#191b17',a-8+n(13),y+2,4);
  }
  for(const x of [a-12,a+10]){
    r(ink,x-1,0,5,50);r('#604534',x,0,3,47);r('#98704b',x,0,1,42);
    for(let i=0;i<9;i++){
      const b=x+n(9)-4;
      l('#312a1e',1,[x,4],[b,10],[b+n(4),14+n(12)]);
      r('#607444',b,4+n(7),2,3+n(7));
    }
  }
  for(let y=5;y<54;y+=5){
    r('#1a1814',a-6,y,13,3);
    r('#9d6c40',a-5,y,11,2);r('#e4bb77',a-5,y,10);
    r('#815338',a-4+n(8),y,2);
  }
  for(const x of [a-6,a+5]){
    r('#201e1a',x-1,1,4,55);
    r('#955d36',x,1,2,54);r('#c28c57',x,2,1,52);
    for(const y of [8,23,43,52]){
      r('#282625',x-1,y,4,3);
      r('#928875',x-1,y,3);r('#c6bf99',x,y+1);
    }
  }
  r('#162225',a-10,1,22,3);
  r('#afd1bf',a-8,3,17);
  // A steel, dogged hatch under the relay station. Do not mount a lamp across the rungs.
  const b=exitLadderX;
  r('#182123',b-16,9,32,41);
  r('#344544',b-13,12,26,37);
  for(let y=17;y<48;y+=7){
    r('#132328',b-12,y,24,2);r('#556862',b-12,y+2,21);
  }
  for(const x of [b-16,b+12]){
    r('#101b1d',x-1,9,6,44);r('#625948',x,10,4,41);
    for(let i=0;i<6;i++)l('#d6a64c',2,[x,12+i*6],[x+4,15+i*6]);
    r(steel,x,12,1,37);r('#292c29',x-1,49,6,4);
  }
  r('#1b2626',b-17,8,34,8);r('#75847c',b-15,9,30,4);
  r('#d4dcc3',b-14,12,28);r('#ffebaa',b-12,14,24);
  for(const x of [b-11,b-3,b+6]){
    r('#263432',x,10,5,4);r('#a6afa1',x+1,11,3);
  }
  r('#1c2424',b-4,14,8,3);r('#d19e57',b-3,16,6);
  for(let y=19;y<=53;y+=5){
    r(ink,b-7,y,15,3);r('#677571',b-6,y,13,2);r('#d8d6b7',b-5,y,11);
    r('#977456',b+n(7)-4,y,2);
  }
  for(const x of [b-7,b+6]){
    r('#172021',x-1,16,4,41);r('#596765',x,16,2,40);
    r('#b5c5b5',x,17,1,38);
    for(const y of [23,38,53]){
      r('#303532',x-1,y,4,3);r('#c7a674',x-1,y,4);r(steel,x,y+1);
    }
  }
  r('#10171a',rightWall-2,12,6,51);
  r('#4d5249',rightWall-2,15,2,39);
  for(let i=0;i<5;i++)r('#827664',rightWall-2,18+i*9,2,2);

  // The abandoned torch and glass bottle beside the first two tracks.
  const f=findX;
  r('#2d251e',f-8,53,10,3);r('#415455',f-7,53,7,2);
  r('#86a29c',f-6,53,6);r('#283130',f-2,52,3,4);
  r('#b9b69e',f,52,1,4);r('#e8deae',f,53);
  p('#172828',[f+4,53],[f+10,49],[f+14,50],[f+13,53],[f+6,55]);
  l('#497c80',3,[f+6,53],[f+11,50]);
  r('#8fbbb2',f+7,51,3);r('#c6ddd0',f+6,52);r('#598987',f+11,49,3,2);

  // Bakelite phone on a faded enamel backplate, with a large rotary dial.
  const t=phoneX,u=phoneY;
  l(ink,3,[t+4,17],[t+4,23],[t+1,26],[t+1,u]);
  r('#151918',t-10,u-7,21,20);r('#743a28',t-9,u-6,19,18);
  r('#b75c35',t-8,u-5,16,15);r('#edb06b',t-8,u-6,16);
  r('#242523',t-8,u-3,15,12);r('#4b4233',t-7,u-2,13,10);
  // Cut away the corners of the bezel so the dial reads as a wheel.
  r('#be9c68',t-3,u+1,9,5);r('#be9c68',t-2,u,7,7);r('#be9c68',t-1,u-1,5,9);
  r('#282923',t-2,u+1,7,5);r('#282923',t-1,u,5,7);
  r('#d4b67c',t,u+2,3,3);r('#796b4b',t+1,u+3);
  for(const [dx,dy] of [[-1,1],[1,0],[3,1],[4,3],[3,5],[1,6],[-1,5],[-2,3]])r('#f3d9a1',t+dx,u+dy);
  for(const dx of [-8,7])for(const dy of [-5,10])r('#e5b16b',t+dx,u+dy);
  r(ink,t-3,u-9,6,4);r('#d7ba88',t-2,u-8,4,2);

  // A pool of lamplight, pinboard, tools and a stool under the ledger.
  const d=deskX;
  frame(d-30,d+28,16,true);
  r('#261e18',d-25,22,48,25);r('#504235',d-24,23,46,22);
  for(let x=d-23;x<d+22;x+=5){
    r('#715543',x,23,4,21);r('#916844',x,24,1,18);
  }
  for(const [x,y,w] of [[-11,26,10],[-5,28,8],[4,25,6]]){
    r('#362d22',d+x+1,y+1,w,9);r('#ad976d',d+x,y,w,8);
    r('#cdb88a',d+x,y,w);r('#542d1f',d+x+2,y);
    for(let i=0;i<3;i++)r('#72533f',d+x+1,y+2+2*i,w-3-n(3));
  }
  r(ink,d+11,31,14,21);r('#55665a',d+12,32,11,18);
  for(let y=33;y<48;y+=5){
    r('#353e34',d+13,y,9,4);r('#82907a',d+13,y,9);r('#caae7b',d+15,y+1,4);
  }
  r('#332822',d-23,50,33,3);
  for(const x of [d-21,d+6]){
    r('#231c19',x,44,4,10);r('#ae7043',x,46,1,7);
  }
  r('#211c19',d-24,41,34,6);r('#835031',d-23,42,32,4);
  r('#d79e63',d-23,43,32);
  l(ink,2,[d-20,41],[d-22,32],[d-16,28]);
  l('#be965a',1,[d-20,40],[d-22,32],[d-16,28]);
  p('#213d32',[d-19,31],[d-18,27],[d-14,26],[d-10,30]);
  r('#ffde93',d-18,30,8);r('#fff6c1',d-16,31,4);r('#302e24',d-23,40,6,2);
  for(const x of [d-8,d-1])r('#372619',x,51,2,7);
  r('#241e18',d-10,49,12,4);r('#85512f',d-9,49,10,3);r('#c2834b',d-8,49,8);
  r('#735133',d-7,54,7);

  // The near bank of the drain frames the view below John's walking plane.
  for(let x=leftWall-3;x<rightWall+2;x+=3+n(6)){
    const y=65+n(4),w=7+n(12);
    p('#151d1d',[x-4,y+1],[x+2,y-2],[x+w-2,y],[x+w,y+5],[x+4,y+11],[x-3,y+8]);
    p('#32332c',[x-3,y+1],[x+2,y-2],[x+w-4,y],[x+5,y+2]);
    r('#645844',x,y-1,2+n(4));r('#090f13',x+4,y+4,2+n(6),3);
    if(!n(3))r('#7a725a',x+2,y-3,2);
  }
  for(const x of [121,411,652,926,1151,1355,1590,1870,2090]){
    const w=30+n(45);
    r('#121719',x-2,64,w+4,8);r('#4d4a3a',x,64,w,4);r('#927956',x,64,w);
    for(let a=x+1;a<x+w-2;a+=4)r('#141c1c',a,65,2,3);
    r('#333633',x,68,w);
  }
  for(const x of [9,88,228,312,487,673,874,1117,1280,1377,1554,1711,1881,2018,2130,2263]){
    for(let i=0;i<6;i++){
      const a=x+n(25)-12,y=62+n(5),w=4+n(8);
      p('#11191a',[a-2,y+5],[a,y],[a+w-3,y-1],[a+w,y+3],[a+w-1,y+9],[a-3,y+8]);
      p('#363a31',[a-2,y+4],[a,y],[a+w-3,y-1],[a+w-1,y+2],[a+3,y+1]);
      r('#686043',a+1,y-1,2+n(3));
    }
  }
  r('#080d11',rightWall+4,0,14,84);
  // Fade the broken strata seamlessly into the empty area outside the cutaway.
  const shade=g.createLinearGradient(0,0,0,84);
  for(const [y,c] of [[0,'#080d11'],[.17,'#080d1144'],[.3,'#080d1100'],[.72,'#080d1100'],[.91,'#080d11bf'],[1,'#080d11']])shade.addColorStop(y,c);
  r(shade,0,0,g.canvas.width,84);
}
