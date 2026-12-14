'use strict';

// Eight directions clockwise from east. Both actors stand on the same foot anchor.
function avatarDirection([dx,dy]){
  return (Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
}

function avatarPose(actor){
  const direction=avatarDirection(actor.look);
  const side=direction===2||direction===6?0:direction>=3&&direction<=5?-1:1;
  return {x:Math.round(actor.x),y:Math.round(actor.y),direction,side,
    profile:direction===0||direction===4,north:direction>=5};
}

// Hand-pixelled rows are mirrored for the left-facing views. The pack, arms
// and light are separate so they can pass behind the body when John turns.
const johnColours={
  k:'#182529',d:'#223137',h:'#443b34',b:'#775849',s:'#b87f5e',l:'#dba77d',
  g:'#4d615b',c:'#6d8074',m:'#9da494',v:'#344b46',r:'#905b3d',
  j:'#365359',a:'#476a6b',t:'#73908a',w:'#294048',z:'#b09a6b',
  p:'#70573b',o:'#98764e',u:'#534434',e:'#bea06c'
};
const johnHeads={
  profile:[
    '..mccc...', '.gccccg..', '.vggggmmm', '.hhbsss..',
    '.hshlkl..', '..hsslll.', '...rbbs..'
  ],
  front:[
    '..mccc..', '.gccccg.', '.vggggv.', '.gmmmmg.',
    '.bkslkb.', '.hslssb.', '..bbsb..'
  ],
  back:[
    '..mccc..', '.gccccg.', '.vggggv.', '.ggvvgg.',
    '.bhhhhb.', '..hhhh..', '..rrbr..'
  ],
  towards:[
    '..mccc...', '.gccccg..', '.vgggmmm.', '.hbgmmmmm',
    '.hbskllk.', '..hsslsl.', '...bbsb..'
  ],
  away:[
    '..mccc...', '.gccccg..', '.vggggggm', '.ggvvgb..',
    '.bhhhhs..', '..hhhbb..', '..rrbr...'
  ]
};
const johnCoats={
  profile:['.atttw','.ajjjw','.jjjja','.wjjjk','.wwajw','.dwwdd'],
  front:['.tarrat.','tawkkjat','jpwzjpaj','wwjkjwjw','.jwkwwj.','.awkwja.','.dwkwwd.'],
  back:['.tarrat.','tajwwjat','ajjwwjja','wjjaajjw','.jjwwjj.','.awwwwa.','.dwwwdd.'],
  towards:['.tarrat.','tajpkkat','ajjpwjza','wjjpwjkw','.jwwjjk.','.ajwajk.','.dwwwdd.'],
  away:['.tarrat.','taajjjat','ajjwwjja','wjjjajjw','.jjwwjj.','.awjjwa.','.dwwwdd.']
};
const johnPacks={
  profile:['.upk','uook','pepk','uppk','uopk','uppk','.uuk'],
  back:['.uuuu.','poeeop','oppppo','uuzuuu','oppopo','uppppu','.uuuu.'],
  away:['.uuuu','poeeu','opppu','uuzuk','opppu','uppuk','.uuk.'],
  towards:['.uk','pok','opk','upk','opk','uuk']
};

function johnPose(actor,clock,light='none',strideLength=1){
  const base=avatarPose(actor);
  const {direction,profile,north,side}=base;
  const view=profile?'profile':north?(side?'away':'back'):(side?'towards':'front');
  const moving=actor.moving, t=reducedIntroMotion?0:clock;
  // Footfalls in advanceGait occur at the extrema of sin(phase).
  const stride=moving?Math.sin(actor.phase):0;
  const pass=moving?Math.cos(actor.phase):0;
  const settle=moving&&!reducedIntroMotion&&Math.abs(stride)>.78?1:0;
  const inhale=!moving&&Math.sin(t*1.72)>.66?1:0;
  const weight=!moving&&t%10.8>6.7&&t%10.8<9.3?(side||1):0;
  const glance=!moving&&t%8.6>5.1&&t%8.6<6.25?1:0;
  const faceX=weight+(profile?side:0)+(side?0:glance);
  // Project John's anatomical right onto the screen for each heading.
  const right=[0,-1,-1,-1,0,1,1,1][direction];
  const aimBob=reducedIntroMotion?0:(moving&&stride>.55?1:inhale);
  let lensX=0,lensY=0;
  if(light==='hand'){
    // For diagonal views, the far hand reaches past the silhouette.
    const offset=[8,3,-5,-8,-8,-6,5,8][direction];
    lensX=weight+offset;
    lensY=-8+settle-aimBob+(north?-3:profile?0:2);
  }else if(light==='clip'){
    lensX=weight+side*3;
    lensY=-10+settle-inhale;
  }
  return {...base,view,right,light,moving,settle,inhale,weight,glance,faceX,stride,pass,
    strideLength,blink:!moving&&t%5.3>4.95&&t%5.3<5.07,
    lensX:base.x+lensX,lensY:base.y+lensY};
}

function drawJohn(g,pose,power=0){
  const {x,y,side,north,profile,view,right,light,moving,settle,inhale,weight,
    faceX,glance,stride,pass,strideLength,blink}=pose;
  const dir=side||1;
  const box=(dx,dy,w,h,colour)=>rect(g,colour,dx,dy,w,h);
  function paint(rows,left,top,face=false){
    for(let i=0;i<rows.length;i++){
      const row=rows[i];
      for(let j=0;j<row.length;j++){
        const key=row[j];
        if(key==='.')continue;
        const colour=face&&blink&&key==='k'?johnColours.s:johnColours[key];
        box(dir*(left+j),top+i,1,1,colour);
      }
    }
  }
  g.save();
  g.translate(x,y);
  poly(g,'#07101491',[[-6,0],[-2,-3],[6,-1],[7,1],[2,3],[-5,2]]);
  box(-4,0,9,1,'#08151855');

  // Positive sign is the right leg. The passing boot clears the ground
  // while the other stays planted. Foreshorten steps towards the camera.
  function leg(sign){
    const near=sign*side>0||!side&&sign===1;
    const hip=profile?0:sign*right*2;
    const swing=sign*stride, lift=sign*pass>.38?1:0;
    const rest=profile&&!moving?(near?dir:-2*dir):0;
    const foot=hip+rest+side*Math.round(swing*(profile?strideLength+1:1));
    const sole=-1-lift+(profile?0:Math.round(swing*(north?-1:1)));
    const knee=hip+Math.round((foot-hip)*.48)+side*lift;
    const calf=near?'#304147':'#1b2a32';
    box(hip-1,-6+settle,2,2,calf);
    box(knee-1,-5+settle,2,2,calf);
    box(Math.min(knee,foot)-1,-3,2+Math.abs(knee-foot),1,calf);
    if(sole===0)box(foot-1,-2,2,1,calf);
    box(foot-1,sole-1,2,2,'#19252b');
    const toe=profile&&!moving&&!near?0:side;
    box(foot-1+(toe<0?-1:0),sole,toe?3:2,1,near?'#979888':'#657570');
    box(foot+(toe>0?1:-1),sole-1,1,1,near?'#675c4d':'#423e37');
  }
  leg(-dir);
  leg(dir);
  const shoulderY=-11+settle-inhale;
  const lensX=pose.lensX-x,lensY=pose.lensY-y;
  function arm(sign){
    const near=sign*dir>0;
    const holding=light==='hand'&&sign===1;
    const shoulder=weight+(profile?0:sign*right*3);
    const elbowY=shoulderY+3;
    const swing=-Math.round(sign*stride*2);
    const handX=holding?lensX-side*2:shoulder+side*swing+(profile?0:sign*right);
    const handY=holding?lensY+(north?2:profile?1:-1):-5+settle-(Math.abs(swing)===2?1:0);
    const elbowX=shoulder+Math.round((handX-shoulder)*.45)-(profile?side:0);
    const sleeve=near?'#426468':'#2b424b';
    // Connect joint centres with solid pixel clusters, including at the extremes.
    function segment(ax,ay,bx,by){
      const steps=Math.max(1,Math.abs(bx-ax),Math.abs(by-ay));
      for(let i=0;i<=steps;i++){
        const sx=Math.round(ax+(bx-ax)*i/steps),sy=Math.round(ay+(by-ay)*i/steps);
        box(sx-1,sy,2,2,'#20343d');
        box(sx-1,sy,2,1,sleeve);
      }
    }
    segment(shoulder,shoulderY+1,elbowX,elbowY);
    segment(elbowX,elbowY,handX,handY-1);
    box(shoulder-1,shoulderY+1,2,1,near?'#678582':'#496566');
    box(handX-1,handY-1,2,1,'#1c3038');
    if(!holding)box(handX-1,handY,2,1,near?'#c08c68':'#93684e');
    if(holding){
      const bx=lensX-side;
      box(Math.min(bx,handX)-1,Math.min(lensY,handY),2+Math.abs(bx-handX),1+Math.abs(lensY-handY),'#253132');
      box(handX-1,handY,2,1,'#b67e5c');
      box(bx-1,lensY,2,1,'#717364');
      box(lensX,lensY,1,1,power>.3?'#ffe4a9':'#454e45');
    }
  }
  arm(-dir);
  const pack=johnPacks[view];
  const packX=profile||view==='towards'?-5:view==='away'?-4:-3;
  if(pack&&!north)paint(pack,weight*dir+packX,shoulderY+1);
  paint(johnCoats[view],weight*dir+(profile?-3:-4),shoulderY);
  if(inhale)box(weight-2,profile?-6:-5,5,1,'#263941');
  if(pack&&north)paint(pack,weight*dir+packX,shoulderY+1);
  arm(dir);
  if(light==='clip'){
    box(lensX-1,lensY-1,2,2,'#263337');
    box(lensX,lensY,1,1,power>.3?'#ffe4a9':'#68726a');
  }
  paint(johnHeads[view],faceX*dir-4,-18+settle+(side?glance:0),true);
  g.restore();
}
