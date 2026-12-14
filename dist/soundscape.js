'use strict';

const soundFiles={
  rain:'audio/rain.mp3',
  answer:'audio/answering-machine.mp3',
  voicemail:'audio/intro-answering-machine-john.mp3',
  atCar:'audio/at-the-car-john.mp3',
  point1:'audio/punkt-1-john.mp3',
  point2:'audio/punkt-2-john-v2.mp3',
  point3:'audio/punkt-3-john.mp3',
  point4:'audio/punkt-4-john.mp3',
  point5:'audio/punkt-5-john.mp3',
  hatchThought:'audio/did-i-see-a-hatch-john.mp3',
  lockedHatch:'audio/locked-hatch-john.mp3',
  hatchDiscovery:'audio/a-hidden-hatch-john.mp3',
  forest:'audio/forest.mp3',
  flute:'audio/flute.mp3',
  electromagneticRadio:'audio/electromagnetic-radio.mp3',
  handheldRadio:'audio/handheld-radio.mp3',
  stationBeat:'audio/station-beat.mp3',
  stationComputer:'audio/station-computer.mp3',
  stationIntro:'audio/station-mystic-arp.mp3',
  entry:'audio/station-entry.mp3',
  door:'audio/station-door.mp3',
  hatch:'audio/station-hatch.mp3',
  synth:'audio/station-synth.mp3',
  unpowered:'audio/station-unpowered.mp3',
  afterCall:'audio/station-afterCall.mp3',
  locatorReminder:'audio/locatorReminder.mp3',
  clarenceTrouble:'audio/clarenceTrouble.mp3',
  saveHer:'audio/saveHer.mp3',
  distressCall:'audio/clarence-distress.mp3',
  stationConversation:'audio/station-stationConversation.mp3',
  stationCallRing:'audio/station-stationCallRing.wav',
  'pattern-a':'audio/station-another-pattern.mp3',
  stationMachineBoot:'audio/freesound_community-bootup-63385.mp3',
  stationCallClick:'audio/tunnel-receiver.mp3',
  creek:'audio/creek.mp3',
  cabinet:'audio/cabinet-crackle.mp3',
  owl:'audio/owl-hoo.mp3',
  hatchOpen:'audio/hatch-open.mp3',
  workshopGroove:'audio/workshop-groove-100.wav',
  workshopLadder:'audio/workshop-ladder-100.wav',
  workshopStab:'audio/workshop-stab-100.wav',
  workshopImpact:'audio/workshop-impact.wav',
  workshopPickup:'audio/workshop-snare-roll-100.wav',
  hatchDescent:'audio/hatch-descent.mp3',
  notebookPage:'audio/notebook-page.mp3',
  tunnelFindJohn:'audio/tunnel-find-john.mp3',
  tunnelCableJohn:'audio/those-cabels-along-the-wall-john.mp3',
  tunnelAfterCallJohn:'audio/that-was-a-really-weird-call-john.mp3',
  tunnelCallerRalph:'audio/if-you-can-hear-me-ralph.mp3',
  tunnelNotebookJohn:'audio/tunnel-notebook-did-ralph-john.mp3',
  tunnelReflectionJohn:'audio/tunnel-reflection-john.mp3',
  tunnelPhoneHello:'audio/tunnel-phone-hello-john.mp3',
  tunnelPhoneWho:'audio/tunnel-phone-who-john.mp3',
  tunnelPhoneRalph:'audio/tunnel-phone-ralph-john.mp3',
  basementRoomtone:'audio/basement-roomtone.mp3',
  basementEntry:'audio/basement-entry.mp3',
  basementStrangeSignal:'audio/basement-strange-signal.mp3',
  basementLocateSource:'audio/basement-locate-source.mp3',
  basementSignalReaction:'audio/basement-signal-reaction.mp3',
  locatorStatic:'audio/locator-static.wav',
  locatorLock:'audio/locator-lock.wav',
  keypadBeep:'audio/keypad-button.mp3',
  keypadDenied:'audio/keypad-error.mp3'
};
function fetchSoundFile(url){
  return fetch(url).then(response=>response.ok?response.arrayBuffer():null).catch(()=>null);
}

function decodeSound(download){
  return download.then(bytes=>bytes?soundContext.decodeAudioData(bytes):null).catch(()=>null);
}

const soundDownloads=Object.fromEntries(Object.entries(soundFiles).map(([name,url])=>[name,fetchSoundFile(url)]));
const stepSurfaces=Object.fromEntries(['gravel','leaves','earth','mud'].map(surface=>[
  surface,{downloads:Array.from({length:6},(_,i)=>fetchSoundFile(`audio/walk-${surface}-${i+1}.wav`)),buffers:[],last:null}
]));
let soundContext,phoneBus,forestBus,forestStarted=false,forestEnding=false;
const phoneSounds=new Set();
const forestSounds=new Set();
const soundedCabinets=new Set();
const playingCabinets=new Map();
const cabinetTriggerRadius=39,cabinetAudibleRadius=53;
let creekGain,creekVolume=0,cabinetSound,owlSound,nextOwlCall,owlPlaying=false;

// The map has no physical units. Five scene pixels represent about one metre here.
const computerSoundRadius=50;
const stationLayers=[
  {name:'electromagneticRadio',level:.65,loop:true},
  {name:'handheldRadio',threshold:.75,level:.49,edge:.10},
  {name:'stationBeat',threshold:.8,level:.04992,edge:2.2,delayEntry:true},
  {name:'stationComputer',level:.24,edge:.6,oncePerApproach:true}
];

function startSoundscape(){
  if(soundContext){
    return soundContext.resume().catch(()=>{});
  }
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  soundContext=new Audio();
  phoneBus=soundContext.createGain();
  forestBus=soundContext.createGain();
  for(const bus of [phoneBus,forestBus]){
    bus.gain.value=0;
    bus.connect(soundContext.destination);
  }
  const resume=soundContext.resume().catch(()=>{});
  for(const [name,download] of Object.entries(soundDownloads)){
    soundDownloads[name]=decodeSound(download);
  }
  for(const surface of Object.values(stepSurfaces)){
    for(const download of surface.downloads){
      decodeSound(download).then(buffer=>{if(buffer)surface.buffers.push(buffer);});
    }
  }
  return resume;
}

function fadeSoundBus(bus,target,seconds){
  const now=soundContext.currentTime;
  const currentLevel=bus.gain.value;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(currentLevel,now);
  bus.gain.linearRampToValueAtTime(target,now+seconds);
}

function playSound(buffer,bus,level,{loop=false,at=soundContext.currentTime,offset=0,edge=0,fadeOut}={}){
  const source=soundContext.createBufferSource();
  const gain=soundContext.createGain();
  source.buffer=buffer;
  source.loop=loop;
  gain.gain.value=level;
  if(edge>0){
    const duration=buffer.duration-offset;
    const fade=Math.min(edge,duration/2);
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(level,at+fade);
    gain.gain.setValueAtTime(level,at+duration-fade);
    gain.gain.linearRampToValueAtTime(0,at+duration);
  }
  if(fadeOut){
    gain.gain.setValueAtTime(level,at+fadeOut.after);
    gain.gain.linearRampToValueAtTime(0,at+fadeOut.after+fadeOut.duration);
  }
  source.connect(gain);
  gain.connect(bus);
  source.addEventListener('ended',()=>{
    source.disconnect();
    gain.disconnect();
  },{once:true});
  source.start(at,offset);
  if(fadeOut)source.stop(at+fadeOut.after+fadeOut.duration);
  return source;
}

function startStationIntroMusic(){
  if(!soundContext)return ()=>{};
  let stopped=false;
  let bus,source;
  soundDownloads.stationIntro.then(buffer=>{
    if(stopped||!buffer)return;
    bus=soundContext.createGain();
    bus.gain.value=0;
    bus.connect(soundContext.destination);
    source=playSound(buffer,bus,1,{loop:true});
    source.addEventListener('ended',()=>bus.disconnect(),{once:true});
    fadeSoundBus(bus,.21,5);
  });
  return ()=>{
    if(stopped)return;
    stopped=true;
    if(!source)return;
    const fadeSeconds=6;
    fadeSoundBus(bus,0,fadeSeconds);
    source.stop(soundContext.currentTime+fadeSeconds);
  };
}

function playForestSound(buffer,level,{bus=forestBus,...options}={}){
  const source=playSound(buffer,bus,level,options);
  forestSounds.add(source);
  source.addEventListener('ended',()=>forestSounds.delete(source),{once:true});
  return source;
}

async function playInteractionSound(name,level,isActive=()=>true,{bus,...options}={}){
  if(!soundContext)return;
  const buffer=await soundDownloads[name];
  if(buffer&&isActive()&&soundContext.state==='running')return playSound(buffer,bus??soundContext.destination,level,options);
}

function playFootstep(surface,bus){
  if(!bus||soundContext.state!=='running')return;
  const group=stepSurfaces[surface];
  const choices=group.buffers.length>1?group.buffers.filter(buffer=>buffer!==group.last):group.buffers;
  if(!choices.length)return;
  group.last=choices[Math.floor(Math.random()*choices.length)];
  playSound(group.last,bus,.48);
}

function createTunnelAudio(){
  if(!soundContext)return {step(){},ring(){},hangUp(){},update(){},spark(){},setNotebookMusic(){},fadeOut(){},answer(){return 4.35;}};
  const bus=soundContext.createGain();
  bus.gain.value=0;
  bus.connect(soundContext.destination);
  const atmosphere=soundContext.createGain();
  atmosphere.connect(bus);
  const ringer=soundContext.createGain();
  ringer.gain.value=0;
  ringer.connect(bus);
  const buffers={};
  const levels={ship:.46,cave:.448};
  const notebookBaseLevel=.10;
  let notebookMusicWanted=false,notebookMusic,notebookLevel=notebookBaseLevel;
  let ending=false;
  const ambienceSources=[];
  for(const name of ['ship','cave','woods','ring','receiver','line-noise','notebook','spark']){
    decodeSound(fetchSoundFile(`audio/tunnel-${name}.mp3`)).then(buffer=>{
      if(!buffer||ending)return;
      buffers[name]=buffer;
      if(name==='notebook'&&notebookMusicWanted)startNotebookMusic();
      if(name in levels){
        const layer=soundContext.createGain();
        layer.gain.value=0;
        layer.connect(atmosphere);
        ambienceSources.push(playSound(buffer,layer,levels[name],{loop:true}));
        fadeSoundBus(layer,1,2);
      }
    });
  }
  fadeSoundBus(bus,1,3.5);

  let ringSource,lineSource,nextHit=soundContext.currentTime+8+Math.random()*4;
  let lastDepth=-1,lastRing=-1;

  function play(name,level,options){
    if(!buffers[name]||soundContext.state!=='running')return;
    return playSound(buffers[name],bus,level,options);
  }

  function ring(level){
    if(level>0&&!ringSource&&buffers.ring&&soundContext.state==='running'){
      ringSource=playSound(buffers.ring,ringer,1,{loop:true});
    }
    if(level!==lastRing){
      lastRing=level;
      ringer.gain.setTargetAtTime(level,soundContext.currentTime,.085);
    }
    if(level===0&&ringSource){
      ringSource.stop(soundContext.currentTime+.27);
      ringSource=null;
    }
  }

  function answer(){
    const now=soundContext.currentTime;
    play('receiver',.40);
    const noiseAt=now+.35;
    lineSource=play('line-noise',.57,{at:noiseAt,loop:true});
    return 4.35;
  }

  function hangUp(){
    lineSource?.stop();
    lineSource=null;
    play('receiver',.40);
  }

  function startNotebookMusic(){
    if(notebookMusic||!buffers.notebook)return;
    const gain=soundContext.createGain();
    gain.gain.value=0;
    gain.connect(bus);
    const source=playSound(buffers.notebook,gain,1,{loop:true});
    source.addEventListener('ended',()=>gain.disconnect(),{once:true});
    fadeSoundBus(gain,notebookLevel,1.4);
    notebookMusic={source,gain};
  }

  function setNotebookMusic(playing,bookOpen=false){
    notebookMusicWanted=playing;
    if(bookOpen){
      notebookLevel=notebookBaseLevel*2;
      if(notebookMusic)fadeSoundBus(notebookMusic.gain,notebookLevel,.4);
    }
    if(playing){
      startNotebookMusic();
      return;
    }
    notebookLevel=notebookBaseLevel;
    if(notebookMusic){
      const {gain,source}=notebookMusic;
      const fade=4;
      fadeSoundBus(gain,0,fade);
      source.stop(soundContext.currentTime+fade);
      notebookMusic=null;
    }
  }

  function update(depth,allowHit){
    if(ending)return;
    const now=soundContext.currentTime;
    if(depth!==lastDepth){
      lastDepth=depth;
      atmosphere.gain.setTargetAtTime(depth,now,.55);
    }
    if(!allowHit||now<nextHit)return;
    const hit=buffers.woods;
    if(!hit)return;
    if(depth>.02)playSound(hit,atmosphere,.27,{edge:.13});
    nextHit=now+(depth>.02?hit.duration:0)+8+Math.random()*4;
  }

  function fadeOut(seconds){
    ending=true;
    fadeSoundBus(bus,0,seconds);
    const stopAt=soundContext.currentTime+seconds;
    for(const source of ambienceSources)source.stop(stopAt);
  }

  return {step:surface=>playFootstep(surface,bus),ring,answer,hangUp,update,setNotebookMusic,fadeOut,spark:()=>play('spark',.42)};
}

function playPhoneSound(buffer,level,loop=false,at=soundContext.currentTime){
  const source=playSound(buffer,phoneBus,level,{loop,at});
  phoneSounds.add(source);
  source.addEventListener('ended',()=>phoneSounds.delete(source),{once:true});
  return source;
}

async function startPhoneRain(seconds,isActive){
  if(!soundContext)return;
  const rain=await soundDownloads.rain;
  if(!isActive()||soundContext.state!=='running')return;
  fadeSoundBus(phoneBus,1,seconds);
  if(rain)playPhoneSound(rain,.28,true);
}

async function playAnsweringMachine(isActive){
  if(!soundContext)return;
  const answer=await soundDownloads.answer;
  if(!isActive()||!answer||soundContext.state!=='running')return;
  await new Promise(resolve=>{
    playPhoneSound(answer,.8).addEventListener('ended',resolve,{once:true});
  });
}

async function playRecordedVoicemail(isActive){
  if(!soundContext)return;
  const buffer=await soundDownloads.voicemail;
  if(!isActive()||!buffer||soundContext.state!=='running')return;
  const startedAt=soundContext.currentTime;
  return trackRecording(playPhoneSound(buffer,.8,false,startedAt),startedAt);
}

async function playForestDialogue(name,isActive,offset=0){
  if(!soundContext)return;
  const buffer=await soundDownloads[name];
  if(!isActive()||!buffer||forestEnding||soundContext.state!=='running')return;
  const at=soundContext.currentTime;
  return trackRecording(playForestSound(buffer,.8,{at,offset}),at);
}

function trackRecording(source,startedAt){
  return {
    elapsed:()=>soundContext.currentTime-startedAt,
    ended:new Promise(resolve=>source.addEventListener('ended',resolve,{once:true}))
  };
}

function fadePhoneSound(seconds){
  if(phoneBus)fadeSoundBus(phoneBus,0,seconds);
}

function endForestSound(seconds){
  if(!forestBus||forestEnding)return;
  forestEnding=true;
  fadeSoundBus(forestBus,0,seconds);
  const stopAt=soundContext.currentTime+seconds;
  for(const source of forestSounds)source.stop(stopAt);
}

function stopPhoneSound(){
  for(const source of phoneSounds)source.stop();
  phoneSounds.clear();
}

function resumeCourtyardSound(){
  if(!soundContext)return;
  forestStarted=forestEnding=false;
  creekVolume=-1;
  startForestSound(sceneFade/1000);
  playForestSoundIfReady();
  async function playForestSoundIfReady(){
    const rain=await soundDownloads.rain;
    if(rain)playForestSound(rain,.16,{loop:true});
  }
}

function startForestSound(seconds){
  if(!soundContext||forestStarted||forestEnding)return;
  forestStarted=true;
  fadeSoundBus(forestBus,1,seconds);
  for(const layer of stationLayers){
    layer.bus=soundContext.createGain();
    layer.bus.gain.value=0;
    layer.bus.connect(forestBus);
    soundDownloads[layer.name].then(buffer=>{layer.buffer=buffer;});
  }
  creekGain=soundContext.createGain();
  creekGain.gain.value=0;
  creekGain.connect(forestBus);
  soundDownloads.creek.then(buffer=>{
    if(buffer&&!forestEnding)playForestSound(buffer,.304,{loop:true,bus:creekGain});
  });
  soundDownloads.cabinet.then(buffer=>{cabinetSound=buffer;});
  soundDownloads.owl.then(buffer=>{owlSound=buffer;});
  soundDownloads.forest.then(buffer=>{
    if(buffer&&!forestEnding)playForestSound(buffer,.23,{loop:true});
  });
  startAmbientFlute((buffer,level,at)=>playForestSound(buffer,level,{at}),()=>!forestEnding);
}

function startAmbientFlute(play,isActive){
  const gap=6;
  soundDownloads.flute.then(buffer=>{
    if(!buffer)return;
    function playFlute(at){
      if(!isActive())return;
      const source=play(buffer,.19,at);
      source.addEventListener('ended',()=>{
        playFlute(Math.max(at+buffer.duration,soundContext.currentTime)+gap);
      },{once:true});
    }
    playFlute(soundContext.currentTime+gap);
  });
}

function updateStationSound(progress,radioStartProgress,stationDistance){
  if(!forestStarted||forestEnding||soundContext.state!=='running')return;
  const now=soundContext.currentTime;
  for(const layer of stationLayers){
    if(!layer.buffer)continue;
    const threshold=layer.threshold??radioStartProgress;
    const approach=layer.oncePerApproach
      ? clamp(1-stationDistance/computerSoundRadius,0,1)
      : clamp((progress-threshold)/(1-threshold),0,1);
    if(layer.oncePerApproach&&stationDistance>computerSoundRadius+8)layer.played=false;
    if(approach===0){
      if(layer.active){
        layer.bus.gain.setTargetAtTime(0,now,.25);
        layer.active=false;
        layer.volume=0;
      }
      continue;
    }

    const volume=layer.loop ? .12+.88*approach**1.3:Math.min(1,approach*4);
    if(volume!==layer.volume){
      layer.bus.gain.setTargetAtTime(volume,now,.25);
      layer.volume=volume;
    }
    if(!layer.active){
      layer.active=true;
      const delay=layer.delayEntry?1+Math.random()*2:0;
      layer.nextAt=Math.max(layer.nextAt??now,now+delay);
    }
    if(layer.played||now<layer.nextAt)continue;

    playForestSound(layer.buffer,layer.level,{bus:layer.bus,loop:layer.loop,edge:layer.edge});
    if(layer.oncePerApproach){
      layer.played=true;
      layer.nextAt=now+layer.buffer.duration;
    }else{
      layer.nextAt=layer.loop?Infinity:now+layer.buffer.duration+3+Math.random()*3;
    }
  }
}

function updateTrailSound(x,y,cabinets,owlTrees){
  if(!forestStarted||forestEnding||soundContext.state!=='running')return;
  const now=soundContext.currentTime;
  const creekDistance=Math.abs(x-creekCenter(y));
  const volume=clamp(1-creekDistance/180,0,1)**2;
  if(volume!==creekVolume){
    creekGain.gain.setTargetAtTime(volume,now,.3);
    creekVolume=volume;
  }

  if(cabinetSound){
    for(const cabinet of cabinets){
      const distance=Math.hypot(x-cabinet.x,y-cabinet.y);
      const falloff=clamp((cabinetAudibleRadius-distance)/(cabinetAudibleRadius-12),0,1);
      const volume=falloff*falloff*(3-2*falloff);
      let playback=playingCabinets.get(cabinet);
      if(distance>cabinetAudibleRadius)soundedCabinets.delete(cabinet);
      if(distance<=cabinetTriggerRadius&&!soundedCabinets.has(cabinet)){
        soundedCabinets.add(cabinet);
        if(!playback){
          const gain=soundContext.createGain();
          gain.gain.value=volume;
          gain.connect(forestBus);
          const source=playForestSound(cabinetSound,.1296,{bus:gain,edge:.18});
          playback={gain,volume};
          playingCabinets.set(cabinet,playback);
          source.addEventListener('ended',()=>{
            gain.disconnect();
            playingCabinets.delete(cabinet);
          },{once:true});
        }
      }
      if(playback&&volume!==playback.volume){
        playback.gain.gain.setTargetAtTime(volume,now,volume<playback.volume ? .60 : .15);
        playback.volume=volume;
      }
    }
  }

  if(!owlSound)return;
  const owlDistance=owlTrees.reduce((nearest,tree)=>Math.min(nearest,Math.hypot(x-tree.x,y-tree.y)),Infinity);
  if(owlDistance>=115){
    nextOwlCall=undefined;
    return;
  }
  nextOwlCall??=now+2+Math.random()*5;
  if(now<nextOwlCall||owlPlaying)return;
  const level=.16*(1-.8*owlDistance/115);
  const source=playForestSound(owlSound,level,{edge:.12});
  owlPlaying=true;
  source.addEventListener('ended',()=>{owlPlaying=false;},{once:true});
  nextOwlCall=now+owlSound.duration+9+Math.random()*13;
}
