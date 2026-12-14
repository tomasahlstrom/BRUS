'use strict';

const modularDialog=document.querySelector('#modular');

// Captive leads, with one movable plug each. Verlet positions live in panel
// coordinates so neither browser zoom nor resizing disturbs the patch.
function createPatchCord(x,color){
  const count=26;
  const points=Array.from({length:count+1},()=>({x,y:218,px:x,py:218}));
  let ready=false;
  function step(end,slack,snap){
    const length=(Math.hypot(end.x-x,end.y-218)+slack)/count;
    if(!ready||snap){
      points.forEach((v,i)=>{
        const t=i/count;
        v.px=v.x=x+(end.x-x)*t;
        v.py=v.y=218+(end.y-218)*t+Math.sin(Math.PI*t)*Math.sqrt(slack*(length*count))*.61;
      });
      ready=true;
    }
    const last=points[count];
    last.x=end.x;last.y=end.y;
    for(let i=1;i<count;i++){
      const v=points[i],dx=(v.x-v.px)*.952,dy=(v.y-v.py)*.952;
      v.px=v.x;v.py=v.y;
      v.x+=dx;v.y+=dy+.19;
    }
    for(let pass=0;pass<14;pass++){
      for(let j=0;j<count;j++){
        const i=pass%2?count-j-1:j;
        const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y;
        const correction=(1-length/(Math.hypot(dx,dy)||1))*(i===0||i===count-1?1:.5);
        if(i!==0){a.x+=dx*correction;a.y+=dy*correction;}
        if(i!==count-1){b.x-=dx*correction;b.y-=dy*correction;}
      }
      for(let i=1;i<count;i++){
        const v=points[i];
        v.y=Math.min(269,v.y);v.x=clamp(v.x,9,471);
      }
    }
  }
  return {x,color,points,step};
}

function createModularInstrument(onAwaken){
  const rack=modularDialog.querySelector('#modular-rack');
  const output=rack.querySelector('output');
  const screen=rack.querySelector('canvas').getContext('2d',{alpha:false});
  const ctx=soundContext;
  const leads=[
    ['G','#c5442c','#ff9464'],['A','#49926b','#a1e797'],['B','#db9226','#ffdb77'],
    ['D','#30373a','#828d8b'],['E','#3676a3','#96cdea']
  ].map(([label,body,shine],i)=>({...createPatchCord(40+i*40,[body,shine]),label,pitch:modularTones[i]}));
  const inputs=[305,365,425];
  const initial=[0,2,4],patch=initial.slice();
  const waves=['SINE','TRI','SQUARE'];
  const dials=[
    ['WAVE',54,162,1,2],['TUNE',128,162,6,12],['FILTER',202,162,72,100],
    ['RESONANCE',278,162,22,100],['DECAY',352,162,48,100],['OUTPUT',426,162,72,100],
    ['TX gain',145,116,50,100],['TX sweep',210,116,50,100],
    ['RX gain',289,116,50,100],['RX sweep',354,116,50,100]
  ].map(([name,x,y,base,max])=>({name,x,y,base,max,value:base}));
  const value=i=>dials[i].value;
  const tuning=()=>value(1)-6;
  function readout(i){
    if(i===0)return waves[value(i)];
    if(i===1)return (tuning()>0?'+':'')+tuning()+' ST';
    return value(i)+'%';
  }
  function transmission(){
    return {notes:modularPhrases[0].map((n,i)=>{
      const base=i<3?n:leads[patch[i-3]]?.pitch;
      return base==null?null:base+tuning();
    }),wave:value(0),filter:value(2),resonance:value(3),decay:value(4),output:value(5)};
  }
  let round=0,solved=false,report=null,assistance=0,attempts=0;
  let tx=transmission(),banks=[modularBank(tx),modularBank(modularRounds[0])];
  const check=()=>checkModularSignal(round,tx);
  const locked=()=>playing?.mode==='send';
  const matched=()=>!solved&&!locked()&&!check().fault;
  function feedback(detail=false){
    const target=modularRounds[round];
    const {fault,notes}=check();
    const i=notes.indexOf(false);
    switch(fault){
      case 'output':return 'Raise OUTPUT so the transmitter can pick up the signal.';
      case 'tune':return 'The first three notes drifted. Set TUNE back to 0 ST.';
      case 'notes':{
        const tone=leads[modularTones.indexOf(target.notes[i])].label;
        if(detail)return 'Connect tone '+tone+' to step 0'+(i+1)+'.';
        if(tx.notes[i]===null)return 'Step 0'+(i+1)+' is silent. Connect a cable.';
        return 'Step 0'+(i+1)+' needs a '+(tx.notes[i]>target.notes[i]?'lower':'higher')+' note. The tones rise from left to right.';
      }
      case 'wave':return detail?'Click WAVE until it reads SQUARE.':'Listen to the buzz. Try a different WAVE.';
      case 'filter':return detail?'Bring FILTER close to '+target.filter+'%.':
        tx.filter>target.filter?'Your signal is too bright. Turn FILTER down.':'Your signal is too dark. Turn FILTER up.';
      case 'decay':return detail?'Bring DECAY close to '+target.decay+'%.':
        tx.decay<target.decay?'Your signal fades too soon. Turn DECAY up.':'Your signal rings too long. Turn DECAY down.';
      default:return 'The signals line up. Press TRANSMIT.';
    }
  }
  function hint(){
    assistance++;
    report=check();
    say(feedback(assistance>1||attempts>=2),6500);
  }
  let autoBuffer=null,mechanics=null,pausedAt=0;
  let drag=null,selected=null,hover=null,playing=null,returnToRoom;
  let previous=0,raf=0,dirty=true,lastMessage='',messageUntil=0,settleUntil=0;
  const controls=[];
  const paint=createRackArt(screen,dials,leads,inputs,readout);
  const coords=e=>{
    const r=rack.getBoundingClientRect();
    return {x:clamp((e.clientX-r.left)*480/r.width,6,474),y:clamp((e.clientY-r.top)*322/r.height,6,268)};
  };
  function say(text,duration=2200){
    lastMessage=text;messageUntil=performance.now()+duration;
    output.textContent=text;dirty=true;
  }
  function updateLabels(){
    for(const {node,kind,i} of controls){
      node.disabled=locked()?!(kind==='action'&&i===0):
        solved&&!(kind==='action'&&[0,1,6].includes(i)||kind==='dial'&&[5,6,7,8,9].includes(i));
      if(kind==='action'&&i===1)node.setAttribute('aria-label',solved?'Restart puzzle':'Reset patch');
      if(kind==='action'&&i===6)node.setAttribute('aria-label',solved?(playing?'Pause music':'Play music'):matched()?'Transmit, signal matched':'Transmit');
      if(kind==='dial'){
        node.setAttribute('aria-valuenow',value(i));
        node.setAttribute('aria-valuetext',readout(i));
      }
      if(kind==='out'||kind==='in'){
        const id=kind==='out'?i:patch[i],slot=kind==='in'?i:patch.indexOf(i);
        node.setAttribute('aria-label',(kind==='out'?'Tone '+leads[i].label:'Step '+(i+4))+
          (slot<0?', parked':id==null?', empty':kind==='out'?', step '+(slot+4):', tone '+leads[id].label));
        node.setAttribute('aria-pressed',String(selected?.kind===kind&&selected.i===i));
      }
    }
    dirty=true;
  }

  function click(plug=false){
    if(ctx?.state!=='running')return;
    const at=ctx.currentTime;
    for(const [hz,delay] of plug?[[760,0],[320,.016]]:[[540,0]]){
      const o=ctx.createOscillator(),gain=ctx.createGain();
      o.type='triangle';o.frequency.value=hz;
      gain.gain.setValueAtTime(.034,at+delay);
      gain.gain.exponentialRampToValueAtTime(.0001,at+delay+.032);
      o.connect(gain);gain.connect(ctx.destination);
      o.start(at+delay);o.stop(at+delay+.04);
    }
  }
  function stop(){
    if(!playing)return;
    const {source,bus}=playing;
    if(bus){
      const t=ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0,t,.006);
      source.stop(t+.04);
    }
    playing=null;dirty=true;
  }
  let cinematicLevel=null;
  function setMusicLevel(level){
    cinematicLevel=level;
    autoLevel();
  }
  function autoLevel(){
    if(playing?.mode==='auto'&&playing.bus){
      const level=cinematicLevel??((modularDialog.open ? .93 : .48)*value(5)/72);
      playing.bus.gain.setTargetAtTime(level,ctx.currentTime,.12);
    }
  }
  function play(mode,rows,offset=0,downbeat=null){
    stop();
    ctx?.resume().catch(()=>{});
    const automatic=mode==='auto';
    const sets=automatic?[modularBank({...tx,output:72}),...modularRounds.map(modularBank)]:rows.map(row=>banks[row]);
    if(ctx&&automatic&&!autoBuffer)autoBuffer=modularBuffer(ctx,sets,true);
    const buffer=automatic?autoBuffer:ctx?modularBuffer(ctx,sets):null;
    const clock=ctx&&ctx.state==='running'?()=>ctx.currentTime:()=>performance.now()/1000;
    // During live edits keep the original downbeat and skip over render time.
    const start=clock()+.012;
    if(downbeat!==null)offset=clamp(start-downbeat,0,modularBar*rows.length-.001);
    const at=start-offset;
    playing={mode,rows,clock,at,sets};
    if(ctx){
      const bus=playing.bus=ctx.createGain(),source=playing.source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=automatic;
      bus.gain.value=0;
      if(!automatic)bus.gain.setTargetAtTime(1,ctx.currentTime,.005);
      source.connect(bus);bus.connect(ctx.destination);
      source.onended=()=>{source.disconnect();bus.disconnect();};
      source.start(ctx.currentTime+.012,automatic?offset%(8*modularBar):offset);
      autoLevel();
    }
    updateLabels();
  }
  function preview(row){
    const mode=row===2?'compare':row?'rx':'tx';
    if(playing?.mode===mode){stop();updateLabels();return;}
    play(mode,row===2?[0,1]:[row]);
  }
  function refreshSound(){
    if(solved){autoLevel();return;}
    tx=transmission();banks[0]=modularBank(tx);
    if(report)report=check();
    if(playing&&['compare','tx'].includes(playing.mode)){
      const elapsed=Math.max(0,playing.clock()-playing.at);
      if(elapsed<modularBar-.025)play(playing.mode,playing.rows,0,playing.at);
    }
  }
  function send(){
    if(solved){
      if(playing){
        pausedAt=Math.max(0,playing.clock()-playing.at);
        stop();
      }else play('auto',[0,1],pausedAt);
      updateLabels();return;
    }
    selected=null;report=null;messageUntil=0;
    play('send',[0]);
    output.textContent='Sending signal '+(round+1);
  }
  function finishSend(){
    const result=check();
    if(result.fault){
      attempts++;report=result;
      say('No reply. '+feedback(attempts>=3),5200);
    }else if(round<modularRounds.length-1){
      round++;assistance=attempts=0;
      banks[1]=modularBank(modularRounds[round]);
      play('reply',[1]);
      say('A reply. The signal has changed again.',2400);
    }else{
      awaken();
    }
    updateLabels();
  }
  // The cutscene uses the same audio transport as the eight-bar loop.
  function musicTime(){
    return playing?.mode==='auto'?Math.max(0,playing.clock()-playing.at):null;
  }
  function awaken(){
    solved=true;
    returnToRoom=null;
    selected=hover=drag=report=null;
    if(ctx)mechanics??=awakeningSound(ctx);
    play('auto',[0,1]);
    if(ctx)playSound(mechanics,ctx.destination,1,{at:ctx.currentTime+.012});
    if(modularDialog.open)close();
    onAwaken();
  }
  function replay(skipScene=false){
    stop();
    round=modularRounds.length-1;
    const rx=modularRounds[round];
    patch.splice(0,3,...rx.notes.slice(3).map(n=>modularTones.indexOf(n)));
    for(const d of dials)d.value=d.base;
    dials[0].value=rx.wave;dials[2].value=rx.filter;dials[4].value=rx.decay;
    tx=transmission();
    banks=[modularBank(tx),modularBank(rx)];
    autoBuffer=null;
    leads.forEach((l,i)=>{
      const slot=patch.indexOf(i);
      l.step(slot<0?{x:l.x,y:246}:{x:inputs[slot],y:218},slot<0?0:8+i*1.6,true);
    });
    if(skipScene){
      solved=true;
      play('auto',[0,1]);
    }else awaken();
  }
  function takeover(t){
    const transport=tick();
    paint({patch,moving:null,playing:transport,banks,round,solved,
      takeover:t,hint:'Signal locked. The machine is playing by itself.'});
    return screen.canvas;
  }
  function tick(){
    if(!playing)return null;
    const elapsed=Math.max(0,playing.clock()-playing.at);
    const bar=Math.floor(elapsed/modularBar);
    const {mode,rows}=playing;
    if(mode!=='auto'&&bar>=rows.length){
      stop();
      if(mode==='send')finishSend();
      else updateLabels();
      return playing?tick():null;
    }
    return {mode,row:rows[bar%rows.length],elapsed:elapsed%modularBar,bank:playing.sets[bar%playing.sets.length]};
  }
  function adjust(i,n){
    if(locked()||solved&&i<5)return;
    const d=dials[i],v=clamp(Math.round(n),0,d.max);
    if(v===d.value)return;
    d.value=v;
    if(d.max<20)click();
    if(i<6)refreshSound();
    updateLabels();
    say(d.name+'   '+readout(i));
  }
  // A short, isolated note makes it possible to find a pitch by ear.
  function pluck(id){
    if(playing||ctx?.state!=='running')return;
    const voice=modularVoice(leads[id].pitch+tuning(),tx);
    const buffer=modularBuffer(ctx,[[voice]]);
    playSound(buffer,ctx.destination,.63,{at:ctx.currentTime+.036,fadeOut:{after:.28,duration:.08}});
  }
  function connect(id,slot){
    if(locked()||solved)return;
    const old=patch.indexOf(id);
    if(old>=0)patch[old]=null;
    if(slot>=0)patch[slot]=id;
    selected=null;
    click(true);refreshSound();updateLabels();
    if(slot>=0)pluck(id);
    say('Tone '+leads[id].label+(slot<0?' parked':' connected to step '+(slot+4)));
  }
  function select(kind,i){
    if(!selected){
      selected={kind,i};
      say(kind==='out'?'Choose step 4, 5 or 6':'Choose a tone output');
      click();
      if(kind==='out')pluck(i);
    }else if(selected.kind!==kind){
      connect(kind==='out'?i:selected.i,kind==='in'?i:selected.i);
    }else if(selected.i===i){
      if(kind==='in'&&patch[i]!=null)connect(patch[i],-1);
      else{selected=null;say('Selection cleared');}
    }else if(kind==='in'&&patch[selected.i]!=null){
      connect(patch[selected.i],i);
    }else{selected={kind,i};if(kind==='out')pluck(i);}
    updateLabels();
  }
  function reset(){
    stop();autoBuffer=null;pausedAt=0;
    if(solved){round=0;solved=false;banks[1]=modularBank(modularRounds[0]);}
    assistance=attempts=0;report=null;
    patch.splice(0,3,...initial);
    selected=null;
    for(const d of dials)d.value=d.base;
    refreshSound();click(true);say('Original patch restored');updateLabels();
  }
  function add(kind,i,label,x,y,w,h,action){
    const node=document.createElement('button');
    node.type='button';node.dataset.kind=kind;
    node.setAttribute('aria-label',label);
    Object.assign(node.style,{left:x/4.8+'%',top:y/3.22+'%',width:w/4.8+'%',height:h/3.22+'%'});
    const ctrl={node,kind,i};
    controls.push(ctrl);rack.append(node);
    node.onpointerenter=()=>{hover=ctrl;dirty=true;};
    node.onpointerleave=()=>{hover=null;dirty=true;};
    if(kind==='dial'){
      const d=dials[i];
      node.setAttribute('role','slider');node.setAttribute('aria-valuemin',0);node.setAttribute('aria-valuemax',d.max);
      node.onwheel=e=>{e.preventDefault();adjust(i,d.value-Math.sign(e.deltaY)*(d.max===100?2:1));};
      node.ondblclick=()=>adjust(i,d.base);
      node.onkeydown=e=>{
        const dir={ArrowUp:1,ArrowRight:1,ArrowLeft:-1,ArrowDown:-1}[e.code];
        if(dir){e.preventDefault();adjust(i,d.value+dir*(e.shiftKey&&d.max===100?5:1));}
        if(e.code==='Home'||e.code==='End')adjust(i,e.code==='Home'?0:d.max);
      };
    }
    if(action){node.onclick=()=>{if(!drag)action();};return;}
    node.onclick=e=>{
      if(e.detail!==0||drag)return;
      if(kind==='dial')adjust(i,(value(i)+1)%(dials[i].max+1));
      else select(kind,i);
    };
    node.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||drag)return;
      e.preventDefault();node.focus({preventScroll:true});
      node.setPointerCapture(e.pointerId);
      const pt=coords(e);
      drag={kind,i,id:e.pointerId,from:pt,pt,moved:false,base:dials[i]?.value,
        lead:kind==='in'?patch[i]:kind==='out'?i:null};
      dirty=true;
    };
    node.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const pt=drag.pt=coords(e),dx=pt.x-drag.from.x,dy=drag.from.y-pt.y;
      if(Math.hypot(dx,dy)>1.5)drag.moved=true;
      if(kind==='dial')adjust(i,drag.base+(dy+dx)*dials[i].max/(e.shiftKey?360:87));
      dirty=true;
    };
    node.onpointerup=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const {moved,lead}=drag,pt=coords(e);
      drag=null;dirty=true;
      if(kind==='dial'){
        if(!moved&&i===0)adjust(i,(value(i)+1)%3);
        return;
      }
      if(!moved){select(kind,i);return;}
      const slot=inputs.findIndex(x=>Math.hypot(x-pt.x,pt.y-218)<19);
      const tone=leads.findIndex(l=>Math.abs(l.x-pt.x)<18&&Math.abs(pt.y-227)<30);
      if(kind==='in'&&tone>=0)connect(tone,lead===tone?-1:i);
      else if(lead!=null)connect(lead,slot);
      else selected=null;
      updateLabels();
    };
    node.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;dirty=true;}};
  }
  function close(){modularDialog.close();}
  add('action',0,'Return to room',414,16,85,19,close);
  add('action',1,'Reset patch',324,16,64,19,reset);
  add('action',2,'Play your signal',55,114,64,23,()=>preview(0));
  add('action',3,'Play received signal',425,114,64,23,()=>preview(1));
  add('action',4,'Hint',260,288,54,21,hint);
  add('action',5,'Compare your signal with the incoming signal',330,288,70,21,()=>preview(2));
  add('action',6,'Transmit',415,288,82,21,send);
  dials.forEach((d,i)=>add('dial',i,d.name,d.x,d.y,i<6?50:25,i<6?48:26));
  leads.forEach((l,i)=>add('out',i,l.label,l.x,230,37,49));
  inputs.forEach((x,i)=>add('in',i,'Step '+(4+i),x,222,42,33));
  modularDialog.addEventListener('cancel',e=>{
    if(selected||drag){e.preventDefault();selected=drag=null;updateLabels();}
  });
  modularDialog.addEventListener('close',()=>{
    cancelAnimationFrame(raf);
    if(solved)autoLevel();else stop();
    drag=selected=hover=null;
    keys.clear();returnToRoom?.();returnToRoom=null;
  });
  function animate(ms){
    if(!modularDialog.open)return;
    const steps=Math.min(6,Math.max(1,Math.round((ms-previous)/8.33)));
    previous=ms;
    const moving=drag?.moved?drag.lead:null;
    const transport=tick();
    if(!modularDialog.open)return;
    if(messageUntil&&ms>=messageUntil){messageUntil=0;dirty=true;}
    if(moving!=null||dirty)settleUntil=ms+(reducedIntroMotion?0:1800);
    const settling=ms<settleUntil;
    if(dirty||settling)for(let i=0;i<leads.length;i++){
      const slot=patch.indexOf(i),l=leads[i];
      const end=moving===i?drag.pt:slot<0?{x:l.x,y:246}:{x:inputs[slot],y:218};
      const slack=slot<0&&moving!==i?0:8+i*1.6;
      for(let j=0;j<steps;j++)l.step(end,slack,reducedIntroMotion);
    }
    if(dirty||playing||settling){
      const prompt=selected?.kind==='out'?'Choose step 4, 5 or 6':selected?'Choose a tone output':
        solved?(playing?'Signal locked. The machine is running on its own.':'Signal locked. Press PLAY to resume.'):modularRounds[round].guide;
      const ready=matched();
      const hint=locked()?'Transmitting. Listening for a reply…':
        ready?feedback():messageUntil?lastMessage:prompt;
      paint({patch,hover,selected,drag,moving,playing:transport,banks,round,solved,report,ready,hint});
      dirty=false;
    }
    raf=requestAnimationFrame(animate);
  }
  return {stop,get solved(){return solved;},musicTime,replay,takeover,setMusicLevel,open(onClose){
    if(modularDialog.open)return;
    returnToRoom=onClose;keys.clear();messageUntil=0;output.textContent=solved?'Signal locked':modularRounds[round].guide;
    ctx?.resume().catch(()=>{});
    updateLabels();modularDialog.showModal();autoLevel();
    animate(performance.now());
  }};
}

// Paint the engraved parts once. The live layer contains only the glass,
// meter needles, caps, lights and cables.
function createRackArt(screen,dials,leads,inputs,readout){
  const plate=document.createElement('canvas'),rng=random(704);
  plate.width=1440;plate.height=966;
  let g=plate.getContext('2d');
  g.scale(3,3);screen.scale(3,3);
  const ink='#0b1314',ivory='#e0d9b8',amber='#ffca70',green='#98ffb8';
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function shade(x,y,w,h,colors){
    const fill=g.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
    return fill;
  }
  function disk(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function label(x,y,size,text,c=ivory){
    g.font='bold '+size+'px monospace';g.textAlign='center';g.fillStyle=c;g.fillText(text,x,y);
  }
  function rim(x,y,r,a,b,c,w){
    g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function screw(x,y){
    disk(x,y+.4,1.9,ink);disk(x,y,1.45,'#949887');
    g.save();g.translate(x,y);g.rotate(rng()*3);
    box(-1.35,-.35,2.7,.7,'#222a25');g.restore();
  }
  function panel(x,y,w,h,c='#495650'){
    box(x-1,y-1,w+2,h+2,ink);
    box(x,y,w,h,shade(x,y,0,h,[c,'#303d38']));
    box(x,y,w,.7,'#bec1a997');box(x,y,.6,h,'#b3b7a550');box(x,y+h-1,w,1,'#192422');
    for(const a of [x+3.5,x+w-3.5])for(const b of [y+3.5,y+h-4])screw(a,b);
  }
  function vents(x,y,n,h){
    for(let i=0;i<n;i++){
      box(x+i*4,y+.6,2.2,h,'#657267');box(x+i*4,y,2.2,h,ink);
    }
  }
  function polar(x,y,r,a){return [x+Math.sin(a)*r,y-Math.cos(a)*r];}
  function ticks(x,y,r,n,range,major){
    for(let i=0;i<=n;i++){
      const a=(i*2/n-1)*range;
      line(g,ivory,i%major?.5:.9,[polar(x,y,r,a),polar(x,y,r+(i%major?1.4:3),a)]);
    }
  }
  box(0,0,480,322,'#101819');
  for(const x of [1,468]){
    box(x,0,11,322,shade(x,0,11,0,['#33251e','#835337','#60422f','#37261e']));
    for(let i=0;i<165;i++)box(x+rng()*10,rng()*322,.4,8+rng()*71,i%2?'#e0955a31':'#1c130e40');
    for(const y of [10,161,312])screw(x+5,y);
  }
  panel(15,3,450,24,'#303d3b');
  label(49,20,13,'B R U S');
  box(80,8,.7,14,'#83907c');
  label(147,18,7.5,'MODULAR SIGNAL PROCESSOR');
  vents(218,10,16,10);
  for(const x of [55,425]){
    panel(x-39,30,78,100,'#374540');
    box(x-34,37,68,46,ink);box(x-32,39,64,42,'#867e62');
    box(x-31,40,62,40,shade(x,40,0,40,['#926634','#f6d092','#ffe5aa','#c98846']));
    const red='#9b3820';
    rim(x,83,31,-2.36,-1.23,'#473424',1);
    rim(x,83,31,-1.23,-.78,red,2);
    for(let i=0;i<=20;i++){
      const a=(i-10)*.078;
      line(g,i>14?red:'#473424',i%5?.4:.9,[polar(x,83,30,a),polar(x,83,i%5?32:34,a)]);
    }
    ['20','10','5','0','+3'].forEach((n,i)=>{
      const [u,v]=polar(x,83,37,(i-2)*.37);
      label(u,v+1.6,4.6,n,i>2?red:ink);
    });
    label(x,65,6,'V U','#684127');
    vents(x-29,87,15,9);
  }
  for(const [row,x] of [100,244].entries()){
    panel(x,30,136,100,'#58635b');
    box(x+7,32,122,10,'#182321');
    label(x+68,39.6,7.3,row?'RX / INCOMING SIGNAL':'TX / YOUR SIGNAL',row?green:amber);
    box(x+5,43,126,50,'#798277');box(x+5,43,126,49,ink);
    box(x+8,45,120,45,row?'#0c2821':'#2a2116');
    workshopGlow(g,x+68,69,76,.6,row?'#48bf802f':'#f6b24e2b');
    for(let j=0;j<=12;j++)box(x+8+j*10,45,.4,45,'#d7e8ba37');
    for(let j=0;j<=6;j++)box(x+8,45+j*7.5,120,.4,'#d7e8ba37');
    for(let j=0;j<60;j++)box(x+8+j*2,66.5,.4,2,'#d7e8ba69');
    for(let j=0;j<6;j++)box(x+11+j*20,95,14,5,ink);
    label(x+20,118,6.6,'GAIN');label(x+82,118,6.6,'SWEEP');
  }
  for(const [i,d] of dials.entries()){
    if(i<6){
      panel(16+i*75,133,73,58,i===5?'#5c6051':'#4b5953');
      label(d.x,141.5,7.2,d.name);
      box(d.x-16,180.5,32,9,'#18221f');
    }
    ticks(d.x,d.y,i<6?15.3:8,i===0?2:i<6?24:12,2.3,i===0?1:3);
  }
  panel(16,194,225,77,'#394742');panel(243,194,221,77,'#394742');
  box(24,197,209,8,ink);box(251,197,205,8,ink);
  label(128,203.5,6.5,'TONE OUTPUTS');label(354,203.5,6.5,'SEQUENCE INPUTS');
  for(const {x,label:name,color} of leads){
    label(x-13,220.5,8,name);
    disk(x,218,10,ink);disk(x,218,9,color[0]);disk(x,218,7,ink);
  }
  for(const [i,x] of inputs.entries()){
    label(x-23,220.5,6.5,'0'+(4+i));
    disk(x,218,10,ink);disk(x,218,9,'#818675');disk(x,218,7,'#c6c1a8');disk(x,218,5,ink);
    rim(x,218,4,0,Math.PI,'#555d53',.85);
  }
  panel(16,274,448,28,'#46534d');
  box(24,278,199,20,ink);box(24,278,199,1,'#050807');box(142,281,.65,14,'#5d6a5e');
  box(15,304,450,15,'#15201e');
  vents(20,307,4,8);vents(446,307,4,8);
  for(let i=0;i<25000;i++)box(rng()*480,rng()*322,rng()*1.5,.42,i%2?'#ffffff10':'#0000001e');
  for(let i=0;i<180;i++)box(rng()*480,rng()*322,1+rng()*6,.33,'#f9ebb637');
  g=screen;

  function knob({x,y,value,max},i,lit,t){
    // Motor-driven pointer movement is visual only, leaving the patch intact.
    const k=clamp((t-.18-(i*7%10)*.14)/1.28,0,1);
    if(k>0&&i!==5&&i!==0){
      const blend=k*k*(3-2*k);
      const motor=.49+.38*Math.sin(t*(1.55+i*.074)+i*2.7);
      value+=(motor*max-value)*blend;
      lit=true;
    }
    const r=i<6?13.5:7;
    if(lit)rim(x,y,r+1.5,0,Math.PI*2,amber,1);
    disk(x+.7,y+1.8,r+1,'#04100e96');disk(x,y,r+.5,'#0c1010');
    disk(x,y-1,r,shade(x,y-r,0,r*2,['#5e675f','#202927','#0b100f']));
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16;
      line(g,'#0a0e0cb0',.8,[polar(x,y-1,r*.77,a),polar(x,y-1,r,a)]);
    }
    disk(x,y-1,r*.82,'#101715');
    disk(x,y-1,r*.73,shade(x-r,y-r,r,2*r,['#61695d','#2d3633','#111916']));
    rim(x,y-1,r*.65,-2.9,-1.2,'#a4a69668',.65);
    const a=2.3*(value*2/max-1);
    line(g,lit?amber:'#f7ebc7',i<6?2:1.35,[polar(x,y-1,r*.28,a),polar(x,y-1,r*.96,a)]);
    if(i<6){
      const text=i===0||i===5||!k?readout(i):i===1?(Math.round(value)-6)+' ST':Math.round(value)+'%';
      label(x,187.5,6.7,text,lit?amber:ivory);
    }
  }
  function key(x,y,w,h,i,title,color,lit,active){
    box(x-w/2-1,y-h/2-1,w+2,h+2,'#090e0c');
    box(x-w/2,y-h/2,w,h,'#625f50');
    const top=y-h/2+(active?2:0);
    box(x-w/2,top,w,h-2,shade(x,top,0,h,[lit?'#fff5cd':color,color,'#00000032']));
    box(x-w/2,top,w,1,'#ffffff60');
    if(!active&&title.startsWith('PLAY ')){
      label(x,y-2,7,'PLAY',ink);
      label(x,y+6,7,title.slice(5),ink);
    }else label(x,y+(active?3:1.4),i<2?7.2:7.8,active?'STOP':title,ink);
    if(active)workshopGlow(g,x,y,w*.8,.55,color+'58');
  }
  function scope(row,x,playing,bank,report,takeover){
    const color=row?green:amber;
    const gain=dials[6+2*row].value/50,sweep=dials[7+2*row].value/50;
    const t=playing?.row===row?playing.elapsed:-1;
    let level=0;
    for(let i=0;i<6;i++){
      const voice=bank[i],start=x+8+i*20,age=t-modularBeats[i];
      if(!voice)continue;
      const env=modularEnvelope(age/voice.length);
      level=Math.max(level,env);
      const points=[];
      for(let j=0;j<=80;j++){
        const u=j/80;
        // Expand each attack, then compress the tail into its own division.
        const wave=modularSample(voice,u*voice.hz*.0116*sweep);
        const shape=Math.min(1,u*13,(1-u)*12)*Math.exp(-u*.54/voice.length);
        const y=wave*shape*(18+voice.hz*.018+env*5)*gain;
        points.push([start+20*u,67.5+clamp(y,-21,21)]);
      }
      g.save();g.lineJoin='round';
      line(g,color+'18',5,points);line(g,color+'58',2.2,points);line(g,color,1,points);g.restore();
      const led=report&&!row?(report.notes[i]?green:'#ff795a'):color+'c0';
      box(start+4,96,12,3,env>.12?'#fff8d0':led);
      if(env>.12)workshopGlow(g,start+10,97,17,.75,color+'d0');
    }
    if(takeover>0){
      const strength=clamp((takeover-.48)/2.65,0,1);
      const theta=takeover*(row?-1.7:1.7);
      const center=x+68;
      g.save();
      g.globalAlpha=strength;
      box(x+8,45,120,45,'#02110cba');
      for(let j=0;j<4;j++){
        const trace=[];
        for(let i=0;i<=200;i++){
          const a=Math.PI*i/100;
          const shift=theta-j*.095;
          trace.push([center+49*Math.sin(a*3+shift)+4*Math.cos(9*a-shift),
            67+16*Math.sin(4*a+shift*.35)+4*Math.sin(7*a+shift)]);
        }
        line(g,j?color+'44':color,j?.52:1,trace);
      }
      workshopGlow(g,center,68,71,.52,color+'36');
      g.restore();
      level=Math.max(level,strength*(.55+.28*Math.sin(theta*4)));
    }
    const cx=row?425:55;
    line(g,'#3f2a1c',.85,[[cx,81],polar(cx,81,34,-.77+1.39*Math.min(1,level))]);
    box(cx-10,76,20,5,ink);disk(cx,78,1.3,'#9b8e6e');
    box(cx-30,40,60,8,'#fffada22');
  }
  function plug(x,y,[body,shine],near,loose){
    disk(x+1.5,y+2,6,'#03080780');
    disk(x,y,6,ink);disk(x,y,5.3,'#b3ad95');disk(x,y,4.5,'#242a28');
    disk(x,y,3.8,body);disk(x-1,y-1,1.6,shine);
    // The strain relief follows the tangent, even while the plug swings.
    g.save();g.translate(x,y);g.rotate(Math.atan2(x-near.x,near.y-y));
    box(-3,2,6,7,ink);
    box(-2.6,2,5.2,6,shade(-3,0,6,0,[body,shine,body,'#161c1a']));
    for(let i=0;i<3;i++)box(-2.5,5+i*1.35,5,.65,'#09121199');
    if(loose){
      box(-1.5,-11,3,8,'#141a18');box(-1,-10,2,5,'#d4cda9');box(-1,-9,2,1,ink);
    }
    g.restore();
  }
  function cable(l,endLoose){
    const path=l.points.map(v=>[v.x,v.y]);
    g.save();g.lineCap='round';g.lineJoin='round';
    g.translate(1,2.5);line(g,'#0209098a',6,path);g.translate(-1,-2.5);
    line(g,'#070d0c',5.6,path);line(g,l.color[0],4.1,path);
    g.translate(-.25,-.9);line(g,l.color[1]+'b5',1.1,path);g.restore();
    const end=l.points.at(-1);
    plug(l.x,218,l.color,l.points[1],false);
    plug(end.x,end.y,l.color,l.points.at(-2),endLoose);
  }
  return ({patch,hover,selected,drag,moving,playing,banks,round,solved,report,ready,hint,takeover=0})=>{
    g.drawImage(plate,0,0,480,322);
    const hot=(kind,i)=>[hover,selected,drag].some(a=>a?.kind===kind&&a.i===i);
    key(414,16,85,18,0,'RETURN TO ROOM','#d0ccb2',hot('action',0));
    key(324,16,64,18,1,solved?'RESTART':'RESET PATCH','#b2b8a5',hot('action',1));
    for(let i=0;i<2;i++){
      const bank=playing?.mode==='auto'&&playing.row===i?playing.bank:banks[i];
      scope(i,100+i*144,playing,bank,report,takeover);
      key(i?425:55,114,64,22,i+2,solved?(i?'AUTO RX':'AUTO TX'):i?'PLAY RECEIVED':'PLAY YOUR SIGNAL',
        i?'#86c598':'#edb463',hot('action',i+2)||playing?.row===i,playing?.mode===(i?'rx':'tx'));
    }
    dials.forEach((d,i)=>knob(d,i,hot('dial',i),takeover));
    for(const [i,l] of leads.entries()){
      if(hot('out',i)||selected?.kind==='in')rim(l.x,218,10.5,0,Math.PI*2,amber,1);
    }
    inputs.forEach((x,i)=>{
      const near=moving!=null&&Math.hypot(drag.pt.x-x,drag.pt.y-218)<19;
      if(near||hot('in',i)||moving!=null||selected?.kind==='out')
        rim(x,218,11,0,Math.PI*2,near?green:amber,near?2:1);
    });
    for(const i of patch)if(i!=null&&i!==moving)cable(leads[i],false);
    leads.forEach((l,i)=>{if(!patch.includes(i)&&moving!==i)cable(l,true);});
    if(moving!=null)cable(leads[moving],true);
    const mode=playing?.mode;
    const status=solved?(playing?'AUTO SEQ':'PAUSED'):mode==='send'?'ON AIR':
      mode==='reply'?'REPLY':playing?(playing.row?'RX MON':'TX MON'):
      ready?'READY':report?.fault?'MISMATCH':'STANDBY';
    label(57,291,8,'LINK 0'+(round+1)+'/03',ivory);
    for(let i=0;i<3;i++){
      const x=100+i*14,lit=solved||i<round,active=i===round&&!solved;
      disk(x,288,5,'#030807');disk(x,288,3.55,lit?green:active?amber:'#28332d');
      if(lit||active)workshopGlow(g,x,288,10,1,(lit?green:amber)+'8a');
      disk(x-1,286.7,1,'#ffffff8a');
    }
    label(182,291.5,9,status,status==='MISMATCH'?'#ff966d':solved||playing?.row||status==='READY'?green:amber);
    key(260,288,54,21,4,'HINT',solved?'#727b72':'#bbbda7',hot('action',4));
    key(330,288,70,21,5,'COMPARE',solved?'#727b72':'#b4c9bd',hot('action',5),mode==='compare');
    if(ready){
      g.save();
      g.shadowColor='#ffad34';g.shadowBlur=30;
      box(373,277,84,22,'#ffb537');
      g.shadowBlur=9;
      box(373,277,84,22,'#fff8ad');
      g.restore();
    }
    key(415,288,82,21,6,solved?(playing?'PAUSE':'PLAY'):mode==='send'?'SENDING':'TRANSMIT',
      solved?'#91d5a5':mode==='send'?'#ffb875':ready?'#ffdc62':'#bc8973',ready||hot('action',6));
    if(mode==='send')workshopGlow(g,415,288,53,.42,'#ffb34e75');
    if(report&&!solved){
      const dial={wave:0,tune:1,filter:2,decay:4,output:5}[report.fault];
      if(dial!=null)rim(dials[dial].x,162,15,0,Math.PI*2,'#ff9256',1.25);
      for(const [i,x] of inputs.entries()){
        const match=report.notes[i+3];
        const c=match?green:'#ff906c';
        disk(x+17,218,4,ink);disk(x+17,218,3,c);
        label(x+17,220,6,match?'+':'–',ink);
      }
    }
    if(takeover>0){
      const dim=clamp(takeover/.55,0,1)*.68;
      g.save();g.globalAlpha=dim;
      for(const [x,y,w,h] of [[282,5,177,22],[22,102,66,24],[392,102,66,24],[230,276,228,24]])box(x,y,w,h,ink);
      g.restore();
    }
    label(240,314,Math.min(8.2,667/hint.length),hint,hint.startsWith('Ralph')?amber:ivory);
  };
}
