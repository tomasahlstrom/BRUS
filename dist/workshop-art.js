'use strict';

function workshopGlow(ctx,x,y,radius,vertical,color){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,vertical);
  const gradient=ctx.createRadialGradient(0,0,0,0,0,radius);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=gradient;
  ctx.fillRect(-radius,-radius,radius*2,radius*2);
  ctx.restore();
}

function createWorkshopArt(width,height,fixtures){
  const surface=document.createElement('canvas');
  surface.width=width;surface.height=height;
  const g=surface.getContext('2d');
  const rng=random(803);
  const rackScreens=[];
  rect(g,'#0c1412',0,0,width,height);
  rect(g,'#293831',13,62,width-26,92);
  rect(g,'#36443a',13,63,width-26,3);
  rect(g,'#182921',13,117,width-26,3);
  rect(g,'#28382f',13,120,width-26,34);
  rect(g,'#3b463c',13,153,width-26,33);
  rect(g,'#171f1b',13,185,width-26,3);
  rect(g,'#202d25',13,149,width-26,4);
  for(let x=28;x<width-26;x+=116){
    rect(g,'#222f28',x,65,2,84);
    rect(g,'#465046',x+2,68,1,79);
    for(let i=0;i<5;i++){
      const y=70+i*11;
      rect(g,'#53594a38',x+4,y,2,1);
    }
  }
  for(let i=0;i<490;i++){
    const x=16+Math.floor(rng()*(width-32)),y=68+Math.floor(rng()*116);
    rect(g,i%3?'#131e1940':'#73756136',x,y,1+Math.floor(rng()*(y<149?4:9)),1);
  }
  for(let i=0;i<17;i++){
    const x=26+Math.floor(rng()*(width-54)),y=70+Math.floor(rng()*35);
    rect(g,'#20352b80',x,y,3,9+Math.floor(rng()*25));
    rect(g,'#46625150',x+3,y+3,2,14);
  }
  for(const [x,y] of [[152,151],[287,178],[454,154],[594,173],[782,159]]){
    line(g,'#27332c',1,[[x,y],[x+10,y-2],[x+15,y+1],[x+22,y+1]]);
  }
  for(const [x,y] of [[109,175],[397,168],[584,178],[662,159],[837,174]]){
    poly(g,'#6b6d57',[[x,y],[x+6,y-1],[x+10,y+2],[x+2,y+3]]);
    rect(g,'#494c40',x+2,y+1,4,1);
  }

  for(const offset of [0,4]){
    line(g,'#151e19',3,[[18,80+offset],[167,80+offset],[181,85+offset],[272,85+offset],[288,80+offset],[684,80+offset],[700,86+offset],[934,86+offset]]);
    line(g,'#5b6354',1,[[18,79+offset],[167,79+offset],[181,84+offset],[272,84+offset],[288,79+offset],[684,79+offset],[700,85+offset],[934,85+offset]]);
  }
  for(const x of [49,125,252,322,601,689,814,932]){
    rect(g,'#69715f',x,78+(x>=814?6:0),3,9);
  }
  for(let i=0;i<3;i++){
    const y=139+i*3;
    const run=[[466,y],[493,y],[521,y+15],[601,y+15],[625,y+10],[803,y+10],[835,y-5],[902+i*3,y-5],[902+i*3,98]];
    line(g,'#141d19',3,run);
    line(g,'#545448',1,run.map(([x,py])=>[x,py-1]));
  }

  function box(x,y,w,h,depth,front,top,side){
    const foot=y+h;
    poly(g,side,[[x-depth,y-depth],[x,y],[x,foot],[x-depth,foot-depth]]);
    poly(g,top,[[x-depth,y-depth],[x+w-depth,y-depth],[x+w,y],[x,y]]);
    rect(g,front,x,y,w,h);
    rect(g,'#85837490',x+1,y+1,w-2,1);
    rect(g,'#19241e',x+w-2,y+2,1,h-3);
  }

  function rack(x,y,w,h,screen=true){
    workshopGlow(g,x+w/2,y+h+1,w*.86,.22,'#111a16bb');
    box(x,y,w,h,7,'#414d3e','#65735f','#242f28');
    for(let py=y+6;py<y+h-4;py+=7){
      rect(g,'#1c2821',x+3,py,w-7,5);
      for(let xx=x+6;xx<x+w-12;xx+=3)rect(g,'#666950',xx,py+2,2,1);
      rect(g,'#825840',x+w-8,py+2,2,1);
    }
    if(screen){
      rect(g,'#131d18',x+4,y+6,w-9,15);
      rect(g,'#294a34',x+6,y+8,w-13,11);
      rackScreens.push([x+6,y+8,w-13,11]);
    }
  }

  function bench(x,w,props){
    workshopGlow(g,x+w/2,156,w*.65,.16,'#111a16c0');
    for(const px of [x+3,x+w-7]){
      rect(g,'#202b25',px,139,5,17);
      rect(g,'#4e594d',px,140,1,14);
    }
    box(x,135,w,5,8,'#565646','#746d51','#353c2d');
    for(const [dx,dy,pw,ph,c] of props){
      rect(g,'#202c22',x+dx+1,dy+1,pw,ph);
      rect(g,c,x+dx,dy,pw,ph);
      rect(g,'#af98706a',x+dx+1,dy,pw-2,1);
    }
  }

  // Recess and sill of the shelter door John has just passed through.
  rect(g,'#596358',19,96,44,55);
  rect(g,'#121b18',23,99,36,53);
  rect(g,'#0b1110',25,102,31,49);
  rect(g,'#344236',57,99,3,52);
  poly(g,'#3a463d',[[19,152],[63,152],[67,155],[22,155]]);
  rect(g,'#6b7364',25,151,31,1);

  const [toggle,poster,notebook,scribble,synth,door]=fixtures;
  rack(139,109,33,45);
  rack(180,115,31,39,false);
  rack(313,107,39,48);
  rack(537,111,41,43);
  rack(585,119,30,35,false);
  rack(764,105,42,49);
  rack(826,118,30,37,false);
  box(708,134,25,20,5,'#4e4c3a','#777057','#31362a');
  for(let i=0;i<5;i++)rect(g,'#272e24',712+i*3,138,1,11);
  rect(g,'#a1784c',729,139,2,3);
  bench(notebook.x-27,70,[[6,126,11,6,'#60805d'],[19,129,9,3,'#765c45'],[47,128,12,4,'#74846b'],[58,125,3,5,'#93745c']]);
  box(notebook.x-7,127,15,4,3,'#796544','#bba879','#504734');
  rect(g,'#3f392c',notebook.x-3,126,8,1);
  bench(650,84,[[5,129,18,3,'#5a754f'],[26,128,6,5,'#944e3d'],[49,128,14,4,'#626d58'],[69,126,6,5,'#927d57']]);
  box(687,120,7,10,2,'#696b56','#a88459','#384737');
  rect(g,'#262b23',695,122,3,3);
  poly(g,'#464937',[[733,146],[741,143],[749,146],[751,155],[736,157]]);
  line(g,'#817050',1,[[738,145],[740,142],[745,143],[747,148]]);
  rect(g,'#776b51',740,151,6,2);

  rect(g,'#19241e',toggle.x-5,106,11,16);
  rect(g,'#596351',toggle.x-4,106,9,14);
  rect(g,'#26392d',toggle.x-1,109,3,6);

  rect(g,'#1d2b24',poster.x-14,99,29,25);
  rect(g,'#ae9a6f',poster.x-13,99,26,23);
  rect(g,'#63533b',poster.x-10,102,17,1);
  for(let i=0;i<3;i++){
    rect(g,'#837456',poster.x-10,107+i*4,20,2);
    for(let j=0;j<4;j++)rect(g,'#453f32',poster.x-9+j*5+(j%2?i:0),107+i*4,2,2);
  }
  for(let i=0;i<4;i++){
    const x=scribble.x-20+i*3,y=106+i*5;
    line(g,'#818779',1,[[x,y],[x+5,y],[x+7,y-2],[x+11,y],[x+19,y-1]]);
  }
  for(const [x,dx,dy] of [[scribble.x+6,-4,-1],[scribble.x+20,3,-4]]){
    rect(g,'#778172',x-4,111,9,1);
    rect(g,'#778172',x-5,112,1,7);
    rect(g,'#778172',x+5,112,1,7);
    rect(g,'#778172',x-4,119,9,1);
    line(g,'#a5a58e',1,[[x,116],[x+dx,116+dy]]);
  }
  bench(synth.x-43,87,[]);
  box(synth.x-34,116,69,18,10,'#505648','#787759','#2c3529');
  rect(g,'#202820',synth.x-30,120,60,8);
  rect(g,'#586b51',synth.x-28,121,20,6);
  rackScreens.push([synth.x-28,121,20,6]);
  for(let i=0;i<8;i++){
    rect(g,'#262b24',synth.x-2+i*4,117,3,3);
    rect(g,'#bb9b69',synth.x-2+i*4,117,2,1);
  }
  for(let i=0;i<16;i++)rect(g,'#a18152',synth.x-27+i*3,130,2,1);

  rect(g,'#1b261f',door.x-27,92,55,62);
  rect(g,'#526355',door.x-25,92,51,3);
  rect(g,'#657268',door.x-24,95,2,55);
  rect(g,'#18221e',door.x+23,95,3,58);
  rect(g,'#080e0c',door.x-21,96,44,57);
  rect(g,'#566051',door.x-24,151,50,3);
  box(door.x+32,103,16,30,4,'#525643','#6f7059','#333b31');
  rect(g,'#202a22',door.x+36,108,8,9);
  rect(g,'#766650',door.x+36,122,8,2);

  const lamps=[[111,92],[277,92],[451,92],[649,92],[884,92]];
  function render(ctx,time,reveal,doorOpen,meter,playhead){
    ctx.drawImage(surface,0,0);
    for(const [i,[x,y]] of lamps.entries()){
      const strength=reveal*(.69+.17*Math.sin(time*(1.9+i*.08)+i)+.06*Math.sin(time*8+i*2));
      workshopGlow(ctx,x,y+11,58,.92,'#cfa770'+Math.round(strength*46).toString(16).padStart(2,'0'));
      workshopGlow(ctx,x,y+1,18,.58,'#ecc480'+Math.round(strength*113).toString(16).padStart(2,'0'));
      rect(ctx,'#262c22',x-8,y-2,16,4);
      rect(ctx,'#e1bd81',x-6,y,12,2);
    }
    workshopGlow(ctx,synth.x,128,73,.53,'#a3855048');
    for(const [index,[x,y,w,h]] of rackScreens.entries()){
      rect(ctx,'#172d21',x,y,w,h);
      const points=[];
      for(let hpos=0;hpos<w;hpos+=2)points.push([x+hpos,y+Math.round(h/2+Math.sin(hpos*.69-time*(4+index)+index)*Math.max(1,h/3))]);
      line(ctx,'#75a76f',1,points);
      rect(ctx,Math.sin(time*3+index*2)>0?'#e1a674':'#754e38',x+w+2,y+4,2,1);
    }
    if(playhead>=0)rect(ctx,'#e2cb87',synth.x-27+playhead*3,130,2,2);
    workshopGlow(ctx,synth.x+31,125,10,.64,`#b9d180${Math.round(meter*140).toString(16).padStart(2,'0')}`);
    const open=1-(1-doorOpen)**2;
    ctx.save();ctx.beginPath();ctx.rect(door.x-21,96,44,57);ctx.clip();
    const x=door.x-Math.round(open*43);
    rect(ctx,'#4a5449',x-20,97,42,54);
    rect(ctx,'#758071',x-19,99,40,2);
    rect(ctx,'#303a32',x-20,144,42,7);
    for(const y of [114,133]){
      rect(ctx,'#2c3931',x-18,y,40,3);
      rect(ctx,'#616d60',x-17,y,39,1);
      rect(ctx,'#a29a7d',x+16,y+1,2,1);
    }
    rect(ctx,'#232c24',x+8,118,8,9);
    rect(ctx,'#b4a380',x+9,120,6,2);
    ctx.restore();
    rect(ctx,open>.95?'#add394':'#b06047',door.x+38,112,3,2);
  }
  return render;
}
