'use strict';

// A number cues a new camera setup. A signal pair occupies its own silent
// stretch of the script, so speech can never run over the answer.
const reunionIntro=[
  1,
  "J Ralph? Is that you?",
  "R John?!",
  "J Jesus, Ralph. What the hell are you doing down here?",
  "R How did you find me?",
  "J I was sent here to investigate a radio signal. Nobody told me you were here.",
  "R Who sent you?",
  "J What? Ralph, what's going on?",
  "R Did you come alone?",
  "J Yes. Clarence is worried sick about you.",
  2,
  "R So you're not here to shut me down?",
  "J Shut you down? What are you talking about?",
  "R I thought you'd found out about my experiments.",
  "R That you were going to report me to the police. Or have me committed.",
  "J Ralph, this is a routine assignment.",
  "J An abandoned radio station started transmitting a signal. My job is to find out why.",
  "J It's pure coincidence that I'm here.",
  "R You really didn't know?",
  "J Of course not. Now, are you going to tell me what's going on?",
  3,
  "J What is this thing?",
  "R Remember those synthesizers I used to build?",
  "J Of course.",
  "R Well... things got a little out of hand.",
  "J A little?",
  "R I wanted to build something extraordinary.",
  "R A machine capable of creating sounds nobody had ever heard before.",
  "J And you built it here?",
  "R Free space. Nobody around. All the power I could get my hands on. It was perfect.",
  "J Until?",
  "R Until it started doing things I hadn't designed it to do.",
];
const responseScript=[
  4,
  "R I wired the machine into the station's power supply.",
  "R Something blew. Somehow, the station started broadcasting the tune I was playing.",
  "J You hooked this thing up to the transmitter?",
  "R No. Just the power.",
  "R Listen.",
  5,
  {pair:0},
  "J What was that?",
  "R A response.",
  "J From where?",
  "R That's what I've been trying to find out.",
  "R I thought it was an echo at first. But the last note changed.",
  "R I played my tune again. Nothing.",
  "R Then I tried playing back what I heard. Listen.",
  {pair:1},
  "J It answered again.",
  "R Every time I send back exactly what I hear, it changes something.",
  "J Like a conversation?",
  "R Maybe.",
  {pause:1.2},
  "R John... I don't think we're making music alone anymore.",
  "J Not alone?",
  "R Here. You try.",
  "R Listen to the signal on the right. Match it on the left.",
  "R When the button lights up, send it back."
];
const reunionScript=[...reunionIntro,...responseScript];
// The first five bars belong entirely to the instrument.
const awakeningScript=[
  6,
  "J Are you doing that?",
  "R No.",
  {pause:1.55},
  "R John... it's still transmitting. And receiving.",
  "J Can we find out where it's coming from?",
  "R The signal locator. Come on!",
  0
];

function createReunion(john,ralph,instrument){
  let script=reunionScript;
  const introTakes=reunionIntro.filter(c=>typeof c==='string').length;
  const firstFinaleTake=reunionScript.filter(c=>typeof c==='string').length;
  const finale=()=>script===awakeningScript;
  const main=canvas.closest('main');
  const now=()=>performance.now()/1000;
  let index=-1,shot=1,previousShot=1,cut=0,duration=0,active=false;
  let lineAt=0,until=0,speech=null,exchange=null,panel=null;
  // Local synthesized takes are only loaded in the machine room.
  const takes=[];
  let number=0,source=null,local=false;
  if(soundContext){
    for(const cue of [...reunionScript,...awakeningScript]){
      if(typeof cue!=='string')continue;
      const i=takes.length;
      // Original finale recordings start at 44, independent of the demonstration.
      const reply=i>=introTakes&&i<firstFinaleTake;
      const take=reply?i-introTakes+1:i>=firstFinaleTake?44+i-firstFinaleTake:i+1;
      const name=(reply?'reply-':'reunion-')+String(take).padStart(2,'0');
      takes.push(null);
      fetch('audio/'+name+'.mp3')
        .then(response=>response.arrayBuffer())
        .then(bytes=>soundContext.decodeAudioData(bytes))
        .then(buffer=>{takes[i]=buffer;}).catch(()=>{});
    }
  }
  function playTake(){
    const buffer=takes[number-1];
    if(!buffer||soundContext.state!=='running')return false;
    source=playSound(buffer,soundContext.destination,.85);
    until=now()+buffer.duration+.65;
    return true;
  }
  function changeShot(next){
    previousShot=shot;shot=next;cut=now();
    duration=reducedIntroMotion?0:[1.25,0,1.5,2,3.8,.85,0][shot];
    if(shot===5)panel=createSignalPanel();
  }
  function nextCue(){
    showThought('');
    speech=null;
    const cue=script[++index];
    lineAt=now();
    if(cue===undefined){
      until=Infinity;
      instrument.open(()=>{
        changeShot(0);
        until=now()+duration;
      });
    }else if(typeof cue==='number'){
      changeShot(cue);
      until=lineAt+(cue===0?duration:Math.min(duration,1.15));
      if(cue===0)instrument.setMusicLevel(null);
    }else if(typeof cue==='string'){
      if(finale()&&index===1)instrument.setMusicLevel(.31);
      const isRalph=cue[0]==='R',text=cue.slice(2);
      const speaker=isRalph?'Ralph':'John';
      johnThought.dataset.speaker=speaker;
      showThought(speaker+': '+text);
      number++;
      until=lineAt+Math.max(1.7,.7+text.length*.061);
      if(!local||!playTake())speech=speakCharacter(text,.92,{ralph:isRalph});
    }else if(cue.pause){
      until=lineAt+cue.pause;
    }else{
      exchange=playSignalPair(soundContext,cue.pair);
      until=lineAt+6.6;
    }
  }
  function start(atResponse=false){
    if(index!==-1)return;
    if(atResponse){index=reunionIntro.length-1;number=introTakes;}
    local=!synth?.getVoices().some(v=>/^en/i.test(v.lang));
    active=true;
    main.classList.add('reunion');
    keys.clear();
    nextCue();nextCue();
  }
  function awaken(){
    stopJohn();
    script=awakeningScript;
    index=-1;number=firstFinaleTake;
    panel=exchange=null;
    active=true;
    main.classList.add('reunion');
    keys.clear();
    local=!synth?.getVoices().some(v=>/^en/i.test(v.lang));
    instrument.setMusicLevel(.96);
    nextCue();
  }
  function stageFinale(t){
    // They first watch the faders move, exchange a glance, then look back
    // at the transmitter. Ralph turns towards the exit on his last line.
    if(index===0&&!reducedIntroMotion){
      // A single backward step, staggered after the short in the damaged bay.
      for(const [actor,y,delay,distance] of [[john,124,7.26,4],[ralph,120,7.44,3]]){
        const k=ease(t,delay,delay+.52);
        actor.moving=k>0&&k<1;
        actor.y=y+distance*k;
        actor.phase=Math.PI*k;
      }
    }
    const facing=index>0||t>11.45;
    john.look=facing?[1,0]:[0,-1];
    ralph.look=index>=2?[-1,0]:[0,-1];
    if(index===0&&t>7.23&&t<9.5){
      john.look=[1,-1];ralph.look=[1,-1];
    }
    if(index===3||index===4){
      ralph.look=[1,-1];
      if(index===4)john.look=[1,-1];
    }
    if(index===5&&now()-lineAt<.85)ralph.look=[1,-1];
    if((index>=6&&now()-lineAt>1.18)||shot===0)john.look=[-1,0];
  }
  function update(){
    if(!active)return;
    const t=now();
    if(!ralph.noticed&&(index>1||t-cut>.55))ralph.noticed=true;
    if(finale()){
      const elapsed=instrument.musicTime()??0;
      stageFinale(elapsed);
      if(index===0&&elapsed<5*modularBar)return;
    }else if(shot===3&&index===reunionScript.indexOf(3)+1)john.look=[0,-1];
    else if(shot===4)john.look=[1,-1];
    else john.look=[1,0];
    if(speech&&johnIsSpeaking())return;
    if(speech&&!speech.startedAt&&speech.finishedAt===undefined){
      local=true;
      speech=null;
      playTake();
    }
    if(t<until&&speech?.finishedAt===undefined)return;
    source=null;
    if(shot===0){
      active=false;keys.clear();main.classList.remove('reunion');
      delete johnThought.dataset.speaker;
      panel=null;
      return;
    }
    nextCue();
  }
  function advance(){
    if(!active||typeof script[index]!=='string'||now()-lineAt<.25)return;
    source?.stop();source=null;
    stopJohn();ralph.noticed=true;nextCue();
  }
  window.addEventListener('keydown',event=>{
    if(active&&!modularDialog.open&&!event.repeat&&['Space','Enter','KeyE'].includes(event.code)){
      event.preventDefault();advance();
    }
  });
  const progress=()=>{
    const k=duration?clamp((now()-cut)/duration,0,1):1;
    return k*k*(3-2*k);
  };
  function ease(t,from,to){
    const u=clamp((t-from)/(to-from),0,1);
    return u*u*(3-2*u);
  }
  function frame(w,h,normal,follow){
    const pairX=(john.x+ralph.x)/2;
    const wide=Math.min(w/286,h/156);
    function pose(id){
      if(id===6){
        const t=instrument.musicTime()??0;
        const out=reducedIntroMotion?1:ease(t,3.65,7.85);
        const back=reducedIntroMotion?Number(t>=10.8):ease(t,9.7,12.25);
        // On tall screens pan towards the flash without losing either actor.
        const full=Math.max(w/540,Math.min(w/375,h/156),Math.min(w/192,h/258));
        const close=Math.min(w/64,h/61);
        const pan=clamp(160-w/full*.5,0,62)*out*(1-back);
        const closeY=clamp(155-h/close*.5,89,113);
        const scale=full*(Math.min(w/60,h/42)/full)**(1-out)*(close/full)**back;
        return [762+9*out+(pairX-771)*back+pan,82-4*out+(closeY-78)*back,scale];
      }
      if(id===2)return [pairX,114,Math.min(w/70,h/51)];
      if(id===3||id===4||id===5)return [id===3?752:873,78,wide];
      return [follow,78,normal];
    }
    const a=pose(previousShot),b=pose(shot),k=progress();
    const mix=i=>a[i]+(b[i]-a[i])*k;
    return {x:mix(0),y:mix(1),scale:mix(2)};
  }
  function overlay(view,w,h){
    if(active&&shot===6){
      const t=instrument.musicTime()??0;
      if(t>=5.35)return;
      const reduced=reducedIntroMotion;
      const fade=ease(t,4.27,5.35);
      const size=Math.min(w/480,h/322)*(reduced?1:1-.73*ease(t,3.65,5.97));
      view.save();
      view.globalAlpha=1-ease(t,3.88,4.83);
      view.fillStyle='#030807';view.fillRect(0,0,w,h);
      view.globalAlpha=1-fade;
      view.imageSmoothingEnabled=true;
      view.drawImage(instrument.takeover(reduced?0:t),(w-size*480)/2,(h-size*322)/2,size*480,size*322);
      view.restore();
      return;
    }
    if(!panel)return;
    const opacity=shot===5?progress():1-progress();
    view.save();view.globalAlpha=opacity;
    panel(view,w,h,exchange);
    view.restore();
  }
  return {start,awaken,update,advance,frame,overlay,get active(){return active;},get started(){return index>=0;}};
}

// Both the phosphor traces and the notes use this one clock.
function playSignalPair(ctx,pair){
  const clock=ctx?.state==='running'?()=>ctx.currentTime:()=>performance.now()/1000;
  const start=clock()+.06;
  // Each incoming phrase becomes the next outgoing phrase, including the playable patch.
  const patterns=pair?modularPhrases:[[0,7,10,3,7,5],modularPhrases[0]];
  const beats=modularBeats;
  const events=[];
  if(ctx?.state==='running'){
    patterns.forEach((notes,row)=>{
      const bank=modularBank({...modularRounds[0],notes});
      playSound(modularBuffer(ctx,[bank]),ctx.destination,1,{at:start+row*3.65});
    });
  }
  patterns.forEach((notes,row)=>notes.forEach((note,i)=>{
    const at=start+row*3.65+beats[i];
    const hz=164.81*2**(note/12);
    events.push({at,hz,row,i});
  }));
  return {events,clock};
}

// Close-up during the demonstration, before the wide, playable panel opens.
function createSignalPanel(){
  const plate=document.createElement('canvas'),live=document.createElement('canvas');
  plate.width=live.width=720;plate.height=live.height=400;
  const g=plate.getContext('2d'),p=live.getContext('2d');
  g.scale(2,2);
  const rng=random(278),ink='#0b1314',cream='#d0c7a6',edge='#979885';
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function label(x,y,size,text,c=cream){
    g.textAlign='center';g.fillStyle=c;g.font='bold '+size+'px monospace';g.fillText(text,x,y);
  }
  function disk(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function panel(x,y,w,h,c){
    box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,c);
    box(x,y,w,1,edge);box(x,y+h-1,w,1,'#182323');
    for(const a of [x+3,x+w-3])for(const b of [y+3,y+h-4]){
      disk(a,b,1.3,ink);box(a-1,b,2,.5,edge);
    }
  }
  function jack(x,y){
    disk(x,y,4,ink);disk(x,y,3,'#b1aa8d');disk(x,y,2,ink);
  }
  function dial(x,y,r,angle){
    for(let i=0;i<13;i++){
      const a=i*.39+2.38;
      line(g,cream,.6,[[x+Math.cos(a)*(r+1),y+Math.sin(a)*(r+1)],[x+Math.cos(a)*(r+3),y+Math.sin(a)*(r+3)]]);
    }
    disk(x,y+2,r+1,ink);disk(x,y,r,'#101919');disk(x,y-1,r-1,'#313b37');
    disk(x,y-1,r*.64,'#182221');
    line(g,cream,1.5,[[x,y-1],[x+Math.cos(angle)*r,y-1+Math.sin(angle)*r]]);
  }
  box(0,0,360,200,'#121b1c');
  for(const x of [3,349]){
    box(x,0,8,200,'#65432c');
    for(let i=0;i<26;i++)box(x+rng()*7,rng()*200,.5,30,'#c38b492d');
  }
  panel(14,4,332,20,'#283331');
  label(55,18,10,'B R U S');
  label(180,17,6,'MODULAR SIGNAL PROCESSOR');
  for(let i=0;i<14;i++)box(277+i*4,10,2,8,ink);
  for(const [row,x] of [40,184].entries()){
    panel(x,27,136,104,'#4d5951');
    box(x+6,30,124,11,'#1a2424');
    label(x+68,38,7,row?'RX / INCOMING SIGNAL':'TX / YOUR SIGNAL',row?'#9df9ac':'#ffd584');
    box(x+5,43,126,60,ink);
    box(x+8,46,120,54,row?'#0c2821':'#2a2116');
    for(let j=0;j<=12;j++)box(x+8+j*10,46,.5,54,'#abba9035');
    for(let j=0;j<=6;j++)box(x+8,46+j*9,120,.5,'#abba9035');
    for(let j=0;j<6;j++)box(x+18+j*18,106,12,3,ink);
    label(x+26,122,5,'GAIN');dial(x+47,119,6,4.2);
    label(x+77,122,5,'FREQ');dial(x+98,119,6,5.3);
    jack(x+122,119);
  }
  for(const x of [14,323]){
    panel(x,27,23,104,'#303a37');
    for(let i=0;i<8;i++)jack(x+11,37+i*12);
  }
  for(let i=0;i<6;i++){
    const x=14+i*56;
    panel(x,134,52,61,'#45514b');
    label(x+26,144,5,['OSC   1','OSC   2','MOD','FILTER','ENV','OUTPUT'][i]);
    dial(x+26,163,13,3.8+rng()*2);
    for(let j=0;j<3;j++)jack(x+12+j*14,186);
  }
  for(const [x,y,a,b,c] of [[25,73,82,186,'#a94e31'],[25,109,40,186,'#cd983e'],[334,49,306,186,'#84472e'],[334,97,278,186,'#39716b']]){
    for(const [w,color] of [[5,ink],[3,c]]){
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+(x<180?-24:24),200,a,219,a,b);g.stroke();
    }
    disk(x,y,2,c);
  }
  for(let i=0;i<9300;i++)box(rng()*360,rng()*200,rng()*2,.5,i%2?'#ffffff0d':'#0000001a');
  const shade=g.createLinearGradient(0,130,0,200);
  shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#020707be');box(0,130,360,70,shade);
  return (view,w,h,exchange)=>{
    p.setTransform(2,0,0,2,0,0);p.drawImage(plate,0,0,360,200);
    const t=exchange?.clock()??0;
    for(const [row,x] of [48,192].entries()){
      const color=row?'#9df9ac':'#ffd584';
      const hits=exchange?.events.filter(e=>e.row===row&&e.at<=t)??[];
      const note=hits.at(-1),age=note?t-note.at:Infinity;
      if(age<.75){
        rect(p,'#101918',110,7,140,14);
        p.font='bold 8px monospace';p.textAlign='center';p.fillStyle=color;
        p.fillText(row?'INCOMING SIGNAL':'TRANSMITTING',180,17);
      }
      const amp=5*Math.exp(-age*4);
      const points=[];
      for(let j=0;j<120;j++){
        // Retain a phosphor trace of each note so the two phrases can
        // still be compared during the following lines.
        const hit=hits[Math.floor(j/20)],u=j%20;
        const peak=hit?7+13*Math.log2(hit.hz/164.81):0;
        const envelope=Math.sin(Math.PI*u/20);
        const wave=hit?Math.sin(u*hit.hz*.0032):0;
        points.push([x+j,73+(peak+(hit===note?amp:0))*envelope*wave]);
      }
      line(p,color+'33',3,points);line(p,color,.85,points);
      for(const hit of hits){
        rect(p,color,x+11+hit.i*18,106,10,2);
        if(t-hit.at<.3)workshopGlow(p,x+16+hit.i*18,107,12,.65,color+'99');
      }
    }
    const scale=Math.min(w/360,h/200);
    view.fillStyle='#05090a';view.fillRect(0,0,w,h);
    view.drawImage(live,(w-360*scale)/2,(h-200*scale)/2,360*scale,200*scale);
  };
}
