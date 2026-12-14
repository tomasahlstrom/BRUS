'use strict';

function createMachineArt({width,console:desk,fans}){
  // Two samples per world pixel for the fine wires, scales and engraved lines.
  // Bake the painted metalwork and the light falling on it only once.
  const plate=document.createElement('canvas'),frame=document.createElement('canvas');
  plate.width=width*2;plate.height=312;
  const g=plate.getContext('2d'),p=frame.getContext('2d',{alpha:false,willReadFrequently:true});
  g.scale(2,2);
  const rng=random(1974),int=n=>Math.floor(rng()*n),pick=values=>values[int(values.length)];
  const tau=Math.PI*2;
  const lamps=[],meters=[],scopes=[],reels=[],dust=[];
  const ink='#090f10',steel='#485652',rim='#889181',brass='#ba9258';
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const stroke=(c,w,...pts)=>line(g,c,w,pts);
  const glow=(x,y,r,v,c)=>workshopGlow(g,x,y,r,v,c);
  function wash(x,y,w,h,colors,horizontal=false){
    const l=g.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
    colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));
    fill(x,y,w,h,l);
  }
  function disc(x,y,r,c,ctx=g){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function label(x,y,text,size,color){
    g.fillStyle=color;g.textAlign='center';g.font='bold '+size+'px monospace';g.fillText(text,x,y);
  }
  function plateBox(x,y,w,h,front=steel){
    fill(x-1,y-1,w+2,h+2,ink);fill(x,y,w,h,front);
    fill(x,y,w,.5,'#f1eec654');fill(x,y,.5,h,'#edecbf35');
    fill(x,y+h-1,w,1,'#060d0e80');fill(x+w-1,y,1,h,'#050a0c70');
  }
  function vents(x,y,w,n){
    for(let i=0;i<n;i++){
      fill(x,y+i*2,w,1.5,'#73817580');
      fill(x,y+i*2,w,1,'#081011');
    }
  }
  function cable(a,b,c,d,thick,color){
    g.beginPath();g.moveTo(...a);g.bezierCurveTo(...b,...c,...d);
    g.strokeStyle='#030808c9';g.lineWidth=thick+1;g.stroke();
    g.strokeStyle=color;g.lineWidth=thick;g.stroke();
  }
  function hanging(x,y,ex,ey,drop,c,t=1){
    const bottom=Math.max(y,ey)+drop;
    cable([x,y],[x+1,bottom],[ex-2,bottom],[ex,ey],t,c);
  }
  function light(x,y,w,green=false){
    for(const xx of [x-w*.36,x+w*.36])fill(Math.round(xx),0,1,y,ink);
    fill(x-w/2-2,y-2,w+4,3,'#0e1919');fill(x-w/2-1,y-2,w+2,.5,steel);
    fill(x-w/2,y,w,1.5,green?'#bcfff1':'#ffe6ad');
    glow(x,y,w,.29,green?'#73fdea74':'#ffb351a0');
    glow(x,y+15,w*2,1.3,green?'#86e7d328':'#ffbc5f29');
    poly(g,green?'#8eeee311':'#ffd7880e',[[x-w/2,y+1],[x+w/2,y+1],[x+w*1.6,y+65],[x-w*1.6,y+65]]);
  }

  // Concrete shell: shuttering joints, rust runs, service pipes and cable trays.
  wash(0,0,width,122,['#0d191b','#344846','#233536','#10191a']);
  for(let x=0;x<width;x+=46){
    fill(x,0,1,118,'#0b1919');fill(x+1,0,1,116,'#60796b54');
    for(let y=8;y<118;y+=29){
      fill(x,y,46,.5,'#080e10a0');
      for(const dx of [3,42])fill(x+dx,y+3,1,1,'#131f21');
    }
    for(let j=0;j<20;j++)fill(x+int(45),int(86),1+int(4),int(38),pick(['#14242137','#09101033','#995b331f']));
  }
  for(const y of [6,12,105]){
    wash(0,y,width,5,[ink,'#50615b','#303b38','#152321',ink]);
    for(let x=18;x<width;x+=43)plateBox(x,y-1,2,7,'#394945');
  }
  for(let x=0;x<width;x+=138){
    for(let i=0;i<5;i++)hanging(x-6,4+i,x+137,1,9+int(24),pick(['#122121','#11191a','#43362a']),.7+int(3)*.5);
    plateBox(x+2,0,6,118,'#182729');
    for(let y=12;y<117;y+=17)fill(x+3,y,3,1,steel);
  }
  for(let i=0;i<16400;i++)fill(int(width),int(120),.5+int(3),.5,i%2?'#07121338':'#93ab9314');

  // Scuffed, waxed floor and inset drainage channel.
  wash(0,116,width,40,['#0a1112','#344442','#263637','#162428','#061012']);
  for(let y=123;y<150;y+=11){
    fill(0,y,width,.5,'#0d1a1b');
    for(let x=(y%3)*16;x<width;x+=51)stroke('#132122',.6,[x,y],[x+4,y+11]);
  }
  for(let x=0;x<width;x+=16){
    fill(x,121,12,1,'#b390525c');fill(x,144,14,2,'#0d1314');
    for(let i=0;i<7;i++)fill(x+i*2,144,.5,2,'#324444');
  }
  for(const x of [30,89,154,223,297,362,469,568,631,738,819,937,1021]){
    const warm=x!==154&&x!==469&&x!==631;
    glow(x,126,42,.49,warm?'#ffbf6a3b':'#6decc051');
    for(let i=0;i<84;i++){
      const y=int(24);
      fill(x+(rng()-.5)*(20+y*.9),120+y,int(9)+.5,.5,warm?'#ffd69b1c':'#94faca19');
    }
  }
  for(let i=0;i<4100;i++)fill(int(width),117+int(38),.5+int(6),.5,i%2?'#050d124d':'#acbea123');

  // Matching deep steel sill, warm light spilling through from the workshop.
  plateBox(8,60,43,59,'#283737');plateBox(11,63,37,55,'#56605a');
  fill(14,65,31,53,'#091113');wash(18,68,26,49,['#392e22','#161b18','#070e0f'],true);
  fill(14,66,2,51,'#8e7753');fill(13,116,33,2,'#827458');
  for(const y of [70,85,101])plateBox(10,y,3,7);
  for(let i=0;i<7;i++)fill(19+i*3.5,66,1.5,1.5,brass);
  fill(23,58,14,2,'#ffcb71');glow(30,60,23,.9,'#ffb34672');
  poly(g,'#f9b25114',[[16,118],[44,118],[64,150],[6,150]]);
  plateBox(46,86,6,11);fill(48,88,2,2,'#a4ce85');
  label(30,56,'01',6,'#a0a999');
  for(const x of [17,21,25,29,33,37,41]){
    fill(x,39,2,10,ink);fill(x,39,.5,10,steel);
  }

  function knob(x,y,s=1){
    disc(x+.4,y+.7,1.7*s,'#040a0bc5');
    disc(x,y,1.6*s,'#899083');disc(x,y+.25,1.55*s,'#0b1415');
    disc(x,y,1.15*s,'#232e2e');
    const a=2.45+rng()*4.55;
    stroke('#e2d5a5',.55,[x,y],[x+Math.cos(a)*1.5*s,y+Math.sin(a)*1.5*s]);
  }
  function led(x,y,green=false){
    fill(x-.5,y-.5,2.5,2,ink);
    fill(x,y,1.5,1,green?'#3c6551':'#793426');
    lamps.push({x,y,green,phase:rng()*tau,speed:.8+rng()*3});
  }
  function meter(x,y,w=13){
    plateBox(x,y,w,8,'#292e29');
    wash(x+1,y+1,w-2,5,['#c58944','#ffe7a4','#d29c50']);
    for(let i=0;i<7;i++)fill(x+2+(w-4)*i/6,y+1.6+Math.abs(i-3)*.3,.55,1,i<5?'#634632':'#ae3f23');
    glow(x+w/2,y+3,w,.7,'#ffb0413b');
    meters.push({x:x+w/2,y:y+6,phase:rng()*tau});
  }
  function scope(x,y,w,h){
    plateBox(x-1,y-1,w+2,h+2,'#63746a');
    fill(x,y,w,h,ink);fill(x+1,y+1,w-2,h-2,'#123b30');
    for(let i=2;i<w-1;i+=3)fill(x+i,y+1,.5,h-2,'#34644998');
    for(let i=2;i<h-1;i+=3)fill(x+1,y+i,w-2,.5,'#34644998');
    scopes.push({x,y,w,h,phase:rng()*tau});glow(x+w/2,y+h/2,w,.7,'#6cec8d26');
  }
  function patch(x,y,ex,ey,drop,c){
    hanging(x,y,ex,ey,drop,c,.95);
    for(const [a,b] of [[x,y],[ex,ey]]){
      disc(a,b,1.35,ink);disc(a,b,.85,'#ab9e77');fill(a-.5,b,1,2.5,c);
    }
  }
  const cords=['#ad5032','#ac8c46','#496e68','#202427','#813e2b','#a66a31','#28302e'];
  function moduleBank(x,y,n,rows){
    plateBox(x-2,y-3,n*14+4,rows*23+6,'#273332');
    for(let j=0;j<rows;j++){
      const top=y+j*23;
      for(let i=0;i<n;i++){
        const left=x+i*14;
        plateBox(left,top,13.5,22,pick(['#566057','#434f4a','#657068','#293637','#3f4844']));
        fill(left+1,top+1,11,2,ink);fill(left+3,top+1.5,6,.5,'#bbba9d');
        if(rng()<.24){
          knob(left+6.5,top+8,2);
          for(let k=0;k<5;k++)fill(left+2+k*2,top+12,1,.5,brass);
        }else{
          for(const dy of [6,11])for(const dx of [3.5,9.5])knob(left+dx,top+dy);
        }
        for(const dy of [15,19])for(const dx of [3,6.5,10]){
          disc(left+dx,top+dy,1.2,'#a1a48e');disc(left+dx,top+dy,.9,ink);
        }
        if(rng()>.3)led(left+10,top+15,rng()>.65);
      }
    }
    // Drape the patch leads over the complete rack, including the row below.
    for(let j=0;j<rows;j++){
      const top=y+j*23;
      for(let i=0;i<n+1;i++){
        const a=int(n),b=(a+1+int(Math.min(n-1,3)))%n;
        patch(x+3+a*14,top+15+4*int(2),x+6.5+b*14,top+19,5+int(j===rows-1?6:23),pick(cords));
      }
    }
  }
  function cabinet(x,y,w){
    glow(x+w*.5,117,w*.8,.095,'#030909fe');
    poly(g,'#0c1416',[[x-5,y+5],[x,y],[x,118],[x-5,115]]);
    fill(x,y,w,118-y,'#101819');
    for(const xx of [x,x+w-4]){
      wash(xx,y,4,117-y,['#252520','#855536','#573825','#171b18'],true);
      for(let j=y+4;j<116;j+=16)fill(xx+1,j,1,1,'#b49964');
    }
    fill(x,y,w,1,'#9b7953');
    fill(x+4,114,w-8,3,'#1b2423');
    vents(x+5,109,w-10,3);
  }
  function valve(x,y,h){
    // Glass power triode with ceramic base and an orange heater.
    plateBox(x-5,y-4,10,4,'#42382a');
    wash(x-4,y-h,8,h-4,['#1e2c29','#78857a','#242c27','#4f5c52','#101917'],true);
    fill(x-3,y-h+1,6,h-6,'#311f18');fill(x-2.5,y-h+2,.5,h-8,'#cfb987');
    for(let i=6;i<h-2;i+=2)fill(x-2,y-i,4,.5,'#b56534');
    fill(x-.5,y-h+4,1,h-10,'#ffc471');glow(x,y-h*.51,8,1.5,'#ff76216a');
    plateBox(x-2,y-h-2,4,2,'#685440');
  }
  function piano(x,y,w){
    poly(g,'#0b1212',[[x+4,y],[x+w-4,y],[x+w,y+8],[x+w,118],[x,118],[x,y+8]]);
    for(const dx of [1,w-5])plateBox(x+dx,y+8,4,116-y-6,'#6a422c');
    poly(g,'#625f50',[[x+4,y],[x+w-4,y],[x+w,y+8],[x,y+8]]);
    for(let i=0;i<w-9;i+=3){
      fill(x+5+i,y+1,2,3,ink);fill(x+5+i,y+1.5,1.5,1,i%4?'#b4aa84':'#ff8845');
    }
    fill(x+3,y+5,w-6,4,ink);
    for(let i=0;i<(w-10)/1.5;i++){
      fill(x+5+i*1.5,y+5,1.3,3.8,'#ded1ab');
      if(![2,6].includes(i%7))fill(x+6+i*1.5,y+5,.85,2.5,ink);
    }
    fill(x,y+9,w,1,'#b17648');fill(x+6,116,w-12,1,steel);
    for(let i=0;i<3;i++)fill(x+w*.5+i*2,115,1,2,brass);
  }

  // Main instrument. Raised central phase display between two tube-loaded banks.
  const cx=desk.x,cy=56;
  for(const s of [-1,1]){
    const x=s<0?59:185;
    for(let i=0;i<4;i++){
      const ax=cx+s*(44+i*10);
      cable([ax,40],[ax,10],[ax+s*18,16],[ax+s*22,-4],2,'#262826');
    }
    cabinet(x,43,64);
    for(let i=0;i<4;i++)valve(x+14+i*12,43,13+(i===1||i===2?5:0));
    moduleBank(x+4,65,4,2);
    plateBox(x+4,46,56,16,'#3f4a44');
    scope(x+7,49,21,10);
    for(let k=0;k<2;k++){
      meter(x+31+k*14,48,12);
      for(let j=0;j<3;j++)led(x+32+k*14+j*3,58,j===2);
    }
    const edge=s<0?51:250;
    for(let i=0;i<3;i++){
      const px=edge+i*2;
      wash(px,34+i*3,2,81-i*3,['#161c1d','#947046','#232a25'],true);
      for(const y of [42,75,97])fill(px-.5,y,3,2,'#505044');
    }
    const ax=cx+s*24;
    for(let i=0;i<3;i++)hanging(ax+s*2*i,32,ax+s*10,66+i*6,10,'#251d15',1.8);
    lampAssembly(ax,31);
    light(x+32,16,24);
  }
  function lampAssembly(x,y){
    fill(x-2,y-18,4,18,'#2d3431');
    for(let i=0;i<5;i++){
      plateBox(x-5,y-3-i*3,10,1.5,'#736b55');
      fill(x-4,y-3-i*3,5,.5,'#c7af84');
    }
    disc(x,y-20,3,'#222820');disc(x-.5,y-20.5,2,'#96805c');
    cable([x,y-22],[x,-6],[x+10,9],[x+23,-5],1,'#282824');
  }
  cabinet(cx-30,31,60);
  plateBox(cx-27,33,54,46,'#434e47');
  for(const s of [-1,1]){
    const x=cx+s*23;
    vents(x-2,36,4,6);
    for(let j=0;j<4;j++)led(x-1,52+j*4,j===1);
    knob(x,72,1.65);
    meter(cx+(s<0?-25:2),82,23);
    for(let i=0;i<5;i++)knob(cx+s*(4+i*5),95,1.1);
  }
  for(const [r,c] of [[21.5,ink],[20.5,'#9b9d82'],[20,'#515a50'],[18,'#101616'],[16.5,'#387258'],[16,'#09291e']])disc(cx,cy,r,c);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    disc(cx+Math.cos(a)*19,cy+Math.sin(a)*19,.72,ink);
  }
  glow(cx,cy,16,1,'#32a06285');
  for(let i=-12;i<=12;i+=4){
    const l=Math.sqrt(15*15-i*i);
    fill(cx+i,cy-l,.5,l*2,'#70cc8c53');fill(cx-l,cy+i,l*2,.5,'#70cc8c53');
  }
  glow(cx,cy,40,.98,'#67ff9933');
  plateBox(cx-18,23,36,8,'#202b29');label(cx,29,'B R U S',6,'#cfbe93');
  for(const s of [-1,1]){
    const x=cx+s*32;
    patch(x,65,x+s*20,84,21,cords[s+1]);
    patch(x+s*4,80,x-s*7,98,15,cords[s+3]);
    patch(x+s*8,80,x+s*15,84,27,cords[s+5]);
  }
  piano(cx-31,desk.y-10,62);
  for(let i=0;i<3;i++){
    cable([111+i*2,107],[115+i*4,129],[59-i*9,108],[51-i*2,126],1.3,'#1b211e');
    cable([51-i*2,126],[48,135],[91,126+i*2],[94+i*8,156],1.2,i===1?'#59452b':'#1c2523');
  }

  // Resonator ranks. Different lengths, copper collars and return feeds.
  for(let i=0;i<15;i++){
    const x=267+i*9,y=16+Math.round(34*Math.abs(Math.sin(.27*i+.35)));
    wash(x,y,7,90-y,['#0d181b','#556057','#95a18c','#505d55','#172324'],true);
    for(const dy of [0,8,39])plateBox(x-.5,y+dy,8,2,'#775638');
    fill(x+1.5,y+3,4,3,ink);
    cable([x+3,79],[x,36],[x-8,43],[x-15,44],.65,'#352f26');
  }
  for(let i=0;i<3;i++){
    const x=258+i*50;
    cabinet(x,57,50);
    moduleBank(x+4,66,3,2);
    for(let j=0;j<7;j++)led(x+6+j*6,60,j%3===0);
  }
  light(327,17,29,true);

  // Recessed blower housings and elevated maintenance gallery.
  for(const x of fans){
    plateBox(x-19,61,38,43,'#394945');
    disc(x,81,18,ink);disc(x,81,16,'#273b3b');disc(x,81,15,'#0c191c');
    for(let i=0;i<4;i++)fill(x-10+i*6,101,4,1,ink);
    glow(x,85,31,1,'#7eb0a922');
  }
  for(const x of [421,1045]){
    for(let i=0;i<7;i++)fill(x+i*15,34,1,20,steel);
    for(const y of [34,43,53])fill(x,y,90,1,'#83907b');
    plateBox(x,54,92,4,'#27312e');
    label(x+46,30,'02',16,'#84948a');
    for(let i=0;i<16;i++)fill(x,38+i*5,10,1,'#798277');
    for(const dx of [0,10])plateBox(x+dx,35,1.5,82,'#645a43');
    light(x+56,10,23,true);
  }

  function tape(x,y){
    plateBox(x,y,45,38,'#686d60');
    for(const i of [11,33]){
      disc(x+i,y+12,10.5,ink);disc(x+i,y+12,9.5,'#858976');
      disc(x+i,y+12,7,'#363931');disc(x+i,y+12,2,brass);
      reels.push([x+i,y+12]);
    }
    stroke(ink,1,[x+3,y+15],[x+14,y+26],[x+31,y+26],[x+41,y+15]);
    for(const i of [13,31])disc(x+i,y+25,2,'#242b27');
    plateBox(x+15,y+24,14,4,'#303a37');
    for(let i=0;i<6;i++)fill(x+6+i*4,y+31,3,3,i===2?'#b04630':'#d2c19c');
    knob(x+37,y+32,2);
  }
  for(const x of [526,582,638]){
    cabinet(x,27,55);
    tape(x+5,31);
    moduleBank(x+6,88,3,1);
    meter(x+6,74,14);meter(x+22,74,14);knob(x+43,78,2.4);
    for(let i=0;i<3;i++)hanging(x+6+i*6,26,x+34+i*5,3,14,'#1d2827',1.3);
  }
  light(556,12,25);light(662,12,25);
  for(const x of [699,763]){
    cabinet(x,45,64);
    moduleBank(x+4,50,4,2);
    plateBox(x+4,97,56,15,'#525850');
    for(let i=0;i<10;i++){
      fill(x+8+i*5,99,1,10,ink);fill(x+7+i*5,99+int(9),3,2,brass);
    }
    lampAssembly(x+31,44);
  }
  piano(731,101,62);
  light(758,11,24);
  // High-voltage conversion plant. One scorched bay with ruptured insulation.
  for(let i=0;i<4;i++){
    const x=841+i*48;
    cabinet(x,55,47);
    for(let j=0;j<3;j++){
      const ax=x+9+j*14;
      lampAssembly(ax,54);
      hanging(ax,34,ax+35,7,12,'#231d18',1.5);
    }
    plateBox(x+4,57,39,54,'#46544f');
    meter(x+7,60,15);meter(x+25,60,15);
    vents(x+7,71,33,6);
    for(let j=0;j<4;j++){
      plateBox(x+8+j*8,88,5,16,'#141c1a');
      fill(x+8+j*8,92,5,4,j===3?'#ae442f':'#847259');
      led(x+10+j*8,86);
    }
    label(x+23,109,'380 V',4,'#d7c08a');
  }
  for(let i=0;i<130;i++){
    const x=917+(rng()-.5)*35;
    glow(x,37+int(53),2+int(15),1.6,'#0a0a0975');
  }
  for(let i=0;i<6;i++){
    const x=900+i*5;
    cable([x,29],[x-11,48],[x+14,63],[x+4,65+i*4],1.5,'#342b24');
    fill(x+4,65+i*4,.5,2,'#ae7757');
  }
  light(868,17,19);light(995,16,25);
  for(let i=0;i<8;i++){
    const x=240+int(779);
    hanging(x,110,x+33+int(40),114,9+int(7),'#212828',1.25);
  }
  plateBox(1089,0,15,153,'#192527');
  wash(1070,0,34,156,['#03070700','#030708ef'],true);
  wash(0,0,15,156,['#030708ef','#03070700'],true);
  wash(0,0,width,23,['#020609bc','#04090900']);
  wash(0,137,width,19,['#01080a00','#010607ed']);
  for(let i=0;i<23600;i++)fill(int(width),int(156),.5+int(2),.5,i%2?'#06060621':'#f7d29c0e');
  for(let i=0;i<220;i++)dust.push([rng()*width,rng()*132,rng()*tau]);

  // Light travels from the manual out to the tape decks and converter bays.
  // Read the sequencer transport directly, even on a missed animation frame.
  function energize(t,left,right){
    const calm=reducedIntroMotion;
    if(calm)t=15;
    const visible=x=>x>left-35&&x<right+35;
    const ramp=(a,b)=>clamp((t-a)/(b-a),0,1);
    const decay=(age,rate)=>age<0?0:Math.exp(-age*rate);
    const blink=(start,span)=>Math.max(0,1-Math.abs(t-start)/span);
    const ignition=ramp(4.35,5.25);
    if(!ignition)return;
    const phase=t%modularBar;
    const pulse=calm?.4:Math.max(...modularBeats.map(beat=>decay(phase-beat,6)));
    const beat=calm?.4:decay(phase%.6,4);
    const flare=decay(t-7.2,1.65)+.65*decay(t-9.6,2.1);
    const flicker=.65*blink(5.32,.11)+.34*blink(5.62,.12)+.77*blink(7.06,.17)+.45*blink(8.97,.16);
    const energy=x=>ramp(4.48+Math.abs(x-762)*.011,4.92+Math.abs(x-762)*.011);
    const ring=x=>decay(t-4.8-Math.abs(x-762)*.011,2.2);
    const gleam=(x,y,r,v,color,alpha)=>{
      p.globalAlpha=clamp(alpha,0,1);
      workshopGlow(p,x,y,r,v,color);
    };
    p.save();
    p.globalAlpha=ignition*(.24+.11*(1-ramp(7.8,11.8)))+.46*flicker;
    p.fillStyle='#02090f';p.fillRect(left,0,right-left,156);
    p.globalCompositeOperation='lighter';

    // Tungsten fittings, cool pilot lights and streaks in the polished floor.
    for(const x of [91,154,217,327,477,556,610,662,730,794,868,940,995,1060]){
      if(!visible(x))continue;
      const e=energy(x),cold=x===154||x===327||x===610||x===794||x===940;
      const color=cold?'#56ecccab':'#ff993caa';
      const power=e*(.28+beat*.24+flare*.27)+.49*ring(x);
      gleam(x,73,55,1.24,color,power*.76);
      gleam(x,119,38,.22,color,power);
      gleam(x,132,34,.48,color,power*.82);
      p.fillStyle=cold?'#78f8ea':'#ffc383';
      for(let j=0;j<21;j++){
        p.globalAlpha=.21*power*(1-j/24);
        p.fillRect(x+Math.sin(j*31+x)*(3+j*.52),121+j,3+(j*13%9),.55);
      }
    }
    for(const [x,y,w] of [[91,16,24],[217,16,24],[327,17,29],[477,10,23],[556,12,25],[662,12,25],[758,11,24],[868,17,19],[995,16,25]]){
      if(!visible(x))continue;
      const hot=energy(x)*(.32+.45*beat+.66*flare)*(1-flicker);
      gleam(x,y,w*1.6,.24,'#ffc177c4',hot);
      gleam(x,y+21,w*2,1.1,'#ffb47555',hot);
      p.globalAlpha=hot*.12;
      poly(p,'#ffcb8b',[[x-w/2,y+1],[x+w/2,y+1],[x+w*1.8,119],[x-w*1.8,119]]);
    }
    for(const {x,y,green,phase:offset} of lamps){
      if(!visible(x))continue;
      const hit=energy(x)*(.16+.84*decay((phase+offset*.22)%.6,7)+.42*pulse);
      gleam(x+.5,y,6,.86,green?'#71ffbfdf':'#ff762fd9',hit);
      rect(p,green?'#c5ffe1':'#ffcc7c',x,y,1.5,1.1);
    }
    for(const {x,y} of meters){
      if(visible(x))gleam(x,y-3,13,.52,'#ffaf5eac',energy(x)*(.36+.52*pulse));
    }
    for(const [x,y] of reels){
      if(visible(x))gleam(x,y,13,1,'#ffbd624f',energy(x)*(.25+.55*beat));
    }

    // The banks answer one another in amber and sea green.
    for(const [i,x] of [699,763].entries()){
      if(!visible(x))continue;
      const color=i?'#57e5bb':'#ff983e';
      const power=energy(x)*(.42+.33*pulse+.3*flare)*(1-.28*ramp(10,12));
      for(let n=0;n<4;n++){
        const xx=x+10+n*14;
        const level=decay((phase+(3-n)*.15+i*.3)%.6,5);
        gleam(xx,62,18,1.75,color+'94',power*(.35+level));
        // Put the moving pilot lamps in the engraved bezels, behind
        // the cables and above the two rows of knobs.
        for(const y of [51,74]){
          for(let k=0;k<5;k++){
            p.globalAlpha=power*(level*5>k?.98:.15);
            rect(p,k===4?'#ff8b45':color,xx-5+k*2,y,1.5,1.5);
          }
        }
      }
      gleam(x+31,24,17,1.25,color+'80',power);
      p.save();p.globalCompositeOperation='source-over';p.globalAlpha=energy(x);
      for(let j=0;j<10;j++){
        const xx=x+8+j*5;
        if(xx>=730&&xx<=794)continue; // The keyboard is in front of these faders.
        const yy=99+Math.round(4+4*Math.sin(t*3+j*.84+i));
        rect(p,'#28332e',xx-1,99,3,10);rect(p,ink,xx,99,1,10);
        rect(p,'#140f0b',xx-1,yy+1,3,2);rect(p,color,xx-1,yy,3,1.5);
      }
      p.restore();
    }
    for(const start of [123,731]){
      if(!visible(start))continue;
      for(const [i,note] of modularBeats.entries()){
        const xx=start+7+[0,6,9,13,18,24][i]*1.8;
        const key=decay(phase-note,5)*energy(start+30)*(1-.6*ramp(10,12));
        gleam(xx,108,8,.95,'#ffd484d9',key);
        rect(p,'#ffb561',xx,106,2,4);
      }
    }
    if(visible(cx))gleam(cx,cy,34,1,'#78ff9ea9',energy(cx)*(.4+pulse*.38));
    // A brief corona on the damaged insulation, then falling embers.
    if(!calm&&visible(915)){
      for(const [start,x,y] of [[6.45,906,58],[7.2,916,70],[9.6,925,78]]){
        const age=t-start;
        if(age<0||age>1.3)continue;
        gleam(x,y,36,.95,'#84ceffff',decay(age,9));
        if(age<.19){
          const bolt=[];
          for(let j=0;j<=12;j++)bolt.push([x-9+j*1.5,y-7+j+Math.sin(j*19+Math.floor(age*30))*2]);
          line(p,'#a5e5ff86',2.1,bolt);line(p,'#fffada',.75,bolt);
        }
        for(let j=0;j<22;j++){
          const dx=Math.cos(j*16)*age*(13+j),dy=age*(age*64-(j*19%34));
          if(y+dy>119)continue;
          p.globalAlpha=clamp(1.3-age*(1+j%4*.3),0,1);
          line(p,j%3?'#ffa23b':'#ffedb9',.62,[[x+dx,y+dy],[x+dx*.94,y+dy-age*3]]);
        }
      }
    }
    p.restore();
    // Pull down the bright console behind the actors in the close two-shot.
    if(t>10&&visible(762)){
      p.save();
      gleam(765,106,65,.66,'#030b0ed4',.66*ramp(10,12)*(1-.45*ramp(23,26)));
      p.restore();
    }
  }

  function movingParts(t,left,right,age,score){
    const power=score==null||reducedIntroMotion?0:clamp((score-4.5)/2.7,0,1);
    const beat=power*Math.exp(-5*(score%.6));
    const visible=x=>x>left-28&&x<right+28;
    for(const x of fans){
      if(!visible(x))continue;
      p.save();p.translate(x,81);p.rotate(t*1.35);
      for(let i=0;i<6;i++){
        p.rotate(tau/6);
        poly(p,'#435753',[[1,-1],[9,-7],[13,-6],[14,0],[4,2]]);
      }
      p.restore();
      disc(x,81,3,ink,p);disc(x,81,2,steel,p);
      for(let j=-12;j<=12;j+=3){
        const l=Math.sqrt(225-j*j);
        line(p,'#0b1515',.8,[[x+j,81-l],[x+j,81+l]]);
      }
    }
    for(const [x,y] of reels){
      if(!visible(x))continue;
      for(let i=0;i<3;i++){
        const a=t*.66+power*(score-4.5)*2.1+x+tau*i/3;
        disc(x+Math.sin(a)*5.5,y+Math.cos(a)*5.5,2.4,ink,p);
      }
    }
    for(const {x,y,phase} of meters){
      if(!visible(x))continue;
      const a=(.48*Math.sin(t*2+phase)+.16*Math.sin(t*6+phase*2))*(1-power*.74)+beat*1.22-.48*power;
      line(p,'#392318',.7,[[x,y],[x+Math.sin(a)*5,y-Math.cos(a)*4.5]]);
    }
    for(const {x,y,w,h,phase} of scopes){
      if(!visible(x))continue;
      const points=[];
      for(let i=1;i<w-1;i+=.5)points.push([x+i,y+h/2+Math.sin(i*.65+t*3+phase)*(h*.27+Math.sin(t+phase)*.7)]);
      line(p,'#82fa9d',.72,points);
    }
    for(const {x,y,green,phase,speed} of lamps){
      if(!visible(x)||Math.sin(t*speed+phase)<-.26)continue;
      rect(p,green?'#b4fa96':'#ff9640',x,y,1.5,1);
      workshopGlow(p,x+.5,y+.5,4,.9,green?'#97ff6846':'#ff782d63');
    }
    if(visible(cx)){
      // The X/Y display is an analogue Lissajous figure with drifting phase.
      const curve=[];
      for(let i=0;i<=128;i++){
        const a=tau*i/128;
        curve.push([cx+11*Math.sin(2*a+t*.34+power*Math.sin(5*a+score*2)),cy+9*Math.sin(3*a+.26*Math.cos(t)+power*Math.cos(4*a+score))]);
      }
      line(p,'#60ff864a',2,curve);line(p,'#b1ffb7',.77,curve);
      workshopGlow(p,cx,cy,21,1,'#67ff991d');
    }
    if(age<.36)workshopGlow(p,clamp((left+right)*.5,50,width-50),83,88,.75,'#ffc471'+
      Math.round(24*(1-age/.36)).toString(16).padStart(2,'0'));
    for(const [x,y,a] of dust){
      if(visible(x))rect(p,'#e6dea854',x+Math.sin(t*.31+a)*4,(y+t*(.5+a*.23))%127,.5,.5);
    }
  }

  return (view,camera,john,time,age,ralph,score)=>{
    const x=Math.max(0,Math.round(camera.x*2)/2);
    const w=Math.min(width-x,Math.ceil(camera.w)+1);
    if(frame.width!==w*2){frame.width=w*2;frame.height=312;}
    p.setTransform(2,0,0,2,-x*2,0);
    p.drawImage(plate,x*2,0,w*2,312,x,0,w,156);
    movingParts(reducedIntroMotion?0:time,x,x+w,reducedIntroMotion?1:age,score);
    if(score!=null)energize(score,x,x+w);
    if(ralph.x>=x-10&&ralph.x<=x+w+10)drawRalph(p,ralph);
    workshopGlow(p,john.x,john.y,12,.23,'#030909bb');
    drawJohn(p,johnPose(john,time));
    view.drawImage(frame,x,0,w,156);
  };
}

// Ralph's sprite shares John's foot anchor, eight directions and 18-pixel
// silhouette. Local half-pixels use the same grid as the instrument details.
function drawRalph(g,actor){
  const {x,y,north,side,profile}=avatarPose(actor);
  const t=reducedIntroMotion?0:actor.time;
  const working=actor.state==='working',turning=actor.state==='turning';
  const pivot=turning?actor.turn:1;
  const back=turning?pivot<.5:north;
  const narrow=turning?pivot>.68:profile;
  const stride=actor.moving?Math.sin(actor.phase):0;
  const breath=(!actor.moving&&!turning&&Math.sin(t*1.7)>.57) ? .5 : 0;
  const cloth='#a76637',shade='#643e2a',seam='#d19556',skin='#c18b68',hair='#493b32',dark='#202629';
  g.save();
  g.translate(x,y);
  g.scale(side<0?-1:1,1);
  const box=(x,y,w,h,c)=>{
    g.fillStyle=c;
    g.fillRect(Math.round(2*x)/2,Math.round(2*y)/2,w,h);
  };
  poly(g,'#070e12a6',[[-6,0],[-1,-3],[6,-1],[7,1],[0,2],[-5,1]]);
  for(const sign of [-1,1]){
    const foot=sign*((narrow?1:2)+stride);
    const lift=Math.max(0,sign*stride);
    box(foot-1,-5,2.5,4-lift,sign===1?'#465051':'#2a373b');
    box(foot-1,-1.5-lift,3,1.5,dark);
    box(foot-.5,-1-lift,2.5,.5,'#947960');
  }

  // A small reach, a twist, then a pause to check the panel.
  const cycle=actor.workTime%5.8;
  const reach=Math.min(1,cycle*2.5,Math.max(0,(2.5-cycle)*2.5));
  const lift=reach*(working?1:Math.max(0,1-pivot*2));
  const lean=lift*.5;
  const shoulder=narrow?2:3;
  g.translate(lean,-breath);
  box(-shoulder,-11,2*shoulder+1,7,shade);
  box(-shoulder,-10.5,2*shoulder,5.5,cloth);
  box(-shoulder,-11,2*shoulder,1,seam);
  box(-shoulder,-6,2*shoulder,1,'#84502f');
  if(back){
    box(-2.5,-9.5,5,.5,'#824b2e');
    box(-1,-10,2,1.5,shade);
    box(-2,-8,1,2.5,'#bb7946');
  }else{
    const front=narrow?1:0;
    box(front-1,-11,2,6,'#29393a');
    box(front-1.5,-10.5,.5,5.5,seam);
    box(front,-11,1,1,'#c4b799');
    if(!narrow){
      box(-3,-8.5,1.5,1.5,shade);
      box(-2.5,-9.5,.5,1.5,'#d7cba7');
    }
  }
  for(const sign of [-1,1]){
    if(narrow&&sign===1)continue;
    const ax=narrow?-1:sign*3.5;
    const adjusting=sign===1?lift:0;
    const wrist=cycle>.5&&cycle<2?Math.sin(actor.workTime*8)*.5:0;
    const ex=ax+sign*(.5+adjusting)+stride*sign;
    const hand=ex+sign*(.5+adjusting)+wrist*adjusting;
    const hy=-5.5-adjusting*8-(back&&sign===-1?2:0);
    const elbow=-7-adjusting*2.5;
    line(g,shade,2.5,[[ax,-10],[ex,elbow]]);
    line(g,cloth,1.5,[[ax,-10],[ex,elbow]]);
    line(g,'#966146',1.5,[[ex,elbow],[hand,hy]]);
    box(ex-1,elbow-1,2,1,'#deb579');
    box(hand-.75,hy-1,1.5,2,skin);
  }

  // The head moves first. Silver temples, wire frames and a day-old beard.
  const headBack=turning?pivot<.28:north;
  const headSide=turning?pivot>.25:profile;
  const tilt=working||pivot<.2?(cycle>3.7&&cycle<4.8?-1:0):side?1:0;
  g.translate(tilt,(working||pivot<.36) ? .5 : 0);
  box(-3,-17,6,6,hair);
  box(-2.5,-18,4,1.5,'#705644');
  box(.5,-18.5,1.5,1,'#96765a');
  box(-3.5,-16.5,1,2,'#76614e');
  box(-2,-17.5,2,.5,'#9b795a');
  box(-3,-14,6,1,'#968570');
  if(headBack){
    box(-2.5,-15,5,3,hair);
    box(-2,-12,4,1,'#705343');
    box(-1.5,-11,3,.5,skin);
  }else{
    const left=headSide?0:-2;
    const faceWidth=headSide?3:4;
    box(left,-16,faceWidth,4.5,skin);
    box(left,-12.5,faceWidth,1.5,'#805b43');
    box(left+.5,-11,2,.5,'#594837');
    box(left+1,-12.5,1.5,.5,'#684838');
    box(headSide?3:-.5,-13.5,1,1,'#e1a47a');
    if(headSide){
      box(-2,-15,3,.5,dark);
      box(-1.5,-14,1.5,1.5,skin);
      box(-2.5,-15.5,1,.5,'#a1937e');
    }else box(-1,-15,2,.5,dark);
    for(const lens of headSide?[1]:[-2.5,.5]){
      box(lens,-15,2,1.5,dark);
      box(lens+.5,-14.5,1,.5,t%4.7>4.53?shade:'#cbd0af');
      box(lens,-13.5,1.5,.5,'#97664b');
    }
  }
  g.restore();
}
