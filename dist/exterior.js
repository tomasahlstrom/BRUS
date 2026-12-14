'use strict';

// All terrain detail is baked once, with its own seeds. None of these rolls
// can move an obstacle, a landmark, a perch or a dialogue trigger.
function floorPatch(ctx,rng,x,y,w,h,ink){
  const edge=[];
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,d=.56+rng()*.58;
    edge.push([Math.round(x+Math.cos(a)*w*d),Math.round(y+Math.sin(a)*h*d)]);
  }
  poly(ctx,ink,edge);
}

function bracken(ctx,rng,x,y,size){
  rect(ctx,'#071a1cb0',x-size,y,2*size,2);
  const cool=rng()<.57;
  const leaf=cool?'#365445':'#62633d',tip=cool?'#647858':'#928055';
  for(let i=-2;i<=2;i++){
    const reach=2+rng()*size*.9, dx=i*reach*.47, dy=-reach+Math.abs(i)*1.25;
    for(let n=0;n<reach;n++){
      const u=n/reach;
      const a=x+dx*u,b=y+dy*u-5*u*(1-u);
      rect(ctx,n<reach*.5?'#142e28':leaf,a,b,1,1);
      if(n>1&&n<reach-1)rect(ctx,n%2?leaf:'#263f32',a-(n%2?1:0),b,2,1);
    }
    if(i<1)rect(ctx,tip,x+dx,y+dy,1,1);
  }
}

function lichenStone(ctx,rng,x,y,r){
  const h=Math.round(r*(.42+rng()*.48)),peak=Math.round(x+(rng()-.5)*r);
  floorPatch(ctx,rng,x+2,y+1,r*1.65,r*.51,'#07171bd6');
  poly(ctx,'#1b3030',[[x-r,y],[x-r+1,y-h*.54],[peak-2,y-h],[x+r-3,y-h+1],[x+r,y-1],[x+2,y+2]]);
  poly(ctx,'#364746',[[x-r+1,y-1],[x-r+1,y-h*.54],[peak-2,y-h],[peak+3,y-h+1],[peak,y-1]]);
  poly(ctx,'#516055',[[x-r+1,y-h*.54],[peak-2,y-h],[x+r-3,y-h+1],[peak,y-h*.4]]);
  rect(ctx,'#83907b',peak-2,y-h,3,1);
  for(let n=0;n<r;n++){
    const u=rng()*r*1.3;
    rect(ctx,['#7b8058','#394e33','#21392f'][n%3],x-r+u,y-h*(.42+u/r*.34)+rng()*2,1+n%2,1);
  }
  bracken(ctx,rng,x+r-1,y+2,4);
}

function forestFloor(ctx,l,r,stationSide){
  const rng=random(stationSide?4207:5253);
  const dirt=(x,y)=>stationSide&&inside(x,y,road)||onParkingGravel(x,y)||pathDistance(x,y)<10;
  const colors=['#58664145','#273e33a0','#0b1c22a8','#46402c65','#102425a3','#49604a42'];
  for(let n=0;n<(r-l)*1.3;n++){
    const x=l+rng()*(r-l),y=rng()*H;
    if(dirt(x,y))continue;
    const w=4+rng()*24;
    floorPatch(ctx,rng,x,y,w,w*.46,colors[n%6]);
    for(let j=0;j<12;j++){
      const a=x+(rng()-.5)*w*1.85,b=y+(rng()-.5)*w*.77;
      rect(ctx,j%4?colors[n%6]:'#86926a33',a,b,1+(rng()*4|0),1+(j%3===0));
    }
  }
  for(let n=0;n<(r-l)*.81;n++){
    const x=l+rng()*(r-l),y=45+rng()*(H-45);
    if(dirt(x,y))continue;
    if(n%5===0){
      bracken(ctx,rng,x,y,3+Math.floor(rng()*6));
    }else if(n%7===0){
      const dx=3+rng()*10, dy=rng()*8-4;
      line(ctx,'#0e201f',2,[[x,y],[x+dx,y+dy],[x+dx+4,y+dy-2]]);
      line(ctx,'#645844b0',1,[[x,y-1],[x+dx,y+dy-1],[x+dx+1,y+dy-4]]);
    }else{
      const gold=n%6===0;
      floorPatch(ctx,rng,x,y,10,5,'#182821b0');
      for(let j=0;j<15;j++){
        const a=x+(rng()-.5)*23,b=y+(rng()-.5)*10;
        rect(ctx,'#0c201da9',a,b+1,2,1);
        rect(ctx,gold?['#927348','#695035','#5e603e'][j%3]:['#405639','#2c4335','#3a4b35'][j%3],a,b,1+j%2,1+j%2);
      }
    }
  }
}

// The path retains its original centre line. Build a damp, broken verge
// outwards from it, sampling in path space even where the trail turns.
function weatherTrack(ctx,points,radius,seed){
  const rng=random(seed);
  let length=0;
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[x2,y2]=points[i];
    const d=Math.hypot(x2-x,y2-y),dx=(x2-x)/d,dy=(y2-y)/d;
    for(let n=0;n<d;n++,length++){
      const a=x+dx*n,b=y+dy*n;
      const bend=1.3*Math.sin(length/9)+.85*Math.sin(length/2.7);
      for(const side of [-1,1]){
        const edge=(radius+rng()*5-2+2*Math.sin(length/15+side))*side+bend;
        const u=a-dy*edge,v=b+dx*edge;
        floorPatch(ctx,rng,u,v,3+rng()*4,2+rng()*2,n%4?'#10232262':'#54533270');
        if(rng()<.105)bracken(ctx,rng,u-dy*side*3,v+dx*side*3,3+(rng()*4|0));
        if(rng()<.036)lichenStone(ctx,rng,u-dy*side*4,v+dx*side*4,3+(rng()*3|0));
        for(let j=0;j<5;j++){
          const p=u+rng()*7-3,q=v+rng()*6-3;
          rect(ctx,['#0f1d1cb3','#6e663bb3','#424b2fa9','#87603b93','#77715f7d'][j],p,q,1+j%2,1+j%2);
        }
      }
      const offset=bend+(rng()-.5)*radius*1.3;
      const px=a-dy*offset,py=b+dx*offset;
      if(rng()<.46)floorPatch(ctx,rng,px,py,4+rng()*9,1+rng()*3,n%3?'#1a272d54':'#73614073');
      for(let j=0;j<4;j++){
        const tx=px+rng()*9-4,ty=py+rng()*7-3;
        rect(ctx,j===0?'#ab98715a':j===1?'#1826258f':'#70838456',tx,ty,1+(rng()*3|0),1);
      }
    }
  }
}

function groundDetails(ctx){
  const rng=random(2732);
  for(const [x,y,length,slope] of [[-1442,216,34,-.16],[-1276,259,30,.24],[-1141,182,32,.16],
    [-980,102,39,-.32],[-884,183,34,.21],[-773,163,26,-.36],[-655,258,36,-.26],[-492,125,34,.42],
    [-347,213,29,.28],[-236,183,30,-.42],[-97,291,36,-.12]]){
    ctx.save();ctx.translate(x,y);
    ctx.transform(1,slope,0,1,0,0);
    floorPatch(ctx,rng,length/2,1,length*.85,5,'#081518b9');
    rect(ctx,'#152120',0,-5,length,6);
    rect(ctx,'#41362a',1,-5,length-1,4);
    for(let j=0;j<length;j++){
      rect(ctx,j%4?'#37462a':'#738151',j,-6+rng()*2,1+rng()*2|0,2);
      if(rng()<.3)rect(ctx,'#8a7652a0',j,-4+rng()*3,2,1);
    }
    line(ctx,'#382f23',2,[[10,-4],[7,-10],[3,-12]]);
    rect(ctx,'#8b7955',0,-5,3,4);
    rect(ctx,'#5d4a36',1,-4,2,2);
    ctx.restore();
    bracken(ctx,rng,x-3,y,6);
  }
  for(const [x,y,n] of [[-1373,200,9],[-1348,207,6],[-1268,206,7],[-1101,250,10],[-951,158,8],
    [-906,104,6],[-755,247,9],[-678,149,7],[-586,202,9],[-340,139,8],[-254,246,7],[-106,205,10],[-11,250,8]]){
    lichenStone(ctx,rng,x,y,n);
    lichenStone(ctx,rng,x-n-2,y+4,4);
  }
  // Old wheel marks at the turning circle.
  for(const offset of [0,11]){
    const path=[[-1490,267],[-1454,260],[-1431,248],[-1412,244],[-1396,244]].map(([x,y])=>[x,y+offset]);
    line(ctx,'#1c292a7d',3,path);
    line(ctx,'#97785455',1,path);
  }
}

const birches=new Set([-1432,-1170,-1048,-859,-764,-667,-538,-313,-222,-127,-15]);
function birchSprite(g,x,y,h,seed){
  const rng=random(seed*93);
  const tilt=seed%2?1:-1;
  const top=Math.max(42,h*.79);
  const trunk=d=>Math.round(x+tilt*(d*.07+Math.sin(d*.1)));
  for(let i=0;i<top;i++){
    const xx=trunk(i),w=i<top*.51?4:i<top*.84?3:2;
    rect(g,'#101f23',xx-2,y-i,w+1,1);
    rect(g,i<6?'#323b31':i>top*.7?'#59645e':'#788478',xx-1,y-i,w-1,1);
    if(rng()<.27)rect(g,'#252d29',xx-1,y-i,1+rng()*2|0,1);
    else if(rng()<.46)rect(g,'#b2b29a',xx-1,y-i,1,1);
  }
  for(let j=0;j<13;j++){
    const d=top*(.43+.54*j/13),s=j%2?1:-1;
    const a=trunk(d),b=y-d,span=s*(6+rng()*13);
    const tx=a+span,ty=b-3-rng()*12;
    line(g,'#454e45',1,[[a,b],[a+span*.43,b-6],[tx,ty],[tx+s*3,ty-4]]);
    line(g,'#172728',1,[[a+span*.43,b-6],[a+span*.55,b-11],[a+span*.41,b-14]]);
    if(j<3)continue;
    for(let k=0;k<8;k++){
      const u=tx+rng()*11-6,v=ty+rng()*10-6;
      rect(g,'#0d2222d1',u,v,4,3);
      for(let m=0;m<4;m++){
        rect(g,['#2d4938','#44573a','#5a623a',j%3?'#71693c':'#a88345'][m],u+rng()*5-2,v-rng()*5,1+(rng()*3|0),1+m%2);
      }
    }
  }
  rect(g,'#23332a',x-3,y-2,7,3);
  bracken(g,rng,x+2,y+1,6);
}

// A second, unwalkable treeline continues past the old rectangular canvas.
// Leave the middle transparent and register each crown on the world grid.
function woodlandBorder(){
  const padX=270,padY=136,rng=random(7752);
  const c=document.createElement('canvas');
  c.width=W-sceneryWest+2*padX;c.height=H+2*padY;
  const g=c.getContext('2d');
  g.translate(padX-sceneryWest,padY);
  // Reuse silhouettes from the same wood, with three values of haze.
  // Cache a small set instead of generating hundreds of extra trees.
  const sides=[];
  const spruces=westTrees.filter(tree=>tree.w>=35&&tree.h>=72&&!birches.has(tree.x));
  for(let row=0;row<3;row++){
    const sprites=Array.from({length:8},(_,i)=>{
      const source=spruces[(i*7+row*3)%spruces.length].sprite;
      const tint=document.createElement('canvas');
      tint.width=source.width;tint.height=source.height;
      const t=tint.getContext('2d');
      t.drawImage(source,0,0);
      t.globalCompositeOperation='source-atop';
      rect(t,['#0d1b20a8','#0410169c','#02090dbc'][row],0,0,tint.width,tint.height);
      return tint;
    });
    function spruce(x,top){
      const sprite=sprites[rng()*sprites.length|0];
      g.drawImage(sprite,Math.floor(x-sprite.width/2),Math.floor(top)-8);
    }
    for(let x=sceneryWest-padX;x<W+padX;x+=9+rng()*19){
      spruce(x,-82+row*16+rng()*30);
      spruce(x,H-19+row*28+rng()*33);
    }
    for(const edge of [sceneryWest-9,W+9]){
      for(let y=-60;y<H+88;y+=9+rng()*16){
        sides.push([sprites[rng()*sprites.length|0],edge+(edge<0?-1:1)*(rng()*15+row*17),y]);
      }
    }
  }
  // Fade the distant treeline into the forest floor. Draw side rows
  // afterwards so no horizontal cut is visible at the eastern edge.
  g.globalCompositeOperation='destination-out';
  const low=g.createLinearGradient(0,0,0,61);
  low.addColorStop(0,'#0000');low.addColorStop(1,'#000');
  g.fillStyle=low;g.fillRect(sceneryWest-padX,0,c.width,135);
  for(let i=0;i<4;i++)glow(g,330,32,74,'#000','#0000');
  g.globalCompositeOperation='source-over';
  for(const [sprite,x,top] of sides)g.drawImage(sprite,Math.floor(x-sprite.width/2),Math.floor(top)-8);
  const fade=g.createLinearGradient(0,-padY,0,H+padY);
  for(const [t,col] of [[0,'#071014'],[.25,'#07101400'],[.75,'#07101400'],[1,'#071014']])fade.addColorStop(t,col);
  g.fillStyle=fade;g.fillRect(sceneryWest-padX,-padY,c.width,c.height);
  return {image:c,x:sceneryWest-padX,y:-padY};
}

function creekBanks(ctx){
  const rng=random(6681);
  for(let y=0;y<H;y++){
    const cx=creekCenter(y);
    rect(ctx,'#162f35',cx-14,y,29,1);
    rect(ctx,'#27484a',cx-13,y,6,1);
    rect(ctx,'#0f272f',cx+5,y,9,1);
    for(const s of [-1,1]){
      const x=cx+s*(12+Math.sin(y*.19+s)*1.25+rng()*1.7);
      rect(ctx,'#101d20',x-(s===1?1:6),y,7,1);
      rect(ctx,s===1?'#354842':'#536557',x-(s===1?-1:4),y,3,1);
      if(rng()<.4)rect(ctx,'#819687',x-s,y,1+rng()*3|0,1);
    }
  }
  for(let i=0;i<128;i++){
    const y=rng()*H,s=i%2?1:-1,x=creekCenter(y)+s*(12+rng()*8);
    if(y>=162&&y<188)continue;
    if(i%4===0)lichenStone(ctx,rng,x,y,3+(rng()*5|0));
    else if(i%3===0)bracken(ctx,rng,x,y,4+(rng()*5|0));
    else rect(ctx,'#566e5c',x,y,3,2);
  }
  // Timber sleepers, under the deck and above the banks.
  const {left,right,top,bottom}=bridge;
  rect(ctx,'#08171c99',left-1,top,right-left+5,bottom-top+7);
  for(const x of [left+4,right-6]){
    rect(ctx,'#211f1a',x-1,top-2,4,24);
    rect(ctx,'#61513d',x,top-2,2,23);
  }
}

function bridgeDeck(ctx){
  const {left,right,top,bottom}=bridge;
  rect(ctx,'#132123',left+1,top,right-left-2,bottom-top+2);
  const rng=random(126);
  for(const [dy,h,offset,w,wood] of [[0,3,-1,39,'#6f6049'],[3,4,0,39,'#867154'],[7,4,1,37,'#665946'],
    [11,3,0,39,'#85765c'],[14,4,-1,39,'#66583e']]){
    const x=left+offset,y=top+dy;
    rect(ctx,'#382e23',x,y+1,w,h);
    rect(ctx,wood,x,y,w,h-1);
    rect(ctx,'#bbaa866f',x+2,y,17+dy,1);
    for(let i=0;i<18;i++)rect(ctx,i%3?'#44392d68':'#d7c49368',x+rng()*(w-5),y+(rng()*(h-1)|0),1+i%4,1);
    for(const a of [left+4,right-5]){
      rect(ctx,'#2c3630',a,y+1,1,1);
      rect(ctx,'#b4b093',a,y,1,1);
      rect(ctx,'#48513b9d',a+(a<left+6?-4:1),y+1,3,1);
    }
  }
}

function shaft(ctx,x,y,r,angle,color){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(1,.17);
  glow(ctx,0,0,r,color);
  ctx.restore();
}

function forestLight(ctx,t,left,right){
  for(const [x,y,r] of [[-1325,182,117],[-1082,168,96],[-958,102,115],[-737,142,87],
      [-606,203,111],[-396,140,126],[-186,182,111],[-39,246,85]]){
    if(x+r<left||x-r>right)continue;
    const dx=Math.sin(t*.19+x)*5;
    shaft(ctx,x+dx,y,r,.54,'#829ea623');
    shaft(ctx,x-8+dx,y+10,r*.72,.54,'#86a4ad13');
    shaft(ctx,x+dx*2,y+22,r,-.12,'#82988f10');
  }
}

// Two rough planks behind live, selectable type. The seam follows the actual
// line break after the heading, including when a phone changes orientation.
function paintTimberSign(canvas,seed,tone,seam){
  const rng=random(seed*7919+769);
  const W=canvas.width,H=canvas.height,g=canvas.getContext('2d');
  const pick=n=>Math.floor(rng()*n);
  const dot=(color,x,y,w=1,h=1)=>rect(g,color,x,y,w,h);
  const wash={guide:'#294434',heritage:'#2a4045',warning:'#614220',danger:'#622d22'}[tone];
  function plank(y,h,paint){
    const l=4+pick(3),r=W-5-pick(3);
    const knots=[[l+10+pick(W/3),y+5+pick(h-10)],[r-13-pick(W/3),y+5+pick(h-10)]];
    // Carved ends, split sapwood, worn bevel and dark underside.
    for(let i=0;i<h;i++){
      const n=Math.min(i,h-i-1);
      const a=l+(n<2?3-n:0)+pick(2),b=r-(n<3?3-n:0)-pick(2);
      dot('#110f0d',a-1,y+i,b-a+3,4);
      dot('#2a201a',a+1,y+i+2,b-a,2);
      dot(i===0?'#ab8960':i===1?'#735639':i===h-1?'#251d15':'#503829',a,y+i,b-a);
      dot('#836444',a,y+i,1+pick(2));
      dot('#35261c',b-2,y+i,2);
    }
    g.save();
    g.beginPath();g.rect(l+2,y+2,r-l-4,h-4);g.clip();
    // Warp each grain line around the two knots.
    for(let j=0;j<h*4;j++){
      const start=pick(W),end=start+9+pick(W*.47),v=pick(h);
      const ink=['#1b140f69','#c78e4f48','#140f0b52','#e9b87338'][pick(4)];
      for(let x=start;x<end;x+=2){
        let dy=Math.sin(x*.087+v*.45)*.7+Math.sin(x*.026)*1.3;
        for(const [kx,ky] of knots){
          const d=y+v-ky;
          dy+=Math.sign(d)*4*Math.exp(-((x-kx)**2/215+d*d/38));
        }
        dot(ink,x,y+v+dy,2);
      }
    }
    for(const [x,k] of knots){
      for(const [w,h,c] of [[10,4,'#352219'],[8,3,'#765132'],[6,2,'#241b14'],[3,1,'#563621']]){
        g.beginPath();g.ellipse(x,k,w,h,-.08,0,Math.PI*2);g.fillStyle=c;g.fill();
      }
    }
    if(paint){
      dot(wash+'bd',l+3,y+2,r-l-6,h-4);
      for(let j=0;j<W*1.6;j++){
        const d=pick(8),x=pick(W),k=rng()<.5?y+d:y+h-d;
        dot(rng()<.5?'#b1845061':'#48301ebb',x,k,1+pick(11));
      }
    }
    // Soaked end grain, water runs and splits coming in from the ends.
    for(const side of [l,r]){
      const dir=side===l?1:-1;
      for(let i=0;i<80;i++){
        const x=side+dir*pick(W*.19);
        dot('#141c1838',x,y,1+pick(3),pick(h*.64));
        dot('#121d1773',side,y+pick(h),dir*(1+pick(24)),1+pick(4));
      }
      for(let i=0;i<4;i++){
        let k=y+pick(h);
        for(let x=0,n=12+pick(39);x<n;x+=4){
          k+=pick(3)-1;
          dot('#130f0dac',side+dir*x,k,4*dir);
          if(x<n/2)dot('#b58d615f',side+dir*x,k+1,4*dir);
        }
      }
    }
    for(let j=0;j<W*h*.06;j++)dot(j%2?'#e7bf8340':'#0d0e0b56',pick(W),y+pick(h),1+pick(4));
    g.restore();
    // Oxidised square nails, with rust drawn down by the rain.
    for(const x of [l+8,r-9]){
      const k=y+Math.floor(h*.5)+pick(4)-2;
      for(let i=0;i<17;i++)dot('#9a502e54',x-2+pick(4),k,1,2+pick(Math.floor(h*.34)));
      dot('#201814',x-3,k-2,7,6);dot('#281e17',x-2,k-3,5,8);
      dot('#745540',x-2,k-2,5,5);dot('#42423b',x-1,k-2,4,4);
      dot('#c1a477',x-2,k-2,3);dot('#91806a',x-2,k-1,1,2);dot('#282b26',x,k,2);
    }
  }
  plank(7,seam-9,true);
  plank(seam+1,H-seam-11,false);

  // Lichen colonies overlap the broken edges in clusters. Keep them out
  // of the lettering area, even on the smallest board.
  function moss(x,y,span,drop){
    const greens=['#172416','#26351e','#394c26','#566332','#788444','#989754'];
    for(let i=0;i<span;i++){
      const u=i/span,len=Math.round(Math.sin(u*Math.PI)*(3+pick(drop)+2*Math.sin(i*.45)));
      const k=y+Math.round(1.7*Math.sin(i*.31))+pick(3)-1;
      dot('#1017109c',x+i,k,2,len+2);
      for(let j=len;j>=0;j--){
        dot(greens[Math.max(0,4-Math.round(4*j/(len+1)))+pick(2)],x+i,k+j,1+pick(3),1+pick(2));
      }
      if(pick(7)===0)dot('#899149',x+i,k-2,1,3);
      if(pick(4)===0)dot('#606936',x+i,k+len+4,2);
    }
  }
  moss(4,5,Math.round(W*.24),7);
  moss(W-44,6,36,4);
  moss(W-31,seam-3,27,6);
  moss(6,H-14,32,5);
  moss(W*.68,H-12,Math.floor(W*.29),6);
}
