'use strict';

const workshopPuzzle={
  poster:[
    {label:'PULSE',steps:[11]},
    {label:'NOISE',steps:[5,13]},
    {label:'TONE',steps:[1,5,11,15]}
  ],
  wave:'square',
  cutoff:{center:.43,tolerance:.12},
  resonance:{center:.69,tolerance:.13}
};

const acidMelody=[45,45,48,45,55,48,45,57,45,48,53,52,48,43,48,45];
const acidAccents=[1,6,9,15];
const acidSlides=[2,6,12,16];
const workshopLayers=[
  {sound:'workshopStab',level:.36},
  {sound:'workshopGroove',level:.42*.8*.6},
  {sound:'workshopLadder',level:.28}
];
const workshopBarDuration=16*stationStepTime;
const workshopLayerInterval=4*workshopBarDuration;
const workshopFillInterval=8;

function createWorkshopSynth(onUnlock){
  const ctx=soundContext;
  const target=workshopPuzzle.poster.map(({steps},row)=>
    Array.from({length:16},(_,i)=>steps.includes(i+1)||basementRhythmPoster[row].steps.includes(i+1)));
  const steps=stationTracks.map(()=>Array(16).fill(false));
  const knobs={cutoff:.34,resonance:.25,wave:'saw'};
  const liveSources=new Set(),pending=[];
  const grooveSources=[];
  let output,analyser,mix,playDrum,voice,delaySend,grooveBuffers,impactBuffer,pickupBuffer;
  let grooveBar=null,grooveEarliest=0,doorSoundEnd=Infinity;
  let running=false,unlocked=false,step=0,playhead=-1,next=0,revision=0,held=0;
  let audioClock=false,disposed=false;
  const now=()=>audioClock?ctx.currentTime:performance.now()/1000;

  if(ctx){
    const drums=ctx.createGain(),acidLevel=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
    mix=ctx.createGain();
    Promise.all(workshopLayers.map(layer=>soundDownloads[layer.sound]))
      .then(buffers=>{grooveBuffers=buffers;});
    soundDownloads.workshopImpact.then(buffer=>{impactBuffer=buffer;});
    soundDownloads.workshopPickup.then(buffer=>{pickupBuffer=buffer;});
    drums.gain.value=.67*1.25;
    drums.connect(mix);
    acidLevel.gain.value=.8;
    acidLevel.connect(mix);
    analyser=ctx.createAnalyser();
    analyser.fftSize=1024;
    mix.connect(limiter);
    limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=8;
    limiter.attack.value=.003;limiter.release.value=.09;
    limiter.connect(analyser);
    output=ctx.createGain();
    output.gain.value=.85;
    analyser.connect(output);output.connect(ctx.destination);
    delaySend=ctx.createGain();
    delaySend.gain.value=0;
    acidLevel.connect(delaySend);
    const left=ctx.createDelay(),right=ctx.createDelay();
    const leftFeedback=ctx.createGain(),rightFeedback=ctx.createGain();
    const stereo=ctx.createChannelMerger(2),wet=ctx.createGain();
    left.delayTime.value=right.delayTime.value=3*stationStepTime;
    leftFeedback.gain.value=rightFeedback.gain.value=.38;
    wet.gain.value=.2;
    delaySend.connect(left);
    left.connect(leftFeedback).connect(right);
    right.connect(rightFeedback).connect(left);
    left.connect(stereo,0,0);
    right.connect(stereo,0,1);
    stereo.connect(wet).connect(mix);
    const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.3),ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    playDrum=createStationStepVoice(ctx,drums,noise,liveSources);
    ctx.audioWorklet?.addModule('acid-voice.js').then(()=>{
      if(disposed)return;
      voice=new AudioWorkletNode(ctx,'brus-acid',{outputChannelCount:[1]});
      voice.connect(acidLevel);
      syncKnobs();
    }).catch(error=>console.error('Acid voice could not start',error));
  }

  function syncKnobs(){
    if(!voice)return;
    for(const key of ['cutoff','resonance'])voice.parameters.get(key).value=knobs[key];
    voice.parameters.get('square').value=Number(knobs.wave==='square');
  }

  function change(key,value){
    if(knobs[key]===value)return;
    knobs[key]=value;
    syncKnobs();
    invalidate();
  }

  function invalidate(){
    if(matches())return;
    revision++;
    held=0;
  }

  function toggle(row,index){
    steps[row][index]=!steps[row][index];
    invalidate();
  }

  function within(key){
    return Math.abs(knobs[key]-workshopPuzzle[key].center)<=workshopPuzzle[key].tolerance;
  }

  function matches(){
    return knobs.wave===workshopPuzzle.wave&&within('cutoff')&&within('resonance')&&
      steps.every((track,row)=>track.every((value,i)=>value===target[row][i]));
  }

  function response(){
    let required=0,found=0,extras=0;
    target.forEach((lane,row)=>lane.forEach((on,i)=>{
      if(on){required++;if(steps[row][i])found++;}
      else if(steps[row][i])extras++;
    }));
    if(!found)return 0;
    const accuracy=Math.max(0,(found-extras*.5)/required);
    const dial=key=>Math.max(0,1-Math.abs(knobs[key]-workshopPuzzle[key].center)*1.8);
    return accuracy*(.44+.16*Number(knobs.wave===workshopPuzzle.wave)+.2*dial('cutoff')+.2*dial('resonance'));
  }

  function startSample(buffer,level,at,loop){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    const start=Math.max(at,ctx.currentTime);
    source.buffer=buffer;
    source.loop=loop;
    source.connect(gain);gain.connect(mix);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+.004);
    source.addEventListener('ended',()=>{source.disconnect();gain.disconnect();},{once:true});
    source.start(start,start-at);
    return {source,gain,at:start};
  }

  function playGrooveHit(buffer,level,at){
    if(!buffer)return;
    const hit=startSample(buffer,level,at,false);
    grooveSources.push(hit);
    hit.source.addEventListener('ended',()=>{
      const index=grooveSources.indexOf(hit);
      if(index!==-1)grooveSources.splice(index,1);
    },{once:true});
  }

  function playGrooveFill(at){
    const phase=grooveBar%workshopFillInterval;
    if(phase===0)playGrooveHit(pickupBuffer,.25,at);
    if(phase===1)playGrooveHit(impactBuffer,.4*.25,at);
  }

  function startGroove(at){
    grooveBar=0;
    playGrooveFill(at);
    workshopLayers.forEach(({level},index)=>{
      const buffer=grooveBuffers[index];
      if(buffer)grooveSources.push(startSample(buffer,level,at+workshopBarDuration+index*workshopLayerInterval,true));
    });
  }

  function stopGroove(){
    if(!grooveSources.length)return;
    const time=ctx.currentTime;
    for(const {source,gain,at} of grooveSources){
      if(time<at)source.stop(time);
      else{
        fadeSoundBus(gain,0,.025);
        source.stop(time+.025);
      }
    }
    grooveSources.length=0;
  }

  function resetClock(time){
    stopGroove();
    grooveBar=null;
    step=0;
    playhead=-1;
    held=0;revision++;
    pending.length=0;
    next=time+.04;
    grooveEarliest=next;
    voice?.port.postMessage({stop:true});
  }

  function setRunning(value){
    if(value===running)return;
    running=value;
    resetClock(now());
    if(!value)for(const source of liveSources)source.stop();
    else ctx?.resume().catch(()=>{});
  }

  function schedule(index,at){
    if(!audioClock)return;
    if(index===0&&grooveBar!==null){
      grooveBar++;
      playGrooveFill(at);
    }
    if(steps[0][index])playDrum(0,index,at);
    if(steps[1][index])playDrum(1,index,at);
    const previous=(index+15)%16,following=(index+1)%16;
    const slide=steps[2][previous]&&acidSlides.includes(index+1);
    const legato=steps[2][following]&&acidSlides.includes(following+1);
    voice?.port.postMessage({
      frame:Math.round(at*ctx.sampleRate),
      duration:Math.round((legato?stationStepTime+.015:stationStepTime*.73)*ctx.sampleRate),
      pitch:steps[2][index]?440*2**((acidMelody[index]-69)/12):0,
      accent:acidAccents.includes(index+1),slide
    });
  }

  function tick(distance,closeUp){
    if(output)output.gain.setTargetAtTime(closeUp?.95:.85/(1+(distance/75)**1.7),ctx.currentTime,.075);
    if(!running)return;
    const hasAudio=ctx?.state==='running';
    if(Boolean(hasAudio)!==audioClock||next<now()-.27){
      audioClock=Boolean(hasAudio);
      resetClock(now());
    }
    const time=now();
    while(pending.length&&pending[0].ends<=time){
      const event=pending.shift();
      held=event.valid&&event.revision===revision&&matches()?held+1:0;
      if(held>=16&&!unlocked){
        unlocked=true;
        grooveEarliest=event.ends;
        delaySend?.gain.setTargetAtTime(1,ctx.currentTime,.005);
        onUnlock().then(end=>{doorSoundEnd=end;});
      }
    }
    while(next<=time+.06){
      schedule(step,next);
      pending.push({step,starts:next,ends:next+stationStepTime,valid:matches(),revision});
      step=(step+1)%16;
      next+=stationStepTime;
    }
    if(audioClock&&unlocked&&grooveBuffers&&pickupBuffer!==undefined&&impactBuffer!==undefined&&grooveBar===null){
      // The audio scheduler can already have queued step 1 when the puzzle unlocks.
      const firstStep=pending.find(event=>event.step===0&&
        event.starts>=doorSoundEnd&&event.starts>=grooveEarliest-.00001&&event.starts>=time-.06);
      if(firstStep)startGroove(firstStep.starts);
    }
    for(const event of pending){
      if(event.starts>time)break;
      playhead=event.step;
    }
  }

  function fadeOut(seconds){
    if(output)fadeSoundBus(output,0,seconds);
  }

  function dispose(){
    disposed=true;
    setRunning(false);
    voice?.port.postMessage({dispose:true});
    voice?.disconnect();
    output?.disconnect();
  }

  return {steps,knobs,analyser,change,toggle,tick,setRunning,fadeOut,dispose,
    get running(){return running;},get playhead(){return playhead;},
    get unlocked(){return unlocked;},signal:response};
}
