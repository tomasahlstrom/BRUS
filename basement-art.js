/* BRUS 06.06. Side-view pixel art in world pixels. Drawing only.
   t in seconds. Static surfaces can be cached between frames. */
const BasementArt = (() => {
  const anchors = {start: 16, slope:[35,222], racks:[257,295,345], console:523, feet:119};
  const floor = x => 54 + Math.round(50*Math.min(1,Math.max(0,(x-35)/187)) + 15*Math.min(1,Math.max(0,(x-222)/28)));
  const round = Math.round, tau=Math.PI*2;
  function paint(c,seed=421) {
    const rand = n => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n)|0;
    function b(x,y,w,h,col) { if(w<1||h<1)return; c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h)); }
    function p(x,y,col){b(x,y,1,1,col)}
    function line(x,y,X,Y,col,w=1){
      let n=Math.max(Math.abs(round(X-x)),Math.abs(round(Y-y)),1);
      for(let i=0;i<=n;i++) b(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,col)
    }
    function wire(pts,col,w=1){for(let i=2;i<pts.length;i+=2)line(pts[i-2],pts[i-1],pts[i],pts[i+1],col,w)}
    function disc(x,y,r,col){
      for(let j=-r;j<=r;j++){let i=Math.floor(Math.sqrt((r+.23)**2-j*j));b(x-i,y+j,i*2+1,1,col)}
    }
    function glow(x,y,w,h,col) {
      c.save(); c.translate(x,y); c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    function fade(x,y,w,h,top,bot){
      const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bot);b(x,y,w,h,g)
    }
    const letters={
      A:'699F99',B:'E9E99E',C:'788887',D:'E9999E',E:'F8E88F',F:'F8E888',G:'788B97',H:'99F999',I:'E4444E',J:'72222C',K:'9ACAA9',L:'88888F',M:'9FF999',N:'9DDBB9',O:'699996',P:'E99E88',Q:'6999B7',R:'E99EA9',S:'78611E',T:'F66666',U:'999996',V:'999966',W:'999FF9',X:'996699',Y:'996666',Z:'F1248F',
      '0':'699996','1':'4C444E','2':'69168F','3':'E1611E','4':'99F111','5':'F8E11E','6':'68E996','7':'F12244','8':'696996','9':'699716','-':'000E00','/':'112488',':':'040040',' ':'000000'
    };
    function label(str,x,y,col,centre=false){
      if(centre)x-=Math.floor((str.length*5-1)/2);
      for(let a of str){let s=letters[a]||letters[' '];for(let j=0;j<6;j++)for(let i=0;i<4;i++)if(parseInt(s[j],16)&(8>>i))p(x+i,y+j,col);x+=5}
    }
    return {b,p,line,wire,disc,glow,fade,rand,label}
  }

  function lamp(c,x,y,bright=1){
    const {b,glow,fade,p}=paint(c);
    glow(x,y,43,38,'#efa44122');glow(x,y+5,28,30,'#ffad542f');
    for(let i=0;i<44;i++)b(x-5-i*.45,y+3+i,11+i*.9,1,'rgba(255,191,91,' + (.115*(1-i/44)*bright) + ')');
    b(x-7,y-4,15,10,'#17191286');b(x-6,y-4,13,9,'#171d1a');b(x-5,y-4,11,1,'#96855f');
    b(x-5,y-3,11,7,'#594e39');fade(x-4,y-2,9,5,'#ffb852','#ffe3a2');
    b(x-4,y-1,9,2,'#fff3c0');for(let i of [-3,0,3])b(x+i,y-3,1,7,'#705237');
    b(x-5,y+3,11,1,'#b17f45');p(x-6,y,'#b19261');p(x+6,y,'#b19261');
    glow(x,y,14,12,'#ffb54d66');glow(x,y,6,6,'#ffe68b44');
  }

  function background(c,end=664){
    const {p,b,line,wire,rand,glow,fade,label}=paint(c);
    const top=x=>x<35?0:Math.min(50,round((x-35)*50/187));
    const soot='#070e11',deep='#0e1719',steel='#485450',edge='#879081',rust='#875130';
    // Cast concrete stair, nosings and the service chase above it.
    for(let x=0;x<222;x++){
      const y=top(x);
      b(x,y,1,77,'#242f2e'); b(x,y,1,2,'#454e45');b(x,y+2,1,3,'#151f1f');
      b(x,y+5,1,3,'#1b2626');b(x,y+28,1,42,'#39423b');b(x,y+70,1,7,'#182220');
      b(x,y+71,1,1,'#485049');
      if(rand(9)==0)b(x,y+2,1,2+rand(23),'#0c191932');
      for(let j=0;j<4;j++)p(x,y+rand(67),rand(2)?'#e0d9b414':'#03070730');
      if(x>=35){
        const i=Math.floor((x-35)/11),dy=30+round(i*50/17);
        b(x,dy,1,38,'#454941');b(x,dy,1,3,'#2c3632');b(x,dy+35,1,3,'#272f2c');
        if((x-35)%11<3){b(x,dy,1,38,'#262f2c');b(x,dy+2,1,34,'#222c29')}
        if((x-35)%11==3){b(x,dy+2,1,35,'#87836b');b(x,dy+9,1,2,'#52584b')}
        if((x-35)%11==4)b(x,dy+2,1,34,'#656957');
        if(rand(3)==0)b(x,y+32+rand(30),1,rand(3)+1,'#0d1d1b40');
      }
    }
    for(let x=40;x<215;x+=11){
      const y=top(x);
      b(x,y+34,4,1,'#ac934d');b(x,y+63,4,1,'#9b8240');
      b(x,y+35,3,1,'#212b27');p(x+2,y+34,'#776741')
    }
    for(let i=0;i<3;i++){
      let dy=9+i*4;
      for(let [d,col] of [[3,'#0c1516'],[2,'#151e1c'],[1,i==1?'#554834':'#343d37'],[0,i==1?'#8a6c45':'#5c6559']])
        wire([2,dy+d,35,dy+d,222,dy+d+50,243,dy+d+50,252,dy+d+59,267,dy+d+59],col)
    }
    for(let x=11;x<221;x+=26){
      const y=top(x)+8;
      b(x,y,3,14,deep);b(x,y,2,13,steel);b(x,y,1,13,edge);p(x+1,y+1,'#242720');p(x+1,y+11,'#232a28')
    }
    for(let x=19;x<218;x+=36){
      let y=top(x)+6;
      wire([x,y,x+1,y+1,x,y+12,x+3,y+15,x+2,y+17,x+5,y+19],'#111b1abd');
    }
    function rail(y){
      for(let x=8;x<234;x+=18){
        const Y=top(x)+y;
        b(x-2,Y+10,5,2,'#161e1c');b(x,Y,2,11,'#192422');b(x,Y,1,10,'#60685a');p(x,Y+10,edge)
      }
      for(let x=2;x<234;x++){
        const Y=top(x)+y;
        b(x,Y+1,1,4,'#080e0f66');b(x,Y,1,3,deep);b(x,Y,1,1,'#8e9079');b(x,Y+1,1,1,'#495046');
        if(rand(44)==0)p(x,Y,rust)
      }
    }
    rail(26);rail(58);
    for(let [x,y] of [[49,20],[129,43],[200,72]])lamp(c,x,y);
    glow(18,44,40,28,'#b1ceac22');
    // Room shell. The end of this pass stops before the original puzzle sheet.
    const w=end-222;
    fade(222,50,w,51,'#192324','#33403b');fade(222,101,w,35,'#293631','#39403a');
    b(222,136,w,7,'#121d1d');b(222,136,w,1,'#53594b');b(222,138,w,1,'#25312c');
    for(let x=222;x<end;x+=48){
      b(x,52,1,48,'#111a19');b(x+1,52,1,48,'#59615755');
      b(x+3,55,1,1,'#616454');b(x+3,56,1,1,'#0c1715');
      b(x+44,95,1,1,'#4e594d');b(x+44,96,1,1,'#0f1d1a');
      b(x+2,55,44,42,rand(2)?'#f2eab406':'#040a0f0b');
      for(let i=0;i<21;i++)b(x+rand(46),54,1+rand(3),rand(38),'#08141510')
    }
    for(let x=222;x<end-10;x+=80){
      line(x,101,x+9,135,'#15211f',2);line(x+2,101,x+11,135,'#73807145')
    }
    for(let i=0;i<2650;i++){
      let x=223+rand(w-4),y=54+rand(82); b(x,y,1+rand(3),1,rand(3)?'#0910111c':'#d5e0b91a')
    }
    for(let x of [248,377,430,569,624]){
      let h=rand(17)+10;
      let pts=[x,54,x-1,56,x+1,61,x-1,62,x+3,67,x+2,70,x+5,71,x+6,76+h/4];
      wire(pts.map((v,i)=>i%2?v:v+1),'#61645465');wire(pts,'#0d1817');
      line(x+3,67,x+7,65,'#131d1c');b(x+2,69,2,3,rust+'88')
    }
    for(let x=222;x<240;x++){
      const y=128+Math.floor((x-222)*.5);
      b(x,128,1,8,'#43493f'); b(x,y,1,1,'#646553');b(x,y+1,1,14-(y-128),'#16211f')
    }
    b(222,50,w,2,'#525c50');b(222,52,w,3,'#121c1d');b(222,55,w,1,steel);
    b(222,97,w,4,'#14211f');b(222,97,w,1,steel);b(222,101,w,3,'#111d1d72');
    for(let i=0;i<3;i++){
      let y=59+i*4;
      for(let [dy,col] of [[3,'#080f10'],[2,'#1a2321'],[1,'#39433a'],[0,i==1?'#826747':'#69705e']]){
        wire([222,y+dy,243,y+dy,251,y+8+dy,403,y+8+dy,413,y+2+dy,end-1,y+2+dy],col)
      }
    }
    for(let x=233;x<end;x+=37){
      let y=x<242?58:x<410?66:60;
      b(x,y,3,14,'#121a18');b(x,y,2,13,'#6a7160');b(x,y,1,13,'#91927a');
      for(let d of [0,11])p(x+1,y+d,'#14201e')
    }
    for(let x of [276,353,523,624]){
      glow(x,101,64,43,'#09121467');
    }
    for(let x of [419,619]){
      glow(x,112,37,21,'#d7a56322');glow(x+1,118,23,20,'#ffc07613');
      for(let i=0;i<49;i++)b(x+rand(14)-6,103+rand(31),rand(6)+1,1,'#fbc77415');
    }
    for(let x of [245,389,570,644]){
      b(x,129,15,4,'#151d1b');b(x,133,15,1,'#525c4c');for(let i=1;i<15;i+=2)b(x+i,130,1,3,'#414a3e')
    }
    for(let x of [422,621])lamp(c,x,71);
    for(let x of [466,592]){
      // Paired relay boxes connect to the console through conduits.
      const k=x<500?1:-1;
      for(let i=0;i<2;i++){
        let a=x+i*3;
        let pts=[a,66,a,91+i*3,a+k*4,95+i*3,a+k*21,95+i*3,a+k*29,87+i*3,a+k*49,87+i*3];
        wire(pts,soot,2);wire(pts,i?'#6c6852':'#52665e')
      }
      b(x-6,73,16,17,'#0d1516');b(x-6,70,14,18,'#555f51');b(x-5,71,12,16,'#303a31');
      b(x-7,69,15,2,'#78806c');b(x-4,74,10,9,'#17231f');b(x-3,75,8,7,'#354239');
      for(let j=0;j<3;j++)b(x-2+2*j,76,1,4,'#101918');
      b(x+2,84,3,1,'#df8950');p(x-5,86,'#8a8b71')
    }
    for(let x of [399,581]){
      wire([x-9,54,x-5,59,x,61,x+6,60,x+11,54],soot);
      wire([x-9,54,x-3,57,x+5,58,x+11,54],'#8e6544');
    }
    // A thin wet edge catches the service lights below the rail.
    for(const [x,y] of [[259,118],[425,126],[518,116],[614,109]]){
      const pale=x===518?'#91edb4':'#efc579';
      for(let j=-3;j<=3;j++){
        const len=7+(3-Math.abs(j))*4+rand(5), a=x+rand(6)-3-Math.floor(len/2);
        b(a,y+j,len,1,'#08131461');
        b(a+rand(7),y+j,rand(4)+2,1,pale+'25');
        b(x+rand(4)-3,y+j,rand(5)+1,1,pale+'27')
      }
      b(x-8,y+3,10,1,pale+'35');b(x+4,y+3,3,1,pale+'25')
    }
    // Old stencil and flaked paint between the runs.
    label('B-02',397,86,'#88886a',true);b(386,84,21,1,'#73755d');b(386,93,21,1,'#73755d');
    for(let i=0;i<13;i++)p(386+rand(21),84+rand(10),'#323b32');
    glow(312,94,105,47,'#608c791a');
  }


  function cabinet(c,x,y,width,h,seed){
    const {b,p,fade,glow,rand}=paint(c,seed);
    glow(x+width/2,y+h,width*.94,9,'#040707bc');b(x+1,y+h-1,width-1,2,'#0a1112');
    for(let i=0;i<9;i++){
      b(x-3+Math.floor(i*.4),y-9+i,width,1,i==0?'#88917d':i>6?'#38473e':'#586657');
      b(x-3+Math.floor(i*.4),y-9+i,1,1,'#434d40')
    }
    for(let i=0;i<3;i++)b(x+i-3,y-7+i*2,1,h-2*i,'#171f20');
    for(let i=0;i<width-9;i+=3)b(x+3+i,y-6,1,3,'#35443b');
    b(x,y,width,h,'#101819');fade(x+1,y,width-2,h-2,'#576253','#2b3833');
    b(x+1,y,width-2,1,'#899281');b(x+2,y+2,width-5,h-6,'#0b1516');
    b(x,y+3,1,h-6,'#5d6b5b');b(x+width-2,y+2,1,h-4,'#1b2b27');
    for(let j=3;j<h-3;j+=6){p(x+1,j+y,'#1b2926');p(x+width-3,j+y,'#68725f')}
    for(let j=0;j<20;j++)p(x+rand(width-4)+2,y-2-rand(6),'#dae3b529')
  }
  function rack(c,x,index){
    cabinet(c,x+3,66,33,43,x);
    const {b,p,disc,wire,fade,label}=paint(c,x);
    x+=5;
    const plate=(y,h,col='#35423c')=>{
      b(x+1,y,26,h-1,col);b(x+1,y,26,1,'#596356');b(x+1,y+h-2,26,1,'#1f2925');
      p(x+2,y+1,'#9b9b7c');p(x+25,y+1,'#90947a')
    };
    const knob=(a,y)=>{disc(x+a,y,2,'#0d1616');b(x+a-1,y-1,3,2,'#5c6555');p(x+a,y-1,'#d7c99c')};
    const vent=(a,y,w,h)=>{for(let i=0;i<h;i+=2)b(x+a,y+i,w,1,'#15201e')};
    const meter=(a,y)=>{b(x+a,y,10,6,'#10191a');fade(x+a+1,y+1,8,4,'#bf9357','#ffe1a0');b(x+a+1,y+1,1,1,'#513620');b(x+a+7,y+1,2,1,'#bd5936')};
    if(index===0){
      plate(69,10);meter(3,71);meter(15,71);plate(79,9);
      vent(3,81,10,4);knob(17,83);knob(23,83);
      plate(88,10,'#26322c');for(let i=0;i<5;i++){b(x+3+i*4,90,3,5,'#111817');b(x+3+i*4,91+(i%2),3,2,'#a89573')}
      plate(98,7);vent(3,100,21,3)
    }else if(index===1){
      plate(69,20,'#424e42');b(x+3,71,22,12,'#23332d');wire([x+7,77,x+11,84,x+17,84,x+21,77],'#0a1213');
      for(let i of [9,19])b(x+i,83,2,3,'#b3ac8b');
      b(x+11,85,6,1,'#1d2320');plate(89,8);for(let i=0;i<5;i++){b(x+4+i*4,91,3,3,i==0?'#bf6744':'#928d72');b(x+4+i*4,91,3,1,'#c7b98d')}
      plate(97,8);vent(4,99,13,4);knob(22,101);
    }else{
      plate(69,9);vent(4,71,11,4);knob(23,73);
      for(let i=0;i<3;i++){
        plate(78+7*i,7,'#293631');for(let a=4;a<25;a+=4){disc(x+a,81+7*i,1,'#101b19');p(x+a,80+7*i,'#90957b')}
      }
      plate(99,6);vent(4,101,19,2);
      for(let [a,d,y,col] of [[4,12,95,'#b47a3e'],[8,20,88,'#529382'],[16,24,95,'#bf6544']]){
        const pts=[x+a,81,x+a-1,89,x+a,96,x+a+2,99,x+d-3,100,x+d,98,x+d,y];
        wire(pts,'#0e1717',2);wire(pts,col);p(x+a,81,'#e6c594');p(x+d,y,'#b8b589')
      }
    }
    for(let a of [1,26]){b(x+a,82,1,10,'#161e1c');b(x+a,83,1,8,'#77806c')}
  }

  function chassis(c){
    anchors.racks.forEach((x,i)=>rack(c,x,i));
    const {b,p,disc,glow,label,wire,fade,rand}=paint(c);
    // Shadow, steel lips and cloth-wrapped leads.
    for(let i=0;i<3;i++){
      const pts=[466+i*2,88,466+i*2,88+i*2,475+i*2,95+i,481+i*3,98,481+i*3,101,485+i*3,108,494+i*3,111,507+i*3,100];
      wire(pts,'#0d1616',2);wire(pts,['#5c6048','#745335','#313e33'][i])
    }
    glow(523,90,49,39,'#52b17b29');
    cabinet(c,498,55,52,54,94);
    b(501,58,45,46,'#35443d');b(501,58,45,15,'#14231f');b(501,73,45,1,'#8a8864');
    label('SIGNAL',524,59,'#efdfb6',true);label('LOCATOR',524,66,'#efdfb6',true);
    for(let i of [502,544]){p(i,59,'#8d9277');p(i,71,'#8d9277')}
    b(502,76,33,22,'#697461');b(502,75,33,22,'#121c1a');b(503,76,31,20,'#21342a');
    b(504,77,29,18,'#071814');b(505,77,27,18,'#10342a');
    for(let y of [81,92]){
      disc(541,y+1,4,'#1d2822');disc(541,y,4,'#868566');disc(541,y,3,'#111b19');disc(541,y,2,'#44483a');
      b(541,y-3,1,3,'#fbd692')
    }
    b(502,99,44,5,'#1a2723');for(let i=0;i<10;i++)b(514+2*i,100,1,3,'#4e5e50');
    for(let x of [504,539,542])b(x,100,2,2,'#a4a080');
    fade(546,77,1,22,'#969272','#464d39');
    for(let i=0;i<16;i++)b(497+rand(49),47+rand(5),1,1,'#413e2c7a');
  }

  function live(c,t,locked=false){
    const {b,p,line,glow,disc,rand}=paint(c,88);
    // Backlit VU needles, capstans, intermittent pilot lamps.
    for(let i=0;i<2;i++){
      const x=270+12*i,y=75;
      line(x,y,x+Math.sin(2*t+i+Math.sin(t*5+i))*2,y-3,'#603627');
      glow(x,y,9,7,'#f0aa3e22')
    }
    for(let x of [308,320]){
      disc(x,77,5,'#0c1618');disc(x,77,4,'#919680');
      for(let j=0;j<3;j++){
        let a=t*(x===308 ? .94 : 1.13)+j*tau/3;disc(x+2.6*Math.cos(a),77+2.6*Math.sin(a),1,'#26332e')
      }
      disc(x,77,1,'#18231c');p(x,77,'#d0cbac')
    }
    for(let [x,y,tint,active] of [[324,101,'#b0e18a',true],[367,72,'#95efaf',Math.sin(t*4.3)>-.7],[367,74,'#e69b4c',Math.sin(7*t)>.1],[286,91,'#fe8251',true],[506,101,locked?'#ffb355':'#9de48a',true]]){
      b(x,y,2,1,active?tint:'#454d38');if(active)glow(x+1,y,5,4,tint+'55')
    }
    for(let j=0;j<6;j++)b(505,78+3*j,27,1,'#5a95572e');
    for(let j=0;j<5;j++)b(506+j*6,78,1,16,'#70bc811f');
    const light=locked?'#ffc574':'#9cffb1';
    let previousY;
    for(let x=0;x<27;x++){
      const y=86+Math.sin(x*.45+t*1.7)*1.25+Math.cos(x*.7-t)*.66-(x===13?5:x===14?3:x===15?-3:0);
      b(x+505,y,1,2,'#5adf8177');if(x)line(x+504,previousY,x+505,y,light);else p(x+505,y,light);previousY=y
    }
    let scan=Math.floor(t*7%26);b(505+scan,78,1,16,'#b1fd9944');
    glow(518,85,25,22,'#68e89642');glow(518,86,17,13,'#7bf48a26');glow(520,115,41,21,'#65e89a21');
    for(let i=0;i<46;i++){let x=509+rand(19);b(x,111+rand(12),rand(5)+1,1,'#7edd9120')}
    for(let [x,y] of [[49,20],[129,43],[200,72],[422,71],[621,71]]){
      for(let i=0;i<5;i++)p(x+rand(23)-11+Math.sin(t*.6+i)*2,y+5+((rand(24)+t*(.65+i*.05))%25),'#f4dea04d')
    }
  }
  return {anchors, floor, background, chassis, live, paint};
})();

