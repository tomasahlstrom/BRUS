'use strict';

// One 4/4 bar at 100 BPM. Both the demonstration and the instrument use
// this timing, the same six pitches and the same voice for the first reply.
const modularBar=2.4;
const modularBeats=[0,.3,.45,.9,1.2,1.65];
const modularPhrases=[[0,7,10,3,7,12],[0,7,10,5,3,12]];
const modularTones=[3,5,7,10,12];
const modularRounds=[
  {notes:modularPhrases[1],wave:1,filter:72,decay:48,guide:'Match the incoming signal. Drag cables to steps 04, 05 and 06.'},
  {notes:[0,7,10,10,7,5],wave:2,filter:72,decay:48,guide:'The notes have changed. Match the shape with WAVE, too.'},
  {notes:[0,7,10,7,12,10],wave:2,filter:27,decay:83,guide:'Match the notes and WAVE. Use FILTER and DECAY to shape the tail.'}
].map(r=>({...r,resonance:22,output:72}));

function checkModularSignal(round,tx){
  const rx=modularRounds[round];
  const notes=rx.notes.map((note,i)=>note===tx.notes[i]);
  let fault=null;
  if(tx.output<10)fault='output';
  else if(!notes[0])fault='tune';
  else if(!notes.every(Boolean))fault='notes';
  else if(round>=1&&rx.wave!==tx.wave)fault='wave';
  else if(round===2&&Math.abs(rx.filter-tx.filter)>10)fault='filter';
  else if(round===2&&Math.abs(rx.decay-tx.decay)>12)fault='decay';
  return {notes,fault};
}

// A band-limited cycle per pitch. The scope reads the very same table
// as the audio renderer, with time compressed to show a whole phrase.
function modularVoice(note,settings){
  if(note==null)return null;
  const {wave,filter,decay,resonance,output}=settings;
  const hz=164.81*2**(note/12),cutoff=210*38**(filter/100);
  const cycle=new Float32Array(256);
  const limit=wave===0?1:Math.min(31,Math.floor(10800/hz));
  for(let n=1;n<=limit;n+=2){
    const ratio=n*hz/cutoff;
    const harmonic=wave===1?(n%4===1?1:-1)*.81/(n*n):1/n;
    const response=(1+1.6*resonance/100*Math.exp(-10*(ratio-1)**2))/Math.sqrt(1+ratio**4);
    const amplitude=harmonic*response*(wave===2?.86:1);
    for(let i=0;i<256;i++)cycle[i]+=amplitude*Math.sin(Math.PI*n*i/128);
  }
  for(let i=0;i<256;i++)cycle[i]=Math.tanh(cycle[i]*1.3)*output/72;
  return {cycle,hz,length:.14+.7*decay/100};
}

function modularBank(settings){
  return settings.notes.map(n=>modularVoice(n,settings));
}

function modularSample(voice,cycles){
  const pos=cycles*256,i=Math.floor(pos),f=pos-i;
  return voice.cycle[i&255]*(1-f)+voice.cycle[(i+1)&255]*f;
}

function modularEnvelope(t){
  return t<0||t>=1?0:Math.min(1,t*42)*Math.exp(-5*t)*Math.min(1,(1-t)*12);
}

// Render ahead so a slow frame can't move an attack or an echo. The final
// loop wraps sustained notes and stereo taps around the exact bar boundary.
function modularBuffer(ctx,banks,automatic=false){
  const rate=24000,bars=automatic?8:banks.length;
  const audio=ctx.createBuffer(2,Math.round(rate*bars*modularBar),rate);
  const left=audio.getChannelData(0),right=audio.getChannelData(1);
  function strike(voice,time,amount,pan=0,length=voice?.length){
    if(!voice)return;
    const start=Math.round(time*rate),samples=Math.round(rate*length);
    for(let i=0;i<samples;i++){
      let index=start+i;
      if(index>=audio.length){
        if(!automatic)break;
        index%=audio.length;
      }
      const v=amount*modularEnvelope(i/samples)*modularSample(voice,i*voice.hz/rate);
      left[index]+=v*(1-pan);right[index]+=v*(1+pan);
    }
  }
  for(let bar=0;bar<bars;bar++){
    const at=bar*modularBar;
    banks[bar%banks.length].forEach((voice,i)=>{
      const t=at+modularBeats[i];
      strike(voice,t,automatic?.092:.145);
      if(automatic){
        strike(voice,t+.45,.036,-.74);
        strike(voice,t+.9,.022,.74);
        strike(voice,t+1.35,.012,-.48);
      }
    });
    if(!automatic)continue;
    const root=[0,0,-5,-5,-9,-9,-2,-2][bar];
    const bass=modularVoice(root-19,{...modularRounds[0],filter:15});
    for(const beat of [0,.9,1.5,2.1])strike(bass,at+beat,beat===0?.12:.07,0,.81);
    const chord=[[0,7,10,14],[0,5,9,12],[3,7,10,14],[2,5,9,12]][bar>>1];
    chord.forEach((note,i)=>{
      const voice=modularVoice(note-12,{...modularRounds[2],filter:12});
      strike(voice,at+.3,.035,i%2?.38:-.38,2.15);
      strike(voice,at+1.65,.018,i%2?-.58:.58,1.1);
    });
  }
  return audio;
}

// A single, non-looping mechanical layer. Trigger the relay banks and the
// three insulation crackles on the same timeline as the lamp animation.
function awakeningSound(ctx){
  const rate=24000,rng=random(6071);
  const buffer=ctx.createBuffer(2,rate*11,rate);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  function hit(at,pan,level,length,frequency,noise){
    const from=Math.round(at*rate),frames=Math.floor(rate*length);
    let low=0;
    for(let i=0;i<frames;i++){
      const t=i/rate,k=i/frames,env=Math.min(1,k*70)*Math.exp(-6*k)*(1-k);
      const n=rng()*2-1;
      low+=(n-low)*.27;
      const body=Math.sin(Math.PI*2*frequency*(t+.015*(1-Math.exp(-45*t))));
      const v=level*env*((1-noise)*body+noise*low);
      left[from+i]+=v*(1-pan);right[from+i]+=v*(1+pan);
    }
  }
  for(const [at,pan] of [[.45,-.2],[1.2,.23],[2.4,-.17],[4.8,0],[5.4,.4],[6,-.52],[7.2,.53],[9.6,0]]){
    hit(at,pan,.063,.078,480,.74);
    hit(at+.035,pan,.035,.15,182,.42);
    if(at>=4.8)hit(at,pan,.086,1.1,52,.12);
  }
  for(const at of [6.45,7.2,9.6]){
    for(let j=0;j<13;j++)hit(at+.17*rng(),.55,.105,.065,2700,.91);
    hit(at+.19,-.4,.022,.38,1450,.85);
  }
  // Motor catching, then settling into the low E of the machine.
  for(let i=0;i<rate*6;i++){
    const t=i/rate,phase=Math.PI*2*(41.2*t-8*(1-Math.exp(-1.6*t)));
    const v=.037*Math.sin(t*Math.PI/6)**2*(Math.sin(phase)+.44*Math.sin(2*phase));
    left[rate*4+i]+=v;right[rate*4+i]+=v;
  }
  return buffer;
}
