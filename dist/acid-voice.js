'use strict';

// 303-style signal flow: oscillator, decay envelope, resonant ladder and VCA.
// Open303 (Robin Schmidt, MIT) was an architectural reference. This processor
// is an independent implementation using PolyBLEP and a zero-delay ladder.
class AcidVoice extends AudioWorkletProcessor {
  static get parameterDescriptors(){
    return [
      {name:'cutoff',defaultValue:.34,minValue:0,maxValue:1,automationRate:'k-rate'},
      {name:'resonance',defaultValue:.25,minValue:0,maxValue:1,automationRate:'k-rate'},
      {name:'square',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
    ];
  }

  constructor(){
    super();
    this.events=[];
    this.phase=this.amp=this.filterEnv=this.feedbackDC=this.outputDC=this.shape=0;
    this.cutoff=.34;
    this.resonance=.25;
    this.poles=new Float64Array(4);
    this.pitch=this.targetPitch=55;
    this.releaseAt=-1;
    this.accent=0;
    this.rate=sampleRate*2;
    this.smooth=1-Math.exp(-1/(.016*this.rate));
    this.glide=1-Math.exp(-1/(.048*this.rate));
    this.attack=1-Math.exp(-1/(.004*this.rate));
    this.release=1-Math.exp(-1/(.036*this.rate));
    this.decay=Math.exp(-1/(.15*this.rate));
    this.dcRate=1-Math.exp(-2*Math.PI*62/this.rate);
    this.outputDCRate=1-Math.exp(-2*Math.PI*25/this.rate);
    this.port.onmessage=({data})=>{
      if(data.dispose){this.disposed=true;return;}
      if(data.stop){this.events.length=0;this.releaseAt=-1;return;}
      this.events.push(data);
    };
  }

  blep(phase,width){
    if(phase<width){
      const x=phase/width;
      return x+x-x*x-1;
    }
    if(phase>1-width){
      const x=(phase-1)/width;
      return x*x+x+x+1;
    }
    return 0;
  }

  note(event){
    if(!event.pitch){this.releaseAt=-1;return;}
    this.targetPitch=event.pitch;
    if(!event.slide||this.amp<.035)this.pitch=this.targetPitch;
    if(!event.slide)this.filterEnv=1;
    this.accent=event.accent?1:0;
    this.releaseAt=event.frame+event.duration;
  }

  ladder(sample){
    const p=this.poles;
    const hz=95*40**this.cutoff*(1+(2.6+1.6*this.accent)*this.filterEnv);
    const g=Math.tan(Math.PI*Math.min(hz,7300)/this.rate);
    const a=1.3*g/(1+1.3*g);
    const b=.92*g/(1+.92*g);
    const c=.7*g/(1+.7*g);
    const d=.58*g/(1+.58*g);

    // Each trapezoidal stage is affine in the input for this sample. Solve the
    // saturated feedback loop before advancing the four integrator states.
    const carry=(1-a)*p[0];
    const second=b*carry+(1-b)*p[1];
    const third=c*second+(1-c)*p[2];
    const offset=d*third+(1-d)*p[3];
    const gain=a*b*c*d;
    const feedback=.1+5.25*this.resonance**1.5;
    const input=sample*1.12-feedback*(offset-this.feedbackDC);
    let u=input/(1+feedback*gain);
    for(let i=0;i<3;i++){
      const v=Math.tanh(input-feedback*gain*u);
      u-=(u-v)/(1+feedback*gain*(1-v*v));
    }
    const y0=a*u+carry;
    const y1=b*y0+(1-b)*p[1];
    const y2=c*y1+(1-c)*p[2];
    const y3=d*y2+(1-d)*p[3];
    p[0]=2*y0-p[0];p[1]=2*y1-p[1];p[2]=2*y2-p[2];p[3]=2*y3-p[3];
    this.feedbackDC+=(y3-this.feedbackDC)*this.dcRate;
    this.outputDC+=(y3-this.outputDC)*this.outputDCRate;
    return Math.tanh((y3-this.outputDC)*2);
  }

  process(_inputs,outputs,parameters){
    if(this.disposed)return false;
    const out=outputs[0][0];
    for(let i=0;i<out.length;i++){
      const frame=currentFrame+i;
      while(this.events.length&&this.events[0].frame<=frame)this.note(this.events.shift());
      let sample=0;
      for(let j=0;j<2;j++){
        this.cutoff+=(parameters.cutoff[0]-this.cutoff)*this.smooth;
        this.resonance+=(parameters.resonance[0]-this.resonance)*this.smooth;
        this.shape+=(parameters.square[0]-this.shape)*this.smooth;
        this.pitch+=(this.targetPitch-this.pitch)*this.glide;
        const width=this.pitch/this.rate;
        const edge=this.blep(this.phase,width);
        const saw=2*this.phase-1-edge;
        const square=(this.phase<.5?1:-1)+edge-this.blep((this.phase+.5)%1,width);
        this.phase=(this.phase+width)%1;
        const gate=frame<this.releaseAt;
        const target=gate?.72+.28*this.accent:0;
        this.amp+=(target-this.amp)*(gate?this.attack:this.release);
        this.filterEnv*=this.decay;
        sample+=this.ladder(saw+(square-saw)*this.shape)*this.amp;
      }
      out[i]=sample*.19;
    }
    return true;
  }
}
registerProcessor('brus-acid',AcidVoice);
