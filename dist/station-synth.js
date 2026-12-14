'use strict';

// Steps are numbered as they are on both physical reference sheets.
const stationTracks=['PULSE','NOISE','TONE'];
const stationPatterns={
  notebook:[[1,5,9,13],[3,7,11,15],[1,4,9,12,14,16]],
  poster:[[8,16],[5,13],[6,11]]
};
const stationTarget=stationTracks.map((_,row)=>
  Array.from({length:16},(_,i)=>stationPatterns.notebook[row].includes(i+1)||stationPatterns.poster[row].includes(i+1)));
const stationStepTime=60/100/4;
const stationSynthLevel=1.03;

function createStationStepVoice(ctx,output,noiseBuffer,liveSources){
  return function soundStep(row,index,at){
    const env=ctx.createGain();
    let source,level,release;
    let finalNode;
    if(row===1){
      source=ctx.createBufferSource();
      source.buffer=noiseBuffer;
      const filter=ctx.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.value=index%4===0?1850:4300;
      filter.Q.value=.86;
      source.connect(filter);finalNode=filter;
      level=index%4===0?.23:.15;release=index%4===0?.13:.061;
    }else{
      source=ctx.createOscillator();finalNode=source;
      if(row===0){
        source.type='sine';
        source.frequency.setValueAtTime(146,at);
        source.frequency.exponentialRampToValueAtTime(43,at+.085);
        level=.55;release=.19;
      }else{
        const pitches=[110,110,130.81,164.81,110,146.83,164.81,130.81,110,110,196,164.81,146.83,130.81,123.47,98];
        source.type='triangle';source.frequency.value=pitches[index];
        level=.33;release=.15;
      }
    }
    finalNode.connect(env);env.connect(output);
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at+.008);
    env.gain.exponentialRampToValueAtTime(.0001,at+release);
    liveSources.add(source);
    source.addEventListener('ended',()=>{
      liveSources.delete(source);
      source.disconnect();finalNode.disconnect();env.disconnect();
    },{once:true});
    source.start(at);source.stop(at+release+.018);
  };
}

function createStationSynth(onUnlock,hatch){
  const steps=stationTracks.map(()=>Array(16).fill(false));
  const ctx=soundContext;
  let output,pan,noiseBuffer,roomBus,synthBus;
  let leaving=false;
  const ambienceSources=[];
  let running=false,unlocked=false,matched=false,next=0,step=0,playhead=-1;
  const scheduled=[];
  const liveSources=new Set();
  const clock=()=>ctx?.state==='running'?ctx.currentTime:performance.now()/1000;
  let usingAudio=ctx?.state==='running';

  if(ctx){
    roomBus=ctx.createGain();roomBus.connect(ctx.destination);
    synthBus=ctx.createGain();synthBus.connect(ctx.destination);
    output=ctx.createGain();
    output.gain.value=stationSynthLevel;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-5;
    limiter.knee.value=3;
    limiter.ratio.value=8;
    limiter.attack.value=.003;
    limiter.release.value=.09;
    output.connect(limiter);
    pan=ctx.createStereoPanner?.();
    if(pan){limiter.connect(pan);pan.connect(synthBus);}
    else limiter.connect(synthBus);
    noiseBuffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.3),ctx.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const ambienceFade=5;
    for(const [key,volume] of [['rain',.09],['electromagneticRadio',.048]]){
      soundDownloads[key].then(buffer=>{
        if(!buffer||leaving)return;
        const layer=ctx.createGain();
        layer.gain.value=0;
        layer.connect(roomBus);
        ambienceSources.push(playSound(buffer,layer,1,{loop:true}));
        fadeSoundBus(layer,volume,ambienceFade);
      });
    }
    const hum=ctx.createOscillator();
    const humGain=ctx.createGain();
    hum.type='sine';hum.frequency.value=50;humGain.gain.value=0;
    hum.connect(humGain);humGain.connect(roomBus);hum.start();ambienceSources.push(hum);
    fadeSoundBus(humGain,.045,ambienceFade);
  }

  const soundStep=createStationStepVoice(ctx,output,noiseBuffer,liveSources);

  function openHatchSound(x,y){
    if(!ctx||ctx.state!=='running')return;
    const at=ctx.currentTime;
    const effect=ctx.createGain();
    effect.gain.value=hatch?1/(1+Math.hypot(hatch.x-x,hatch.y-y)/200):1;
    const position=ctx.createStereoPanner?.();
    if(position&&hatch){
      position.pan.value=Math.max(-.8,Math.min(.8,(hatch.x-x)/150));
      effect.connect(position);position.connect(ctx.destination);
    }else effect.connect(ctx.destination);
    soundDownloads.hatchOpen.then(buffer=>{
      if(buffer)playSound(buffer,effect,.42,{at:Math.max(at,ctx.currentTime)});
      const duration=Math.max(1.7,buffer?.duration??0);
      window.setTimeout(()=>{effect.disconnect();position?.disconnect();},duration*1000+150);
    });
    for(let i=0;i<4;i++){
      const t=at+.14+i*.39;
      const motor=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
      motor.type='triangle';filter.type='lowpass';filter.frequency.value=420;
      motor.frequency.setValueAtTime(75-i*5,t);
      motor.frequency.exponentialRampToValueAtTime(39,t+.31);
      gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.095,t+.03);
      gain.gain.exponentialRampToValueAtTime(.001,t+.34);
      motor.connect(filter);filter.connect(gain);gain.connect(effect);
      motor.addEventListener('ended',()=>{motor.disconnect();filter.disconnect();gain.disconnect();},{once:true});
      motor.start(t);motor.stop(t+.36);
    }
  }

  function setRunning(value){
    if(running===value)return;
    running=value;
    scheduled.length=0;
    playhead=-1;step=0;next=clock()+.02;
    if(!running)for(const source of liveSources)source.stop();
  }

  function toggle(row,index){
    steps[row][index]=!steps[row][index];
    matched=steps.every((track,r)=>track.every((value,i)=>value===stationTarget[r][i]));
  }

  function tick(x,y,synthX,synthY,closeUp){
    if(ctx){
      const distance=Math.hypot(x-synthX,y-synthY);
      const gain=closeUp?stationSynthLevel:stationSynthLevel/(1+(distance/95)**1.7);
      output.gain.setTargetAtTime(gain,ctx.currentTime,.08);
      pan?.pan.setTargetAtTime(closeUp?0:Math.max(-.65,Math.min(.65,(synthX-x)/160)),ctx.currentTime,.1);
    }
    if(!running)return;
    const audioNow=ctx?.state==='running';
    const now=clock();
    if(usingAudio!==audioNow||next<now-.22){
      usingAudio=audioNow;next=now+.02;scheduled.length=0;
    }
    while(next<=now+.065){
      const at=next+(step%2?.014:0);
      steps.forEach((track,row)=>{if(usingAudio&&track[step])soundStep(row,step,at);});
      scheduled.push({step,at});
      step=(step+1)%16;next+=stationStepTime;
    }
    while(scheduled.length&&scheduled[0].at<=now){
      playhead=scheduled.shift().step;
      if(matched&&!unlocked){
        unlocked=true;
        openHatchSound(x,y);
        onUnlock();
      }
    }
  }

  function startDescent(synthX,synthY){
    leaving=true;
    if(roomBus){
      fadeSoundBus(roomBus,0,1.1);
      for(const source of ambienceSources)source.stop(ctx.currentTime+1.1);
    }
    return depth=>{
      if(!synthBus)return;
      synthBus.gain.setTargetAtTime((1-depth)**1.4,ctx.currentTime,.12);
      if(depth===1){
        setRunning(false);
        synthBus.disconnect();
      }else tick(hatch.x,hatch.y,synthX,synthY,false);
    };
  }

  return {steps,toggle,tick,setRunning,startDescent,get running(){return running;},get playhead(){return playhead;},
    get matched(){return matched;}};
}
