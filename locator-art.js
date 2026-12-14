/* BRUS 06.06. Map underlay + phosphor overlay, in 360 x 186 CRT pixels.
   The receiver bearings, strength and lock state belong to the game. */
const LocatorArt = (() => {
  const station=[206,73], receivers=[[48,142],[303,151]];
  const tau=Math.PI*2;
  function ground(c) {
    const {b,p,wire,rand,glow,line,label}=BasementArt.paint(c,1851);
    b(0,0,360,186,'#081d19');glow(175,99,235,180,'#13402b80');
    c.save();c.beginPath();c.rect(1,1,358,184);c.clip();
    // Interrupted contour lines, clusters of spruce, and the river past the station.
    for(let [x,y,rx,ry,s] of [[66,44,54,30,.3],[292,39,41,22,2],[263,133,33,24,1],[98,138,52,36,4],[-14,98,28,21,5],[200,201,57,35,3]]){
      for(let j=0;j<7;j++){
        let pts=[];
        for(let i=0;i<=120;i++){
          let a=i/120*tau;
          let m=1.5-j*.19 +.09*Math.sin(3*a+s)+.05*Math.cos(8*a+s)+.08*Math.sin(5*a+2*s);
          pts.push(x+rx*m*Math.cos(a)+m*3*Math.sin(a*7),y+ry*m*Math.sin(a)+5*Math.sin(2*a+s))
        }
        wire(pts,j%3===0?'#22513980':'#28533966')
      }
    }
    for(let x=0;x<360;x+=18)b(x,0,1,186,x%72===0?'#67a87044':'#54896b25');
    for(let y=0;y<186;y+=18)b(0,y,360,1,y%72===0?'#67a87044':'#54896b25');
    for(let x=0;x<360;x+=9){b(x,1,1,x%36===0?5:2,'#416c50');b(x,182,1,2,'#456a52')}
    for(let y=0;y<186;y+=9){b(1,y,y%36===0?5:2,1,'#426a4d');b(356,y,2,1,'#426a4d')}
    const river=[-1,98,14,100,29,100,47,105,68,101,83,96,98,81,109,75,136,71,154,66,167,68,190,75,208,80,219,83,239,90,254,90,267,94,283,94,300,91,315,93,339,103,360,112];
    wire(river,'#071a1777',4);wire(river,'#306761',2);wire(river,'#44826f');
    for(let i=0;i<80;i++){let j=rand(river.length/2-1)*2;p(river[j]+rand(5),river[j+1]+rand(4),'#659c7d80')}
    for(let [x,y,w,h,n] of [[66,53,43,26,70],[285,51,32,26,62],[109,115,41,20,68],[252,123,24,19,42]]){
      for(let i=0;i<n;i++){
        const a=tau*rand(150)/150,d=Math.sqrt(rand(100)/100),X=Math.round(x+Math.cos(a)*d*w),Y=Math.round(y+Math.sin(a)*d*h);
        const col=rand(2)?'#366245':'#2c5339';
        b(X,Y-3,1,5,col);b(X-1,Y-1,3,1,col);if(rand(4))b(X-2,Y+1,5,1,col);p(X,Y+2,'#577356')
      }
    }
    const route=[-2,108,27,128,48,142,88,136,116,118,134,113,160,110,183,94,198,79,206,73,230,81,247,103,264,131,303,151,341,174,352,186];
    wire(route,'#0c2019',2);wire(route,'#7c9165');
    for(let i=0;i<4;i++)line(193+i*2,76+i,196+i*2,79+i,'#a2ac75');
    // Compass is static: north is always up.
    label('N',332,16,'#a2c78e',true);wire([328,35,332,25,336,35,332,32,328,35],'#76a278');b(332,26,1,7,'#a8cd91');
    for(let i=0;i<1600;i++)p(rand(360),rand(186),rand(2)?'#e0ff9a08':'#000e0d1a');
    c.restore()
  }

  function display(c,t,bearings,levels,locked){
    const {b,p,line,glow,label,disc}=BasementArt.paint(c);
    c.save();
    for(let i=0;i<2;i++){
      const [x,y]=receivers[i],angle=bearings[i]*tau/360,dx=Math.sin(angle),dy=-Math.cos(angle);
      const power=Math.min(1,Math.max(0,levels[i]));
      const beam=locked?'#ffbf74':power>.65?'#d8ff8a':'#93e393';
      const reach=locked?Math.hypot(station[0]-x,station[1]-y):410;
      let [ex,ey]=locked?station:[x+reach*dx,y+reach*dy];
      for(let offset of [-2,-1,1,2]){
        let a=angle+offset*.012;
        line(x,y,x+Math.sin(a)*reach,y-Math.cos(a)*reach,beam+'25')
      }
      line(x,y,ex,ey,beam);
      const pos=(t*.47+i*.3)%1;
      if(!locked)glow(x+dx*200*pos,y+dy*200*pos,7,7,'#bdf59466');
      glow(x,y,11,11,beam+'68');b(x-3,y-3,7,7,'#0e201a');b(x-2,y-2,5,5,beam);p(x,y,'#23794a');
      b(x-16,y+6,32,10,'#0b211cec');label('RX 0'+(i+1),x,y+8,'#d0f4ad',true);
    }
    const [x,y]=station;
    const col=locked?'#ffd19a':'#c3ee9f';
    b(x-36,y-52,73,21,'#0c221adc');label('RADIO STATION',x,y-49,col,true);
    label('YOU ARE HERE',x,y-39,'#adc893',true);b(x,y-30,1,18,'#8eb480');
    glow(x,y,16,16,locked?'#ff973433':'#baff8c37');
    if(locked){
      for(let j=0;j<2;j++){
        const d=(t*.57+j/2)%1,r=10+Math.floor(d*16);
        c.globalAlpha=1-d*.8;
        for(let i=0;i<r*8;i++)p(x+Math.cos(i*tau/(r*8))*r,y+Math.sin(i*tau/(r*8))*r,'#ffb25b')
      }
      c.globalAlpha=1;b(x-36,y+27,73,12,'#201f15');label('SIGNAL SOURCE',x,y+30,'#ffc177',true)
    }
    b(x-6,y-6,13,12,'#0d241a');b(x-4,y,9,5,col);b(x-1,y+2,3,3,'#304936');
    for(let j=0;j<6;j++)b(x-j,y-5+j,1+j*2,1,col);
    b(x+3,y-5,1,5,col);
    const sweep=Math.round(t*20%215)-20;
    b(0,sweep,360,6,'#a7f68405');b(0,sweep+6,360,1,'#dbffca0b');
    c.restore()
  }
  return {station, receivers, ground, display};
})();

