'use strict';

const voicemail=[
  'Hey Clarence. It’s me.',
  'I know I’ve called you a few times. Please return my calls.',
  'I love you Clarence, you know.',
  '…',
  'After Ralph went missing, you were the only person I could talk to.',
  'If you know anything about Ralph, please let me know.',
  'Where are you?',
  'Are you ghosting me?',
  '…',
  'Work sent me out to this old radio station.',
  'This is my last job for the telecom company.',
  '…',
  'Just call me when you get this, please?',
  'Bye.'
];
// Caption starts in seconds, relative to the beginning of the recording.
const voicemailCues=[0,3.51,7.45,8.84,10.01,14.24,17.86,18.97,19.84,21.11,24.46,26.68,27.86,30.36];
const intro=document.querySelector('#intro');
const introText=document.querySelector('#intro-caption');
const spoken=document.querySelector('#intro-spoken');
const phone=document.querySelector('#intro-phone').getContext('2d');
const introStation=document.querySelector('#intro-station');
const introTunnel=document.querySelector('#intro-tunnel');
const introRadio=document.querySelector('#intro-radio');
const introBasement=document.querySelector('#intro-basement');
const introMachine=document.querySelector('#intro-machine');
const introWorkshop=document.querySelector('#intro-workshop');
const reducedIntroMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const introPace=1/.8;
const letterDelay=28*introPace;
const sceneFade=2000;
intro.style.setProperty('--intro-fade',`${sceneFade}ms`);
let phrase=-1,begin=performance.now(),introEnding=false,introRecording;

const waitIntro=(ms)=>new Promise(resolve=>window.setTimeout(resolve,ms));

function drawIntroPhone(now,target=phone){
  const phone=target;
  const pulse=reducedIntroMotion ? .5 : .5-.5*Math.cos(now*2*Math.PI/4200);
  const block=(color,x,y,w,h)=>{phone.fillStyle=color;phone.fillRect(x,y,w,h);};
  phone.clearRect(0,0,52,84);
  block('#0e1517',8,3,36,77);block('#182125',10,1,32,81);
  block('#293339',10,5,3,71);block('#101619',39,5,3,71);
  block('#060909',20,8,12,3);block('#394247',21,8,10,1);
  const halo=phone.createRadialGradient(26,29,12,26,29,26);
  halo.addColorStop(0,`rgba(158,199,114,${.14+.24*pulse})`);
  halo.addColorStop(.55,`rgba(158,199,114,${.06+.12*pulse})`);
  halo.addColorStop(1,'#9ec77200');
  block(halo,0,3,52,52);
  block('#080d0d',10,17,32,26);
  block('#829c68',11,19,30,21);
  phone.globalAlpha=.08+.26*pulse;
  block('#ddf9a4',11,19,30,21);
  phone.globalAlpha=1;
  phone.fillStyle='#293b23';phone.font='6px monospace';phone.textAlign='center';
  phone.fillText('Clarence',26,32,29);
  block('#61784d',13,21,3,2);block('#61784d',36,21,3,2);
  block('#384645',21,45,10,6);block('#172a26',13,47,5,3);block('#3e272a',34,47,5,3);
  for(let row=0;row<4;row++){
    for(let col=0;col<3;col++){
      block('#303b3f',14+col*9,55+row*5,6,3);
      block('#495458',15+col*9,55+row*5,4,1);
    }
  }
}

// Enable only in prototype builds that need synthesized dialogue.
const prototypeSpeech=false;
const synth=window.speechSynthesis;
synth?.getVoices(); // Start loading available voices before the player taps Play.
const introSound=document.querySelector('#intro-sound');
const voiceStatus=document.querySelector('#voice-status');
const linePause=750;
let introStarting=false,voiceEnabled=false,johnLine=null,johnVoice=null;

function voiceUnavailable(){
  voiceStatus.textContent='Voice unavailable in this browser. Dialogue will appear as text.';
  voiceStatus.hidden=false;
}

function stopJohn(){
  if(!johnLine)return;
  const line=johnLine;
  johnLine=null;
  if(line.finishedAt===undefined)synth.cancel();
}

function johnIsSpeaking(){
  if(johnLine&&performance.now()>=johnLine.deadline)stopJohn();
  return johnLine!==null;
}

function speakJohn(text,volume=1){
  return speakCharacter(text,volume);
}

function speakCharacter(text,volume,{ralph=false,clarence=false}={}){
  stopJohn();
  if(!voiceEnabled||text==='…')return;
  if(!johnVoice)chooseJohnVoice();
  const utterance=new SpeechSynthesisUtterance(text);
  let voice=johnVoice;
  if(ralph)voice=synth.getVoices().find(voice=>
    voice.localService&&voice.name!==johnVoice?.name&&/^en[-_]US$/i.test(voice.lang)
    &&/\b(Ralph|Alex|Tom|Fred|Bruce|Reed|Evan|Nathan|Aaron|David|Guy|Ryan)\b/i.test(voice.name)
  )??johnVoice;
  if(clarence)voice=synth.getVoices().find(voice=>
    /^en[-_]US$/i.test(voice.lang)&&/\b(Samantha|Ava|Allison|Susan|Victoria|Karen|Jenny|Aria|Zira|Michelle|Female)\b/i.test(voice.name)
  )??johnVoice;
  if(voice)utterance.voice=voice;
  utterance.lang='en-US';
  utterance.pitch=clarence?1.06:ralph?.64:.76;
  utterance.rate=clarence?.91:ralph?.9:.84;
  utterance.volume=volume;
  // A cold speech engine may accept an utterance without ever starting it.
  const line={utterance,deadline:performance.now()+1800};
  utterance.onstart=()=>{
    if(johnLine!==line)return;
    line.startedAt=performance.now();
    line.deadline=line.startedAt+Math.max(6000,text.length*115);
  };
  johnLine=line;
  utterance.onend=()=>{
    if(johnLine!==line)return;
    line.finishedAt=performance.now();
    line.deadline=line.finishedAt+(volume===0?0:linePause);
  };
  utterance.onerror=event=>{
    if(johnLine!==line)return;
    johnLine=null;
    if(event.error!=='interrupted'&&event.error!=='canceled')voiceUnavailable();
  };
  try{synth.speak(utterance);}catch{
    johnLine=null;
    voiceUnavailable();
  }
  return line;
}

function enableJohnVoice(forStation=false){
  if(!prototypeSpeech&&!forStation)return;
  if(voiceEnabled)return;
  voiceEnabled=Boolean(synth&&window.SpeechSynthesisUtterance);
  if(!voiceEnabled){
    voiceUnavailable();
    return;
  }
  chooseJohnVoice();
}

function chooseJohnVoice(){
  // Keep the same voice after the first audible line.
  const voices=synth.getVoices().filter(voice=>/^en[-_]US$/i.test(voice.lang));
  const preferred=/\b(Alex|Tom|Fred|Bruce|Ralph|Reed|Evan|Nathan|Aaron|David|Guy|Ryan)\b/i;
  johnVoice=voices.find(voice=>voice.localService&&preferred.test(voice.name))
    ??voices.find(voice=>preferred.test(voice.name))
    ??voices.find(voice=>voice.localService)
    ??voices[0]
    ??null;
}

function introActive(){return !intro.hidden;}

async function endIntro(keepVoice=false,destination='forest'){
  if(introEnding)return;
  introEnding=true;
  introSound.hidden=true;
  document.querySelector('#intro-skip').disabled=true;
  introStation.disabled=true;
  introTunnel.disabled=true;
  introRadio.disabled=true;
  introBasement.disabled=true;
  introWorkshop.disabled=true;
  introMachine.disabled=true;
  document.querySelector('#intro-distress').disabled=true;
  if(!keepVoice)stopJohn();
  intro.classList.add('phone-out');
  fadePhoneSound(sceneFade/1000);
  if(!reducedIntroMotion||phoneSounds.size)await waitIntro(sceneFade);
  stopPhoneSound();

  if(destination==='tunnel'){
    enterTunnel();
  }else if(destination==='basement'){
    enterBasement();
  }else if(destination==='workshop'){
    basementInventory.rhythmPoster=basementRhythmPoster;
    enterWorkshop();
  }else if(destination==='distress'){
    enterMachineRoom();machineScene.startReturn();
  }else if(destination==='machine'){
    enterMachineRoom();
  }else if(destination==='radio'){
    enterStationRoom();
  }else{
    const blackHold=waitIntro(3000);
    await waitIntro(500);
    startForestSound(sceneFade/1000);
    await blackHold;
  }
  intro.classList.add('fade-out');
  if(!reducedIntroMotion)await waitIntro(sceneFade);
  intro.hidden=true;
  const game=document.querySelector('main');
  tunnelRevealing=false;
  game.inert=false;
  game.querySelector('canvas').focus({preventScroll:true});
}

async function startIntroSequence(){
  const isActive=()=>!introEnding;
  await startPhoneRain(sceneFade/1000,isActive);
  if(!isActive())return;
  intro.classList.add('phone-in');
  await waitIntro(2500);
  if(!isActive())return;
  await playAnsweringMachine(isActive);
  if(!isActive())return;
  if(voiceEnabled&&!johnVoice)chooseJohnVoice();
  introRecording=await playRecordedVoicemail(isActive);
  if(!isActive())return;
  if(introRecording){
    await introRecording.ended;
    if(!isActive())return;
    await waitIntro(2000);
    endIntro();
  }else{
    nextIntroPhrase(performance.now());
  }
}

async function requestIntroAudio(){
  if(introStarting||introEnding)return;
  introStarting=true;
  introSound.disabled=true;
  const ready=startSoundscape();
  enableJohnVoice();
  speakJohn('John',0);
  await Promise.race([ready,waitIntro(250)]);
  if(introEnding)return;
  if(soundContext&&soundContext.state!=='running'){
    introStarting=false;
    introSound.hidden=false;
    introSound.disabled=false;
    return;
  }
  if(!introSound.hidden&&document.activeElement===introSound){
    document.querySelector('#intro-skip').focus({preventScroll:true});
  }
  introSound.hidden=true;
  await startIntroSequence();
}

function showIntroPhrase(index,now){
  phrase=index;
  begin=now;
  introText.textContent='';
  spoken.textContent=voicemail[phrase];
}

function nextIntroPhrase(now){
  if(phrase+1===voicemail.length){endIntro();return;}
  showIntroPhrase(phrase+1,now);
}

function animateIntro(now){
  if(intro.hidden||intro.classList.contains('fade-out'))return;
  if(!reducedIntroMotion)drawIntroPhone(now);
  if(introEnding){
    if(!reducedIntroMotion)requestAnimationFrame(animateIntro);
    return;
  }
  if(introRecording){
    const elapsed=introRecording.elapsed();
    let cue=phrase;
    while(cue+1<voicemailCues.length&&elapsed>=voicemailCues[cue+1])cue++;
    if(cue!==phrase)showIntroPhrase(cue,now);
  }
  if(phrase>=0){
    const text=voicemail[phrase];
    const typingTime=reducedIntroMotion?0:text.length*letterDelay;
    const elapsed=introRecording?(introRecording.elapsed()-voicemailCues[phrase])*1000:now-begin;
    if(introText.textContent!==text)introText.textContent=reducedIntroMotion?text:text.slice(0,Math.floor(elapsed/letterDelay));
    const textHold=text==='…'?650:Math.max(1000,text.length*16)*introPace;
    if(!introRecording&&elapsed>=typingTime+textHold)nextIntroPhrase(now);
  }
  requestAnimationFrame(animateIntro);
}

drawIntroPhone(0);
introSound.addEventListener('click',requestIntroAudio);
const skipIntro=document.querySelector('#intro-skip');
skipIntro.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  if(!voiceEnabled){
    enableJohnVoice();
    speakJohn('John',0);
  }
  endIntro(true);
});
introStation.hidden=new URLSearchParams(location.search).get('playtest')!=='1';
introStation.addEventListener('click',()=>{
  if(introEnding)return;
  jumpToStation();
  skipIntro.click();
});
introTunnel.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(true,'tunnel');
});

function prepareSceneVoice(){
  enableJohnVoice(true);
  speakJohn('John',0);
}

introRadio.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(true,'radio');
});

introBasement.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(true,'basement');
});

introWorkshop.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(false,'workshop');
});

document.querySelector('#intro-distress').addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(false,'distress');
});

introMachine.addEventListener('click',()=>{
  if(introEnding)return;
  startSoundscape();
  prepareSceneVoice();
  endIntro(false,'machine');
});

requestAnimationFrame(animateIntro);
requestIntroAudio();
