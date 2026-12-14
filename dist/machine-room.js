'use strict';

// Ralph stands at the right keyboard, just behind the walkable strip.
const machineHall={
  width:1104,entry:{x:31,y:131},console:{x:154,y:111},ralph:{x:778,y:120},
  fans:[462,501,1060],walk:{left:19,right:1080,back:123,front:139}
};

function createMachineRoom(leave){
  const {width,entry,walk}=machineHall;
  const john={...entry,look:[1,0],phase:0,moving:false};
  const ralph=createRalph(machineHall.ralph);
  function stageJump(){
    target=approach=null;
    // The test jump bypasses John's walk and the original encounter.
    Object.assign(john,{x:ralph.x-24,y:124,look:[0,-1],moving:false});
    Object.assign(ralph,{state:'idle',noticed:true,look:[0,-1],y:machineHall.ralph.y,time:0,moving:false});
    camera.follow=null;
  }
  const instrument=createModularInstrument(()=>{
    stageJump();reunion.awaken();
  });
  const reunion=createReunion(john,ralph,instrument);
  const responseJump=document.querySelector('#response-jump');
  responseJump.onclick=()=>{
    if(interactionsPaused()||reunion.started)return;
    stageJump();reunion.start(true);
  };
  const jump=document.querySelector('#synth-jump');
  document.querySelector('#machine-shortcuts').hidden=false;
  document.querySelector('#awakening-jump').onclick=()=>{
    if(!interactionsPaused()&&!reunion.active)instrument.replay();
  };
  jump.onclick=()=>{
    if(interactionsPaused()||reunion.active)return;
    target=null;
    showThought('');
    responseJump.hidden=true;
    instrument.open();
  };
  const art=createMachineArt(machineHall);
  const audio=createMachineAmbience(soundContext);
  const camera={x:0,y:0,w:0,h:0};
  let time=0,target=null,pulseAt=5.6,lastPulse=-10,approach=null;
  let returning=false,reminded=false,reminder=null;
  function startReturn(){
    stageJump();
    john.look=ralph.look=[-1,0];
    instrument.replay(true);
    returning=true;
  }
  const pulseRandom=random(177);
  function pointAt(nx,ny){
    if(reunion.active){reunion.advance();return;}
    target=[clamp(camera.x+camera.w*nx,walk.left,walk.right),
      clamp(camera.y+camera.h*ny,walk.back,walk.front)];
  }

  function update(dt,canMove){
    if(modularDialog.open)return;
    time+=dt;
    john.moving=false;
    if(canMove&&!reunion.active){
      let [dx,dy]=controls();
      if(dx||dy)target=null;
      else if(target){
        dx=target[0]-john.x;dy=target[1]-john.y;
        if(Math.hypot(dx,dy)<.15)target=null;
      }
      const d=Math.hypot(dx,dy),step=Math.min(36*dt,d);
      if(step>0){
        const x=clamp(john.x+dx*step/d,walk.left,walk.right);
        const y=clamp(john.y+dy*step/d,walk.back,walk.front);
        const moved=Math.hypot(x-john.x,y-john.y);
        john.moving=moved>.001;
        if(john.moving)john.look=[x-john.x,y-john.y];
        john.x=x;john.y=y;
        if(advanceGait(john,moved,15))playFootstep('gravel',audio?.feet);
      }
    }
    if(canMove&&!instrument.solved&&!reunion.started&&Math.hypot(john.x-ralph.x,john.y-ralph.y)<=34){
      target=null;john.moving=false;
      john.look=[1,0];
      approach={x:john.x,y:john.y,at:performance.now()};
      reunion.start();
    }
    // Finish the last step during the greeting, before the close-up.
    if(approach){
      const k=clamp((performance.now()-approach.at)/850,0,1);
      const x=approach.x+(ralph.x-24-approach.x)*k;
      const y=approach.y+(124-approach.y)*k;
      john.moving=k<1;
      if(advanceGait(john,Math.hypot(x-john.x,y-john.y),15))playFootstep('gravel',audio?.feet);
      john.x=x;john.y=y;
      if(k===1)approach=null;
    }
    if(returning){
      followJohn(ralph,john,dt);
      if(!reminded&&john.x<395){
        reminded=true;
        reminder=returnDialogue([['John','The signal locator will help us find out who’s talking to us.','locatorReminder']]);
      }
      if(reminder?.())reminder=null;
      if(canMove&&john.x<=36){
        target=null;keys.clear();
        instrument.setMusicLevel(0);
        audio?.fade();
        leave();
      }
    }else ralph.update(dt,john);
    reunion.update();
    if(instrument.solved&&!reunion.active&&!returning){
      returning=true;
      target=null;
    }
    if(returning){
      document.querySelector('#machine-shortcuts').hidden=true;
      if(canMove&&john.x>36)instrument.setMusicLevel(.48/(1+((john.x-754)/235)**2));
    }
    if(reunion.started&&!responseJump.hidden)responseJump.hidden=true;
    const pulse=time>=pulseAt;
    if(pulse){
      lastPulse=time;
      pulseAt=time+6+pulseRandom()*8;
    }
    audio?.update(john.x,pulse&&!reunion.active);
  }

  function render(view,w,h,dt){
    if(modularDialog.open)return;
    const normal=Math.min(h/156,w/145);
    const vw=w/normal;
    const goal=vw>=width?(width-vw)/2:clamp(john.x-vw*.44,0,width-vw);
    camera.follow=(camera.follow??goal)+(goal-(camera.follow??goal))*(1-Math.exp(-dt*9));
    const shot=reunion.frame(w,h,normal,camera.follow+vw/2);
    const scale=shot.scale;
    camera.w=w/scale;camera.h=h/scale;
    camera.x=shot.x-camera.w/2;camera.y=shot.y-camera.h/2;
    view.save();
    view.imageSmoothingEnabled=false;
    view.fillStyle='#040909';view.fillRect(0,0,w,h);
    view.scale(scale,scale);
    view.translate(-Math.round(camera.x*2)/2,-Math.round(camera.y*2)/2);
    art(view,camera,john,time,time-lastPulse,ralph,instrument.musicTime());
    view.restore();
    reunion.overlay(view,w,h);
  }

  return {pointAt,update,render,startReturn,dispose:instrument.stop,interact:reunion.advance};
}

function createMachineAmbience(ctx){
  if(!ctx)return;
  const bus=ctx.createGain(),feet=ctx.createGain(),air=ctx.createGain();
  const pan=ctx.createStereoPanner?.();
  bus.gain.value=0;bus.connect(ctx.destination);
  feet.gain.value=.46;feet.connect(bus);
  air.gain.value=.36;air.connect(pan??bus);pan?.connect(bus);
  fadeSoundBus(bus,1,1.9);

  const motors=[];
  // Slight beating between a mains transformer and an unloaded motor.
  for(const [hz,level] of [[50,.022],[49.74,.009],[100,.008],[150,.003],[201,.0014]]){
    const tone=ctx.createOscillator(),gain=ctx.createGain();
    tone.frequency.value=hz;gain.gain.value=level;
    tone.connect(gain);gain.connect(bus);tone.start();motors.push(tone);
  }
  const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
  const rng=random(8033);
  for(let i=0;i<2;i++){
    const channel=noise.getChannelData(i);
    for(let n=0;n<channel.length;n++)channel[n]=rng()*2-1;
  }
  const source=ctx.createBufferSource();
  source.buffer=noise;source.loop=true;
  for(const [frequency,q,level,destination] of [[63,1.1,.26,bus],[355,.72,.083,air],[1120,1.6,.017,air]]){
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
    gain.gain.value=level;
    source.connect(filter);filter.connect(gain);gain.connect(destination);
  }
  source.start();
  let lastX=-100;
  function update(x,pulse){
    const now=ctx.currentTime;
    if(Math.abs(x-lastX)>1){
      lastX=x;
      const dx=machineHall.fans.map(f=>f-x).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
      air.gain.setTargetAtTime(.38+.6/(1+(dx/70)**2),now,.28);
      pan?.pan.setTargetAtTime(.36*Math.sin(clamp(dx/100,-1,1)*Math.PI),now,.3);
    }
    if(!pulse||ctx.state!=='running')return;
    const tone=ctx.createOscillator(),envelope=ctx.createGain();
    tone.frequency.setValueAtTime(660,now);
    tone.frequency.exponentialRampToValueAtTime(455,now+.095);
    envelope.gain.setValueAtTime(0,now);
    envelope.gain.linearRampToValueAtTime(.009,now+.009);
    envelope.gain.exponentialRampToValueAtTime(.00001,now+.26);
    tone.connect(envelope);envelope.connect(bus);
    tone.start(now);tone.stop(now+.27);
    tone.onended=()=>{tone.disconnect();envelope.disconnect();};
  }
  return {feet,update,fade(){
    const seconds=reducedIntroMotion?0:hatchFade/1000;
    fadeSoundBus(bus,0,seconds);
    for(const node of [...motors,source])node.stop(ctx.currentTime+seconds);
  }};
}

// Same pose and stride fields as John. Once he notices John, Ralph stays
// attentive. A later scene can use the idle pose for dialogue or advanceGait
// with moving=true for walking, without a second movement controller.
function createRalph(position){
  return {...position,look:[0,-1],phase:0,moving:false,state:'working',workTime:0,time:0,turn:0,
    update(dt,john){
      this.time+=dt;
      const dx=john.x-this.x,dy=john.y-this.y;
      if(this.state==='working'){
        this.workTime=reducedIntroMotion?0:this.time;
        if(!this.noticed)return;
        this.state='turning';
        this.time=0;
        this.look=[Math.sign(dx)||-1,-1];
      }
      if(this.state==='turning'){
        this.turn=reducedIntroMotion?1:Math.min(1,this.time/.58);
        if(this.turn<1)return;
        this.state='idle';
        this.time=0;
      }
      if(this.state==='idle')this.look=[dx,dy];
    }
  };
}

// Both corridors use the same floor coordinates as John's feet.
function companionAt(john){
  return Object.assign(createRalph({x:john.x+21,y:john.y-3}),{
    state:'idle',noticed:true,look:[-1,0]
  });
}

function followJohn(ralph,john,dt){
  ralph.time+=dt;
  const dx=john.x-ralph.x,dy=john.y-ralph.y;
  const distance=Math.hypot(dx,dy);
  const step=Math.min(40*dt,Math.max(0,distance-20));
  ralph.moving=step>.001;
  if(ralph.moving){
    ralph.look=[dx,dy];
    ralph.x+=dx*step/distance;
    ralph.y+=dy*step/distance;
    advanceGait(ralph,step,14);
  }else if(distance>9)ralph.look=[dx,dy];
}

// Recordings use the same voices as the reunion. Captions also work without audio.
function returnDialogue(lines,delay=0){
  let next=performance.now()+delay*1000,index=0;
  return ()=>{
    if(performance.now()<next)return false;
    if(index===lines.length){
      showThought('');delete johnThought.dataset.speaker;
      return true;
    }
    const [speaker,text,key]=lines[index++];
    johnThought.dataset.speaker=speaker;
    showThought(speaker+': '+text);
    next=Infinity;
    Promise.resolve(soundDownloads[key]).then(buffer=>{
      const audible=buffer&&soundContext?.state==='running';
      if(audible)playSound(buffer,soundContext.destination,.85);
      next=performance.now()+1000*(audible?buffer.duration+.55:Math.max(2,text.length*.065));
    });
    return false;
  };
}

// In the station and yard, retrace John's actual steps around obstacles.
function followPath(ralph,john,dt){
  const trail=ralph.trail??=[{x:john.x,y:john.y}];
  const last=trail.at(-1);
  const added=Math.hypot(john.x-last.x,john.y-last.y);
  ralph.remaining??=Math.hypot(ralph.x-last.x,ralph.y-last.y);
  if(added>.01){
    trail.push({x:john.x,y:john.y});
    ralph.remaining+=added;
  }
  let budget=Math.min(dt*50,Math.max(0,ralph.remaining-17));
  ralph.time+=dt;ralph.moving=false;
  while(budget>.001&&trail.length){
    const dx=trail[0].x-ralph.x,dy=trail[0].y-ralph.y;
    const d=Math.hypot(dx,dy),step=Math.min(d,budget);
    if(d<=budget)trail.shift();
    if(!step)continue;
    ralph.look=[dx,dy];ralph.moving=true;
    ralph.x+=dx*step/d;ralph.y+=dy*step/d;
    advanceGait(ralph,step,14);
    ralph.remaining-=step;budget-=step;
  }
  if(!ralph.moving)ralph.look=[john.x-ralph.x,john.y-ralph.y];
}
