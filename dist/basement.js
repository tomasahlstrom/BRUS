'use strict';

const basementPosterDialog=document.querySelector('#basement-poster');
const basementInventory={rhythmPoster:null};
const basementRhythmPoster=[
  {label:'PULSE',steps:[1,5,9,13]},
  {label:'NOISE',steps:[3,7,10,15]},
  {label:'TONE',steps:[2,6,8,12,16]}
];

function renderBasementPattern(patternGrid,pattern){
  patternGrid.replaceChildren();
  for(const {label,steps} of pattern){
    const row=document.createElement('div');
    row.className='basement-pattern-row';
    const name=document.createElement('span');
    name.textContent=label;
    const track=document.createElement('div');
    track.className='basement-pattern-track';
    track.setAttribute('role','img');
    track.setAttribute('aria-label',label+' active steps '+steps.join(', '));
    for(let step=1;step<=16;step++){
      const cell=document.createElement('span');
      cell.textContent=step;
      cell.classList.toggle('is-on',steps.includes(step));
      track.append(cell);
    }
    row.append(name,track);
    patternGrid.append(row);
  }
}

function createBasement(exitAudio,onExit,returning=false){
  const width=1000,height=224,stairStart=50,stairEnd=238,center=104;
  const drop=x=>Math.round(clamp((x-stairStart)/(stairEnd-stairStart),0,1)*65);
  const john={x:32,y:center,look:[1,0],moving:false,phase:0};
  const revealSeconds=sceneFade/1000;
  const basementAudio=createBasementAudio(revealSeconds);
  const locator=createSignalLocator(onSignalLocked,basementAudio.bus,returning);
  const locatorThought=signalLocatorDialog.querySelector('#locator-thought');
  const panel={x:539,y:97};
  const locatorButton=document.querySelector('#locator-use');
  const doorButton=document.querySelector('#basement-door-use');
  const posterButton=document.querySelector('#basement-poster-use');
  const poster={x:694,y:104,top:115,width:26,height:20};
  const door={x:930,y:104,top:107,width:52,openingAt:null};
  const ralph=returning?companionAt(Object.assign(john,{x:door.x-7,look:[-1,0]})):null;
  const doorOpeningTime=reducedIntroMotion?0:1.1;
  let approachingPanel=false,approachingDoor=false,approachingPoster=false,exiting=false;
  const camera={x:0,y:0,w:260,h:170};
  const art=document.createElement('canvas'),pixels=document.createElement('canvas');
  art.width=width;art.height=height;
  const g=art.getContext('2d');
  const rng=random(703);
  const stairHalfWidth=10, corridorMin=94, corridorMax=115;
  const stairLimit=stairEnd+6;
  const rails=[-15,15];
  const racks=[[275,115,33],[313,115,37],[363,115,34]];
  const machinePositions=[...racks.map(([x,,w])=>x+w/2),panel.x];
  const lamps=[[65,68],[145,96],[219,122],[445,119],[644,119],[840,117]];
  let destination=null,elapsed=0,depth=0,thoughtUntil=0;
  let saidEntry=returning,saidLanding=returning,saidLocator=returning;
  const signalReaction=[
    "Wait... That can't be right.",
    "The signal isn't coming from outside. It's coming from here. From this very station.",
    "Something down here is transmitting the signal we've been receiving. I need to find out what it is."
  ];
  const reactionCues=[0,2.95,8.85];
  let reactionIndex=0,reactionAt=Infinity,reactionAudio=null;
  let thoughtText='';
  let stationAudio=exitAudio;

  function light(ctx,x,y,rx,ry,color){
    ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
    const glow=ctx.createRadialGradient(0,0,0,0,0,rx);
    glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=glow;ctx.fillRect(-rx,-rx,2*rx,2*rx);ctx.restore();
  }

  const rearFloor=152,frontFloor=185,wallEnd=width-21;
  const wallTop=[[16,51],[50,51],[238,101],[wallEnd,101]];
  const wallBase=[[16,89],[50,89],[238,rearFloor],[wallEnd,rearFloor]];
  const floorFront=[[16,119],[50,119],[238,184],[255,frontFloor],[wallEnd,frontFloor]];
  const floorShape=[...wallBase,...floorFront.slice().reverse()];

  function concrete(outline,base,texture){
    g.save();
    g.beginPath();
    outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();
    g.clip();
    rect(g,base,0,0,width,height);
    texture();
    g.restore();
  }

  rect(g,'#111817',0,0,width,height);
  concrete([...wallTop,...wallBase.slice().reverse()],'#353b34',()=>{
    for(let i=0;i<420;i++){
      const x=Math.floor(rng()*width), y=49+Math.floor(rng()*104);
      rect(g,i%4?'#171f1b1e':'#8c8d721f',x,y,i%7===0?5:2,1);
    }
    for(const [x,y,spread] of [[56,54,24],[116,72,17],[192,89,29],[260,101,28],[411,100,24],[485,99,20],[610,101,25],[705,100,24]]){
      light(g,x,y+12,spread,24,'#1c2a22aa');
      for(let j=0;j<7;j++){
        const dripX=x-13+Math.floor(rng()*26);
        rect(g,'#58604b25',dripX,y+3,1,7+Math.floor(rng()*21));
      }
    }
    for(const [x,y] of [[36,72],[104,75],[179,100],[262,125],[404,124],[462,140],[588,110],[676,131],[716,139],[811,123],[965,137]]){
      line(g,'#202923',1,[[x-5,y-7],[x,y-3],[x-2,y+2],[x+5,y+7],[x+6,y+11]]);
      rect(g,'#666959',x+2,y+4,2,1);
    }
    for(const x of [259,414,584,718,812,969]){
      rect(g,'#262f29',x,101,2,52);
      rect(g,'#666a542a',x+2,101,1,49);
    }
  });
  line(g,'#454940',2,wallTop);
  line(g,'#252b25',3,wallBase);
  concrete(floorShape,'#3b4036',()=>{
    for(let i=0;i<650;i++){
      const x=Math.floor(rng()*width), y=90+Math.floor(rng()*103);
      rect(g,i%3?'#1a251e29':'#96917b27',x,y,i%5===0?4:1,1);
    }
    for(const x of [244,343,424,507,590,691,790,880,975]){
      line(g,'#2d362e',1,[[x,rearFloor],[x+4,164],[x+10,frontFloor]]);
      line(g,'#68715a32',1,[[x+2,rearFloor+1],[x+6,165],[x+12,frontFloor-1]]);
    }
  });
  for(let x=stairStart;x<stairEnd;x+=12){
    const end=Math.min(x+12,stairEnd), y=center+drop(x), rise=drop(end)-drop(x);
    const rearY=y-15, frontY=y+15;
    poly(g,(x-stairStart)%24===0?'#58584a':'#505246',[[x,rearY],[end,rearY],[end,frontY],[x,frontY]]);
    rect(g,'#34392e',end-2,rearY,2,30+rise);
    rect(g,'#807863',end-3,rearY+1,1,28);
    rect(g,'#343a31',x,rearY,10,2);
    rect(g,'#81745b70',x+3,frontY-3,5,1);
  }
  line(g,'#242b25',2,floorFront);
  poly(g,'#222b25',[...floorFront,[wallEnd,frontFloor+8],[255,frontFloor+8],[238,193],[50,127],[16,127]]);
  line(g,'#555747',1,floorFront);

  // The conduits follow the wall; their shadow drops a pixel below the clamps.
  for(const offset of [0,4,8]){
    const path=[[18,60+offset],[50,60+offset],[91,73+offset],[146,91+offset],[191,107+offset],[239,124+offset],[257,124+offset],[266,132+offset],[277,132+offset]];
    line(g,'#1b241e',3,path.map(([x,y])=>[x,y+2]));
    line(g,'#171d19',3,path);
    line(g,'#555341',1,path.map(([x,y])=>[x,y-1]));
  }
  for(const x of [40,89,133,185,225]){
    const y=59+Math.round(drop(x)*.96);
    rect(g,'#787359',x,y,2,12);
    rect(g,'#a8a080',x,y,1,2);
  }
  const conduit=[[391,129],[419,129],[429,124],[501,124],[518,132],[558,132],[567,124],[705,124]];
  line(g,'#17201a',5,conduit.map(([x,y])=>[x,y+2]));
  line(g,'#252d24',4,conduit);
  line(g,'#686d56',1,conduit.map(([x,y])=>[x,y-1]));
  for(const x of [438,483,611,673,703])rect(g,'#7c7b5e',x,122,2,6);
  light(g,258,160,63,38,'#729b7558');
  light(g,354,148,74,37,'#79a38a39');
  light(g,539,156,76,38,'#709b7155');

  // The floor seams and cabinet depth both project down and to the right.
  function cabinet(x,y,w,h,depth,floorMounted){
    const backX=x-Math.round(depth/3), backY=y-depth, foot=y+h;
    if(floorMounted){
      light(g,x+w/2,foot+2,w/2+5,7,'#151c1798');
      rect(g,'#1c241d',x+2,foot-1,w-4,2);
    }else{
      light(g,x+w/2+2,foot+1,w/2+4,6,'#151c1770');
    }
    poly(g,'#2a342c',[[backX,backY],[x,y],[x,foot],[backX,foot-depth]]);
    poly(g,'#626b59',[[backX,backY],[backX+w,backY],[x+w,y],[x,y]]);
    rect(g,'#3d4739',x,y,w,h);
    rect(g,'#777d65',x+1,y+1,w-2,1);
    rect(g,'#59624e',x+1,y+2,1,h-4);
    rect(g,'#252e25',x+w-2,y+2,1,h-3);
    rect(g,'#242f26',x+2,foot-2,w-4,1);
  }

  for(const [x,y] of [[474,122],[607,120],[685,120]]){
    cabinet(x,y,14,16,3,false);
    rect(g,'#2c352a',x+3,y+4,8,7);
    rect(g,'#ab7653',x+8,y+12,2,1);
  }

  for(const [x,y,w] of racks){
    cabinet(x,y,w,45,8,true);
    for(let row=0;row<4;row++){
      const py=y+8+row*8;
      rect(g,'#1e2a22',x+4,py,w-9,6);
      if(row===0){
        rect(g,'#64735b',x+7,py+1,10,3);
        rect(g,'#c3ba86',x+12,py+1,1,2);
      }else{
        for(let vent=0;vent<4;vent++)rect(g,'#5c6551',x+7+vent*3,py+2,2,1);
      }
      rect(g,row===0?'#4b714f':'#a16a49',x+w-8,py+2,2,1);
    }
    rect(g,'#827453',x+5,y+41,w-10,1);
  }

  cabinet(513,104,53,56,8,true);
  rect(g,'#28342a',516,107,47,19);
  g.fillStyle='#eee3c5';
  g.font='bold 9px monospace';
  g.textAlign='center';
  g.fillText('SIGNAL',panel.x,115);
  g.fillText('LOCATOR',panel.x,124);
  rect(g,'#15231a',517,128,36,23);
  rect(g,'#385b3d',519,130,32,19);
  for(let y=131;y<149;y+=3)rect(g,'#253f2e',519,y,32,1);
  line(g,'#82b378',1,[[521,143],[528,139],[534,141],[540,135],[549,136]]);
  for(const y of [131,140,149]){
    rect(g,'#232a20',556,y,6,5);
    rect(g,'#8d8463',557,y,4,3);
    rect(g,'#b4a57b',558,y,1,2);
  }
  rect(g,'#b77a51',518,155,3,1);

  function drawLamps(ctx){
    for(const [x,y] of lamps){
      const pulse=reducedIntroMotion?.65:.55+.36*Math.sin(elapsed*(1.55+x%3*.22)+x*.19)
        +.09*Math.sin(elapsed*3.1+x);
      ctx.globalAlpha=.6+.4*pulse;
      light(ctx,x,y+14,41,26,'#d7a86059');
      light(ctx,x,y+1,19+3*pulse,13+2*pulse,'#ffd28c88');
      ctx.globalAlpha=1;
      rect(ctx,'#262822',x-6,y-2,12,8);
      rect(ctx,'#8b7352',x-5,y-1,10,5);
      rect(ctx,'#a67944',x-4,y,8,3);
      ctx.globalAlpha=.35+.65*pulse;
      rect(ctx,'#ffe0a2',x-4,y,8,3);
      ctx.globalAlpha=1;
      for(const offset of [-3,0,3])rect(ctx,'#796044',x+offset,y-1,1,5);
      ctx.globalAlpha=.32+.5*pulse;
      light(ctx,x,y+1,8,6,'#ffe0a383');
      ctx.globalAlpha=1;
    }
  }

  function drawShelterDoor(ctx){
    const w=door.width,x=door.x-w/2,y=door.top,h=rearFloor-y;
    const opening=door.openingAt===null?0:doorOpeningTime
      ?clamp((elapsed-door.openingAt)/doorOpeningTime,0,1):1;
    const slide=Math.round((w-8)*opening*opening*(3-2*opening));

    // The recess sits between the wall cap and the floor seam.
    rect(ctx,'#262d28',x-3,y-3,w+6,h+3);
    rect(ctx,'#565e52',x-2,y-2,w+4,2);
    rect(ctx,'#39443a',x,y,w,h);
    rect(ctx,'#101715',x+2,y+2,w-4,h-2);
    poly(ctx,'#1c2822',[[x+2,y+2],[x+w-2,y+2],[x+w-6,y+6],[x+6,y+6]]);
    poly(ctx,'#3b4a40',[[x+2,y+2],[x+6,y+6],[x+6,rearFloor],[x+2,rearFloor]]);
    poly(ctx,'#212d28',[[x+w-2,y+2],[x+w-6,y+6],[x+w-6,rearFloor],[x+w-2,rearFloor]]);
    poly(ctx,'#39453b',[[x+2,rearFloor],[x+w-2,rearFloor],[x+w+1,rearFloor+4],[x+3,rearFloor+4]]);
    rect(ctx,'#576153',x+3,rearFloor+3,w-2,1);

    ctx.save();
    ctx.beginPath();ctx.rect(x+6,y+6,w-12,h-7);ctx.clip();
    ctx.translate(slide,0);
    rect(ctx,'#3b4842',x+6,y+6,w-12,h-7);
    rect(ctx,'#505d52',x+7,y+7,w-14,2);
    rect(ctx,'#2c3932',x+7,rearFloor-4,w-14,3);
    for(const dy of [10,34]){
      rect(ctx,'#28342e',x+7,y+dy,w-14,2);
      rect(ctx,'#566355',x+8,y+dy,w-16,1);
    }
    for(const [dx,dy,length] of [[11,16,5],[34,19,3],[15,31,6],[31,38,7]]){
      rect(ctx,'#89908338',x+dx,y+dy,length,1);
    }
    rect(ctx,'#26312b',x+35,y+21,7,9);
    line(ctx,'#89947e',1,[[x+36,y+23],[x+40,y+23],[x+40,y+28],[x+36,y+28]]);
    rect(ctx,'#b1aa8c',x+36,y+23,4,1);

    const sx=door.x-9,sy=y+13;
    rect(ctx,'#1e2b23',sx-1,sy-1,18,18);
    rect(ctx,'#b7964c',sx,sy,16,16);
    rect(ctx,'#dac17b',sx,sy,16,1);
    rect(ctx,'#776039',sx+1,sy+15,14,1);
    poly(ctx,'#242a22',[[sx+5,sy+3],[sx+11,sy+3],[sx+13,sy+5],[sx+13,sy+9],
      [sx+11,sy+10],[sx+11,sy+13],[sx+5,sy+13],[sx+5,sy+10],[sx+3,sy+9],[sx+3,sy+5]]);
    for(const dx of [5,9])rect(ctx,'#b7964c',sx+dx,sy+6,2,2);
    rect(ctx,'#b7964c',sx+7,sy+9,2,1);
    for(const dx of [6,8,10])rect(ctx,'#b7964c',sx+dx,sy+12,1,1);
    ctx.restore();

    for(const boltX of [x+1,x+w-2]){
      for(const boltY of [y+5,rearFloor-5]){
        rect(ctx,'#7c8170',boltX,boltY,1,1);
      }
    }
  }

  function drawRhythmPoster(ctx){
    const x=poster.x-poster.width/2,y=poster.top;
    if(basementInventory.rhythmPoster){
      rect(ctx,'#27332c',x+3,y,4,2);
      rect(ctx,'#27332c',x+19,y,4,2);
      return;
    }
    const w=poster.width,h=poster.height;
    rect(ctx,'#26312b',x+1,y+1,w,h);
    poly(ctx,'#baae8f',[[x,y],[x+w,y],[x+w-1,y+h-2],[x+2,y+h]]);
    rect(ctx,'#d0c29f',x+3,y-1,4,2);
    rect(ctx,'#d0c29f',x+19,y-1,4,2);
    rect(ctx,'#69604c',x+3,y+4,10,1);
    basementRhythmPoster.forEach(({steps},row)=>{
      const rowY=y+8+row*3;
      for(let step=1;step<=16;step++){
        const stepX=x+3+(step-1)+Math.floor((step-1)/4);
        rect(ctx,steps.includes(step)?'#514839':'#93866c',stepX,rowY,1,2);
      }
    });
  }

  function nearPoster(){
    return !basementInventory.rhythmPoster&&Math.hypot(john.x-poster.x,john.y-poster.y)<27;
  }

  function readPoster(){
    destination=null;approachingPoster=false;john.moving=false;
    keys.clear();
    basementPosterDialog.showModal();
  }

  function collectPoster(){
    if(!nearPoster())return;
    basementInventory.rhythmPoster=basementRhythmPoster;
    posterButton.textContent='Rhythm poster';
    readPoster();
  }

  renderBasementPattern(basementPosterDialog.querySelector('#basement-poster-pattern'),basementRhythmPoster);
  if(basementInventory.rhythmPoster)posterButton.textContent='Rhythm poster';

  function nearDoor(){
    return !returning&&door.openingAt===null&&Math.hypot(john.x-door.x,john.y-door.y)<33;
  }

  function nearPanel(){
    return Math.hypot(john.x-panel.x,john.y-panel.y)<24;
  }

  function locatorReady(){
    return saidLocator&&(!thoughtUntil||reactionIndex>0)&&nearPanel();
  }

  function interact(){
    if(exiting||door.openingAt!==null||interactionsPaused())return;
    if(nearPoster()){collectPoster();return;}
    if(nearDoor()){
      door.openingAt=elapsed;
      destination=null;approachingDoor=false;john.moving=false;
      keys.clear();doorButton.hidden=true;posterButton.hidden=true;
      return;
    }
    if(!locatorReady())return;
    destination=null;approachingPanel=false;john.moving=false;
    keys.clear();locatorButton.hidden=true;locator.open();
  }

  locatorButton.onclick=interact;
  doorButton.onclick=interact;
  posterButton.onclick=()=>{
    if(exiting||door.openingAt!==null||interactionsPaused())return;
    if(basementInventory.rhythmPoster)readPoster();
    else collectPoster();
  };

  function rail(ctx,offset){
    const a=center+offset;
    const top=[[17,a-10],[50,a-10],[238,a+55],[249,a+55]];
    for(let x=25;x<250;x+=18){
      const y=a+drop(x);
      rect(ctx,'#202923',x-1,y-1,5,2);
      rect(ctx,'#333a31',x,y-10,2,10);
      rect(ctx,'#707061',x,y-8,1,7);
    }
    line(ctx,'#242b24',3,top);
    line(ctx,'#858374',1,top.map(([x,y])=>[x,y-1]));
  }

  function blocked(x,y){
    if(returning&&!located&&x<stairLimit)return true;
    if(x<21||x>wallEnd-9)return true;
    if(x<stairLimit)return Math.abs(y-center)>stairHalfWidth;
    return y<corridorMin||y>corridorMax;
  }

  function updateThoughtCaption(){
    const insideLocator=signalLocatorDialog.open;
    showThought(insideLocator?'':thoughtText);
    const caption=insideLocator?thoughtText:'';
    if(locatorThought.textContent!==caption)locatorThought.textContent=caption;
    locatorThought.hidden=!caption;
  }

  function say(text,duration=4,recording){
    thoughtText='John: '+text;
    updateThoughtCaption();
    if(recording){
      thoughtUntil=Infinity;
      playInteractionSound(recording,.85,()=>!exiting,{bus:basementAudio.bus}).then(voice=>{
        if(voice)thoughtUntil=elapsed+voice.buffer.duration+.15;
        else if(!exiting)say(text,duration);
      });
    }else{
      speakJohn(text,.85);
      thoughtUntil=elapsed+duration;
    }
  }

  function playSignalReaction(){
    reactionAt=Infinity;
    thoughtUntil=Infinity;
    playInteractionSound('basementSignalReaction',.85,()=>!exiting,{bus:basementAudio.bus}).then(voice=>{
      if(exiting)return;
      if(!voice){
        reactionIndex=1;
        say(signalReaction[0],1.7);
        return;
      }
      reactionAudio={started:soundContext.currentTime,end:soundContext.currentTime+voice.buffer.duration};
      reactionIndex=signalReaction.length;
    });
  }

  let located=false;
  function onSignalLocked(){
    if(returning)located=true;
    if(!returning)reactionAt=elapsed+2;
  }

  function update(dt,canMove){
    elapsed+=dt;
    if(exiting)return;
    if(door.openingAt!==null&&elapsed-door.openingAt>=doorOpeningTime){
      exiting=true;
      showThought('');
      basementAudio.fadeOut(reducedIntroMotion?0:hatchFade/1000);
      stopJohn();
      basementInventory.rhythmPoster??=basementRhythmPoster;
      locator.dispose();
      onExit();
      return;
    }
    locator.update(dt);
    if(reactionAudio){
      const now=soundContext.currentTime;
      if(now>=reactionAudio.end){
        reactionAudio=null;
        thoughtText='';thoughtUntil=0;
      }else{
        const cue=reactionCues.findLastIndex(time=>time<=now-reactionAudio.started);
        thoughtText='John: '+signalReaction[Math.max(0,cue)];
      }
    }
    if(thoughtUntil&&elapsed>=thoughtUntil&&!johnIsSpeaking()){
      thoughtText='';thoughtUntil=0;
      if(reactionIndex>0&&reactionIndex<signalReaction.length)reactionAt=elapsed+.65;
    }
    if(!thoughtUntil&&elapsed>=reactionAt&&reactionIndex===0){
      playSignalReaction();
    }else if(!thoughtUntil&&elapsed>=reactionAt){
      const line=signalReaction[reactionIndex++];
      reactionAt=Infinity;
      say(line,Math.max(1.7,line.length*.063));
    }
    updateThoughtCaption();
    if(canMove&&door.openingAt===null){
      if(!saidEntry&&elapsed>=revealSeconds){
        saidEntry=true;say('I had no idea there was a basement down here.',4,'basementEntry');
      }
      let [dx,dy]=controls();
      const pace=36*dt;
      if(dx||dy){destination=null;approachingPanel=false;approachingDoor=false;approachingPoster=false;}
      else if(destination){
        const [tx,ty]=destination;
        const crossing=(john.x<stairLimit)!==(tx<stairLimit);
        const gate=crossing&&Math.abs(john.y-center)>1;
        dx=gate?0:tx-john.x;dy=gate?center-john.y:ty-john.y;
        if(Math.hypot(dx,dy)<.2)destination=null;
      }
      if(located&&dx<0&&john.x<=stairLimit+2&&Math.abs(john.y-center)>9)dy=Math.sign(center-john.y);
      const distance=Math.hypot(dx,dy);
      const scale=distance?Math.min(pace,distance)/distance:0;
      const oldX=john.x,oldY=john.y;
      if(!blocked(john.x+dx*scale,john.y))john.x+=dx*scale;
      if(!blocked(john.x,john.y+dy*scale))john.y+=dy*scale;
      const moved=Math.hypot(john.x-oldX,john.y-oldY);
      john.moving=moved>.001;
      if(john.moving)john.look=[john.x-oldX,john.y-oldY];
      if(advanceGait(john,moved,15))basementAudio.step();
      if(!thoughtUntil){
        if(!saidLanding&&john.x>=stairEnd){
          saidLanding=true;
          say("The radio station is picking up a strange signal. I need to find out where it's coming from.",5.5,'basementStrangeSignal');
        }else if(saidLanding&&!saidLocator&&nearPanel()){
          saidLocator=true;
          say("This should help me locate the source. Let's see who's transmitting out there.",4.8,'basementLocateSource');
        }
      }
      if(located&&john.x<=35){
        exiting=true;keys.clear();locator.dispose();
        basementAudio.fadeOut(reducedIntroMotion?0:hatchFade/1000);
        returnToStation();
        return;
      }
      locatorButton.hidden=!locatorReady();
      doorButton.hidden=!nearDoor();
      posterButton.hidden=returning||!basementInventory.rhythmPoster&&!nearPoster();
      if((approachingDoor&&nearDoor())||(approachingPanel&&locatorReady())||(approachingPoster&&nearPoster()))interact();
    }
    if(ralph)followJohn(ralph,john,dt);
    depth=Math.max(depth,clamp((john.x-stairStart)/(stairEnd-stairStart),0,1));
    if(stationAudio){stationAudio(depth);if(depth===1)stationAudio=null;}
    const machineDistance=Math.min(...machinePositions.map(x=>Math.abs(x-john.x)));
    basementAudio.update(depth,machineDistance);
  }

  function pointAt(nx,ny){
    if(door.openingAt!==null)return;
    const x=clamp(camera.x+nx*camera.w,21,wallEnd-9);
    const worldY=camera.y+ny*camera.h;
    const y=worldY-drop(x);
    approachingDoor=!returning&&Math.abs(x-door.x)<=door.width/2+3&&worldY>=door.top-3&&worldY<=rearFloor+4;
    approachingPoster=!basementInventory.rhythmPoster&&Math.abs(x-poster.x)<=poster.width/2+3
      &&worldY>=poster.top-3&&worldY<=poster.top+poster.height+3;
    if(approachingPoster){
      approachingPanel=false;
      if(nearPoster())collectPoster();
      else destination=[poster.x,center];
      return;
    }
    if(approachingDoor){
      approachingPanel=false;
      if(nearDoor())interact();
      else destination=[door.x,center];
      return;
    }
    approachingPanel=Math.abs(x-panel.x)<=30&&y>=33&&y<=106;
    if(approachingPanel&&nearPanel()){interact();return;}
    destination=approachingPanel?[panel.x,105]:[x,x<stairLimit?clamp(y,center-stairHalfWidth+1,center+stairHalfWidth-1):clamp(y,corridorMin+1,corridorMax-1)];
  }

  function render(view,w,h,dt){
    const scale=Math.min(h/156,w/145);
    camera.w=Math.ceil(w/scale);camera.h=Math.ceil(h/scale);
    const approach=1-Math.exp(-dt*9);
    const initial=elapsed<=dt;
    const targetX=camera.w>=width?(width-camera.w)/2:clamp(john.x-camera.w*.46,0,width-camera.w);
    const targetY=camera.h>=height?(height-camera.h)/2:clamp(john.y+drop(john.x)-camera.h*.56,0,height-camera.h);
    camera.x=initial?targetX:camera.x+(targetX-camera.x)*approach;
    camera.y=initial?targetY:camera.y+(targetY-camera.y)*approach;
    if(pixels.width!==camera.w||pixels.height!==camera.h){pixels.width=camera.w;pixels.height=camera.h;}
    const ctx=pixels.getContext('2d');
    rect(ctx,'#101716',0,0,camera.w,camera.h);
    ctx.save();ctx.translate(-Math.round(camera.x),-Math.round(camera.y));
    ctx.drawImage(art,0,0);
    rail(ctx,rails[0]);
    for(const [x,y,w] of racks){
      if(Math.sin(elapsed*2.8+x)>.05){
        light(ctx,x+w-7,y+10,5,4,'#7cad7258');
        rect(ctx,'#abc799',x+w-8,y+10,2,1);
      }
    }
    light(ctx,535,139,26,17,'#91ba7430');
    drawRhythmPoster(ctx);
    drawShelterDoor(ctx);
    drawLamps(ctx);
    if(ralph)drawRalph(ctx,{...ralph,y:ralph.y+drop(ralph.x)});
    const footY=john.y+drop(john.x);
    light(ctx,john.x+2,footY,11,4,'#111a1790');
    drawJohn(ctx,johnPose({...john,y:footY},elapsed));
    rail(ctx,rails[1]);
    ctx.restore();
    if(exitAudio&&!reducedIntroMotion&&elapsed<revealSeconds)rect(ctx,'#000000'+Math.round(255*(1-elapsed/revealSeconds)).toString(16).padStart(2,'0'),0,0,camera.w,camera.h);
    view.imageSmoothingEnabled=false;view.drawImage(pixels,0,0,w,h);
  }

  return {update,render,pointAt,interact,navigateLocator:locator.navigate};
}

function createBasementAudio(revealSeconds){
  if(!soundContext)return {step(){},update(){},fadeOut(){}};
  const ctx=soundContext;
  const bus=ctx.createGain();
  bus.gain.value=0;bus.connect(ctx.destination);
  fadeSoundBus(bus,1,revealSeconds);
  const roomtoneGain=ctx.createGain();
  roomtoneGain.gain.value=1.5;
  roomtoneGain.connect(bus);
  let roomtone,flute,ending=false,roomtoneLevel=1.5;
  soundDownloads.basementRoomtone.then(buffer=>{
    if(buffer&&!ending)roomtone=playSound(buffer,roomtoneGain,1,{loop:true});
  });
  startAmbientFlute((buffer,volume,at)=>{
    flute=playSound(buffer,bus,volume,{at});
    return flute;
  },()=>!ending);
  const foot=ctx.createGain();
  foot.gain.value=.52;
  foot.connect(bus);
  const hum=ctx.createOscillator(),level=ctx.createGain();
  hum.type='triangle';hum.frequency.value=55;level.gain.value=0;
  hum.connect(level);level.connect(bus);hum.start();
  let nextPulse=ctx.currentTime+3;
  return {
    bus,
    fadeOut(seconds){
      ending=true;
      fadeSoundBus(bus,0,seconds);
      const stopAt=ctx.currentTime+seconds;
      roomtone?.stop(stopAt);
      flute?.stop(stopAt);
      hum.addEventListener('ended',()=>{
        hum.disconnect();level.disconnect();foot.disconnect();roomtoneGain.disconnect();bus.disconnect();
      },{once:true});
      hum.stop(stopAt);
    },
    step:()=>playFootstep('gravel',foot),
    update(depth,machineDistance){
      const now=ctx.currentTime;
      const approach=clamp(1-machineDistance/110,0,1);
      const target=1.5+.5*approach*approach*(3-2*approach);
      if(target!==roomtoneLevel){
        roomtoneLevel=target;
        roomtoneGain.gain.setTargetAtTime(target,now,.28);
      }
      level.gain.setTargetAtTime(.004+.044*depth,now,.22);
      if(now<nextPulse||ctx.state!=='running')return;
      nextPulse=now+1.8+Math.random()*3.8;
      const pulse=ctx.createOscillator(),gain=ctx.createGain();
      pulse.type='sine';pulse.frequency.value=215+Math.random()*135;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(.003+.016*depth,now+.028);
      gain.gain.linearRampToValueAtTime(0,now+.26);
      pulse.connect(gain);gain.connect(bus);
      pulse.onended=()=>{pulse.disconnect();gain.disconnect();};
      pulse.start(now);pulse.stop(now+.27);
    }
  };
}
