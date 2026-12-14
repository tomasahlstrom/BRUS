'use strict';

function createTunnel(lengthInForestPixels){
  const height=84;
  const cameraZoom=.65;
  const pixelsPerMetre=10;
  const length=Math.round(lengthInForestPixels*2);
  const leftWall=14;
  const originalWall=leftWall+length;
  const rightWall=originalWall+10*pixelsPerMetre;
  const exitLadderX=rightWall-30;
  const cableBendX=rightWall-46;
  const ladderX=31;
  const minX=leftWall+8,maxX=rightWall-10;
  const minY=51,maxY=62;
  const john={x:46,y:57,look:[1,0],phase:0,moving:false};
  const tunnel={cameraX:0,width:1,left:0,top:0,viewWidth:1,viewHeight:1};
  const findX=john.x+5*pixelsPerMetre;
  const eventSpacing=(originalWall-10-findX)/3;
  const phoneX=Math.round(findX+eventSpacing);
  const deskX=Math.round(findX+eventSpacing*2);
  const callLines=[
    {text:'Hello?',sound:'tunnelPhoneHello',hold:1.4},
    {text:'Who is this?',sound:'tunnelPhoneWho',hold:1.4},
    {text:'Ralph?',sound:'tunnelPhoneRalph',hold:2}
  ];
  const ralphMessage='If you can hear me… please help me. I’m hiding. They’re looking for me. The right pattern will open a secret door. Please help me, before it’s too late.';
  const reflection=[
    [0,'First the voice on the phone… and then Ralph’s initials in the notebook.'],
    [5.14,'A coincidence?'],
    [6.76,'Has he been here recently?'],
    [8.64,''],
    [9.57,'If Ralph’s still here somewhere, I hope I can find him.'],
    [13.04,'I just need to find a way into the radio station.']
  ];
  const reflectionDuration=16.55;
  const audio=createTunnelAudio();
  const phoneAudibleRange=290;
  const previousTunnelPace=baseWalkSpeed*2*.6*1.4;
  const tunnelWalkSpeed=previousTunnelPace*.6;
  let destination=null,time=0,previousPool,deskVisible=false;
  let noticedFind=false,answeredPhone=false,phoneFinished=false,thoughtUntil=0,call=null;
  let readNotebook=false,atExit=false,reflectionReadyAt=Infinity;
  let foundNotebook=false;
  let cableThoughtAt=Infinity;
  let cableThoughtX=Infinity;
  let phoneThoughtAt=null;
  let reflectionStartedAt,reflectionClock,reflectionLine=-1,reflectionFinished=false;

  const backdrop=document.createElement('canvas');
  backdrop.width=rightWall+18;
  backdrop.height=height;
  const dirt=backdrop.getContext('2d');
  const screen=document.createElement('canvas');
  screen.height=height;
  const world=screen.getContext('2d');
  const shade=document.createElement('canvas');
  shade.height=height;
  const light=shade.getContext('2d');
  const rng=random(70241);
  const lamps=[];
  const sparks=[];
  const spiders=[];
  const puddles=[];
  const drips=[];
  const cableY=x=>Math.round(36+Math.sin(x*.045)*2+Math.sin(x*.13)*1.4);

  const ceiling=[];
  const floor=[];
  for(let x=leftWall;x<=rightWall;x+=5){
    ceiling.push([x,28+Math.round(Math.sin(x*.037)*2+Math.sin(x*.21)*1.3)]);
    floor.push([x,49+Math.round(Math.sin(x*.051)*1.8+Math.sin(x*.16))]);
  }
  ceiling.push([rightWall,28]);
  floor.push([rightWall,49]);
  paintTunnelRock(dirt,{length,leftWall,rightWall,ceiling,floor},rng);
  const drops=[];
  const vents=[269,572,976,1272,1667,1970];
  const phoneY=33;
  const hang=[27,26,28,25,26,27,24,27];
  const lampHeight=index=>hang[index%hang.length];
  for(let x=48,index=0;x<rightWall-12;x+=5*pixelsPerMetre,index++){
    const phase=rng()*Math.PI*2;
    const broken=[4,5,10,11].includes(index%14);
    lamps.push({x,index,phase,strength:broken?0:index===0?.96:.5+.48*(.5+.5*Math.sin(index*2.37))});
  }
  for(let i=1;i<lamps.length;i++)drops.push(3+Math.floor(rng()*4));
  for(let x=130;x<cableBendX;x+=141+Math.floor(rng()*110)){
    const y=cableY(x)+3;
    sparks.push({x,y,phase:rng()*14,period:12+rng()*14});
  }
  for(let x=91;x<rightWall-24;x+=98+Math.floor(rng()*113)){
    spiders.push({x,y:33+Math.floor(rng()*13),phase:rng()*6.28});
  }
  for(let x=68;x<rightWall-34;){
    const y=55+Math.floor(rng()*7);
    const rx=6+Math.floor(rng()*17);
    const ry=2+Math.floor(rng()*3);
    const outline=[[x-rx,y],[x-rx+4,y-ry],[x-3,y-ry-1],
      [x+rx-3,y-ry],[x+rx,y-1],[x+rx-2,y+ry],
      [x+3,y+ry+1],[x-rx+3,y+ry]];
    const lamp=lamps[Math.round((x-48)/(5*pixelsPerMetre))];
    const vent=vents.find(v=>Math.abs(x-v-12)<rx+13);
    puddles.push({x,y,rx,ry,outline,lamp,vent,sources:[],ripples:[]});
    x+=rx+32+Math.floor(rng()*74);
  }

  const dripRandom=random(29816);
  for(let x=59;x<rightWall-15;x+=25+Math.floor(dripRandom()*30)){
    const roof=ceiling[Math.floor((x-leftWall)/5)][1];
    const pool=puddles.find(pool=>Math.abs(x-pool.x)<pool.rx*.66);
    drips.push({x,roof,floor:pool?.y??55+Math.floor(dripRandom()*8),
      period:3.7+dripRandom()*6,phase:dripRandom()*9});
    if(pool)pool.sources.push(drips.at(-1));
  }

  paintTunnelWorks(dirt,{leftWall,rightWall,ladderX,exitLadderX,cableBendX,cableY,
    findX,phoneX,phoneY,deskX,maxX,sparks,puddles,vents,drops,
    lamps,lampHeight});

  function drawDeskNotebook(g){
    // Open pages, a dark cover and handwritten lines catch the light on the bench.
    poly(g,'#37261f',[[deskX-17,43],[deskX-14,38],[deskX+3,38],[deskX+8,43],[deskX+6,46],[deskX-16,46]]);
    poly(g,'#78654a',[[deskX-16,43],[deskX-13,39],[deskX+3,39],[deskX+7,43],[deskX+6,45],[deskX-15,45]]);
    poly(g,'#d4bb89',[[deskX-16,43],[deskX-13,38],[deskX-6,38],[deskX-3,39],[deskX+3,38],[deskX+7,43],[deskX-3,44]]);
    line(g,'#806546',1,[[deskX-3,39],[deskX-3,44]]);
    line(g,'#9a7451',1,[[deskX-13,40],[deskX-6,41]]);
    line(g,'#9a7451',1,[[deskX-14,42],[deskX-7,43]]);
    line(g,'#9a7451',1,[[deskX,41],[deskX+4,40]]);
    rect(g,'#903e31',deskX+1,42,4,1);
  }

  function say(text,sound,seconds){
    showThought(`John: ${text}`);
    thoughtUntil=time+seconds;
    return playInteractionSound(sound,.8);
  }

  function updateCall(){
    if(!call)return false;
    if(time<call.next)return true;
    if(call.line===2){
      if(!call.ralphStarted){
        if(time<call.ralphAt)return true;
        showThought(`???: ${ralphMessage}`);
        call.ralphStarted=true;
        const currentCall=call;
        call.next=time+12;
        playInteractionSound('tunnelCallerRalph',.8,()=>call===currentCall&&call.line===2).then(source=>{
          if(!source||call!==currentCall||call.line!==2)return;
          call.next=time+source.buffer.duration+.25;
        });
        return true;
      }
    }
    if(call.line<callLines.length){
      const {text,sound,hold}=callLines[call.line++];
      say(text,sound,hold);
      call.next=thoughtUntil;
    }else{
      audio.hangUp();
      showThought('');
      call=null;
      phoneFinished=true;
    }
    return true;
  }

  function updateReflection(){
    if(reflectionFinished)return;
    if(reflectionStartedAt===undefined){
      if(time<reflectionReadyAt)return;
      reflectionStartedAt=time;
      playInteractionSound('tunnelReflectionJohn',.8).then(source=>{
        if(source)reflectionClock=trackRecording(source,soundContext.currentTime).elapsed;
      });
    }
    const elapsed=reflectionClock&&soundContext.state==='running'
      ? reflectionClock() : time-reflectionStartedAt;
    if(elapsed>=reflectionDuration){
      reflectionFinished=true;
      showThought('');
      return;
    }
    let line=reflectionLine;
    while(line+1<reflection.length&&elapsed>=reflection[line+1][0])line++;
    if(line===reflectionLine)return;
    reflectionLine=line;
    const text=reflection[line][1];
    showThought(text?`John: ${text}`:'');
  }

  function update(dt,canMove){
    time+=dt;
    const endFade=clamp((maxX-john.x)/(pixelsPerMetre*10),0,1);
    audio.update(endFade,canMove&&!call);
    if(updateCall())return;
    if(thoughtUntil&&time>=thoughtUntil){
      thoughtUntil=0;
      showThought('');
    }
    if(!canMove)return;
    if(time>=(phoneThoughtAt??Infinity)){
      phoneThoughtAt=Infinity;
      say('That was a really weird call... It sounded just like Ralph... but it couldn’t have been.','tunnelAfterCallJohn',7.4);
    }
    if(time>=cableThoughtAt){
      cableThoughtAt=Infinity;
      cableThoughtX=Math.min(maxX,john.x+5*pixelsPerMetre);
    }
    if(john.x>=cableThoughtX){
      cableThoughtX=Infinity;
      const text='Hmm… those cables along the wall might be powering the radio station.';
      say(text,'tunnelCableJohn',5.4);
    }
    updateReflection();
    const [dx,dy]=controls();
    if(dx||dy)destination=null;
    let moveX=dx,moveY=dy;
    const pace=tunnelWalkSpeed*dt;
    if(destination){
      const remainingX=destination.x-john.x,remainingY=destination.y-john.y;
      const distance=Math.hypot(remainingX,remainingY);
      if(distance<=pace){
        moveX=pace?remainingX/pace:0;
        moveY=pace?remainingY/pace:0;
        if(pace)destination=null;
      }else{
        moveX=remainingX/distance;
        moveY=remainingY/distance;
      }
    }
    const scale=pace/Math.max(1,Math.hypot(moveX,moveY));
    const x=clamp(john.x+moveX*scale,minX,maxX);
    const y=clamp(john.y+moveY*scale,minY,maxY);
    const distance=Math.hypot(x-john.x,y-john.y);
    john.moving=distance>.01;
    if(phoneFinished&&john.moving&&phoneThoughtAt===null)phoneThoughtAt=time+3;
    if(readNotebook&&john.moving&&reflectionStartedAt===undefined&&reflectionReadyAt===Infinity)reflectionReadyAt=time+5;
    if(Math.abs(x-john.x)>.01)john.look=[Math.sign(x-john.x),0];
    const step=advanceGait(john,distance,13);
    john.x=x;john.y=y;
    const pool=puddles.find(pool=>Math.abs(x-pool.x)<=pool.rx&&inside(x,y,pool.outline));
    if(step)audio.step(pool?'mud':'earth');
    if(pool&&john.moving&&(step||pool!==previousPool))pool.ripples.push({x,y,born:time});
    previousPool=pool;

    if(!noticedFind&&Math.abs(x-findX)<9){
      noticedFind=true;
      const firstLineEndsAt=time+3.6;
      say("Someone's been down here… recently.",'tunnelFindJohn',3.6).then(source=>{
        if(source)source.addEventListener('ended',()=>{cableThoughtAt=time+2;},{once:true});
        else cableThoughtAt=firstLineEndsAt+2;
      });
    }
    if(!foundNotebook&&Math.abs(x-deskX)<8){
      foundNotebook=true;
      john.moving=false;
      destination=null;
      audio.setNotebookMusic(true,true);
      openNotebook(true);
    }
    if(!answeredPhone){
      const distanceToPhone=Math.abs(x-phoneX);
      const proximity=clamp(1-distanceToPhone/phoneAudibleRange,0,1);
      audio.ring(.64*proximity**1.52);
      if(distanceToPhone<5){
        answeredPhone=true;
        john.moving=false;
        destination=null;
        keys.clear();
        stopJohn();
        audio.ring(0);
        call={line:0,next:time+.85,ralphAt:time+audio.answer()};
      }
    }
    const distanceToExit=Math.abs(x-exitLadderX);
    if(distanceToExit>23)atExit=false;
    if(reflectionFinished&&!atExit&&x>=exitLadderX-10){
      atExit=true;
      john.moving=false;
      destination=null;
      openTunnelExit();
    }
  }

  function pointAt(x,y){
    if(call)return;
    destination={
      x:clamp(Math.round(tunnel.cameraX)+(x-tunnel.left)*tunnel.width/tunnel.viewWidth,minX,maxX),
      y:clamp((y-tunnel.top)*height/tunnel.viewHeight,minY,maxY)
    };
  }

  function crawlSpider({x,y,phase}){
    x=Math.round(x+Math.sin(time*.38+phase)*9);
    y=Math.round(y+Math.sin(time*.55+phase)*2);
    const stride=Math.floor(time*3+phase)%2;
    for(const side of [-1,1]){
      const lift=side===1?stride:1-stride;
      rect(world,'#765443',x+2*side,y-1+lift,1,1);
      rect(world,'#765443',x+2*side,y+1+lift,1,1);
      rect(world,'#302122',x+side,y-1,1,4);
    }
    rect(world,'#251b1d',x,y-1,1,3);
    rect(world,'#ad8569',x,y-1,1,1);
  }

  function lampPower({index,phase,strength},voltage){
    const fault=(time+phase*3)%13;
    const flicker=index%4===1&&fault>9&&fault<9.9?.16+.63*Math.sin(fault*59)**2:1;
    return strength*voltage*flicker*(.94+.06*Math.sin(time*1.8+phase));
  }

  const fall=.68;
  function drawPool({x,y,rx,ry,outline,ripples,lamp,vent,sources},pose,voltage){
    world.save();
    world.beginPath();world.moveTo(...outline[0]);
    for(const point of outline.slice(1))world.lineTo(...point);
    world.closePath();world.clip();
    // Broken vertical reflections. The glints share the circuit with the lamps.
    const cold=vent!==undefined;
    const power=cold ? .69 : lampPower(lamp,voltage);
    const origin=clamp(cold?vent+12:lamp.x,x-rx+4,x+rx-4);
    if(power){
      world.save();
      world.globalAlpha=power;
      for(let j=-ry;j<=ry;j++){
        const w=2+Math.round((ry-Math.abs(j))*(cold?2:1.2));
        const dx=Math.round(1.7*Math.sin(x+j*2.7+time*1.4));
        rect(world,cold?'#9de2dc87':'#ffce808f',origin+dx-w/2,y+j,w,1);
        if(j%2===0)rect(world,cold?'#efffffac':'#ffedb9cc',origin+dx-1,y+j,2,1);
      }
      world.restore();
    }
    if(Math.abs(x-pose.x)<rx+7&&pose.y<=y+ry){
      world.save();
      world.globalAlpha=.48;
      world.translate(0,pose.y*1.54);
      world.scale(1,-.54);
      drawJohn(world,pose);
      world.restore();
    }
    const shift=Math.round(Math.sin(time*1.3+x)*rx*.18);
    rect(world,'#96b3af68',x-rx*.55+shift,y-1,Math.round(rx*.92),1);
    rect(world,'#91aeb558',x-rx*.35-shift,y+Math.min(2,ry-1),Math.round(rx*.52),1);
    for(const drip of sources){
      const impact=(time+drip.phase)%drip.period-fall;
      if(impact>=0&&impact<.78)waterRing(world,drip.x,y,1+impact*8,'#a1c9c4',.77-impact*.94);
    }
    while(ripples.length&&time-ripples[0].born>=.95)ripples.shift();
    for(const ripple of ripples){
      const age=time-ripple.born;
      waterRing(world,ripple.x,ripple.y,1+age*16,'#becebf',(1-age/.95)*.88);
    }
    world.restore();
  }

  function drawDrip({x,roof,floor,period,phase}){
    const age=(time+phase)%period;
    // The phone and the tool cabinet shelter the wall directly behind them.
    if(Math.abs(x-phoneX)<10)roof=phoneY+13;
    if(x>deskX+10&&x<deskX+25)roof=52;
    if(age>period-.5){
      rect(world,'#8eadae',x,roof,1,1+Number(age>period-.16));
    }else if(age<fall){
      const y=roof+(floor-roof)*(age/fall)**1.75;
      rect(world,'#a4c4bf',x,y,1,y>roof+12?2:1);
      if(age>.16)rect(world,'#739193',x,y-1,1,1);
    }else if(age<fall+.17){
      const spread=1+Math.floor((age-fall)*16);
      rect(world,'#cad9cc',x-spread,floor-1,1,1);
      rect(world,'#8daaae',x+spread,floor-2,1,1);
    }
  }

  function drawReceiver(pose){
    const ringing=!answeredPhone&&Math.abs(john.x-phoneX)<phoneAudibleRange;
    const vibration=ringing?Math.floor(time*22)%2:0;
    const x=call?pose.x+pose.faceX-3:phoneX-6;
    const y=call?pose.y-15-pose.inhale:phoneY-2-vibration;
    const loop=call?Math.max(y+8,phoneY+11):phoneY+14;
    line(world,'#121817',1.5,[[phoneX+5,phoneY+8],[phoneX+5,loop-2],
      [phoneX+3,loop],[x+2,loop+1],[x,loop-1],[x,y+6]]);
    if(call){
      // Fold the near arm up to the receiver as the idle pose breathes.
      rect(world,'#2b424b',x-1,y+5,3,5);
      rect(world,'#4e7373',x-1,y+4,2,4);
    }
    rect(world,'#13181a',x-1,y,2,7);
    for(const dy of [0,5]){
      rect(world,'#101715',x-1,y+dy,4,3);
      rect(world,'#908575',x-1,y+dy,3,1);
    }
    if(call){
      rect(world,'#d1986e',x-1,y+3,2,2);
      rect(world,'#426468',x,y+8,3,2);
      rect(world,'#30464a',x+1,y+10,3,1);
    }
    if(ringing){
      const on=Math.sin(time*7)>.15;
      if(on)glow(world,phoneX,phoneY-7,8,'#ff762c94');
      rect(world,on?'#fff5b5':'#e89d57',phoneX-2,phoneY-8,4,2);
    }
  }

  function torchBeam(ctx,x,y,direction,power,mask){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(direction,1);
    const origin=mask?x+Math.round(tunnel.cameraX):x;
    ctx.beginPath();
    ctx.rect(0,-12,Math.max(0,direction>0?rightWall-origin:origin-leftWall),27);
    ctx.clip();
    const ray=ctx.createLinearGradient(0,0,71,0);
    ray.addColorStop(0,mask?'rgba(0,0,0,'+(.91*power)+')':'rgba(221,222,179,'+(.18*power)+')');
    ray.addColorStop(.63,mask?'rgba(0,0,0,'+(.61*power)+')':'rgba(221,222,179,'+(.09*power)+')');
    ray.addColorStop(1,'#0000');
    if(!mask)ctx.globalCompositeOperation='screen';
    poly(ctx,ray,[[0,-1],[20,-5],[48,-9],[71,-7],[71,9],[48,13],[20,6],[0,1]]);
    ctx.restore();
  }

  function drawSpark(spark,pulse,offset){
    const x=spark.x-offset,y=spark.y;
    const direction=spark.x%2===0?1:-1;
    const spine=[[x,y],[x+2*direction,y-2],[x+4*direction,y-1],[x+6*direction,y-4],[x+9*direction,y-3]];
    const growth=clamp(pulse/.13,0,1);
    const fade=clamp((.23-pulse)/.1,0,1);
    const visible=1+growth*(spine.length-1);
    const trail=spine.slice(0,Math.floor(visible));
    if(trail.length<spine.length){
      const next=spine[trail.length],last=trail.at(-1),fraction=visible-Math.floor(visible);
      trail.push(last.map((value,i)=>Math.round(value+(next[i]-value)*fraction)));
    }
    cutLight(x+2*direction,y-1,11,.49*fade);
    world.globalAlpha=fade;
    line(world,'#756da5',2,trail);
    line(world,'#e2dafa',1,trail);
    if(growth>.45){
      const tip=clamp((growth-.45)/.45,0,1);
      line(world,'#b3a5dd',1,[spine[2],[x+Math.round((4+3*tip)*direction),y-1+Math.round(tip*4)]]);
    }
    if(growth>.75){
      const tip=clamp((growth-.75)/.25,0,1);
      line(world,'#b5a7e0',1,[spine[3],[x+Math.round((6+2*tip)*direction),y-4-Math.round(tip*2)]]);
    }
    world.globalAlpha=1;
  }

  function shaft(x,y,spread,drift,colour,alpha,depth=61-y){
    world.save();
    world.globalAlpha*=alpha;
    world.globalCompositeOperation='screen';
    const ray=world.createLinearGradient(x,y,x,y+depth);
    ray.addColorStop(0,colour);
    ray.addColorStop(1,colour+'00');
    const w=spread<20?4:9;
    poly(world,ray,[[x-w,y],[x+w,y],[x+drift+spread,y+depth],[x+drift-spread,y+depth]]);
    if(drift){
      poly(world,ray,[[x-3,y],[x,y],[x+drift+6,y+depth],[x+drift-1,y+depth]]);
      poly(world,ray,[[x+2,y],[x+3,y],[x+drift+12,y+depth],[x+drift+9,y+depth]]);
    }
    world.restore();
  }

  function cutLight(x,y,r,power,stretch=1){
    light.save();
    light.translate(x-r,y-r*stretch);light.scale(1,stretch);
    const glow=light.createRadialGradient(r,r,0,r,r,r);
    glow.addColorStop(0,'rgba(0,0,0,'+power+')');
    glow.addColorStop(.53,'rgba(0,0,0,'+(power*.68)+')');
    glow.addColorStop(1,'#0000');
    rect(light,glow,0,0,2*r,2*r);
    light.restore();
  }

  function render(view,width,outputHeight,dt){
    if(!width||!outputHeight)return;
    const visibleWidth=clamp(Math.round(width/outputHeight*height/cameraZoom),Math.ceil(72/cameraZoom),Math.ceil(360/cameraZoom));
    if(screen.width!==visibleWidth){
      screen.width=visibleWidth;
      shade.width=visibleWidth;
    }
    tunnel.width=visibleWidth;
    const scale=Math.min(width/visibleWidth,outputHeight*cameraZoom/height);
    const imageWidth=visibleWidth*scale,imageHeight=height*scale;
    tunnel.left=(width-imageWidth)/2/width;
    tunnel.top=(outputHeight-imageHeight)/2/outputHeight;
    tunnel.viewWidth=imageWidth/width;
    tunnel.viewHeight=imageHeight/outputHeight;
    const desired=clamp(john.x-Math.max(47,visibleWidth*.42),0,backdrop.width-visibleWidth);
    tunnel.cameraX+=(desired-tunnel.cameraX)*(1-Math.exp(-dt/.12));
    const offset=Math.round(tunnel.cameraX);
    const deskInFrame=!readNotebook&&phoneFinished&&deskX>=offset+12&&deskX<=offset+visibleWidth-12;
    if(deskInFrame&&!deskVisible)audio.setNotebookMusic(true);
    deskVisible=deskInFrame;
    world.clearRect(0,0,visibleWidth,height);
    world.save();world.translate(-offset,0);
    world.drawImage(backdrop,0,0);
    if(!readNotebook&&deskX>=offset-17&&deskX<=offset+visibleWidth+17)drawDeskNotebook(world);
    const brownout=time%18;
    const voltage=brownout>11.7&&brownout<12.8?.45+.25*Math.sin(brownout*21)**2:1;
    const pose=johnPose(john,time,'clip');
    for(const pool of puddles){
      if(pool.x+pool.rx>=offset&&pool.x-pool.rx<=offset+visibleWidth)drawPool(pool,pose,voltage);
    }
    for(const spider of spiders){
      if(spider.x>=offset-15&&spider.x<=offset+visibleWidth+15)crawlSpider(spider);
    }
    for(const drip of drips){
      if(drip.x>=offset-4&&drip.x<=offset+visibleWidth+4)drawDrip(drip);
    }
    const battery=flashlightPower(time);
    const direction=john.look[0];
    const {lensX:torchX,lensY:torchY}=pose;
    world.save();
    world.globalAlpha=.42;
    poly(world,'#0a1116',[[pose.x-9,pose.y],[pose.x-1,pose.y-2],[pose.x+9,pose.y],
      [pose.x+5,pose.y+2],[pose.x-5,pose.y+2]]);
    world.restore();
    if(battery)torchBeam(world,torchX,torchY,direction,battery,false);
    drawJohn(world,pose,battery);
    if(phoneX>=offset-14&&phoneX<=offset+visibleWidth+14)drawReceiver(pose);
    world.restore();

    light.globalCompositeOperation='source-over';
    light.clearRect(0,0,visibleWidth,height);
    rect(light,'#080d11ca',0,0,visibleWidth,height);
    light.globalCompositeOperation='destination-out';
    for(const lamp of lamps){
      const {x,index,strength}=lamp;
      if(!strength||x>=exitLadderX-10||x<offset-46||x>offset+visibleWidth+46)continue;
      const power=lampPower(lamp,voltage);
      const sx=x-offset,y=lampHeight(index);
      cutLight(sx,40,32,.89*power,.96);
      cutLight(sx,y,15,.95*power,.85);
      cutLight(sx,55,24,.75*power,.43);
      if(index===1)cutLight(findX-offset,54,19,.47*power,.58);
      world.save();
      world.globalAlpha=power;
      glow(world,sx,y,16,'#ff9b3885');
      shaft(sx,y+1,19,0,'#ffbb57',.24);
      rect(world,'#ffb84f',sx-3,y-1,7,3);
      rect(world,'#fff4c4',sx-3,y-1,7,2);
      for(const d of [-2,2])rect(world,'#744326',sx+d,y-1,1,3);
      // A few motes only show in the brightest part of the beam.
      if(!reducedIntroMotion){
        for(let i=0;i<4;i++){
          const a=lamp.phase*(i+4)+i*3.5;
          const age=(time*.12+a)%1;
          world.globalAlpha=.45*power*Math.sin(Math.PI*age);
          rect(world,'#ffe9b6',sx+6*Math.sin(a+time*.6),y+5+age*18,1,1);
        }
      }
      world.restore();
    }
    for(const x of vents){
      const sx=x-offset;
      if(sx< -54||sx>visibleWidth+38)continue;
      cutLight(sx,22,22,.7);
      cutLight(sx+9,43,32,.48,1.08);
      shaft(sx,20,21,15,'#82cbd0',.18);
      glow(world,sx,23,26,'#70c8d242');
    }
    if(offset<ladderX+45){
      const sx=ladderX-offset;
      cutLight(sx,22,23,.68,1.6);
      cutLight(sx,51,19,.51,.63);
      shaft(sx,4,15,4,'#8bdada',.38);
      glow(world,sx,7,20,'#88bdc54a');
    }
    if(exitLadderX>=offset-38&&exitLadderX<=offset+visibleWidth+38){
      const sx=exitLadderX-offset;
      cutLight(sx,33,33,.88,1.13);
      cutLight(sx,17,21,.78,.62);
      shaft(sx,15,12,-4,'#ffe9a4',.29);
      glow(world,sx,15,18,'#ffce754f');
    }
    if(Math.abs(phoneX-offset-visibleWidth/2)<visibleWidth/2+32){
      cutLight(phoneX-offset,36,30,.87);
      glow(world,phoneX-offset,phoneY-6,14,'#ff802330');
    }
    if(Math.abs(deskX-offset-visibleWidth/2)<visibleWidth/2+41){
      const sx=deskX-offset-14;
      cutLight(sx+6,38,26,.94,.87);
      shaft(sx,31,11,6,'#ffc347',.3,17);
      glow(world,sx,31,14,'#ffab417a');
    }
    if(battery){
      torchBeam(light,torchX-offset,torchY,direction,battery,true);
      cutLight(john.x-offset,john.y-8,18,.64*battery,.88);
    }
    for(const spark of sparks){
      const sparkTime=time+spark.phase;
      const cycle=Math.floor(sparkTime/spark.period);
      const pulse=sparkTime%spark.period;
      if(pulse>.23||spark.x<offset-14||spark.x>offset+visibleWidth+14)continue;
      if(spark.lastHeardCycle!==cycle&&spark.x>=offset&&spark.x<offset+visibleWidth&&!interactionsPaused()){
        spark.lastHeardCycle=cycle;
        audio.spark();
      }
      drawSpark(spark,pulse,offset);
    }
    light.globalCompositeOperation='source-over';
    world.drawImage(shade,0,0);
    view.imageSmoothingEnabled=false;
    rect(view,'#080d11',0,0,width,outputHeight);
    view.drawImage(screen,tunnel.left*width,tunnel.top*outputHeight,imageWidth,imageHeight);
  }

  function closeNotebook(){
    readNotebook=true;
    audio.setNotebookMusic(false);
  }

  return {update,pointAt,render,closeNotebook,canReadNotebook:()=>!call,fadeOut:audio.fadeOut};
}
