'use strict';

const acidPanel=document.querySelector('#acid-panel');
const workshopReading=document.querySelector('#workshop-reading');

function createWorkshop(leave,returning=false){
  const width=974,height=224;
  const john={x:34,y:170,look:[1,0],phase:0,moving:false};
  const camera={x:0,y:0,w:260,h:156};
  const switchbox={id:'lights',x:88,y:110,radius:8,label:'Switch on lights'};
  const wallPoster={id:'poster',x:236,y:111,radius:15,label:'Read wall poster'};
  const notebook={id:'notebook',x:408,y:126,radius:13,label:'Read notebook'};
  const scribbles={id:'scribbles',x:628,y:112,radius:24,label:'Read wall scribbles'};
  const synth={id:'acid',x:470,y:125,radius:39,label:'Use Acid Research'};
  const door={id:'door',x:900,y:121,radius:25,label:'Inspect steel door'};
  const fixtures=[switchbox,wallPoster,notebook,scribbles,synth,door];
  const art=createWorkshopArt(width,height,fixtures);
  const buffer=document.createElement('canvas');
  const paint=buffer.getContext('2d');
  const use=document.querySelector('#workshop-use');
  const notes=document.querySelector('#workshop-clues');
  const ctx=soundContext;
  let time=0,lightAt=Infinity,openAt=Infinity,target=null,fromPanel=false,clueId='corridor';
  const motors=[];
  let bus,footBus,humLevel,motionTarget,leaving=false;
  const collected=new Set(['corridor']);
  const spoken=new Set(),dialogue=[];
  let thoughtUntil=0,solvedInEditor=false;

  function queueLine(id,text){
    if(spoken.has(id))return;
    spoken.add(id);
    dialogue.push(text);
  }

  function updateDialogue(){
    if(time<thoughtUntil||johnIsSpeaking())return;
    const text=dialogue.shift();
    if(!text){showThought('');return;}
    showThought('John: '+text);
    speakJohn(text,.85);
    thoughtUntil=time+Math.max(1.5,text.length*.055);
  }

  if(ctx){
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
    fadeSoundBus(bus,1,1.8);
    footBus=ctx.createGain();footBus.gain.value=.52;footBus.connect(bus);
    humLevel=ctx.createGain();humLevel.gain.value=.028;humLevel.connect(bus);
    for(const [frequency,wave,level] of [[49,'sine',1],[98,'triangle',.17]]){
      const oscillator=ctx.createOscillator(),gain=ctx.createGain();
      oscillator.frequency.value=frequency;oscillator.type=wave;gain.gain.value=level;
      oscillator.connect(gain);gain.connect(humLevel);oscillator.start();motors.push(oscillator);
    }
  }

  function mechanical(frequency,duration,level,offset=0){
    if(!ctx||ctx.state!=='running')return;
    const at=ctx.currentTime+offset;
    const oscillator=ctx.createOscillator(),gain=ctx.createGain();
    oscillator.type='triangle';
    oscillator.frequency.setValueAtTime(frequency,at);
    oscillator.frequency.exponentialRampToValueAtTime(frequency*.42,at+duration*.8);
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(level,at+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    oscillator.connect(gain);gain.connect(bus);
    oscillator.start(at);oscillator.stop(at+duration);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  }

  const lock=acidPanel.querySelector('.acid-lock');
  const lockMessage=lock.querySelector('#acid-lock-message');
  const doorOpeningTime=1.8;
  const ralph=returning?companionAt(Object.assign(john,{x:door.x-8,look:[-1,0]})):null;
  if(returning){
    lightAt=openAt=-4;
    let call=null,answered=false,exchange=null;
    function walkBack(dt,canMove){
      time+=dt;
      john.moving=ralph.moving=false;
      if(call){call(time);return;}
      if(exchange){
        if(exchange())exchange=null;
        return;
      }
      if(!canMove)return;
      let [dx,dy]=controls();
      if(dx||dy)target=null;
      else if(target){
        dx=target[0]-john.x;dy=target[1]-john.y;
        if(Math.hypot(dx,dy)<.15)target=null;
      }
      const d=Math.hypot(dx,dy),k=d?Math.min(1,36*dt/d):0;
      const x=clamp(john.x+dx*k,24,927),y=clamp(john.y+dy*k,158,181);
      const moved=Math.hypot(x-john.x,y-john.y);
      john.moving=moved>.001;
      if(john.moving)john.look=[x-john.x,y-john.y];
      john.x=x;john.y=y;
      if(advanceGait(john,moved,15))playFootstep('gravel',footBus);
      followJohn(ralph,john,dt);
      if(!answered&&john.x<=width/2){
        john.moving=ralph.moving=false;
        target=null;
        call=createPhoneCall('distressCall',[
          ['John','Clarence?'],['Clarence','Help me.'],['Clarence','Please, help me.']
        ],[0,1.38,3.13],4.95,()=>{
          call=null;answered=true;
          exchange=returnDialogue([
            ['John','Clarence is in trouble.','clarenceTrouble'],
            ['Ralph','I hope we can save her.','saveHer']
          ],3);
          keys.clear();
          john.look=[1,0];ralph.look=[-1,0];
        },'Incoming call · Clarence');
        call(time);
      }else if(john.x<=45){
        keys.clear();target=null;
        if(bus)fadeSoundBus(bus,0,reducedIntroMotion?0:hatchFade/1000);
        leave();
      }
    }
    return {update:walkBack,render,dispose,interact(){},pointAt(nx,ny){
      if(!call&&!exchange)target=[clamp(camera.x+camera.w*nx,24,927),clamp(camera.y+camera.h*ny,158,181)];
    }};
  }
  const instrument=createWorkshopSynth(async ()=>{
    openAt=time;
    lock.classList.add('is-locked');
    lockMessage.textContent='Funky Groove Locked In';
    if(ctx?.state!=='running')return 0;
    const doorSound=await soundDownloads.hatchOpen;
    if(!doorSound||ctx.state!=='running')return ctx.currentTime;
    const distance=Math.abs(door.x-john.x);
    const pan=ctx.createStereoPanner?.();
    if(pan){
      pan.pan.value=clamp((door.x-john.x)/520,-.55,.55);
      pan.connect(bus);
    }
    const level=.72/(1+distance/650);
    const at=ctx.currentTime;
    const source=playSound(doorSound,pan??bus,level,{at});
    source.addEventListener('ended',()=>pan?.disconnect(),{once:true});
    return at+doorSound.duration;
  });
  const play=acidPanel.querySelector('[data-acid-play]');
  const scope=acidPanel.querySelector('#acid-scope').getContext('2d');
  const waveData=new Float32Array(instrument.analyser?.fftSize??1024);
  const sequence=acidPanel.querySelector('#acid-steps');
  const meter=acidPanel.querySelector('#acid-signal');

  sequence.replaceChildren();
  const ruler=document.createElement('div');
  ruler.className='station-row';
  ruler.append(document.createElement('span'));
  for(let i=1;i<=16;i++){
    const number=document.createElement('span');
    number.textContent=i;
    ruler.append(number);
  }
  sequence.append(ruler);
  const cells=stationTracks.map((label,row)=>{
    const lane=document.createElement('div'),name=document.createElement('strong');
    lane.className='station-row';name.textContent=label;lane.append(name);
    const buttons=instrument.steps[row].map((_,index)=>{
      const button=document.createElement('button');
      button.type='button';button.className='station-cell';
      button.setAttribute('aria-label',label+' step '+(index+1));
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        instrument.toggle(row,index);
        const on=instrument.steps[row][index];
        button.classList.toggle('is-lit',on);
        button.setAttribute('aria-pressed',String(on));
      };
      lane.append(button);
      return button;
    });
    sequence.append(lane);
    return buttons;
  });

  for(const button of acidPanel.querySelectorAll('[data-wave]'))button.onclick=()=>{
    instrument.change('wave',button.dataset.wave);
    for(const wave of acidPanel.querySelectorAll('[data-wave]'))wave.setAttribute('aria-pressed',String(wave===button));
  };
  for(const dial of acidPanel.querySelectorAll('[data-parameter]')){
    const update=()=>{
      const value=Number(dial.value)/100;
      instrument.change(dial.dataset.parameter,value);
      dial.parentElement.style.setProperty('--angle',(-130+260*value)+'deg');
    };
    dial.oninput=update;
    const knob=dial.parentElement.querySelector('.acid-knob');
    let drag;
    knob.onpointerdown=event=>{
      event.preventDefault();
      dial.focus();
      drag={x:event.clientX,y:event.clientY,value:Number(dial.value)};
      knob.setPointerCapture(event.pointerId);
    };
    knob.onpointermove=event=>{
      if(!knob.hasPointerCapture(event.pointerId))return;
      dial.value=Math.round(drag.value+(drag.y-event.clientY+event.clientX-drag.x)*.8);
      update();
    };
    update();
  }

  function transport(running){
    instrument.setRunning(running);
    play.textContent=running?'Stop':'Play';
    play.setAttribute('aria-pressed',String(running));
  }

  play.onclick=()=>transport(!instrument.running);
  acidPanel.querySelector('[data-acid-close]').onclick=()=>acidPanel.close();
  acidPanel.querySelector('[data-acid-notes]').onclick=()=>{
    acidPanel.close();
    showClue(clueId,true);
  };
  use.onclick=()=>interact();
  notes.onclick=()=>showClue(clueId);

  const titles={corridor:'Corridor poster',poster:'Wall poster',notebook:"Ralph’s notebook",scribbles:'Wall scribbles',door:'Steel door'};
  const clueContent=workshopReading.querySelector('#workshop-clue-content');
  const clueTabs=workshopReading.querySelector('#workshop-clue-tabs');
  const closeClue=workshopReading.querySelector('[data-workshop-close]');

  function paragraph(content){
    const p=document.createElement('p');
    p.textContent=content;
    clueContent.append(p);
  }

  function diagram(kind){
    const image=document.createElement('canvas');
    image.className='workshop-diagram';image.width=218;image.height=90;
    image.setAttribute('role','img');
    clueContent.append(image);
    const p=image.getContext('2d');
    const ink='#393c2e';
    if(kind==='notebook'){
      image.setAttribute('aria-label',`A boxed ${workshopPuzzle.wave} wave above a low-pass curve.`);
      line(p,ink,2,[[14,33],[36,13],[36,33],[58,13],[58,33],[80,13]]);
      line(p,ink,2,[[105,33],[117,33],[117,15],[133,15],[133,33],[149,33],[149,15],[165,15],[165,33],[184,33]]);
      const correct=workshopPuzzle.wave==='saw'?8:101;
      const crossed=correct===8?101:8;
      line(p,'#963e31',2,[[crossed+3,14],[crossed+83,37]]);
      p.strokeStyle=ink;p.strokeRect(correct,8,90,33);
      line(p,ink,1,[[20,80],[20,52],[194,52]]);
      line(p,ink,2,[[24,61],[98,61],[115,57],[124,60],[132,69],[157,78],[193,80]]);
    }else{
      const positions=[workshopPuzzle.cutoff.center,workshopPuzzle.resonance.center];
      image.setAttribute('aria-label',`Cutoff around ${Math.round(positions[0]*100)} percent. Resonance around ${Math.round(positions[1]*100)} percent.`);
      for(const [i,key] of ['CUTOFF','RESONANCE'].entries()){
        const x=58+i*103,y=37;
        p.strokeStyle=ink;
        p.beginPath();p.arc(x,y,21,0,Math.PI*2);p.stroke();
        const angle=(positions[i]-.5)*Math.PI*1.44-Math.PI/2;
        line(p,'#7f421e',2,[[x,y],[x+Math.cos(angle)*19,y+Math.sin(angle)*19]]);
        for(let j=0;j<=4;j++){
          const a=(j/4-.5)*Math.PI*1.44-Math.PI/2;
          line(p,ink,1,[[x+Math.cos(a)*25,y+Math.sin(a)*25],[x+Math.cos(a)*29,y+Math.sin(a)*29]]);
        }
        p.fillStyle=ink;p.font='11px monospace';p.textAlign='center';p.fillText(key,x,78);
      }
    }
  }

  function showClue(id,returnToPanel=false){
    fromPanel=returnToPanel;
    if(id!=='door')clueId=id;
    keys.clear();target=null;motionTarget=null;john.moving=false;
    workshopReading.querySelector('h2').textContent=titles[id];
    workshopReading.querySelector('article').dataset.clue=id;
    clueContent.replaceChildren();clueTabs.replaceChildren();
    closeClue.textContent=returnToPanel?'Return to synthesizer':'Close';
    if(id!=='door'){
      for(const name of collected){
        const tab=document.createElement('button');
        tab.type='button';tab.textContent=titles[name];
        tab.setAttribute('aria-pressed',String(name===id));
        tab.onclick=()=>{showClue(name,returnToPanel);clueTabs.querySelector('[aria-pressed=true]')?.focus();};
        clueTabs.append(tab);
      }
    }
    if(id==='poster'||id==='corridor'){
      if(id==='poster')paragraph('Bank B · Add these steps to the corridor sheet.');
      renderBasementPattern(clueContent,id==='poster'?workshopPuzzle.poster:basementInventory.rhythmPoster);
    }else if(id==='notebook'){
      paragraph('Experiment #291 · R. H.');
      paragraph(`Use ${workshopPuzzle.wave.toUpperCase()} for the tone oscillator. The receiver follows the pulse train through the low-pass stage.`);
      diagram(id);
    }else if(id==='scribbles'){
      paragraph('Door relay · Filter trim marks');
      diagram(id);
      paragraph('Hold the complete sequence for one full cycle.');
    }else{
      paragraph(instrument.unlocked?'A dark passage lies beyond the steel door.':'The steel bolt is still engaged. A bank of thick cables runs back to the workbench.');
    }
    if(!workshopReading.open){
      workshopReading.showModal();
      closeClue.focus();
    }
  }

  closeClue.onclick=()=>workshopReading.close();
  workshopReading.addEventListener('close',()=>{
    if(!fromPanel)return;
    fromPanel=false;
    acidPanel.showModal();
    play.focus();
  });

  function nearby(){
    const available=time<lightAt?[switchbox]:fixtures.slice(1);
    const near=available.filter(fixture=>Math.abs(john.x-fixture.x)<(fixture===synth?37:25))
      .sort((a,b)=>Math.abs(a.x-john.x)-Math.abs(b.x-john.x));
    return near[0];
  }

  function interact(fixture=nearby()){
    if(!fixture||interactionsPaused())return;
    keys.clear();target=null;motionTarget=null;john.moving=false;
    if(fixture===switchbox){
      lightAt=time;
      queueLine('lights',"Oh that's better.");
      mechanical(570,.09,.13);
      mechanical(180,.18,.07,.07);
      humLevel?.gain.setTargetAtTime(.017,ctx.currentTime,.38);
      return;
    }
    if(fixture===synth){
      acidPanel.showModal();
      transport(true);
      cells[0][0].focus();
      return;
    }
    if(fixture===door&&instrument.unlocked){
      if(time-openAt<doorOpeningTime)return;
      leaving=true;
      use.hidden=notes.hidden=true;
      stopJohn();
      showThought('');
      const fade=reducedIntroMotion?0:hatchFade/1000;
      if(bus)fadeSoundBus(bus,0,fade);
      instrument.fadeOut(fade);
      leave();
      return;
    }
    if(fixture!==door)collected.add(fixture.id);
    showClue(fixture.id);
  }

  function pointAt(nx,ny){
    const x=camera.x+nx*camera.w,y=camera.y+ny*camera.h;
    const available=time<lightAt?[switchbox]:fixtures.slice(1);
    const item=available.find(f=>Math.abs(f.x-x)<=f.radius&&Math.abs(f.y-y)<20);
    if(item&&Math.abs(john.x-item.x)<(item===synth?37:25)){interact(item);return;}
    motionTarget=item??null;
    target=[clamp(item?.x??x,24,927),item?168:clamp(y,158,181)];
  }

  let previousStep=-1;
  function updatePanel(){
    const current=instrument.playhead;
    if(current!==previousStep){
      for(const row of cells){
        if(previousStep>=0)row[previousStep].classList.remove('is-current');
        if(current>=0)row[current].classList.add('is-current');
      }
      previousStep=current;
    }
    meter.value=instrument.signal();
    instrument.analyser?.getFloatTimeDomainData(waveData);
    const {width:w,height:h}=scope.canvas;
    rect(scope,'#0c2018',0,0,w,h);
    for(let x=0;x<w;x+=18)rect(scope,'#2b4535',x,0,1,h);
    for(let y=7;y<h;y+=14)rect(scope,'#263f2e',0,y,w,1);
    let offset=0;
    for(let i=1;i<waveData.length/3;i++){
      if(waveData[i]>=0&&waveData[i-1]<0){offset=i;break;}
    }
    scope.strokeStyle='#acda9d';scope.beginPath();
    for(let x=0;x<w;x++){
      const sample=waveData[offset+x*2]??0;
      const y=h/2-clamp(sample*2,-.92,.92)*(h/2-2);
      if(x)scope.lineTo(x,y);else scope.moveTo(x,y);
    }
    scope.stroke();
  }

  function update(dt,canMove){
    time+=dt;
    if(leaving){
      const dx=door.x-john.x,dy=153-john.y;
      const d=Math.hypot(dx,dy),step=Math.min(36*dt,d);
      john.moving=step>.001;
      if(john.moving){
        john.look=[dx,dy];
        john.x+=dx*step/d;john.y+=dy*step/d;
        if(advanceGait(john,step,15))playFootstep('gravel',footBus);
      }
      return;
    }
    instrument.tick(Math.abs(john.x-synth.x),acidPanel.open||fromPanel);
    if(acidPanel.open&&instrument.unlocked)solvedInEditor=true;
    if(acidPanel.open)updatePanel();
    if(canMove){
      queueLine('entry','Darkness.');
      if(solvedInEditor)queueLine('solved',"That was funky. But why is a music device hidden in the basement?");
      let [dx,dy]=controls();
      const pace=36*dt;
      if(dx||dy){target=null;motionTarget=null;}
      else if(target){
        dx=target[0]-john.x;dy=target[1]-john.y;
        if(Math.hypot(dx,dy)<.15)target=null;
      }
      const distance=Math.hypot(dx,dy),scale=distance?Math.min(pace,distance)/distance:0;
      const previousX=john.x,previousY=john.y;
      john.x=clamp(john.x+dx*scale,24,927);
      john.y=clamp(john.y+dy*scale,158,181);
      const moved=Math.hypot(john.x-previousX,john.y-previousY);
      john.moving=moved>.001;
      if(john.moving)john.look=[john.x-previousX,john.y-previousY];
      if(advanceGait(john,moved,15)&&footBus)playFootstep('gravel',footBus);
      const current=nearby();
      if(time>=lightAt){
        if(john.x>=155)queueLine('rack',"I need to understand what's transmitting the signal.");
        if(john.x>=synth.x-37)queueLine('synth','Another music device. Hmm');
        if(instrument.unlocked&&john.x>=(synth.x+door.x)/2)
          queueLine('ralph','The music machine reminds me of something Ralph build, many years ago');
        if(!instrument.unlocked&&current===door)queueLine('door','The door is locked.');
      }
      use.hidden=!current;
      if(current===door&&instrument.unlocked){
        use.hidden=time-openAt<doorOpeningTime;
        use.textContent='Enter Machine Room';
      }else if(current)use.textContent=current.label;
      notes.hidden=time<lightAt;
      if(motionTarget&&current===motionTarget)interact(current);
    }else john.moving=false;
    updateDialogue();
  }

  function render(view,w,h,dt){
    const scale=Math.min(h/156,w/145);
    camera.w=Math.ceil(w/scale);camera.h=Math.ceil(h/scale);
    const ease=1-Math.exp(-dt*9);
    const x=camera.w>=width?(width-camera.w)/2:clamp(john.x-camera.w*.46,0,width-camera.w);
    const y=camera.h>=height?(height-camera.h)/2:clamp(john.y-camera.h*.56,0,height-camera.h);
    camera.x=time<=dt?x:camera.x+(x-camera.x)*ease;
    camera.y=time<=dt?y:camera.y+(y-camera.y)*ease;
    if(buffer.width!==camera.w||buffer.height!==camera.h){buffer.width=camera.w;buffer.height=camera.h;}
    rect(paint,'#030605',0,0,camera.w,camera.h);
    const age=time-lightAt;
    paint.save();paint.translate(-Math.round(camera.x),-Math.round(camera.y));
    if(age<0){
      workshopGlow(paint,switchbox.x,switchbox.y+1,8,.75,'#80be7555');
      rect(paint,'#a9d392',switchbox.x-1,switchbox.y,2,2);
    }else{
      const flicker=age<.52&&!reducedIntroMotion?.42+.58*Math.abs(Math.sin(age*39)):1;
      art(paint,time,flicker,clamp((time-openAt)/doorOpeningTime,0,1),returning ? .78 : instrument.signal(),returning?-1:instrument.playhead);
      if(ralph)drawRalph(paint,ralph);
      workshopGlow(paint,john.x+2,john.y,12,.31,'#151c1790');
      drawJohn(paint,johnPose(john,time));
      if(flicker<1){
        paint.globalAlpha=1-flicker;
        rect(paint,'#080c09',0,0,width,height);
      }
    }
    paint.restore();
    view.imageSmoothingEnabled=false;
    view.drawImage(buffer,0,0,w,h);
  }

  function navigatePanel(dx,dy){
    const active=document.activeElement;
    const wave=acidPanel.querySelector('[data-wave][aria-pressed=true]');
    const cutoff=acidPanel.querySelector('[data-parameter=cutoff]');
    const resonance=acidPanel.querySelector('[data-parameter=resonance]');
    if(active===play&&dy<0){cells[2][0].focus();return true;}
    if(active.dataset.wave&&dy>0){cutoff.focus();return true;}
    if(active instanceof HTMLInputElement&&dy){
      (dy>0?(active===cutoff?resonance:cells[0][0]):(active===resonance?cutoff:wave)).focus();
      return true;
    }
    if(active instanceof HTMLInputElement&&dx){
      active.value=Number(active.value)+dx*3;
      active.dispatchEvent(new Event('input'));
      return true;
    }
    const row=cells.findIndex(lane=>lane.includes(active));
    if(row<0)return false;
    const index=cells[row].indexOf(active);
    if(dy&&row===0&&dy<0){acidPanel.querySelector('[data-parameter=cutoff]').focus();return true;}
    if(dy&&row===2&&dy>0){play.focus();return true;}
    cells[clamp(row+dy,0,2)][clamp(index+dx,0,15)].focus();
    return true;
  }

  function dispose(){
    if(!returning)instrument.dispose();
    for(const node of motors)node.stop();
    bus?.disconnect();
    use.onclick=notes.onclick=null;
  }

  return {update,render,pointAt,interact,navigatePanel,dispose};
}
