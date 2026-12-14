'use strict';

// Station coordinates are the original 434 × 286 pixel floor plan.
// Paint static light and texture once, separately from the movable actors.
function createStationArt(room,shade){
  const rand=random(62781),n=k=>Math.floor(rand()*k);
  const r=(c,x,y,w=1,h=1)=>rect(room,c,x,y,w,h);
  const p=(c,...points)=>poly(room,c,points);
  const l=(c,w,...points)=>line(room,c,w,points);
  const ink='#0b181d',steel='#8e9a90',rust='#935034',bone='#d2bd8c';
  const panes=[[43,42],[166,49],[300,55]];
  const drops=[];
  function gradient(y,end,start,finish){
    const fill=room.createLinearGradient(0,y,0,end);
    fill.addColorStop(0,start);fill.addColorStop(1,finish);return fill;
  }

  function concrete(){
    r('#0b1213',0,0,434,286);
    r(gradient(56,265,'#445050','#202e34'),18,53,398,216);
    // Cold, unevenly worn slabs. Keep the centre clear for tracing the four cables.
    for(let i=0;i<180;i++){
      const x=28+n(379),y=64+n(200),w=5+n(38);
      shade(room,x,y,w,Math.max(w*.6,5),n(2)?'#71948f14':'#060e1b31');
    }
    for(let x=28;x<408;x+=48){
      r('#0b161b77',x,62,1,202);r('#adbba31c',x+1,62,1,202);
    }
    for(let y=69;y<264;y+=32){
      r('#12232791',26,y,382);r('#b9c9b427',26,y+1,382);
      for(let x=28;x<406;x+=48){
        r('#0e191d8a',x+2,y+2,1,1);r('#8f96884d',x+2,y+3);
        for(let i=0;i<6;i++)r('#19212163',x+n(37),y+n(4)-2,1+n(5));
      }
    }
    for(let i=0;i<2700;i++){
      const x=26+n(378),y=63+n(199);
      r(['#bbbda825','#0f151c35','#76918a17','#08162025'][n(4)],x,y,n(8)?1:2+n(5));
    }
    for(const [x,y,d] of [[47,107,1],[68,218,1],[368,99,-1],[328,215,-1],
      [160,251,1],[47,158,1],[257,253,1],[396,176,-1],[238,86,1]]){
      const crack=[[x,y]];
      let a=x,b=y;
      for(let i=0;i<6;i++){
        a+=d*(2+n(7));b+=n(9)-4;
        crack.push([a,b]);
        if(i===2)l('#151b1cba',1,[a,b],[a+3*d,b-4],[a+2*d,b-7],[a+6*d,b-10]);
      }
      line(room,'#aba78d45',1,crack.map(([u,v])=>[u,v+1]));
      line(room,'#0b151ada',1,crack);
    }
    // Old paint marking the equipment footprint, partly worn away.
    for(const [x,y,w,h] of [[30,69,65,41],[305,63,64,33],[114,212,59,48],[354,134,52,45],[177,111,96,48]]){
      for(const dx of [0,w])for(const dy of [0,h]){
        const a=x+dx,b=y+dy;
        r('#c19550a3',a-(dx?8:0),b,10,2);
        r('#be99588f',a,b-(dy?5:0),2,7);
        for(let i=0;i<6;i++)r('#3239329c',a+(dx?-1:1)*n(9),b+n(2),1+n(2));
      }
    }
    // Sunken conduit runs with slotted steel cover plates.
    for(const [x,y,w] of [[29,127,95],[194,205,89],[332,255,73],[274,116,132],[28,245,65]]){
      r(ink,x,y,w,6);r('#4b5752',x,y,w,4);r('#647269',x,y,w);
      for(let i=2;i<w-3;i+=3)r('#152227',x+i,y+1,2,3);
      for(let i=0;i<w-4;i+=23){
        r('#344342',x+i,y,4,5);r(steel,x+i+1,y+1);
      }
    }
    for(const [x,y,w] of [[68,84,40],[161,227,49],[368,157,49],[364,231,53],
      [224,151,72],[123,85,40],[343,72,49]]){
      shade(room,x,y,w,w*.6,'#091317ba');
    }
    for(const [x,y,w] of [[215,128,95],[62,216,54],[114,58,47],[264,52,40]]){
      shade(room,x,y,w,w*.78,'#bd6e2c43');
      shade(room,x,y,w*.52,w*.36,'#ffb35536');
    }
    // Cool streaks reflected across the wet stone between the workbenches.
    for(const [x,y,w,h] of [[67,90,34,32],[172,146,23,52],[280,98,39,41],[324,186,55,47],[98,185,24,52]]){
      shade(room,x,y,w,h,'#4c94a04c');
      for(let i=0;i<55;i++){
        const a=n(w*2)-w,b=n(h*2)-h;
        if((a/w)**2+(b/h)**2<1)r('#9dc8bc1d',x+a,y+b,2+n(10));
      }
    }

    r(gradient(13,60,'#192529','#435355'),15,12,404,48);
    r('#243d3c',22,42,390,16);r('#6c7666',22,42,390);
    for(let x=24;x<414;x+=19){
      r('#1926296c',x,19,1,39);
      for(let i=0;i<8;i++){
        const a=x+n(14),b=17+n(33);
        r('#111b206b',a,b,1+n(3),1+n(10));
        r('#95957558',a,b,1+n(2));
      }
    }
    for(const y of [54,57]){
      r(ink,20,y,394,4);r(y===54?'#875239':'#464d43',21,y,392,2);
      r(y===54?'#b18359':'#777866',22,y,390);
      for(let x=31;x<410;x+=34){r(ink,x,y,3,3);r(steel,x,y,2);}
    }
    r('#0a181d',15,10,404,5);r('#657368',18,12,398);
    for(const x of [16,408]){
      r(ink,x,16,11,249);
      r('#364545',x+1,17,8,246);
      for(let i=0;i<2;i++){
        const a=x+1+4*i;
        r(ink,a,19,4,244);r(i?'#6a4532':'#4b5b58',a,18,3,244);
        r(i?'#976748':'#748783',a,18,1,244);
        for(let y=24;y<261;y+=33){
          r('#121d20',a-1,y,5,5);r('#797768',a,y,4,2);r('#b0a47e',a,y,3);
        }
      }
      for(let i=0;i<7;i++){
        const y=30+34*i;
        r('#111b21',x-1,y,13,9);r('#444e46',x,y,11,6);
        for(const a of [x+1,x+8])r(steel,a,y+2,2);
      }
    }
    r('#101e22',15,263,404,12);r('#495954',18,263,399,2);
    for(let x=20;x<417;x+=8)r('#303b39',x,266,6,6);
    r('#0a1217',15,270,404,6);
    for(let y of [266,269]){
      r('#673d30',18,y,398,3);r('#9a6847',18,y,398);
      for(let x=22;x<411;x+=31){r(ink,x,y,4,4);r('#77725c',x,y,4);}
    }
    r(gradient(253,277,'#070d1500','#080f14e6'),14,253,406,24);
    for(const x of [26,406])shade(room,x,258,65,90,'#080e17a1');
  }

  function windowGlass(x,w){
    const pane=Math.floor((w-6)/3);
    r('#09181f',x-4,17,w+8,35);
    r('#58645d',x-2,19,w+4,29);
    r('#192e33',x-1,20,w+2,27);
    for(let i=0;i<3;i++){
      const a=x+2+i*(pane+1);
      r(gradient(22,45,'#adcdc4','#446776'),a,22,pane,23);
      room.save();room.beginPath();room.rect(a,22,pane,23);room.clip();
      for(let j=0;j<7;j++){
        const b=a+n(pane),y=22+n(16),c=j<4?'#507479':'#254a50';
        r(c,b,y,1,45-y);
        for(let k=1;k<7;k++){
          const d=Math.ceil(k*.9);
          p(c,[b,y+k*2-2],[b-d,y+3+k*2],[b+1,y+2+k*2],[b+1+d,y+3+k*2]);
        }
      }
      for(let k=0;k<8;k++)r('#c7e6d677',a+n(pane),23+n(19),1,1+n(3));
      p('#defff125',[a,22],[a+pane,22],[a+1,40]);
      room.restore();
      for(let k=0;k<5;k++)drops.push([a+1+n(pane-3),rand(),.18+rand()*.32]);
      r('#a3b8a8',a,22,pane);
      r('#6a8a82',a-1,23,1,21);
    }
    r('#192c33',x,33,w,3);r('#5e7873',x,33,w);
    r('#84958b',x-3,45,w+6,2);r('#1b2c2d',x-4,47,w+8,3);
    for(let i=0;i<10;i++)r('#344b47',x+n(w-2),45,2);
    shade(room,x+w/2,36,w*.84,34,'#86d2d63c');
    for(let i=0;i<3;i++){
      const a=x+2+i*(pane+1),b=a+pane;
      p(gradient(48,143,'#93d1dc5c','#b2e8de00'),[a,59],[b,59],[b-40,143],[a-46,143]);
      p(gradient(22,108,'#b3e8e73d','#c3fff300'),[a+3,23],[b-2,23],[b-35,108],[a-34,108]);
    }
  }

  function weather(g,t){
    if(reducedIntroMotion)return;
    for(const [x,phase,speed] of drops){
      const y=23+Math.floor(((t*speed+phase)%1)*22);
      if(y<32||y>35&&y<44){
        rect(g,'#c7e7e384',x,y,1,1);rect(g,'#c7e7e349',x,y+1,1,1);
      }
    }
    g.save();
    for(let i=0;i<38;i++){
      const phase=t*.11+i*17.6;
      g.globalAlpha=.36*(.5+.5*Math.sin(phase*3));
      const [x,w]=panes[i%3];
      const y=48+(i*31+t*3)%68;
      rect(g,'#daf1d4',x+(i*13)%w+3*Math.sin(phase)-(y-42)*.42,y,1,1);
    }
    g.restore();
  }
  // Small enamel and stamped metal legends. Draw on the pixel grid at any zoom.
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757'];
  function number(g,x,y,text,c){
    for(const k of text){
      for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(digits[k][j]&(4>>i))rect(g,c,x+i,y+j,1,1);
      x+=4;
    }
  }

  function rearWall(){
    // Flexible looms alongside the conduit tray.
    for(const a of [43,159,307]){
      l(ink,2,[a-8,16],[a-4,20],[a+9,21],[a+20,17],[a+25,14]);
      l('#ad7249',1,[a-8,15],[a-4,19],[a+9,20],[a+20,16],[a+25,13]);
    }
    for(const [x,w] of panes)windowGlass(x,w);
    // Heavy steel door. Use the same jamb on the return visit.
    r(ink,369,15,41,48);r('#595e52',371,17,37,44);
    r('#152328',374,19,31,42);r('#334947',376,20,27,39);
    r('#849487',377,21,25);r('#1c302f',379,24,21,20);
    r('#435d56',380,25,19,17);
    for(let i=0;i<33;i++)r('#192a2b47',381+n(15),26+n(15),1+n(3));
    r('#152729',378,46,23,9);r('#666d5e',379,47,21,7);
    for(let i=0;i<9;i++)r('#272e2c70',379+n(18),47+n(7),2);
    for(const a of [372,405])for(let y=21;y<58;y+=7)r('#aa9c78',a,y,2,2);
    for(const y of [26,44]){r('#0e191a',375,y,5,6);r('#9f8560',376,y,2,5);}
    r('#0c171c',395,35,5,9);r('#ba8b52',396,36,3,6);r('#e5c181',392,37,7,2);r('#322a24',397,40);
    r('#788277',373,60,33);r('#122126',373,61,33,2);
    for(let i=0;i<7;i++)l('#ae8444',2,[374+i*5,62],[372+i*5,65]);
    // A pinboard with torn sheets and the original sixteen-column poster.
    r('#111b1c',243,26,40,28);r('#6c4933',244,26,38,26);
    r('#ad7745',244,26,38);r('#342724',245,28,36,23);
    r('#967552',246,31,6,13);r('#898369',273,29,6,19);
    p('#d4bd87',[249,29],[277,28],[277,48],[274,50],[250,49]);
    r('#694d33',251,31,22);r('#997847',253,32,14);
    for(let j=0;j<3;j++){
      r('#907952',251,35+4*j,23,3);
      for(let i=0;i<16;i++){
        r(stationPatterns.poster[j].includes(i+1)?'#35261c':'#bea273',253+i+Math.floor(i/4),35+j*4,1,2);
      }
    }
    for(const a of [250,274])r('#813221',a,29,2,2);
    r('#ebddaa',252,48,13);
    // Salvaged inspection lamp over the clue.
    r(ink,246,19,32,6);r('#62634e',247,19,30,3);
    r('#ffbf63',248,22,28,2);r('#fff1bd',249,22,26);
    p(gradient(23,61,'#ffb85455','#ef872400'),[248,24],[276,24],[290,61],[232,61]);
    shade(room,262,34,32,28,'#ffac542d');
    for(const x of [36,146,304,365]){
      r(ink,x-4,13,9,5);r('#ab7c46',x-3,16,7,2);r('#ffe595',x-2,17,5);
      shade(room,x,18,14,14,'#f5893b5c');
    }
    // A few long-faded inspection marks and fasteners.
    for(let x=28;x<408;x+=39){
      r('#192724',x,12,2,2);r('#998461',x,12);
    }
  }

  function cables(){
    const runs=[
      [[191,133],[183,134],[166,131],[156,106],[135,98],[117,107],[88,105],[84,95]],
      [[253,140],[274,146],[296,132],[315,126],[340,136],[355,132],[365,151]],
      [[222,124],[224,113],[238,92],[260,88],[281,95],[304,91],[322,81]],
      [[203,144],[183,153],[165,169],[143,174],[135,185],[139,204],[142,220]]
    ];
    room.save();
    room.lineJoin='round';room.lineCap='round';
    for(const [k,path] of runs.entries()){
      const trace=()=>{
        room.beginPath();room.moveTo(...path[0]);
        for(let i=1;i<path.length-1;i++){
          const [x,y]=path[i],[u,v]=path[i+1];
          room.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
        }
        room.lineTo(...path.at(-1));
      };
      for(const [dy,w,c] of [[2,4,'#080e16a6'],[0,3.4,'#0b141a'],[-.65,1.3,['#986448','#997b45','#7e5338','#657a72'][k]]]){
        room.save();room.translate(0,dy);trace();room.lineWidth=w;room.strokeStyle=c;room.stroke();room.restore();
      }
    }
    room.restore();
    for(const [x,y,vertical] of [[106,105],[174,132],[233,100,true],[287,92],[158,170],[137,196,true],[307,130],[348,134]]){
      const w=vertical?6:3,h=vertical?3:6;
      r('#172227',x-w/2,y-h/2,w,h);r('#aa946b',x-w/2,y-h/2,w-1,h-1);
      r('#544637',x-w/2,y-h/2+1,w-1,h-2);
    }
  }

  function traces(){
    // Service notes, a roll of wire, cold coffee and greasy handprints.
    const dice=random(301),pick=k=>Math.floor(dice()*k);
    for(const [x,y] of [[48,115],[201,185],[382,193],[268,80],[295,218],[88,249],[117,186]]){
      for(let i=0;i<2+pick(2);i++){
        const a=x+pick(14),b=y+pick(7),d=i%2?1:-1;
        p('#0a181abc',[a,b],[a+9,b+d],[a+8,b+7],[a,b+7]);
        p(i%2?'#95907a':'#b09f7c',[a,b],[a+8,b+d],[a+8,b+5+d],[a,b+5]);
        for(let j=0;j<2;j++)l('#5a5544',.8,[a+1,b+1+j*2],[a+6,b+1+d+j*2]);
      }
    }
    for(const [x,y] of [[108,230],[393,117],[188,78],[112,151],[346,245]]){
      shade(room,x,y,15,7,'#15181766');
      for(let k=0;k<16;k++){
        const a=x+pick(20)-10,b=y+pick(10)-5;
        r('#211d1a70',a,b,1+pick(3));
      }
    }
    for(const [a,b] of [[93,233],[171,232]]){
      l(ink,2,[a-6,b],[a+3,b],[a+8,b+3],[a+7,b+8],[a+2,b+9],[a-1,b+5],[a+1,b+2],[a+12,b+3]);
      l('#946745',.8,[a+2,b+9],[a-1,b+5],[a+1,b+2],[a+12,b+3]);
    }
    for(const [x,y,colour] of [[92,232,'#684734'],[170,229,'#444a3a']]){
      r('#182123',x,y,9,8);r(colour,x+1,y+1,7,5);r('#afa584',x+2,y,5);
      r('#111b1b',x+3,y,3);r('#848575',x+1,y+1,1,6);
    }
    r('#473928',109,62,4,3);r('#beaa89',109,62,3);r('#442e22',110,62);
  }

  function entrance(){
    const x=365,y=227;
    shade(room,x,y,53,35,'#201e1bc9');
    shade(room,x,y,40,30,'#dc823955');
    // Concrete lip, exposed aggregate and tangles of bent reinforcing bar.
    const mouth=[[345,220],[353,214],[370,213],[378,217],[386,221],[385,232],[374,239],[353,236],[344,229]];
    poly(room,'#181e1c',mouth.map(([a,b])=>[x+(a-x)*1.21,y+(b-y)*1.3]));
    poly(room,'#645444',mouth);
    p('#0c1a21',[346,222],[355,217],[373,216],[383,223],[378,233],[359,235],[346,230]);
    p('#030b10',[349,225],[360,219],[375,220],[382,227],[372,234],[355,232]);
    for(let i=0;i<86;i++){
      const a=i*2.4,t=1+rand()**3*.9;
      const u=x+Math.sin(a)*22*t,v=y+Math.cos(a)*13*t;
      const w=t>1.3?1+n(2):2+n(4);
      r('#121c1d',u-1,v+1,w+1,2);
      r(['#746452','#73523b','#50493d','#434841'][n(4)],u,v,w,2);
      r('#b0976b',u,v,w-1);
    }
    for(let i=0;i<4;i++){
      const a=355+i*2;
      l('#83422f',1,[a,214],[a-2,211],[a+2,208]);
    }
    for(const a of [357,370]){
      l(ink,4,[a,234],[a+2,216]);
      l('#667879',2,[a,233],[a+2,216]);
      l('#c7ad79',1,[a-1,231],[a+1,217]);
    }
    for(let i=0;i<3;i++){
      l(['#b2ae8d','#657372','#36494c'][i],2,[359-i,218+i*5],[371-i,219+i*5]);
    }
    l('#836d50',2,[349,232],[356,236],[371,238],[378,235]);
    // Bootprints leading away from the shaft and wet dirt thrown off the shovel.
    for(let i=0;i<11;i++){
      const a=339-i*6,b=229-i*3+(i%2?2:-2);
      r('#15191b93',a,b,3,2);r('#161b1c99',a+4,b+1,2,2);
      r('#90765763',a,b+2,3);
    }
    l('#101a1d',4,[389,235],[401,253]);l('#b3804d',2,[389,234],[401,251]);
    p('#68736e',[396,249],[402,245],[407,252],[405,256],[401,255]);
    l('#b2ac90',1,[397,248],[401,247],[405,253]);r('#a5653d',386,232,6,3);r(ink,387,233,3);
    // Portable inspection lamp, independent of the four power feeds.
    room.save();room.translate(-14,-4);
    r(ink,330,208,10,12);r('#825137',331,207,8,11);
    r('#2c2620',332,208,6,3);r('#ec963b',332,211,6,6);r('#fff3bc',333,211,4,5);
    for(const a of [332,337])r('#49392c',a,210,1,7);
    r('#30271e',331,213,8);
    shade(room,335,214,39,26,'#ed903250');shade(room,335,214,13,11,'#ffbc5f65');room.restore();
  }
  function fixture(g,{x,y,w,h,type},index){
    const R=(c,a,b,u=1,v=1)=>rect(g,c,a,b,u,v);
    const L=(c,t,...q)=>line(g,c,t,q);
    const P=(c,...q)=>poly(g,c,q);
    const synth=type==='synth',bench=type==='bench',wood=bench||synth;
    const front=wood?'#653b2b':type==='scope'?'#345052':'#484e42';
    const edge=wood?'#c98651':'#819184';
    g.save();g.translate(x,y);
    shade(g,w/2,h+4,w*.62,8,'#040d13ce');
    P('#0a10189f',[0,h-2],[w,h-2],[w+7,h+11],[9,h+11]);
    for(const a of [2,w-6]){
      R('#071319',a-1,h-1,6,6);R('#50544a',a,h,3,4);R('#161e1c',a-1,h+3,6,2);
    }
    R('#0c171c',0,0,w,h+1);R(front,1,1,w-2,h-3);
    P(wood?'#815036':'#526562',[0,0],[4,-7],[w-5,-7],[w,0]);
    L(edge,1,[0,0],[4,-7],[w-6,-7]);
    R(edge,1,0,w-2);R('#100e1489',w-4,0,3,h-2);
    R('#161e20',1,h-3,w-2,2);
    for(let i=0;i<32;i++)R(i%2?'#171a1659':'#c3b08745',2+n(w-6),n(h-4),1+n(3));
    const knob=(a,b,c)=>{
      R('#0c171b',a-1,b,5,4);R('#070e11',a,b-1,3,6);
      R('#56615c',a,b,3,3);R(c,a,b,3);R('#ded1a6',a+1,b,1,2);
    };
    const vent=(a,b,len,rows)=>{
      R('#0c1416',a,b,len,rows*2+1);
      for(let j=0;j<rows;j++)R('#59645c',a+1,b+j*2,len-2);
    };
    if(synth){
      // Walnut cheeks, bridge with meters and a lowered bed of step switches.
      P('#201d1c',[1,6],[7,-13],[w-7,-13],[w-1,6],[w-1,14],[1,14]);
      P('#424f4e',[5,5],[9,-11],[w-9,-11],[w-4,6]);
      R('#222d30',6,-8,w-12,16);R('#919581',9,-11,w-18);
      R('#0e191d',6,10,w-12,4);R('#94542d',6,12,w-12);
      for(const a of [2,w-7]){
        R('#512c20',a,1,5,15);R('#ad6940',a,1,4,11);R('#d49456',a,1,1,10);
        const d=a===2?5:-5;
        L('#98522c',4,[a+2,1],[a+2+d,-11]);L('#e09553',1,[a+1,1],[a+1+d,-11]);
      }
      R('#0e1518',8,-9,16,8);number(g,11,-8,'278','#e4b468');
      for(const a of [26,39]){
        R(ink,a,-9,12,8);R('#a89368',a+1,-8,10,5);
        for(let i=0;i<5;i++)R('#504637',a+2+i*2,-8);
        L('#4e3825',1,[a+6,-3],[a+4,-7]);
      }
      for(let i=0;i<3;i++)knob(54+i*5,-8,i===2?'#eb8a50':bone);
      R('#10181b',15,0,51,9);
      for(let j=0;j<3;j++){
        R(['#b67144','#8b8b68','#698376'][j],9,1+j*2,4);
        for(let i=0;i<16;i++)R(i%4===0?'#80816a':'#485350',17+i*3,1+2*j,2);
      }
      R('#1c2423',9,14,w-18,8);R('#574939',11,15,32,5);
      for(let i=0;i<14;i++)R('#101819',13+i*2,15,1,5);
      for(let i=0;i<4;i++){R('#515947',47+i*5,15,4,5);R('#a9956a',48+i*5,16,2);}
      for(const a of [4,w-6])R('#d5b97e',a,17,2,2);
      shade(g,33,1,47,22,'#f8b15729');
    }else if(bench){
      R('#51392c',3,4,w-6,h-9);R('#152126',4,6,w-8,h-10);
      R('#926342',6,6,16,h-11);
      for(let b=7;b<h-6;b+=5){R('#31231d',6,b+3,16);R('#c7935a',11,b+1,6);}
      R('#363e38',25,h-11,13,6);R('#716c50',25,h-11,13);R('#a7936e',29,h-9,6,2);
      L(ink,2,[w-7,1],[w-5,6],[w-8,h-6],[w-12,h-5],[w-14,4]);
      R('#9d6c44',2,1,w-4,2);
    }else{
      // Separate power toggle and stamped number for each connected cabinet.
      R('#161f21',2,2,w-5,h-6);R('#48514a',3,3,w-7,h-8);
      R('#62685a',3,3,w-7);
      R('#222f2e',4,4,24,15);
      if(type==='scope'){
        R('#768984',5,5,23,13);R('#152728',6,6,21,11);
        R('#1d3434',7,7,19,9);
        vent(5,19,21,1);
      }else{
        R('#101817',5,5,21,11);R('#92876a',6,6,19,8);
        R('#baa779',7,7,17,5);
        for(let i=0;i<8;i++)R(i>5?'#894f39':'#504c38',8+2*i,7+(i===0||i===7?1:0),1,i%3===0?2:1);
        L('#735a3a',1,[8,11],[11,9],[19,9],[22,11]);
        R('#403628',14,12,3,2);
        vent(5,17,21,Math.floor((h-20)/2));
      }
      for(let i=0;i<3;i++)knob(w-19+5*i,6,i===0?'#dd854a':bone);
      R('#19201e',w-15,12,11,4);
      R('#c19054',w-19,13,3,6);R('#261f19',w-18,14,1,4);
      R(ink,w-11,16,7,4);R('#724437',w-9,17,4,2);
      if(index){
        R('#211e1a',w-11,-6,8,7);number(g,w-9,-5,String(index),'#dbbd7d');
        R('#c28c4c',w-22,17,4,2);
      }
      // Different silhouettes for each receiver: coils, fins and a strapped transformer.
      if(index===1||index===3){
        for(let a=7;a<=20;a+=6){
          R('#1b2526',a,-10,5,8);R('#55483b',a+1,-9,3,6);R('#a78a5a',a+1,-9,2,2);
          R('#948767',a,-4,5);
        }
        R('#1a2222',25,-9,9,7);R('#656955',25,-9,8);R('#847455',29,-8,1,6);
      }else{
        for(let a=6;a<w-15;a+=3)R('#172729',a,-5,2,4);
        if(index===2){
          R('#1a2629',9,-11,22,10);R('#70674c',10,-10,20,7);
          for(let a=11;a<30;a+=3)R('#322f23',a,-10,2,7);
        }
      }
      for(const a of [1,w-3])for(const b of [2,h-4])R('#b7b08a',a,b,2);
    }
    g.restore();
  }

  function lamp(g,x,y,w){
    // Crooked arm bolted to the rear corner of the bench.
    line(g,ink,2,[[x+2,y],[x,y-9],[x+10,y-14],[x+13,y-12]]);
    line(g,'#89806a',1,[[x+1,y],[x-1,y-9],[x+10,y-15]]);
    poly(g,'#1b2b26',[[x+7,y-10],[x+10,y-14],[x+15,y-14],[x+19,y-10]]);
    rect(g,'#82927b',x+11,y-14,5,1);
    rect(g,'#e5a450',x+8,y-10,11,2);rect(g,'#fff3af',x+9,y-10,9,1);
    const fill=g.createLinearGradient(0,y-9,0,y+23);
    fill.addColorStop(0,'#ffb14275');fill.addColorStop(1,'#ffb14200');
    poly(g,fill,[[x+8,y-9],[x+18,y-9],[x+w-7,y+24],[x+2,y+24]]);
    shade(g,x+14,y-7,17,13,'#ffaf464c');
  }
  function hatch(g,x,y,lift){
    // Hinges along the far edge. The lid passes through vertical and
    // exposes its underside continuously, using the existing motor timing.
    const R=(c,a,b,w,h)=>rect(g,c,x+a,y+b,w,h);
    shade(g,x,y+4,35,18,'#061012bc');
    poly(g,'#151c1c',[[x-22,y-11],[x+21,y-11],[x+25,y+11],[x-25,y+11]]);
    poly(g,'#595448',[[x-21,y-10],[x+20,y-10],[x+24,y+10],[x-24,y+10]]);
    poly(g,'#070e12',[[x-18,y-8],[x+17,y-8],[x+20,y+8],[x-21,y+8]]);
    for(let i=0;i<5;i++){
      const span=19-i*2;
      R(['#9b7952','#765c41','#493c30','#302b26','#1f201f'][i],-span,6-i*3,span*2,2);
    }
    const edge=-8+Math.round(16*Math.cos(lift*Math.PI));
    const radius=lift<.5?21:17;
    poly(g,lift<.5?'#495654':'#39423b',[[x-18,y-8],[x+17,y-8],[x+radius,y+edge],[x-radius,y+edge]]);
    const top=Math.min(-8,edge),h=Math.abs(edge+8);
    if(h>4){
      R('#26312e',-16,top+2,32,h-3);
      R('#525d50',-15,top+3,30,h-5);
      for(const a of [-12,10])R('#333d38',a,top+2,2,h-3);
      if(h>9){
        R('#24241d',-5,top+Math.floor(h*.5),10,4);
        R('#b4a47b',-4,top+Math.floor(h*.5),8,1);
      }
    }
    R('#afa284',-radius,edge,radius*2,1);
    for(const a of [-14,8]){R('#1b2422',a,-11,6,4);R('#ac8460',a,-10,5,1);}
    for(let i=0;i<10;i++)R('#bd8d49',-20+i*4,9,2,2);
    if(lift>.2)shade(g,x,y+2,24,10,'#ee94462b');
  }

  function litPanel(g,p,active,steps,head){
    g.save();
    g.translate(p.x,p.y);
    const R=(c,x,y,w,h)=>rect(g,c,x,y,w,h);
    if(p.type==='rack'){
      if(p.w<52){
        for(let a=7;a<=20;a+=6){
          R('#e48340',a+1,-9,2,4);R('#ffe98b',a+1,-7,2,2);
          shade(g,a+2,-7,7,9,'#ff833756');
        }
      }
      R('#fed280',6,6,19,8);R('#ffe8a3',7,7,17,5);
      for(let k=0;k<8;k++)R(k>=6?'#af3e20':'#775936',8+2*k,7,1,k%3===0?2:1);
      shade(g,15,11,18,14,'#ffb54540');
    }else if(p.type==='scope'){
      R('#183f3b',7,7,19,9);
      for(let a=8;a<26;a+=4)R('#3c7162',a,7,1,9);
      for(const b of [8,11,14])R('#3c7162',7,b,19,1);
      shade(g,16,11,23,17,'#56e8ae43');
    }else if(p.type==='synth'){
      R('#211d18',8,-9,16,8);number(g,11,-8,'278','#ffbc59');
      for(const a of [26,39]){
        R('#ffd27a',a+1,-8,10,5);
        for(let i=0;i<5;i++)R('#66422d',a+2+i*2,-8,1,1);
        const on=active&&(a===26?steps[0][head]||steps[1][head]:steps[2][head]);
        line(g,'#482920',1,[[a+6,-3],[a+(on?9:3),-7]]);
      }
      shade(g,36,-6,26,10,'#ffac473b');
    }
    g.restore();
  }

  return {concrete,rearWall,cables,traces,entrance,weather,fixture,lamp,hatch,litPanel};
}

// Two mechanical trigger indicators, driven by the sequencer's existing clock.
// No audio nodes or independent timers: the needles park when transport stops.
function stationMeters(canvas){
  const g=canvas.getContext('2d');
  const face=document.createElement('canvas');
  face.width=canvas.width;face.height=canvas.height;
  const f=face.getContext('2d');
  const levels=[0,0];
  const centres=[32,100];
  for(const x of centres){
    rect(f,'#070d0e',x-31,0,62,34);
    rect(f,'#69665b',x-30,1,60,32);
    rect(f,'#272523',x-29,2,58,30);
    const paper=f.createLinearGradient(0,3,0,31);
    paper.addColorStop(0,'#a7814e');paper.addColorStop(.24,'#edc576');
    paper.addColorStop(.62,'#ffe7a4');paper.addColorStop(1,'#c29b5d');
    rect(f,paper,x-28,3,56,28);
    for(let i=0;i<21;i++){
      const a=i*.072-.72;
      const tip=r=>[x+Math.sin(a)*r,33-Math.cos(a)*r];
      line(f,i>=16?'#b13118':'#533a24',i%5===0?1.5:1,[tip(22),tip(i%5===0?27:24)]);
      if(i>0)line(f,i>=16?'#b13118':'#533a24',1,[tip(22),[x+Math.sin(a-.072)*22,33-Math.cos(a-.072)*22]]);
    }
    rect(f,'#724223',x-23,21,4,1);rect(f,'#982e18',x+19,21,4,1);rect(f,'#982e18',x+21,19,1,5);
    rect(f,'#fff5b34a',x-27,5,54,2);
  }
  let previous=-1,dirty=true;
  return (audio,dt)=>{
    const step=audio.running?audio.playhead:-1;
    const edge=step!==previous;
    if(!edge&&!dirty)return;
    previous=step;dirty=false;
    g.drawImage(face,0,0);
    for(let i=0;i<2;i++){
      const hit=step<0?0:i===0?Number(audio.steps[0][step])*.72+Number(audio.steps[1][step])*.42:Number(audio.steps[2][step])*.84;
      levels[i]=reducedIntroMotion?hit:Math.max(edge?hit:0,levels[i]*Math.exp(-dt*5.2));
      if(levels[i]<.015)levels[i]=0;
      else if(!reducedIntroMotion)dirty=true;
      const a=Math.min(1,levels[i])*1.36-.68;
      const x=centres[i];
      line(g,'#352219',1.25,[[x,30],[x+Math.sin(a)*25,32-Math.cos(a)*25]]);
      rect(g,'#473125',x-5,28,10,3);rect(g,'#191919',x-3,27,6,3);
    }
  };
}
