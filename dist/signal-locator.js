'use strict';

const signalLocatorDialog=document.querySelector('#signal-locator');

function createSignalLocator(onLocked,bus,returning=false){
  const screen=signalLocatorDialog.querySelector('canvas');
  const g=screen.getContext('2d');
  const map=document.createElement('canvas');
  map.width=screen.width;map.height=screen.height;
  const terrain=map.getContext('2d');
  const station=[206,72];
  const target=returning?[282,48]:station;
  const receivers=[[48,142],[303,151]];
  const bearings=[305,125];
  const wrap=degrees=>(degrees+360)%360;
  const targetBearings=receivers.map(([x,y])=>wrap(Math.atan2(target[0]-x,y-target[1])*180/Math.PI));
  const controls=[...signalLocatorDialog.querySelectorAll('[data-receiver]')];
  const status=signalLocatorDialog.querySelector('[data-lock-status]');
  const source=signalLocatorDialog.querySelector('[data-lock-source]');
  if(returning){
    source.querySelectorAll('b')[1].textContent='FOREST';
    source.querySelector('strong').textContent='EAST OF RADIO STATION';
    const route=document.createElement('div');
    route.textContent='← Stairs to the station';
    source.append(route);
    signalLocatorDialog.querySelector('#locator-title').textContent='BRUS / INCOMING SIGNAL';
  }
  let levels=[0,0],locked=false,phase=0;
  let noiseRequest=null,staticChannels=[],reply=null;
  // Tune in the same six notes the synthesizer received in the final round.
  function tuneReply(){
    if(!returning||!soundContext||!bus)return;
    const ctx=soundContext;
    if(!reply){
      const gain=ctx.createGain();
      gain.gain.value=0;gain.connect(bus);
      const buffer=modularBuffer(ctx,[modularBank(modularRounds.at(-1))]);
      const voice=playSound(buffer,gain,1,{loop:true});
      voice.addEventListener('ended',()=>gain.disconnect(),{once:true});
      reply={voice,gain};
    }
    reply.gain.gain.setTargetAtTime(.42*(levels[0]+levels[1]),ctx.currentTime,.08);
  }

  rect(terrain,'#10231a',0,0,map.width,map.height);
  for(let x=0;x<map.width;x+=18)rect(terrain,'#203a28',x,0,1,map.height);
  for(let y=0;y<map.height;y+=18)rect(terrain,'#203a28',0,y,map.width,1);
  const rng=random(9471);
  for(const [cx,cy,rx,ry] of [[73,66,43,36],[129,109,35,30],[274,48,42,28],[255,130,32,25]]){
    for(let i=0;i<70;i++){
      const x=cx+Math.round((rng()-.5)*rx*2),y=cy+Math.round((rng()-.5)*ry*2);
      if(((x-cx)/rx)**2+((y-cy)/ry)**2>1)continue;
      poly(terrain,'#294932',[[x,y],[x-3,y+5],[x+3,y+5]]);
    }
  }
  line(terrain,'#416b58',2,[[0,97],[50,104],[85,97],[108,75],[154,67],[181,75],[242,93],[300,91],[360,112]]);
  line(terrain,'#6a8960',1,[[48,142],[91,136],[129,114],[165,110],[183,96],station]);
  line(terrain,'#4e7050',1,[station,[230,82],[251,106],[267,131],[303,151]]);

  function draw(){
    g.drawImage(map,0,0);
    receivers.forEach(([x,y],index)=>{
      const angle=bearings[index]*Math.PI/180;
      const endpoint=locked?target:[x+Math.sin(angle)*420,y-Math.cos(angle)*420];
      g.save();
      g.globalAlpha=.42+.58*levels[index];
      line(g,index===0?'#b7ef94':'#72bf79',locked?2:1,[[x,y],endpoint]);
      g.restore();
      rect(g,'#10251a',x-3,y-3,7,7);
      rect(g,'#a7db86',x-2,y-2,5,5);
      g.fillStyle='#d1f4b8';g.font='10px monospace';
      g.fillText('RX 0'+(index+1),x-17,y+17);
    });
    if(locked){
      const [x,y]=target;
      if(returning)rect(g,"#ffbd77",x-2,y-2,5,5);
      g.strokeStyle='#efa76c';
      g.lineWidth=1;
      for(let i=0;i<2;i++){
        const pulse=reducedIntroMotion ? .3+i*.55 : (phase*.75+i*.5)%1;
        g.globalAlpha=1-pulse*.8;
        g.beginPath();
        g.arc(x,y,11+pulse*16,0,Math.PI*2);
        g.stroke();
      }
      g.globalAlpha=1;
      rect(g,'#10231a',x-41,y+30,82,13);
      g.fillStyle='#ffba7d';g.font='bold 10px monospace';
      g.textAlign='center';
      g.fillText('SIGNAL SOURCE',x,y+40);
      g.textAlign='left';
    }
    const [x,y]=station;
    rect(g,'#10231a',x-8,y-7,16,15);
    poly(g,'#afd59b',[[x-7,y],[x,y-6],[x+7,y]]);
    rect(g,'#afd59b',x-5,y,11,7);
    rect(g,'#345440',x-1,y+2,3,5);
    rect(g,'#10231a',x-43,y-49,86,24);
    line(g,'#709567',1,[[x,y-25],[x,y-10]]);
    g.textAlign='center';
    g.fillStyle='#d5ecbe';g.font='bold 11px monospace';
    g.fillText('RADIO STATION',x,y-39);
    g.fillStyle='#a5c390';g.font='10px monospace';
    g.fillText('YOU ARE HERE',x,y-27);
    g.textAlign='left';
    if(!reducedIntroMotion){
      rect(g,'#8ec49520',0,Math.floor(phase*33)%screen.height,screen.width,2);
      for(let i=0;i<6;i++)rect(g,'#a6d38627',(i*83+Math.floor(phase*43))%screen.width,(i*29+Math.floor(phase*11))%screen.height,2,1);
    }
  }

  function updateStaticVolume(){
    staticChannels.forEach(({gain},index)=>{
      const volume=.168*(1-levels[index]);
      gain.gain.setTargetAtTime(volume,soundContext.currentTime,.06);
    });
  }

  function startStatic(){
    if(!soundContext||noiseRequest)return;
    const request=soundDownloads.locatorStatic;
    const token={};
    noiseRequest=token;
    request.then(buffer=>{
      if(!buffer||noiseRequest!==token||locked||!signalLocatorDialog.open)return;
      const ctx=soundContext;
      const start=ctx.currentTime;
      staticChannels=[-.2,.2].map((pan,index)=>{
        const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner();
        source.buffer=buffer;source.loop=true;
        gain.gain.value=0;panner.pan.value=pan;
        source.connect(gain);gain.connect(panner);panner.connect(bus);
        source.onended=()=>{source.disconnect();gain.disconnect();panner.disconnect();};
        source.start(start,index*buffer.duration*.29);
        return {source,gain};
      });
      updateStaticVolume();
    });
  }

  function stopStatic(fade=0){
    noiseRequest=null;
    staticChannels.forEach(({source,gain})=>{
      const now=soundContext.currentTime;
      gain.gain.setTargetAtTime(0,now,.04);
      source.stop(now+fade);
    });
    staticChannels=[];
  }

  function setBearing(index,value,tuning=true){
    if(locked)return;
    bearings[index]=wrap(Math.round(value));
    levels=bearings.map((bearing,i)=>{
      const error=Math.abs(wrap(bearing-targetBearings[i]+180)-180);
      return Math.exp(-((error/24)**2));
    });
    locked=bearings.every((bearing,i)=>Math.abs(wrap(bearing-targetBearings[i]+180)-180)<=3);
    if(signalLocatorDialog.open)tuneReply();
    status.textContent=locked?'SIGNAL LOCKED':'SEARCHING';
    source.hidden=!locked;
    signalLocatorDialog.classList.toggle('locked',locked);
    controls.forEach((control,i)=>{
      const input=control.querySelector('input');
      input.value=bearings[i];
      input.disabled=locked;
      control.querySelector('output').textContent=String(bearings[i]).padStart(3,'0')+'°';
      control.querySelector('meter').value=levels[i];
      control.querySelector('.locator-dial').style.setProperty('--bearing',bearings[i]+'deg');
    });
    if(!locked){
      if(tuning)startStatic();
      updateStaticVolume();
    }
    draw();
    if(locked){
      phase=0;
      signalLocatorDialog.querySelector('button').focus({preventScroll:true});
      stopStatic(.16);
      playInteractionSound('locatorLock',.44,undefined,{bus});
      onLocked();
    }
  }

  const listeners=new AbortController();
  const options={signal:listeners.signal};
  controls.forEach((control,index)=>{
    const input=control.querySelector('input');
    const dial=control.querySelector('.locator-dial');
    input.addEventListener('input',()=>setBearing(index,Number(input.value)),options);
    function turn(event){
      const box=dial.getBoundingClientRect();
      const x=event.clientX-box.left-box.width/2,y=event.clientY-box.top-box.height/2;
      if(Math.hypot(x,y)>5)setBearing(index,Math.atan2(x,-y)*180/Math.PI);
    }
    dial.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      dial.setPointerCapture(event.pointerId);input.focus();turn(event);
    },options);
    dial.addEventListener('pointermove',event=>{if(dial.hasPointerCapture(event.pointerId))turn(event);},options);
  });

  function open(){
    if(signalLocatorDialog.open)return;
    signalLocatorDialog.showModal();
    if(locked)tuneReply();
    if(locked){
      signalLocatorDialog.querySelector('button').focus();
      draw();
      return;
    }
    setBearing(0,bearings[0],false);
    controls[0].querySelector('input').focus();
  }

  signalLocatorDialog.addEventListener('close',()=>{
    stopStatic();
    if(reply){
      reply.gain.gain.setTargetAtTime(0,soundContext.currentTime,.025);
      reply.voice.stop(soundContext.currentTime+.12);
      reply=null;
    }
  },options);

  function navigate(horizontal,vertical){
    if(locked)return false;
    const items=[...controls.map(control=>control.querySelector('input')),signalLocatorDialog.querySelector('button')];
    const index=items.indexOf(document.activeElement);
    if(horizontal&&index>=0&&index<2){setBearing(index,bearings[index]+horizontal*3);return true;}
    if(vertical){items[(Math.max(0,index)+vertical+items.length)%items.length].focus();return true;}
    return false;
  }

  return {open,navigate,dispose(){listeners.abort();stopStatic();},update(dt){if(signalLocatorDialog.open&&!reducedIntroMotion){phase+=dt;draw();}}};
}
