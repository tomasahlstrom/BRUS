'use strict';

const clarenceCallDialog=document.querySelector('#clarence-call');
const clarenceCallCaption=clarenceCallDialog.querySelector('p');
const clarencePhone=document.querySelector('#clarence-phone').getContext('2d');
const clarenceConversation=[
  ['John','Hello?'],
  ['Clarence','It’s me.'],
  ['John','I was worried about you. Why didn’t you answer my calls?'],
  ['Clarence','I was scared.'],
  ['John','Scared of what?'],
  ['Clarence','Ralph’s been calling me. Saying strange things about someone chasing him. He said…'],
  ['John','He said what?'],
  ['Clarence','…he said you might be trying to hurt him.'],
  ['John','What? Why would he think that?'],
  ['Clarence','He didn’t say. He just kept saying something was after him.'],
  ['John','It’s not me. I’m at an abandoned radio station that’s somehow picking up a signal. I’ve found signs that Ralph was here.'],
  ['Clarence','Ralph was there? How?'],
  ['John','I don’t know. I need to figure out what’s going on.'],
  ['Clarence','Okay. Be careful.'],
  ['John','I will. Bye.']
];

function createStationRoom(returning=false){
  const width=434,height=286;
  const shaft={x:365,y:227};
  const synthSpot={x:216,y:145,label:'Use synthesizer',range:30,page:'synth'};
  const poster={x:264,y:67,label:'Read poster',range:27,page:'poster'};
  const door={x:391,y:71,label:'Check door',range:25,page:'door'};
  const hatch={x:76,y:162};
  const john={x:337,y:231,phase:0,moving:false,look:[-1,0]};
  const ralph=returning?companionAt({x:hatch.x-36,y:hatch.y+22}):null;
  if(returning){
    Object.assign(john,{x:hatch.x+5,y:hatch.y+19,look:[1,0]});
    door.label='Step outside';
  }
  const props=[
    {x:39,y:74,w:49,h:27,type:'rack'},{x:98,y:59,w:47,h:25,type:'bench'},
    {x:152,y:60,w:55,h:27,type:'scope'},{x:309,y:59,w:54,h:27,type:'rack'},
    {x:40,y:218,w:52,h:23,type:'bench'},{x:120,y:222,w:47,h:31,type:'rack'},
    {x:361,y:146,w:49,h:23,type:'scope'},{x:186,y:124,w:78,h:25,type:'synth'}
  ];
  const powerMachines=[props[0],props[3],props[5],props[6]].map((prop,i)=>({
    prop,x:prop.x+prop.w/2,y:prop.y+prop.h+10,range:24,label:`Power on machine ${i+1}`
  }));
  const fixtures=returning?[door]:[synthSpot,poster,door,...powerMachines];
  const poweredMachines=new Set();
  let powerSequenceAt=null,synthPowered=false;
  const ground=document.createElement('canvas');
  ground.width=width;ground.height=height;
  const room=ground.getContext('2d');
  const pixels=document.createElement('canvas');
  const camera={x:291,y:137,w:0,h:0};
  let elapsed=0,hatchOpenedAt=null,route=[],arrival=null,nearby=null;
  let page='synth',fromSynth=false,posterSeen=false,lastStep=-2;
  const thoughts=[],thoughtsSeen=new Set();
  let thoughtText='',thoughtUntil=0;
  const notebookSteps=stationPatterns.notebook.map(pattern=>
    Array.from({length:16},(_,i)=>pattern.includes(i+1)));
  const audio=createStationSynth(()=>{
    hatchOpenedAt=elapsed;
  },hatch);
  const stationFootBus=soundContext?.createGain();
  if(stationFootBus){stationFootBus.gain.value=.52;stationFootBus.connect(soundContext.destination);}
  const fadeOutIntroMusic=returning?null:startStationIntroMusic();
  if(returning){
    hatchOpenedAt=-5;synthPowered=true;
    powerMachines.forEach(item=>poweredMachines.add(item));
  }

  const dialog=document.querySelector('#station-panel');
  const tools=document.querySelector('#game-tools');
  const useButton=tools.querySelector('[data-station-use]');
  const tabs=dialog.querySelector('.station-tabs');
  const posterTab=tabs.querySelector('[data-station-tab=poster]');
  const panelThought=dialog.querySelector('#station-thought');
  const transport=dialog.querySelector('[data-station-play]');
  const drawMeters=returning?null:stationMeters(dialog.querySelector('#station-meters'));
  const signal=dialog.querySelector('[data-station-signal]');
  const views=Array.from(dialog.querySelectorAll('[data-station-view]'));
  const closeButton=dialog.querySelector('[data-station-close]');
  const backButton=dialog.querySelector('[data-station-back]');
  let phoneRingsAt=null,phoneCall=null,thoughtVoice=null;
  const callCues=[0,.85,1.9,5.29,6.65,7.89,14.08,15.14,17.81,19.92,24.11,31.09,33.4,36.36,38.27];
  function updateClarenceCall(canMove){
    if(!phoneCall){
      if(!canMove||elapsed<(phoneRingsAt??Infinity))return false;
      phoneRingsAt=Infinity;
      route=[];arrival=null;john.moving=false;
      stopJohn();thoughtVoice?.stop();thoughtVoice=null;thoughtText='';thoughtUntil=0;showThought('');
      phoneCall=createPhoneCall('stationConversation',clarenceConversation,callCues,40.05,()=>{
        phoneCall=null;
        thoughts.unshift({key:'afterCall',text:'Clarence thought I was after Ralph. This just keeps getting stranger.',notBefore:elapsed+2});
      });
    }
    return phoneCall(elapsed);
  }

  function queueThought(key,text){
    if(thoughtsSeen.has(key))return;
    thoughtsSeen.add(key);
    thoughts.push({key,text});
  }

  function updateDialogue(canMove){
    if(canMove)queueThought('entry','Wow, I’m inside the radio station - finally.');
    if(thoughtUntil&&elapsed>=thoughtUntil&&!johnIsSpeaking()){
      thoughtUntil=0;thoughtText='';
    }
    if(!thoughtUntil&&thoughts.length&&elapsed>=(thoughts[0].notBefore??0)&&(canMove||dialog.open)){
      const {key,text:line}=thoughts.shift();
      thoughtText=`John: ${line}`;
      thoughtUntil=elapsed+Math.max(2.2,line.length*.063);
      {
        const caption=thoughtText;
        playInteractionSound(key,.85,()=>!phoneCall&&thoughtText===caption).then(voice=>{
          if(!voice)return;
          if(phoneCall||thoughtText!==caption){voice.stop();return;}
          thoughtVoice=voice;
          thoughtUntil=elapsed+voice.buffer.duration+.25;
          voice.addEventListener('ended',()=>{if(thoughtVoice===voice)thoughtVoice=null;},{once:true});
        });
      }
    }
    showThought(dialog.open?'':thoughtText);
    const caption=dialog.open?thoughtText:'';
    if(panelThought.textContent!==caption)panelThought.textContent=caption;
    panelThought.hidden=!caption;
  }

  function checkNearbyThoughts(){
    if(Math.hypot(john.x-door.x,john.y-door.y)<door.range)
      queueThought('door','The door is locked. I don’t know how to open it.');
    if(hatchOpenedAt===null&&Math.hypot(john.x-hatch.x,john.y-hatch.y)<26)
      queueThought('hatch','This looks like a hidden door to the basement.');
    if(Math.hypot(john.x-synthSpot.x,john.y-synthSpot.y)<synthSpot.range)
      queueThought('synth','Oh, this reminds me of a synthesizer Ralph built many years ago.');

  }

  function populateGrid(container,kind){
    const interactive=kind==='synth';
    container.className=interactive?'station-grid station-step-grid':'station-grid station-pattern';
    const labels=document.createElement('div');
    labels.className='station-row';
    labels.append(document.createElement('span'));
    for(let i=0;i<16;i++){
      const number=document.createElement('span');
      number.textContent=i+1;labels.append(number);
    }
    container.append(labels);
    return stationTracks.map((name,row)=>{
      const line=document.createElement('div');
      line.className='station-row';
      line.dataset.track=name;
      const label=document.createElement('strong');
      label.textContent=name;line.append(label);
      const cells=Array.from({length:16},(_,i)=>{
        const active=interactive?false:stationPatterns[kind][row].includes(i+1);
        const cell=document.createElement(interactive?'button':'span');
        cell.className='station-cell';
        cell.classList.toggle('is-lit',active);
        if(interactive){
          cell.type='button';
          cell.dataset.stationStep=i;
          cell.dataset.stationTrack=row;
          cell.setAttribute('aria-label',`${name} step ${i+1}`);
          cell.setAttribute('aria-pressed','false');
          cell.addEventListener('click',()=>{
            audio.toggle(row,i);
            cell.classList.toggle('is-lit',audio.steps[row][i]);
            cell.setAttribute('aria-pressed',String(audio.steps[row][i]));
            if(!audio.running)setPlaying(true);
            if(audio.steps.every((track,r)=>track.every((value,i)=>value===notebookSteps[r][i])))
              queueThought('pattern-a','Hmm. Is there another pattern somewhere?');
          });
        }else{
          cell.setAttribute('aria-label',`Step ${i+1}: ${active?'on':'off'}`);
        }
        line.append(cell);
        return cell;
      });
      container.append(line);
      return cells;
    });
  }

  const cells=returning?[]:populateGrid(dialog.querySelector('#station-sequence'),'synth');
  if(!returning)populateGrid(dialog.querySelector('#station-notebook-grid'),'notebook');
  if(!returning)populateGrid(dialog.querySelector('#station-poster-grid'),'poster');

  function setPlaying(playing){
    startSoundscape();
    audio.setRunning(playing);
    transport.textContent=playing?'Stop':'Play';
    transport.setAttribute('aria-pressed',String(playing));
  }

  function useFixture(fixture){
    if(returning){
      if(fixture===door&&!tunnelEnding){
        keys.clear();route=[];useButton.hidden=true;
        john.moving=ralph.moving=false;
        audio.startDescent(synthSpot.x,synthSpot.y)(1);
        fadeBetweenRooms('Leaving the radio station','Station courtyard',enterCourtyard);
      }
      return;
    }
    if(fixture===basementEntrance){
      enterBasement(audio.startDescent(synthSpot.x,synthSpot.y));
      return;
    }
    if(fixture.prop){
      if(poweredMachines.has(fixture))return;
      poweredMachines.add(fixture);
      playInteractionSound('stationMachineBoot',.35,undefined,{fadeOut:{after:10,duration:8}});
      if(poweredMachines.size===powerMachines.length){
        powerSequenceAt=elapsed;
        keys.clear();route=[];arrival=null;john.moving=false;
        useButton.hidden=true;
      }
      return;
    }
    if(fixture===synthSpot&&!synthPowered){
      queueThought('unpowered','No power. Maybe I should switch on the machines connected to it.');
      return;
    }
    showPage(fixture.page);
  }

  function showPage(kind,fromCurrentPanel=false){
    if(kind==='poster'){
      if(fromCurrentPanel&&!posterSeen)return;
      if(!fromCurrentPanel){posterSeen=true;posterTab.hidden=false;}
    }
    if(!dialog.open)fromSynth=kind==='synth';
    else if(fromCurrentPanel&&page==='synth')fromSynth=true;
    page=kind;
    closeButton.textContent=fromSynth?'Return to room':'Close';
    views.forEach(view=>{view.hidden=view.dataset.stationView!==kind;});
    tabs.hidden=!fromSynth;
    for(const button of tabs.querySelectorAll('button')){
      button.setAttribute('aria-pressed',String(button.dataset.stationTab===kind));
    }
    backButton.hidden=kind==='synth'||!fromSynth;
    if(!dialog.open){
      keys.clear();john.moving=false;route=[];arrival=null;
      dialog.showModal();
      if(kind==='synth'&&!audio.running)setPlaying(true);
    }
    (kind==='synth'?transport:backButton.hidden?closeButton:backButton).focus({preventScroll:true});
  }

  function navigateSequencer(horizontal,vertical){
    const step=document.activeElement?.dataset.stationStep;
    if(step===undefined)return false;
    const row=Number(document.activeElement.dataset.stationTrack);
    cells[clamp(row+vertical,0,2)][clamp(Number(step)+horizontal,0,15)].focus();
    return true;
  }

  if(!returning){
    dialog.addEventListener('keydown',event=>{
      const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const dir=directions[event.key];
      if(dir&&navigateSequencer(...dir))event.preventDefault();
    });
    transport.addEventListener('click',()=>setPlaying(!audio.running));
    tabs.addEventListener('click',event=>{
      const button=event.target.closest('[data-station-tab]');
      if(button)showPage(button.dataset.stationTab,true);
    });
    backButton.addEventListener('click',()=>showPage('synth'));
    closeButton.addEventListener('click',()=>dialog.close());
  }
  useButton.onclick=interact;
  tools.hidden=false;

  const blocked=(x,y)=>x<25||x>409||y<62||y>262
    ||Math.hypot((x-shaft.x)/24,(y-shaft.y)/14)<1
    ||(hatchOpenedAt!==null&&Math.abs(x-hatch.x)<20&&Math.abs(y-hatch.y)<13)
    ||props.some(p=>x>p.x-5&&x<p.x+p.w+5&&y>p.y&&y<p.y+p.h+7);

  function canWalk(x,y,toX,toY){
    const divisions=Math.max(1,Math.ceil(Math.hypot(toX-x,toY-y)/3));
    for(let i=1;i<=divisions;i++){
      if(blocked(x+(toX-x)*i/divisions,y+(toY-y)*i/divisions))return false;
    }
    return true;
  }

  function plan(toX,toY){
    if(canWalk(john.x,john.y,toX,toY))return [[toX,toY]];
    const columns=49,rows=26,cell=8,gridX=25,gridY=62;
    const px=i=>gridX+i%columns*cell,py=i=>gridY+Math.floor(i/columns)*cell;
    let end=-1,shortest=Infinity;
    const parents=new Int16Array(columns*rows).fill(-1),queue=[];
    for(let i=0;i<parents.length;i++){
      const x=px(i),y=py(i);
      if(blocked(x,y))continue;
      const d=Math.hypot(toX-x,toY-y);
      if(d<shortest){end=i;shortest=d;}
      if(Math.hypot(john.x-x,john.y-y)<=12&&canWalk(john.x,john.y,x,y)){
        parents[i]=i;queue.push(i);
      }
    }
    const neighbors=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
    for(let head=0;head<queue.length&&parents[end]===-1;head++){
      const i=queue[head],col=i%columns,row=Math.floor(i/columns);
      for(const [dx,dy] of neighbors){
        if(col+dx<0||col+dx>=columns||row+dy<0||row+dy>=rows)continue;
        const j=i+dx+dy*columns;
        if(parents[j]!==-1||!canWalk(px(i),py(i),px(j),py(j)))continue;
        parents[j]=i;queue.push(j);
      }
    }
    if(end<0||parents[end]===-1)return [];
    const result=[];
    for(let i=end;;i=parents[i]){
      result.unshift([px(i),py(i)]);
      if(i===parents[i])break;
    }
    if(canWalk(px(end),py(end),toX,toY))result.push([toX,toY]);
    const smooth=[];
    let x=john.x,y=john.y,index=0;
    while(index<result.length){
      let ahead=result.length-1;
      while(ahead>index&&!canWalk(x,y,...result[ahead]))ahead--;
      [x,y]=result[ahead];smooth.push([x,y]);index=ahead+1;
    }
    return smooth;
  }

  const basementEntrance={x:hatch.x,y:hatch.y,range:33,label:'Descend into basement'};
  const hatchReady=()=>!returning&&hatchOpenedAt!==null&&elapsed-hatchOpenedAt>=3.4;

  function targetFixture(x,y){
    if(returning)return Math.abs(x-door.x)<=19&&y>=16&&y<=81?door:null;
    if(hatchReady()&&Math.abs(x-hatch.x)<=23&&Math.abs(y-hatch.y)<=15)return basementEntrance;
    if(x>=187&&x<=265&&y>=104&&y<=150)return synthSpot;
    if(Math.abs(x-poster.x)<=23&&y>=29&&y<=70)return poster;
    if(Math.abs(x-door.x)<=15&&y>=20&&y<=75)return door;
    return powerMachines.find(({prop:p})=>x>=p.x&&x<=p.x+p.w&&y>=p.y-8&&y<=p.y+p.h+5);
  }

  function pointAt(x,y){
    if(powerSequenceAt!==null)return;
    const wx=camera.x+x*camera.w,wy=camera.y+y*camera.h;
    const fixture=targetFixture(wx,wy);
    if(fixture&&Math.hypot(john.x-fixture.x,john.y-fixture.y)<fixture.range){
      useFixture(fixture);return;
    }
    const point=fixture===basementEntrance?[hatch.x,hatch.y+17]
      :fixture?[fixture.x,fixture.y+(fixture===synthSpot?14:fixture.prop?0:6)]
      :[clamp(wx,25,409),clamp(wy,62,262)];
    route=plan(...point);
    arrival=route.length?fixture:null;
  }

  function interact(){
    if(powerSequenceAt===null&&nearby&&!dialog.open)useFixture(nearby);
  }

  function update(dt,canMove){
    elapsed+=dt;
    if(powerSequenceAt!==null){
      const age=elapsed-powerSequenceAt;
      if(age>=1.1&&!synthPowered){
        synthPowered=true;
        fadeOutIntroMusic();
        setPlaying(true);
      }
      if(age>=4)powerSequenceAt=null;
      else{
        keys.clear();
        audio.tick(synthSpot.x,synthSpot.y,synthSpot.x,synthSpot.y,false);
        return;
      }
    }
    audio.tick(john.x,john.y,synthSpot.x,synthSpot.y,dialog.open&&fromSynth);
    const current=audio.playhead;
    if(current!==lastStep){
      if(lastStep>=0)for(const row of cells)row[lastStep].classList.remove('is-current');
      if(current>=0)for(const row of cells)row[current].classList.add('is-current');
      lastStep=current;
    }
    signal.classList.toggle('is-locked',audio.running&&audio.matched&&hatchOpenedAt!==null);
    if(!returning){
      if(updateClarenceCall(canMove))return;
      updateDialogue(canMove);
    }
    if(!canMove)return;
    let [dx,dy]=controls();
    if(dx||dy){route=[];arrival=null;}
    else if(route.length){
      const [x,y]=route[0];
      dx=x-john.x;dy=y-john.y;
    }
    const distance=Math.hypot(dx,dy),pace=forestWalkSpeed*.95*dt;
    const scale=distance?Math.min(pace,distance)/distance:0;
    const x0=john.x,y0=john.y;
    if(!blocked(john.x+dx*scale,john.y))john.x+=dx*scale;
    if(!blocked(john.x,john.y+dy*scale))john.y+=dy*scale;
    const moved=Math.hypot(john.x-x0,john.y-y0);
    john.moving=moved>.001;
    if(john.moving&&phoneRingsAt===null)phoneRingsAt=elapsed+3;
    if(john.moving)john.look=[(john.x-x0)/moved,(john.y-y0)/moved];
    if(advanceGait(john,moved,15)&&soundContext)playFootstep('gravel',stationFootBus);
    if(route.length&&Math.hypot(john.x-route[0][0],john.y-route[0][1])<.2)route.shift();
    nearby=(hatchReady()?[...fixtures,basementEntrance]:fixtures).filter(p=>!poweredMachines.has(p)&&Math.hypot(john.x-p.x,john.y-p.y)<p.range)
      .sort((a,b)=>Math.hypot(john.x-a.x,john.y-a.y)-Math.hypot(john.x-b.x,john.y-b.y))[0];
    if(returning){
      followPath(ralph,john,dt);
      if(Math.abs(john.x-door.x)<14&&john.y<=68){useFixture(door);return;}
    }else checkNearbyThoughts();
    useButton.hidden=!nearby;
    if(nearby)useButton.textContent=nearby.label;
    if(arrival&&!route.length){
      const fixture=arrival;arrival=null;
      if(Math.hypot(john.x-fixture.x,john.y-fixture.y)<fixture.range)useFixture(fixture);
    }
  }

  function shade(g,x,y,rx,ry,color){
    g.save();g.translate(x,y);g.scale(1,ry/rx);
    const light=g.createRadialGradient(0,0,2,0,0,rx);
    light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=light;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();
  }

  const art=createStationArt(room,shade);

  function indicators({x,y,w,type}){
    return Array.from({length:3},(_,i)=>[x+w-13+i*3,y+(type==='bench'?8:14)]);
  }

  function benchDetails(g,x,y,fieldKit){
    // Soldering mat, populated board and two loose hand tools.
    poly(g,'#293a36',[[x+4,y-1],[x+8,y-6],[x+22,y-6],[x+20,y-1]]);
    rect(g,'#526753',x+8,y-5,11,4);
    rect(g,'#242c29',x+11,y-4,4,2);
    rect(g,'#ae986d',x+9,y-5,1,2);
    rect(g,'#a38758',x+16,y-4,2,1);
    line(g,'#a3a096',1,[[x+22,y-2],[x+25,y-4],[x+27,y-4]]);
    line(g,'#873f2c',2,[[x+27,y-4],[x+29,y-4]]);
    rect(g,'#615b52',x+21,y-5,2,1);
    if(fieldKit){
      // A scratched vacuum flask and a mug set beside it.
      rect(g,'#424b3c',x+34,y-10,5,9);
      rect(g,'#90967c',x+35,y-9,1,7);
      rect(g,'#a7a48e',x+34,y-11,5,2);
      rect(g,'#8b6952',x+42,y-4,2,3);
      rect(g,'#b3a18a',x+39,y-5,4,4);
      rect(g,'#503d31',x+40,y-5,2,1);
    }else{
      // A small patch module in a bent sheet-metal case.
      poly(g,'#83806a',[[x+31,y-7],[x+41,y-7],[x+44,y-4],[x+32,y-4]]);
      rect(g,'#363d34',x+32,y-4,12,4);
      for(let i=0;i<3;i++)rect(g,'#bda480',x+33+i*4,y-4,1,2);
      line(g,'#442d24',1,[[x+33,y-2],[x+33,y+1],[x+39,y+1],[x+41,y-2]]);
    }
  }

  function wallBox(x,y,w,h,drawers){
    const g=room;
    rect(g,'#263337',x-1,y+2,w+3,h);
    rect(g,'#555a4a',x,y,w,h);
    rect(g,'#737865',x+1,y,w-2,1);
    rect(g,'#393e35',x+w-3,y+1,3,h-1);
    const gap=Math.floor((h-2)/drawers);
    for(let i=0;i<drawers;i++){
      const top=y+2+i*gap;
      rect(g,'#353c36',x+1,top,w-5,gap-1);
      rect(g,'#626857',x+2,top,w-7,1);
      rect(g,'#b0a280',x+Math.floor(w/2)-4,top+2,4,1);
      rect(g,'#1c2729',x+Math.floor(w/2)-4,top+3,4,1);
    }
    rect(g,'#795644',x+1,y+h-3,2,2);
  }

  function carton(x,y,w,h){
    rect(room,'#584b39',x,y,w,h);
    rect(room,'#806c4f',x+1,y,w-3,2);
    rect(room,'#a68d65',x+Math.floor(w/2)-1,y,2,4);
    rect(room,'#b3a58a',x+2,y+h-3,3,1);
  }

  function drawWallDetails(){
    const g=room;
    // Cable ladder above the windows, with drops to distribution boxes.
    for(const [left,right] of [[30,144],[219,295],[319,366]]){
      rect(g,'#273438',left,14,right-left,5);
      for(let x=left+3;x<right-2;x+=6)rect(g,'#777564',x,14,1,5);
      rect(g,'#515b56',left,14,right-left,1);
      rect(g,'#171f23',left,18,right-left,1);
    }
    line(g,'#22292a',2,[[140,16],[147,22],[147,39],[153,44],[153,56]]);
    line(g,'#36382e',1,[[145,16],[150,22],[150,38],[156,43],[156,54]]);
    line(g,'#202a2b',2,[[287,17],[288,25],[285,29],[285,49],[293,55]]);
    wallBox(132,31,14,16,1);
    rect(g,'#a38b4d',136,38,4,4);
    line(g,'#362b20',1,[[138,38],[137,40],[139,40],[137,42]]);
    wallBox(94,27,27,25,3);
    wallBox(223,37,18,19,1);
    rect(g,'#484c3d',90,52,39,3);
    carton(121,45,11,7);
    carton(108,46,10,6);
    rect(g,'#262f30',279,48,18,2);
    carton(291,41,8,7);
    // Elbow duct and recessed fan on the rear wall.
    line(g,'#263438',10,[[228,33],[228,25],[233,21],[246,21]]);
    line(g,'#75796b',7,[[228,32],[228,25],[233,21],[246,21]]);
    rect(g,'#a3a08a',234,18,11,1);
    rect(g,'#50594f',238,17,2,8);
    rect(g,'#2a3535',219,26,18,13);
    rect(g,'#646b5e',220,26,16,11);
    rect(g,'#252e2d',222,27,12,9);
    rect(g,'#303532',272,20,24,5);
    rect(g,'#77796a',274,21,20,2);
    // The charts are faded and smaller than Ralph's rhythm poster.
    rect(g,'#90937d',28,31,10,14);
    line(g,'#4b5d55',1,[[30,40],[32,35],[34,39],[36,35]]);
    rect(g,'#6e796b',30,42,6,1);
    rect(g,'#a09b7f',155,29,7,13);
    for(let y=31;y<41;y+=2)rect(g,'#596357',156,y,5,1);
    rect(g,'#a1844f',357,31,10,7);
    rect(g,'#392e23',359,33,6,1);
    rect(g,'#5b4d35',360,35,4,1);
  }

  function drawWallMotion(g){
    const phase=reducedIntroMotion?0:elapsed*4;
    for(let blade=0;blade<3;blade++){
      const angle=phase+blade*Math.PI*2/3;
      line(g,'#7c8372',2,[[228,31],[228+Math.round(Math.cos(angle)*5),31+Math.round(Math.sin(angle)*3)]]);
    }
    rect(g,'#a39c82',227,31,2,1);
    for(const x of [223,226,229,232])rect(g,'#303b36a0',x,27,1,9);
    const flicker=elapsed%13.7;
    if(flicker>12.9&&Math.sin(elapsed*51)<.55)return;
    shade(g,284,24,16,10,'#d5bc7c40');
    rect(g,'#b1ad89',283,22,10,1);
  }

  function drawWear(){
    const rng=random(8403);
    for(const [cx,cy,rx,ry] of [[101,54,28,6],[230,51,15,5],[386,66,15,7],[43,257,15,6],
      [157,259,26,4],[281,259,28,5],[398,174,8,17]]){
      shade(room,cx,cy,rx,ry,'#282a2268');
      for(let i=0;i<14;i++){
        const x=Math.round(cx+(rng()-.5)*rx*1.7);
        const y=Math.round(cy+(rng()-.5)*ry*1.3);
        rect(room,i%3===0?'#8c765748':'#292c255e',x,y,1+i%3,1);
      }
    }
    // Rolled bedding and a faded rucksack tucked along the foreground wall.
    const g=room;
    shade(g,79,262,23,7,'#181f2690');
    poly(g,'#575c46',[[68,258],[72,254],[87,253],[92,256],[91,261],[72,263]]);
    line(g,'#7d8063',1,[[71,258],[75,255],[86,254],[90,256]]);
    for(const x of [77,87])line(g,'#302d28',1,[[x,255],[x-1,258],[x,261]]);
    poly(g,'#54443b',[[51,261],[52,254],[56,251],[64,252],[68,259],[65,263],[54,264]]);
    line(g,'#86705a',1,[[53,257],[57,254],[63,254],[66,258]]);
    rect(g,'#725a43',55,258,9,4);
    rect(g,'#998466',59,258,1,2);
  }

  function drawPapers(){
    const sheets=[[34,135,-1],[41,190,1],[49,254,-1],[102,101,1],[114,66,-1],[178,253,1],
      [230,244,-1],[289,69,1],[329,110,-1],[402,119,-1],[395,193,1],[319,258,-1],[282,181,1]];
    for(const [x,y,tilt] of sheets){
      poly(room,'#12212c86',[[x,y+1],[x+5,y+tilt+1],[x+6,y+tilt+4],[x+1,y+4]]);
      poly(room,'#999a83',[[x,y],[x+4,y+tilt],[x+5,y+tilt+3],[x+1,y+3]]);
      rect(room,'#666c63',x+2,y+1,2,1);
    }
  }

  function paint(){
    art.concrete();
    drawWear();
    drawWallDetails();
    art.rearWall();
    art.cables();
    drawPapers();
    art.traces();
    art.entrance();
  }

  function drawHatch(g){
    const p=hatchOpenedAt===null?0:clamp((elapsed-hatchOpenedAt)/3.4,0,1);
    art.hatch(g,hatch.x,hatch.y,1-(1-p)**2);
  }

  function drawSignal(g,p){
    const stable=audio.running&&audio.matched&&hatchOpenedAt!==null;
    const active=audio.playhead>=0;
    const machine=powerMachines.find(item=>item.prop===p);
    const powered=p.type==='synth'?synthPowered:machine?poweredMachines.has(machine):synthPowered;
    const lampX=p.type==='synth'?p.x+11:p.x+p.w-7;
    const lampY=p.type==='synth'?p.y+9:p.y+17;
    if(machine||p.type==='synth'){
      if(powered)shade(g,lampX,lampY,6,5,'#ee302a69');
      rect(g,powered?'#ff564a':'#4d2d33',lampX,lampY,2,1);
    }
    if(!powered){
      if(p.type==='scope')rect(g,'#142631',p.x+7,p.y+7,19,9);
    }
    if(powered)art.litPanel(g,p,active,audio.steps,audio.playhead);
    if(p.type==='rack'){
      let reading=.06;
      if(powered){
        reading=stable
          ?.5+.36*Math.sin(audio.playhead*Math.PI/2)
          :.42+.28*Math.sin(elapsed*2.4+p.x);
      }
      const needleX=p.x+9+Math.round(reading*12);
      line(g,powered?'#6c2d15':'#514336',1,[[p.x+15,p.y+13],[needleX,p.y+9]]);
    }
    if(!powered)return;
    if(p.type==='scope'){
      const points=[];
      for(let i=0;i<19;i++){
        const phase=stable?audio.playhead*Math.PI/4:elapsed*5+i*.06;
        const wave=Math.sin(i*.77+phase)*(stable?2.8:1.4+Math.sin(elapsed*2)*.8);
        points.push([p.x+7+i,p.y+11+Math.round(wave)]);
      }
      line(g,stable?'#eeffb2':'#85ffc2',1,points);
    }
    if(p.type!=='synth'){
      indicators(p).forEach(([x,y],i)=>{
        const lit=stable?(audio.playhead+i)%4<2:Math.sin(elapsed*(1.5+i*.43)+p.x*.13+i)>0;
        if(lit)rect(g,['#e38960','#c49e69','#e9b779'][i],x,y,1,1);
      });
    }
    if(p.type==='synth'&&active){
      for(let row=0;row<3;row++){
        for(let i=0;i<16;i++){
          const color=i===audio.playhead?'#fff5b4':audio.steps[row][i]?['#ff9953','#e9d57c','#79d9c7'][row]:'#364445';
          rect(g,color,p.x+17+i*3,p.y+1+row*2,2,1);
        }
      }
    }
  }

  let ratRun=0,nextRatAt=12,ratStart=null;
  function ratPosition(){
    if(ratStart===null&&elapsed>=nextRatAt)ratStart=elapsed;
    if(ratStart===null)return null;
    const progress=(elapsed-ratStart)/3.25;
    if(progress>=1){
      ratStart=null;ratRun++;
      nextRatAt=elapsed+18+Math.random()*17;
      return null;
    }
    const direction=ratRun%2===0?1:-1;
    return {rat:true,x:Math.round(217+direction*(progress-.5)*392),
      y:Math.round((direction>0?186:203)+Math.sin(progress*Math.PI*3)*4),direction};
  }

  function drawRat(g,{x,y,direction}){
    const stride=Math.floor(elapsed*19)%2;
    rect(g,'#12202a86',x-4,y+1,9,2);
    line(g,'#685b57',1,[[x-direction*3,y],[x-direction*6,y+1],[x-direction*9,y-stride]]);
    poly(g,'#93857c',[[x-3,y-1],[x-2,y-3],[x+2,y-3],[x+3,y-1],[x+3,y],[x-3,y]]);
    rect(g,'#ac998b',x+direction*3,y-2,1,2);
    rect(g,'#ac998b',x+direction*2,y-4,1,1);
    rect(g,'#78695f',x-2+stride,y+1,1,1);
    rect(g,'#78695f',x+2-stride,y+1,1,1);
  }

  function render(view,w,h,dt){
    if(dialog.open&&page==='synth')drawMeters?.(audio,dt);
    const scale=Math.min(h/186,w/130);
    const cw=Math.min(width,w/scale),ch=Math.min(height,h/scale);
    camera.w=w/scale;camera.h=h/scale;
    const age=powerSequenceAt===null?4:elapsed-powerSequenceAt;
    const blend=clamp(Math.min(age/.9,(4-age)/1.1),0,1);
    const eased=blend*blend*(3-2*blend);
    const focusX=john.x+(synthSpot.x-john.x)*eased;
    const focusY=john.y+(synthSpot.y-john.y)*eased;
    const tx=clamp(focusX-cw/2,0,width-cw)-(camera.w-cw)/2;
    const ty=clamp(focusY-ch*.57,0,height-ch)-(camera.h-ch)/2;
    camera.x+=(tx-camera.x)*(1-Math.exp(-dt*10));
    camera.y+=(ty-camera.y)*(1-Math.exp(-dt*10));
    const pw=Math.ceil(camera.w),ph=Math.ceil(camera.h);
    if(pixels.width!==pw||pixels.height!==ph){pixels.width=pw;pixels.height=ph;}
    const g=pixels.getContext('2d');
    g.imageSmoothingEnabled=false;
    rect(g,'#0b1213',0,0,pw,ph);
    g.save();g.translate(-Math.round(camera.x),-Math.round(camera.y));
    g.drawImage(ground,0,0);
    art.weather(g,elapsed);
    drawWallMotion(g);
    if(returning){
      // A slice of rainy forest, with the steel leaf swung against the jamb.
      rect(g,'#0e2024',376,21,28,38);
      rect(g,'#789394',377,21,26,26);
      for(let i=0;i<9;i++){
        const x=378+i*3;
        rect(g,i%2?'#254447':'#496464',x,21,2,27);
        poly(g,'#203c3b',[[x,30+i%4*3],[x-3,49],[x+3,49]]);
      }
      rect(g,'#546665',377,48,26,10);
      for(let i=0;i<12;i++){
        const y=22+(i*19+(reducedIntroMotion?0:elapsed*49))%31;
        line(g,'#bcdcdf83',.55,[[386+i*1.4,y],[385+i*1.4,y+3]]);
      }
      poly(g,'#273b43',[[376,20],[384,24],[384,55],[376,59]]);
      rect(g,'#577276',383,24,1,31);rect(g,'#eab97a',380,39,3,1);
      poly(g,'#98c9ca33',[[377,60],[403,60],[392,107],[335,107]]);
      shade(g,391,61,36,26,'#9ccdda4c');
    }
    drawHatch(g);
    const order=[...props,{y:john.y,actor:true}];
    if(ralph)order.push(ralph);
    const rat=ratPosition();
    if(rat)order.push(rat);
    order.sort((a,b)=>(a.y+(a.h??0))-(b.y+(b.h??0)));
    for(const p of order){
      if(p===ralph){drawRalph(g,ralph);continue;}
      if(p.actor){drawJohn(g,johnPose(john,elapsed));continue;}
      if(p.rat){drawRat(g,p);continue;}
      g.drawImage(roomProps.get(p),p.x-8,p.y-21);
      drawSignal(g,p);
    }
    if(hatchOpenedAt!==null){
      const glow=.65+.28*Math.sin(elapsed*(audio.running?Math.PI*100/30:3));
      g.globalAlpha=glow;
      shade(g,hatch.x,hatch.y+4,39,19,'#67877839');
      g.globalAlpha=1;
    }
    g.restore();
    view.imageSmoothingEnabled=false;
    view.drawImage(pixels,0,0,w,h);
  }

  paint();
  const roomProps=new Map();
  for(const prop of props){
    const layer=document.createElement('canvas');
    layer.width=prop.w+24;layer.height=prop.h+40;
    const g=layer.getContext('2d');
    g.translate(-(prop.x-8),-(prop.y-21));
    // Draw each fixture once so John can pass in front of or behind it.
    const index=powerMachines.findIndex(item=>item.prop===prop)+1;
    art.fixture(g,prop,index);
    if(prop.type==='bench'){
      benchDetails(g,prop.x,prop.y,prop.y>100);
      art.lamp(g,prop.x,prop.y,prop.w);
    }
    if(prop.type==='synth')art.lamp(g,prop.x+1,prop.y-4,prop.w);
    roomProps.set(prop,layer);
  }

  return {update,render,pointAt,interact,navigateSequencer};
}

function createPhoneCall(audio,lines,callCues,duration,afterCall,caller="Incoming call"){
  let elapsed=0,phoneCall=null;
  const answerButton=clarenceCallDialog.querySelector('[data-answer-call]');
  const skipButton=clarenceCallDialog.querySelector('[data-skip-call]');


  answerButton.onclick=()=>{
    const call=phoneCall;
    if(call?.stage!=='ringing')return;
    call.stage='talking';
    call.ring?.stop();call.ring=null;
    answerButton.hidden=true;skipButton.hidden=false;skipButton.focus();
    clarenceCallCaption.textContent='';
    playInteractionSound('stationCallClick',.42);
    call.beginsAt=elapsed+.5;
  };
  clarenceCallDialog.oncancel=event=>{
    if(phoneCall?.stage==='ringing')event.preventDefault();
  };

  clarenceCallDialog.onclose=()=>{
    if(!phoneCall)return;
    const answered=phoneCall.stage==='talking';
    phoneCall.ring?.stop();
    phoneCall.recording?.stop();
    phoneCall=null;
    stopJohn();
    if(answered){
      playInteractionSound('stationCallClick',.42);
      afterCall();
    }
  };

  return function update(elapsedNow){
    elapsed=elapsedNow;
    if(!phoneCall){

      const call={stage:'ringing',line:-1};
      phoneCall=call;
      keys.clear();
      answerButton.hidden=false;skipButton.hidden=true;
      clarenceCallCaption.textContent=caller;
      drawIntroPhone(elapsed*1000,clarencePhone);
      clarenceCallDialog.showModal();answerButton.focus();
      const isRinging=()=>phoneCall===call&&clarenceCallDialog.open&&call.stage==='ringing';
      playInteractionSound('stationCallRing',.52,isRinging,{loop:true}).then(ring=>{
        if(isRinging())call.ring=ring;
        else ring?.stop();
      });
      return true;
    }
    if(!clarenceCallDialog.open)return true;
    const call=phoneCall;
    if(!reducedIntroMotion)drawIntroPhone(elapsed*1000,clarencePhone);
    if(call.stage==='ringing'||elapsed<call.beginsAt)return true;
    if(!call.requested){
      call.requested=true;
      const isActive=()=>phoneCall===call&&clarenceCallDialog.open;
      soundDownloads[audio].then(buffer=>{
        if(!isActive())return;
        call.captionStart=elapsed;
        if(buffer&&soundContext?.state==='running'){
          call.audioStart=soundContext.currentTime+.05;
          const recording=playSound(buffer,soundContext.destination,.85,{at:call.audioStart});
          call.recording=recording;
          recording.addEventListener('ended',()=>{
            if(isActive())clarenceCallDialog.close();
          },{once:true});
        }
      });
    }
    if(call.captionStart===undefined)return true;
    const position=call.recording?soundContext.currentTime-call.audioStart:elapsed-call.captionStart;
    let line=call.line;
    while(line+1<callCues.length&&position>=callCues[line+1])line++;
    if(line!==call.line){
      call.line=line;
      const [speaker,text]=lines[line];
      clarenceCallCaption.textContent=`${speaker}: ${text}`;
    }
    if(!call.recording&&position>=duration)clarenceCallDialog.close();
    return true;
  };
}
