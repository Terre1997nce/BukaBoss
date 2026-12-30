/* BukaBoss • Kampung to skyline. Original pixel art drawn on an integer grid. */
const Kampung = (() => {
  'use strict';
  const W=480,H=270, round=Math.round, floor=Math.floor, sin=Math.sin, cos=Math.cos;
  const ink='#392638', wood='#934934', paper='#fff1cf', mint='#43c99c', cocoa='#633443';
  const cl=v=>Math.max(0,Math.min(1,v));
  function mix(a,b,k) {
    const rgb=c=>parseInt(c.slice(1),16);
    const ca=rgb(a),cb=rgb(b);
    return '#'+[16,8,0].map(i=>round((ca>>i&255)*(1-k)+(cb>>i&255)*k).toString(16).padStart(2,'0')).join('');
  }
  const shade=(a,k)=>mix(a,k<0?'#241737':'#ffefd0',Math.abs(k));
  function dice(seed) {return n=>floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)}
  const layer=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
  let c, dusk=0, night=0, storm=0;
  function use(ctx){c=ctx;c.imageSmoothingEnabled=false}
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
  function box(x,y,w,h,col,b=ink){rect(x,y,w,h,b);rect(x+1,y+1,w-2,h-2,col)}
  function line(x,y,X,Y,col){
    x=round(x);y=round(y);X=round(X);Y=round(Y);
    const steps=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    c.fillStyle=col;
    for(let i=0;i<=steps;i++)c.fillRect(round(x+(X-x)*i/steps),round(y+(Y-y)*i/steps),1,1);
  }
  function oval(x,y,rx,ry,col) {
    c.fillStyle=col;
    for(let k=-ry;k<=ry;k++){
      const w=round(rx*Math.sqrt(Math.max(0,1-k*k/(ry*ry+.01))));
      c.fillRect(round(x)-w,round(y+k),2*w+1,1);
    }
  }
  // Scanline fills keep the outlines of furniture and floor tiles crisp.
  function poly(points,col,border){
    const ymin=Math.ceil(Math.min(...points.map(p=>p[1])));
    const ymax=Math.ceil(Math.max(...points.map(p=>p[1])));
    c.fillStyle=col;
    for(let y=ymin;y<ymax;y++){
      let l=Infinity,r=-Infinity;
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        if ((a[1]>y)!==(b[1]>y)){
          const x=a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]);
          l=Math.min(l,x);r=Math.max(r,x);
        }
      }
      if(r>=l)c.fillRect(round(l),y,round(r)-round(l)+1,1);
    }
    if(border)points.forEach((p,i)=>line(...p,...points[(i+1)%points.length],border));
  }
  const P=(u,v,z=0)=>[round(152+u*16-v*14),round(72+u*6+v*7-z)];
  function flat(u,v,w,d,z,col,b){
    poly([P(u,v,z),P(u+w,v,z),P(u+w,v+d,z),P(u,v+d,z)],col,b);
  }
  function block(u,v,w,d,z,h,col,b=ink){
    const at=(dx,dy,dz)=>P(u+dx,v+dy,z+dz);
    poly([at(w,0,h),at(w,d,h),at(w,d,0),at(w,0,0)],shade(col,-.31),b);
    poly([at(0,d,h),at(w,d,h),at(w,d,0),at(0,d,0)],shade(col,-.14),b);
    flat(u,v,w,d,z+h,col,b);
  }
  function glow(x,y,r,col,a) {
    c.save();c.globalAlpha*=a;c.globalCompositeOperation='screen';
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;
    c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function grad(x,y,w,h,a,b) {
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);
    c.fillStyle=g;c.fillRect(x,y,w,h);
  }
  const letters={
    A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',
    K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',
    U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247','!':'22202','?':'61202','0':'75557','1':'26227',
    '2':'71247','3':'71317','4':'55711','5':'74617','6':'64757','7':'71122','8':'75757','9':'75711'
  };
  function label(x,y,t,col,s=1){
    for(const ch of t){
      const rows=letters[ch];
      if(rows)for(let j=0;j<5;j++)for(let k=0;k<3;k++)if((+rows[j])&(4>>k))rect(x+k*s,y+j*s,s,s,col);
      x+=4*s;
    }
  }
  function sign(x,y,t,bg,col,s=1){
    const w=t.length*4*s+6;
    box(x-w/2,y,w,5*s+6,bg);rect(x-w/2+1,y+1,w-2,1,shade(bg,.45));label(x-w/2+4,y+3,t,col,s);
  }
  // Sky, tropical cloud banks and landmarks share the same sun and rain cycle.
  function weather(minutes,day){
    const dusk=cl(1-Math.min(Math.abs(minutes-1140)/100,Math.abs(minutes-421)/76));
    const night=Math.max(cl((minutes-1080)/111),cl((458-minutes)/88));
    const rainStart=[1170,930,1100,770][(day-1)%4];
    const rain=cl(Math.min((minutes-rainStart)/12,(rainStart+90-minutes)/12));
    return {dusk,night,rain};
  }
  function sky(env){
    ({dusk,night,rain:storm}=env);
    const skyTone=(a,b,n,r)=>mix(mix(mix(a,b,dusk),n,night),r,storm*.62);
    const top=skyTone('#4dbcef','#ce6682','#201952','#44547d'), low=skyTone('#fff7be','#ffb870','#904793','#a89caa');
    grad(0,0,W,110,top,low);rect(0,110,W,160,low);
    const rand=dice(96);
    if(night>.5)for(let i=0;i<70;i++)rect(rand(480),rand(62),1,1,'#ffffff88');
    const sx=night>.78?291:280,sy=21+dusk*20;
    glow(sx,sy,55,'#ffdda4',.8-storm*.7);
    oval(sx,sy,11,11,'#fff9d8');
    if(night>.78)oval(sx+5,sy-3,10,10,mix(top,low,sy/110));
    for(let i=0;i<11;i++){
      const x=rand(520)-20,y=23+rand(53);
      const a=skyTone('#fff9dd','#ffb293','#65508b','#8b8fae'),b=skyTone('#d4f8f7','#e98794','#493d78','#606589');
      for(let k=0;k<9;k++){
        const xx=x+rand(57),rr=rand(11)+3;
        oval(xx,y,rr+2,rr,a);oval(xx-2,y+3,rr+2,rr-1,b);
      }
      rect(x-16,y+9,84,2,b);rect(x+2,y+13,31,1,b);
    }
    for(let i=0;i<3;i++){
      const mode=skyTone(['#8ecace','#6fa8bd','#577f9e'][i],['#c1869f','#986d94','#735689'][i],['#5c4981','#393563','#2d2451'][i],'#697991');
      for(let x=-5;x<480;){
        const w=7+rand(16),y=66+17*i+rand(37);
        rect(x,y,w,167,mode);rect(x,y,w/3,165,shade(mode,.13));
        if(rand(2))rect(x+w/2,y-6,3,6,mode);
        for(let yy=y+4;yy<150;yy+=5)for(let xx=x+3;xx<x+w-1;xx+=4){
          const lit=rand(4)<2*night;
          rect(xx,yy,2,rand(2)+1,lit?'#ffdb83':shade(mode,-.19));
        }
        x+=w+rand(4);
      }
    }
    // Twin stepped spires and sky bridge.
    const steel=mix('#4c7490','#333168',night),silver=mix('#e2f7f2','#a3abf4',night);
    for(const x of [371,407]){
      const y=9;
      rect(x,y,1,17,steel);rect(x,y-1,1,2,'#ff5f50');
      for(let n=0;n<6;n++){
        const w=[2,4,6,8,10,12][n],yy=y+[10,16,22,31,48,68][n];
        rect(x-w-1,yy,2*w+3,128-yy,steel);
        for(let k=yy+2;k<125;k+=4){
          rect(x-w-1,k,2*w+3,1,silver);rect(x-3,k+1,w,1,'#86ccdc');
          if(night>.32)rect(x-w+2,k-1,w-1,1,'#ffe6a1');
        }
        rect(x-w+1,yy,2,123-yy,silver);rect(x+2,yy,1,120-yy,'#fefdef');
        rect(x+w-2,yy,2,120-yy,'#55749f');
      }
      if(night>.3)glow(x,52,26,'#8da8ff',.37);
    }
    box(380,66,18,6,silver,steel);line(381,80,389,71,steel);line(397,80,389,71,steel);
    // Menara KL with its observation deck and lit antenna.
    const light=mix('#f7ce91','#ff9990',night);
    rect(245,9,1,28,steel);rect(244,23,3,13,silver);rect(245,8,1,2,'#ff5b54');
    for(let k=0;k<4;k++)rect(245,12+k*3,1,1,'#f57b64');
    poly([[242,36],[248,36],[250,105],[240,105]],silver,steel);
    for(let i=0;i<5;i++)rect(234+i*2,35+i*3,23-4*i,3,i%2?steel:light);
    rect(236,32,19,3,steel);rect(240,30,11,2,silver);
    if(night>.3)glow(245,35,15,'#ff937d',night*.64);
    // Merdeka 118. Off-centre spire and folded glass facets.
    const blue=skyTone('#377cb0','#72528a','#323674','#526a96');
    const glass=skyTone('#62bbce','#da8d87','#445a97','#6592ab');
    const edge=skyTone('#cefbfd','#ffdc95','#82f5ff','#c5edf4');
    rect(334,3,1,27,blue);rect(333,12,2,21,steel);rect(334,2,1,2,'#ff5049');
    poly([[308,52],[334,21],[335,116],[308,116]],blue,steel);
    poly([[334,21],[345,59],[345,116],[334,116]],glass,steel);
    poly([[309,52],[332,25],[319,91]],glass);
    poly([[332,25],[320,91],[335,111]],shade(blue,-.24));
    poly([[309,53],[317,84],[309,104]],shade(glass,.25));
    for(let y=53;y<112;y+=4){
      line(310,y,331,y+4,'#c9ffff40');line(336,y+5,343,y+3,'#13265855');
    }
    for(const [x,y,X,Y] of [[308,52,334,21],[334,21,319,91],[308,52,319,91],[335,28,344,59],[334,22,334,98]])line(x,y,X,Y,edge);
    line(333,5,333,21,silver);
    // Exchange 106 and the illuminated crown.
    const gold=skyTone('#ffe1a3','#ffd77c','#ffda7e','#cbad9b');
    rect(431,46,26,80,blue);rect(431,47,8,77,glass);
    for(let x=432;x<457;x+=3)rect(x,50,1,66,'#bfeafa65');
    for(let y=54;y<118;y+=5){
      rect(431,y,26,1,steel);
      if(night>.4)rect(432+(y*7%15),y+1,6,1,gold);
    }
    box(430,33,28,18,glass,steel);
    for(let k=0;k<3;k++){
      const x=431+9*k;
      poly([[x,34],[x+4,46],[x+8,34]],gold);
      line(x,34,x+4,49,edge);line(x+4,49,x+8,34,silver);
    }
    rect(431,33,26,2,silver);rect(430,49,28,2,gold);
    if(night>.18){glow(443,42,22,'#ffc060',.55*night);glow(334,25,18,'#60ccff',.35*night)}
    rect(0,137,480,134,mix('#64a68c','#272c54',night));
  }
  // Jalur Gemilang with one pixel per stripe.
  function jalur(x,y){
    const navy='#112e74',gold='#ffdd38';
    box(x-2,y-2,32,18,'#fff5d5','#512c36');
    for(let i=0;i<14;i++)rect(x,y+i,28,1,i%2?'#fffef7':'#dc2138');
    rect(x,y,14,8,navy);
    oval(x+5,y+3,3,3,gold);oval(x+6,y+3,2,3,navy);
    rect(x+9,y+1,1,5,gold);rect(x+7,y+3,5,1,gold);rect(x+8,y+2,3,3,gold);
  }
  function bush(x,y,r,seed=1) {
    const rng=dice(seed+19),colors=['#27545c','#28705a','#4a995d','#8ac34f','#d0dc67'];
    for(let i=0;i<20;i++){
      const px=x+rng(r*2)-r,py=y+rng(r)-r/2,k=rng(4);
      const size=3+rng(5);
      oval(px,py,size,size-1,colors[0]);oval(px+1,py-2,size-1,size-2,colors[1+k%2]);
      rect(px-2,py-size,4,2,colors[2+k%2]);rect(px+1,py-size+1,2,2,colors[k===3?4:3]);
    }
  }
  function palm(x,y,h){
    for(let i=0;i<h;i++) {
      const dx=round(i*i/h*.12);
      rect(x+dx-2,y-i,5,1,'#55333c');rect(x+dx-1,y-i,3,1,i%6===0?'#814941':'#b76f44');
    }
    x+=h*.12;y-=h;
    for(let i=0;i<12;i++){
      const dir=i%2?1:-1,len=17+(i*7%15);
      for(let k=0;k<len;k++){
        const xx=x+k*dir,yy=y-sin(Math.PI*k/len)*(7+i%3*4)+k*(i%4/4-.3);
        rect(xx,yy,2,5+(k*i%4),'#184759');
        if(k%4)rect(xx,yy,2,4,i%3===0?'#8abd44':'#338365');
      }
    }
    oval(x,y,4,3,'#94703c');
  }

  const hairstyles=[
    // A swept fringe, a bob, a headscarf, a bun, curls, and a short side part.
    ['      xx  xxxx      ','    xxaaXXaaaaxx    ','  xxaaaaaaaaaaaax   ',' xaaahhhhaabbbaaax  ','xaahaaahaaabbbbaax  ','xaahaaaaaaabbbaaaax ','xaaaabbaabaaaabaaax ',' xbbbaaaabbabbbbaax ',' xbbbaabbb bbb  bbx ','  xbbab          bx ','  xbbb           bx ','  xbb             x ','  xb                '],
    ['        xxxxx       ','     xxxaaahaaxx    ','   xxaaaahhhhaaax   ','  xaaahaaahaaaaaax  ',' xaaaahaaaaaaaaaaax ',' xaaaaaaaaabbbbaaax ',' xaaaaabbbaaaabbaax ',' xaabaabb     bbbax ',' xaabbb         bax ',' xabb           bax ',' xab            bax ',' xaab           bax ',' xabb           bbx ',' xabb           bbx ','xaaaab         bbbaX','xaaaaab       bbbaax',' xbbbbb       bbbbx '],
    ['      xxxxxxxx      ','    xxhhhhaaaaxx    ','  xxaaaahhhhaaaaxx  ',' xaaahhaaaaaaaaaabx ',' xahaaaaaaaaaaaaabx ','xaahaaaabbbbbbaaabx ','xaahaaabb      abbx ','xaaaaabb        abx ','xaaaabb          bx ','xaaaaab          bx ','xaaaaab          bx ','xaaaaab          bx ','xaaaaabb         bx ','xaaabaab         bx ','xaaabaaab       bbx ','xaabaaabbb    bbbbx ',' xaabbbaaaabbbbbbx  ','  xaaaaabbbbaaaax   ','  xbaaaaaaabbbbbx   '],
    ['      xxxxxxxx      ','    xxaaaahhaaxx    ','  xxaaahhahhaaabx   ',' xaaaahaaaaaaaaabx  ',' xaahaaaabaaaaaaabx ','xaaahaaabbbaaaaaabx ','xaaaaaabb  bbaaaabx ','xaaababb     bbbabx ',' xaabbb         bbx ',' xabb            bx ',' xabb            bx ',' xbb             bx ','  xb                '],
    ['    xxx xxxxx xxx   ','  xxaaaxaaaaaxaaax  ',' xaaahhaahaaahhaaax ','xaahaahaahhaaaaaaax ','xaaahaaaaaaahaaaaaax',' xaaabaabaabaaabaaax','xaabaabbaaabbaabaax ','xaabbb  bbb bbb bbx ',' xaab            bx ',' xabb            bx ',' xbb              x ','  xb                '],
    ['       xxxxxxxx     ','    xxxaaaaaaaaxxx  ','   xaaaahhhaaaaahx  ','  xaaahhaaaaaaaabx  ',' xaaaahaaaaaaaabbx  ',' xaaaaaaaaabbbbaax  ',' xaaabaaabb    bbx  ',' xaaabbbb        x  ','  xabb           x  ','  xabb           x  ','  xbb            x  ']
  ];
  const faces=new Map();
  const skin=['#ffbb82','#d9895a','#ffc690','#ab5d45','#ed9b62','#ffc28e','#f0a26d'];
  const hair=['#412d3c','#482c39','#55c2a0','#602f39','#36283d','#472c3d','#944834'];
  const shirts=['#5ca4d8','#ed7857','#40c4a1','#9564b3','#ffbc40','#324f77','#f17a9f'];
  function face(id,hat) {
    const key=id+'-'+hat;
    if(faces.has(key))return faces.get(key);
    const off=document.createElement('canvas');off.width=32;off.height=32;
    const prev=c;use(off.getContext('2d'));c.translate(15,25);
    const n=id%7,style=[0,1,2,4,3,5,1][n],h=hair[n],s=skin[n];
    if(style===3){oval(-6,-18,6,6,ink);oval(-6,-18,5,5,h);rect(-10,-21,4,2,shade(h,.32));rect(-6,-17,6,2,'#f68167')}
    oval(0,-9,10,9,ink);oval(1,-8,9,8,ink);oval(1,-8,8,7,s);
    rect(-5,-10,14,6,s);rect(-5,-3,11,2,s);rect(-4,-1,10,1,shade(s,-.17));
    rect(-6,-13,13,3,shade(s,-.16));rect(-6,-5,4,2,'#ec785f');rect(7,-5,2,2,'#ec785f');
    rect(-4,-12,8,1,shade(s,.25));
    const palette={a:h,b:shade(h,-.3),h:shade(h,.29),x:ink,X:ink};
    hairstyles[style].forEach((row,j)=>[...row].forEach((v,i)=>{if(v!==' ')rect(i-10,j-19,1,1,palette[v])}));
    if(style!==2){oval(-8,-6,2,3,ink);oval(-8,-6,1,2,s);rect(-9,-6,1,1,'#c07055')}
    if(n===1||n===6){rect(-9,-4,2,2,'#ffd360');rect(-8,-12,3,1,'#efa66e')}
    if(hat==='songkok'){
      poly([[-10,-12],[-9,-21],[6,-23],[10,-21],[10,-13]],'#262338',ink);
      rect(-7,-19,2,5,'#4d4663');line(-8,-20,6,-22,'#655a76');
    }else if(hat&&hat!=='phones'){
      const col=hat==='cap'?'#344374':hat==='chef'?'#f74945':hat==='clean'?'#6bd7bb':hat==='goldLid'||hat==='goldCap'?'#ffb51c':'#18b8a1';
      oval(0,-13,11,9,ink);oval(0,-13,10,8,col);
      rect(-8,-15,15,4,col);rect(-9,-13,20,3,shade(col,-.27));rect(-9,-16,17,1,paper);
      rect(-6,-19,5,2,shade(col,.55));rect(-4,-20,6,1,shade(col,.6));
      if(hat==='lid'||hat==='goldLid'){box(-10,-11,5,7,'#145269');rect(-9,-10,2,3,paper);rect(-5,-14,16,1,ink)}
      else {box(-1,-13,15,3,col);rect(2,-18,3,4,'#ffdb6d')}
      rect(-4,-9,12,3,s);
    }
    if(hat==='phones'||hat==='goldLid'||hat==='goldCap'){
      // Kopi ears, a marigold band and a petrol-blue ear cushion are unique to the player.
      if(hat==='phones'){
        for(let j=0;j<=10;j++){
          const y=-21+round(j*j*.082);
          for(const d of [-1,1]){rect(j*d-1,y-1,3,5,ink);rect(j*d,y,1,3,'#ffbf16')}
        }
        rect(-6,-21,12,2,'#ffda31');rect(-4,-21,7,1,'#fff6b2');
      }else{rect(-8,-16,18,2,'#00817e');rect(-2,-20,4,8,'#fff3be')}
      for(const d of [-1,1]){
        poly([[d*10,-15],[d*9,-24],[d*3,-19]],'#ffba05',ink);
        rect(d*8,-21,1,3,'#ff833c');
      }
      rect(-12,-15,3,9,ink);rect(-11,-15,2,8,'#ffbc21');
      oval(-9,-8,5,6,ink);oval(-9,-8,4,5,'#ffc119');oval(-9,-8,3,4,'#006974');
      rect(-10,-10,3,4,'#26d5bb');rect(-10,-10,2,2,'#eaffc1');
    }
    c=prev;faces.set(key,off);return off;
  }
  const gestures={coffee:'cup',sip:'cup',rush:'!',jam:'!',stress:'!',doze:'Z',sleep:'Z',queue:'?',cheer:'heart',lunch:'meal',alarm:'!',steal:'!'};
  function bubble(x,y,what,t){
    x=round(x);y=round(y+sin(t*4)*1.4);
    rect(x-7,y-14,14,13,ink);rect(x-8,y-12,16,9,ink);rect(x-6,y-13,12,11,paper);
    rect(x-7,y-11,14,7,paper);rect(x-4,y-3,4,4,ink);rect(x-3,y-3,2,3,paper);
    if(what==='heart'){rect(x-4,y-10,3,4,'#f04155');rect(x+1,y-10,3,4,'#f04155');rect(x-3,y-9,6,4,'#f04155');rect(x-1,y-5,2,1,'#f04155')}
    else if (what==='cup') cup(x,y-5);
    else if (what==='meal')burger(x,y-5);
    else label(x-3,y-12,what,what==='!'?'#eb4848':'#42648d',2);
  }
  function cup(x,y){
    box(x+2,y-5,4,4,'#ffcf75');box(x-3,y-6,7,7,'#f9fcf4');rect(x-2,y-5,5,1,wood);
    rect(x-1,y-3,3,2,'#fc6d4a');
  }
  function burger(x,y){
    box(x-5,y-5,11,6,'#f59b40');rect(x-4,y-7,9,3,'#bb5632');rect(x-3,y-7,7,2,'#ffbe45');
    rect(x-4,y-4,9,1,'#98c43e');rect(x-4,y-3,9,2,'#743136');rect(x,y-6,2,1,'#fff6a6');
  }
  // Isolate the lead's silhouette before drawing furniture over their feet.
  // Only a small transparent sprite and its outline are composited, never the whole scene.
  const smallLayer=()=>Object.assign(document.createElement('canvas'),{width:64,height:72});
  const lead=smallLayer(),rim=smallLayer();
  function player(x,y,act,t,dir,opts){
    const dest=c;
    use(lead.getContext('2d'));c.clearRect(0,0,64,72);
    person(32,64,0,act,t,dir,{...opts,hero:false,lead:true,noBubble:true,
      suit:'#ffb513',hat:opts.ride?'goldLid':act==='cook'?'goldCap':'phones'});
    use(rim.getContext('2d'));c.clearRect(0,0,64,72);
    c.drawImage(lead,0,0);c.globalCompositeOperation='source-in';
    rect(0,0,64,72,'#fffde5');c.globalCompositeOperation='source-over';
    use(dest);
    const size=opts.ride||act==='cook'?1:1.125,w=64*size,h=72*size;
    const dx=round(x-w/2),dy=round(y-64*size);
    if(!opts.ride&&act!=='cook')oval(x,y,14,4,'#2c234554');
    for(const [u,v] of [[0,2],[2,0],[-2,0],[0,-2],[-1,-1],[1,-1],[1,1],[-1,1]])
      c.drawImage(rim,dx+u,dy+v,w,h);
    c.drawImage(lead,dx,dy,w,h);
    if(gestures[act]&&(!opts.walk||act==='rush'))bubble(x+16*dir,y-44,gestures[act],t);
  }
  function playerBadge(canvas){
    const dest=c;
    use(canvas.getContext('2d'));
    person(15,44,0,'type',0,1,{hat:'phones',lead:true,suit:'#ffb513'});
    c=dest;
  }
  const fabrics={sari:'#cf246d',cheongsam:'#d32c42',samfu:'#2765b7',kurung:'#1b9989',melayu:'#8262c3'};
  // The cloth follows the walking pose. Seated hems finish at the edge of the chair.
  function clothing(outfit,seated,sway){
    const fabric=fabrics[outfit],gold='#ffdd79',hem=seated?-7:-2;
    const flower=(x,y,col)=>{rect(x-1,y,3,1,col);rect(x,y-1,1,3,col);rect(x,y,1,1,'#ffaf43')};
    if(outfit==='sari'){
      poly([[-6,-16],[4,-14],[7+sway,hem],[-7+sway,hem]],fabric,ink);
      rect(-5+sway,hem-2,11,2,gold);
      for(const dx of [-4,-1,2])line(dx,-9,dx+sway,hem-3,'#9b154f');
      // Contrasting blouse, bordered shoulder drape and pleats.
      rect(-5,-18,11,7,'#692979');
      poly([[-9,-18],[-4,-17],[6,-10],[5,-7],[-6,-13],[-8+sway,hem-1],[-11+sway,hem-2]],'#eb3376',ink);
      line(-7,-17,5,-9,gold);line(-9,-16,-10+sway,hem-3,gold);
      rect(-10+sway,hem-4,3,2,gold);
    }else if(outfit==='cheongsam'){
      poly([[-5,-17],[5,-17],[4,-11],[6+sway,hem],[-6+sway,hem],[-4,-11]],fabric,ink);
      line(0,-17,4,-14,gold);rect(4,-14,1,4,gold);rect(1,-14,4,1,gold);
      flower(-2,-12,gold);flower(2+sway,hem-3,'#fff5b2');rect(-5+sway,hem-1,10,1,gold);
    }else if(outfit==='samfu'){
      box(-6,-18,13,12,fabric);rect(0,-17,1,10,'#173060');
      for(const y of [-16,-13,-10]){rect(-2,y,6,1,paper);rect(2,y,2,2,gold)}
      rect(-5,-8,11,1,'#83dafa');
    }else if(outfit==='kurung'){
      poly([[-6,-13],[6,-13],[7+sway,hem],[-7+sway,hem]],'#225378',ink);
      if(!seated)for(const dx of [-4,0,4])flower(dx+sway,-5,'#90e9bf');
      const low=seated?-7:-8;
      poly([[-6,-18],[6,-18],[8,low],[-8,low]],fabric,ink);
      rect(-6,low-2,13,2,'#80f4c1');flower(3,-13,paper);flower(-3,-15,paper);
      poly([[-6,-18],[6,-18],[1,-13]],'#6ee7b8');rect(1,-15,2,2,gold);
    }else if(outfit==='melayu'){
      for(let j=0;j<3;j++)rect(1,-17+2*j,1,1,paper);
      // Woven samping over the trousers.
      box(-7,-12,15,seated?6:8,'#42306e');
      rect(-6,-11,13,1,gold);
      for(const dx of [-5,-2,1,4]){rect(dx,-9,1,2,'#ffc66b');rect(dx+1,-8,1,1,'#f7989f')}
      if(!seated)rect(-6,-6,13,1,gold);
    }
  }
  function person(x,y,id,act,t,dir=1,opts={}){
    if(opts.hero)return player(x,y,act,t,dir,opts);
    if(act==='sleep'){
      const lift=round(sin(t*2)*.65);
      c.drawImage(face(0),x-16,y-25+lift);
      for(const eye of [-3,5])rect(x+eye-1,y-7+lift,4,1,ink);
      rect(x,y-4+lift,2,1,cocoa);
      bubble(x+9,y-24,'Z',t);
      return;
    }
    const n=id%7,outfit=opts.outfit,hat=outfit==='melayu'?'songkok':opts.hat;
    const walking=opts.walk, seated=['type','slack','doze','stress','lunch','cheer','fake','game','ride'].includes(act)&&!walking;
    const suit=fabrics[outfit]||[null,'#18887e','#624b9a','#304470'][opts.rank]||opts.suit||shirts[n],skinTone=skin[n],shadow=shade(suit,-.27);
    const ph=sin(t*(act==='rush'?22:14)+id),bob=walking?round(Math.abs(ph)*2):round(sin(t*3+id)*.55);
    const raise=act==='cheer'?round(Math.abs(sin(t*10))*5):0;
    c.save();c.translate(round(x),round(y));c.scale(dir,1);
    if(!opts.ride&&!opts.lead)oval(0,0,11,3,'#33233e44');
    if(seated&&!opts.ride){
      box(-10,-16,6,13,'#365471');box(-9,-7,17,5,'#59748f');
      rect(-3,-3,3,3,ink);rect(-6,-1,11,1,ink);
    }
    for(const side of [-1,1]){
      const xx=seated?side*3+4:side*3+(walking?round(ph*4.5*side):0);
      const lift=walking?round(Math.max(ph*side,0)*3):0;
      rect(xx-2,-9,5,9-lift,ink);rect(xx-1,-8,3,6-lift,outfit==='melayu'?suit:'#455070');rect(xx-2,-2-lift,6,3,ink);
      rect(xx,-2-lift,3,1,paper);
    }
    const down=seated?3:0;
    c.translate(0,down-bob-raise);
    const work=act==='type'||act==='fake', weary=act==='doze';
    box(-6,-20,13,13,suit);rect(-5,-10,11,2,shadow);rect(0,-17,2,8,shade(suit,.46));
    if(outfit)clothing(outfit,seated,walking?round(ph):0);
    else if(!hat){rect(-1,-18,5,2,paper);rect(1,-16,2,7,n===0?'#1b8f92':ink)}
    if(opts.lead){
      rect(-5,-17,9,4,'#ffcf31');rect(-3,-17,7,2,'#fcffec');
      rect(0,-17,3,8,'#006b74');rect(1,-16,1,5,'#29e3c4');rect(-5,-10,10,2,'#006578');
    }
    if(opts.rank){
      if(!outfit){rect(-3,-17,5,2,paper);rect(-1,-16,2,6,opts.rank===3?'#ffd55a':'#ed7b4d')}
      box(2,-16,4,5,['','#88ebca','#dedfff','#ffd34d'][opts.rank]);
      rect(3,-15,2,1,paper);
    }
    if(opts.bag)box(-10,-16,6,10,'#bb623c');
    const lift=work?round(sin(t*(act==='fake'?37:23))*1.5):0;
    function arm(x1,y1,x2,y2){
      for(let i=0;i<=8;i++){
        const xx=x1+(x2-x1)*i/8, yy=y1+(y2-y1)*i/8;
        rect(xx-2,yy-2,5,5,ink);
      }
      for(let i=0;i<8;i++)rect(x1+(x2-x1)*i/8-1,y1+(y2-y1)*i/8-1,3,3,i>5?skinTone:suit);
      rect(x2-1,y2-1,3,3,skinTone);
    }
    const carried=opts.carry;
    arm(4,-15,carried?10:work||opts.ride?11:6,act==='cheer'?-24:work?-11+lift:carried||opts.ride?-13:-10);
    const lean=(weary?4:work?1:0),dy=weary?5:act==='stress'?2:0;
    c.save();c.translate(lean,dy);
    c.drawImage(face(n,hat),-15,-42);
    const blink=(t+id*.73+1.5)%3.7<.13 || weary;
    for(const eye of [-2,6]){
      if(blink||act==='cheer'||act==='pose'){
        rect(eye-1,-24,4,1,ink);if(act==='cheer'||act==='pose')rect(eye,-25,2,1,ink);
      }else{
        rect(eye-1,-26,3,4,ink);rect(eye-1,-26,1,1,'#ffffed');
        if(n===5&&!hat){rect(eye-3,-28,7,1,ink);rect(eye-3,-27,1,5,ink);rect(eye+3,-27,1,5,ink);rect(eye-2,-22,5,1,ink)}
      }
    }
    if(act==='cheer'||act==='rush'||act==='pose')box(0,-21,4,3,'#fa6572');else rect(1,-21,2,1,cocoa);
    if(outfit==='sari'){rect(-9,-22,2,3,'#ffdb43');rect(-7,-32,3,3,paper);rect(-8,-30,2,2,'#fff6d6')}
    if(act==='stress'||act==='fake'){rect(-6,-28,2,4,'#52dafa');rect(-6,-27,1,2,'#c6ffff');rect(-4,-29,4,1,ink)}
    c.restore();
    if(act==='pose')arm(-5,-15,-12+round(sin(t*6+n)*2),-21);
    else if(act==='cheer')arm(-5,-15,-11,-24+lift);
    else if(act==='stress')arm(-5,-15,-7,-24+round(sin(t*8)));
    else if(work||act==='ride')arm(-5,-15,5,-10-lift);
    else if(act==='sip'||act==='lunch'||act==='burger'){
      arm(-5,-15,4,-16);if(act==='sip')cup(6,-15);else burger(6,-15);
    } else if(act==='slack'||act==='game'||act==='fakePhone'){
      arm(-5,-15,4,-13);box(4,-18,5,8,'#353454');rect(5,-16,3,4,'#51e4ef');
    } else arm(-5,-15,-6+(walking?round(ph*4):0),-9);
    if(carried==='cup')cup(11,-12);
    if(carried==='paper') {box(7,-19,10,11,'#fff9f4');rect(9,-16,6,1,'#63899a');rect(9,-14,4,1,'#63899a')}
    if(carried==='case'){box(6,-12,11,8,'#b7653c');rect(10,-10,3,2,'#ffc959')}
    if(hat==='clean'){line(10,-20,16,0,wood);box(11,-2,12,4,mint)}
    if(hat==='cap'){rect(4,-15,3,3,'#ffde54');box(7,-14,7,4,'#fef198')}
    if(act==='cook'){
      arm(-5,-15,5,-10);line(5,-10,15,-12+round(4*sin(t*5)),ink);
      rect(13,-13+round(4*sin(t*5)),6,2,'#deeacb');
    }
    if(!opts.noBubble&&gestures[act]&&(!walking||act==='rush'))bubble(9,-40,gestures[act],t);
    c.restore();
  }
  function kitten(x,y,t,dir,act){
    const idle=act==='nap',s=sin(t*17);
    c.save();c.translate(round(x),round(y));c.scale(dir,1);
    oval(0,0,11,2,'#30232a57');
    const fur='#ff9a32';
    for(let i=0;i<9;i++){
      const a=-6-i*.87,b=-5-1.35*i+sin(i*.65+t*3)*1.45;
      rect(a-2,b-2,5,5,ink);rect(a-1,b-1,3,3,i%4<2?fur:'#ffd583');
    }
    const legs=idle?0:round(s*2);
    box(-7+legs,-5,5,6,paper);box(2-legs,-5,5,6,paper);
    oval(-2,-6,8,5,ink);oval(-2,-6,7,4,fur);rect(-6,-10,2,4,'#cc592a');
    rect(2,-7,5,3,mint);rect(6,-5,2,2,'#ffdc51');
    c.translate(5,idle?-6:-12+round(sin(t*6)*.6));
    for(const xx of [-7,3]){box(xx,-8,5,6,fur);rect(xx+1,-7,2,3,'#ff8366')}
    oval(0,0,8,6,ink);oval(0,0,7,5,'#fff0bf');
    rect(-5,-5,11,2,fur);rect(0,-4,2,3,fur);rect(-4,0,2,idle?1:3,ink);rect(4,0,2,idle?1:3,ink);
    rect(0,2,2,1,'#e84d28');rect(-6,2,2,1,'#f49571');rect(6,2,2,1,'#f49571');
    if(act==='steal')burger(6,7);
    if(idle)bubble(4,-8,'Z',t);
    c.restore();
  }

  function plant(x,y,seed=1,size=1){
    const rng=dice(seed+1);
    oval(x,y,8,2,'#27162d40');
    box(x-5,y-9,11,10,'#c96546');box(x-6,y-10,13,4,'#ffb867');rect(x-4,y-6,2,5,'#f2965a');
    for(let i=0;i<9;i++){
      const xx=x+(rng(17)-8)*size, yy=y-(13+rng(15)*size);
      line(x,y-10,xx,yy,'#246355');
      const col=['#15695b','#178561','#54b450','#83c552'][i%4];
      oval(round(xx),round(yy),2+rng(3),4+rng(3),'#21504e');
      oval(round(xx),round(yy)-1,2,4,col);rect(xx-1,yy-3,2,3,'#aaca56');
    }
  }
  function pendant(x,y,len,luxury=false){
    line(x,y,x,y+len,ink);
    const b=y+len;
    oval(x,b+4,4,4,'#fff1ae');
    poly([[x-8,b+3],[x-4,b-4],[x+4,b-4],[x+8,b+3]],luxury?'#39436c':'#e98539',ink);
    rect(x-4,b-2,2,4,'#ffcf65');rect(x-7,b+3,15,1,'#ffdf69');rect(x-3,b+4,7,2,paper);
    glow(x,b+6,22,'#ffb82e',.28+night*.32);
  }
  function vine(x,y,length){
    for(let i=0;i<length;i++){
      const dx=x+round(sin(i*.5)*2),dy=y+i*2;
      rect(dx,dy,1,3,'#27554b');
      if(i%2===0){
        const tx=dx+(i%4===0?-3:3);
        oval(tx,dy+2,3,3,'#255847');oval(tx,dy+1,2,2,i%4?'#5db458':'#90c554');rect(tx,dy,2,1,'#dcda66');
      }
    }
  }
  function foreground(level) {
    if(level<2) {
      palm(18,249,66);
      for(let i=0;i<8;i++){
        const x=24+i*16,y=220+i*6;
        oval(x,y,4,4,'#245540');oval(x-1,y-1,3,3,'#53a657');
        if(i%2){oval(x+2,y,3,2,'#ee5b49');oval(x+1,y-1,2,2,'#ff6f54');rect(x+1,y-1,2,2,'#ffcf4a')}
      }
    }else{
      // Railings catch light along the outer edges of the tower.
      for(let i=0;i<=15;i+=3)line(...P(i,11.5,-1),...P(i,11.5,9),'#433f5c');
      line(...P(0,11.5,9),...P(15,11.5,9),'#5c5464');
      line(...P(0,11.5,10),...P(15,11.5,10),'#fbecad');
    }
  }
  function train(t){
    const f=(t*24)%630;
    for(let j=0;j<3;j++){
      const x=190+f-j*39,y=372-x*.5;
      if(x<238||x>507)continue;
      poly([[x,y-12],[x+37,y-30],[x+37,y-15],[x,y+3]],'#e0f4ef',ink);
      for(let k=0;k<33;k+=7)box(x+k+3,y-12-k*.5,6,7,night>.35?'#ffdc73':'#4d7591');
      line(x,y,x+37,y-18,'#ca4649');
      if(!j)glow(x+35,y-20,10,'#ffdc68',.8);
    }
  }
  function clockFace(x,y,t) {
    oval(x,y,8,8,ink);oval(x,y,7,7,'#ffe8ae');oval(x,y,6,6,'#faf3da');
    for(const [a,l] of [[t/60,5],[t/720,3]])line(x,y,x+sin(a*6.283)*l,y-cos(a*6.283)*l,ink);
    rect(x,y,2,1,'#ff5539');
  }
  // Index zero is the employee office. Each subsequent entry has its own materials.
  const rooms=[
    {wall:'#ffd799',trim:'#188779',tile:'#f6d6a7',table:'#f7a453',rug:'#64bbab',name:'KERJA'},
    {wall:'#ffd4a9',trim:'#c46044',tile:'#e4a877',table:'#ffdf98',rug:'#ee8670',name:'HOME'},
    {wall:'#ffd59f',trim:'#197669',tile:'#f9cf97',table:'#d78350',rug:'#45b4a4',name:'KEDAI'},
    {wall:'#d0e9ee',trim:'#3978a6',tile:'#acccd9',table:'#faf6df',rug:'#418db8',name:'CITY'},
    {wall:'#e5bf88',trim:'#2a5365',tile:'#d4dcdf',table:'#c89055',rug:'#237674',name:'TRX'},
    {wall:'#9485bc',trim:'#463969',tile:'#b0a2d2',table:'#f4cf8d',rug:'#67538f',name:'MENARA'},
    {wall:'#8fd4dc',trim:'#226889',tile:'#e0f0e3',table:'#83ccbf',rug:'#3774b2',name:'GLOBAL'}
  ];
  function wall(a,b,h,col,trim,windows) {
    const [x,y]=a,[X,Y]=b,dx=X-x,dy=Y-y,len=Math.hypot(dx,dy);
    const pt=(f,z)=>[x+dx*f,y+dy*f-z];
    poly([a,b,pt(1,h),pt(0,h)],col,ink);
    if(windows){
      poly([pt(.025,11),pt(.975,11),pt(.975,h-5),pt(.025,h-5)],'#88efff1b',trim);
      const count=7;
      for(let i=0;i<count;i++){
        const f=.025+i*.95/count;
        poly([pt(f,11),pt(f+.009,11),pt(f+.009,h-5),pt(f,h-5)],trim);
        line(...pt(f+.01,11),...pt(f+.01,h-5),'#e8fcff');
        poly([pt(f+.02,14),pt(f+.04,14),pt(f+.106,h-7),pt(f+.086,h-7)],'#ffffff24');
      }
      poly([pt(0,0),pt(1,0),pt(1,11),pt(0,11)],trim,ink);
      line(...pt(0,10),...pt(1,10),'#f4eec8');
      line(...pt(0,14),...pt(1,14),trim);
    }else{
      for(let i=0;i<len;i+=13)line(...pt(i/len,0),...pt(i/len,h),shade(col,-.065));
      poly([pt(0,0),pt(1,0),pt(1,14),pt(0,14)],shade(trim,.21),ink);
      for(let i=1;i<14;i+=4)line(...pt(0,i),...pt(1,i),shade(trim,-.12));
    }
    poly([pt(0,h-6),pt(1,h-6),pt(1,h),pt(0,h)],trim,ink);
    line(...pt(0,h-1),...pt(1,h-1),shade(trim,.45));
    line(...pt(0,0),...pt(1,0),ink);
  }
  function kitchen(){
    block(.12,1,1.15,4.75,0,17,'#7c5141');
    block(.12,1,1.28,4.75,17,3,'#fff2c6');
    for(let i=0;i<3;i++){
      const [x,y]=P(1.28,1.9+i*1.42);
      line(x,y-15,x,y-2,ink);rect(x+5,y-14,4,2,'#efba7a');
    }
    const [x,y]=P(.72,2.55,20);
    box(x-8,y-17,16,18,'#415473');rect(x-6,y-12,12,8,ink);rect(x-7,y-16,14,3,'#c73b39');
    rect(x-6,y-15,4,1,'#ffde83');rect(x+3,y-15,2,2,mint);cup(x,y-2);
    cup(x+13,y-2);cup(x-11,y+6);
    const [a,b]=P(.65,4.48,20);
    box(a-8,b-14,16,16,'#f9dfac');box(a-6,b-10,9,8,'#485573');rect(a+4,b-8,2,3,'#ff5a3b');
    rect(a-5,b-13,11,2,'#fff9ed');
    box(a-3,b-23,5,10,'#89dfb1');rect(a-2,b-25,3,3,ink);
    const [u,v]=P(.84,6.21);
    block(.16,5.97,1,.75,0,23,'#efeada');
    oval(u,v-32,6,8,'#316792');oval(u,v-32,5,7,'#6ed0fb');rect(u-4,v-35,2,6,'#eaffff');
    box(u-1,v-16,8,9,'#4f6288');rect(u+1,v-15,3,2,'#ef675d');
  }
  function printer(x,y,printing,t){
    oval(x,y,19,5,'#24203948');
    box(x-12,y-21,26,22,'#b2becb');rect(x-10,y-18,19,17,'#efece3');rect(x+10,y-18,3,17,'#8b91a2');
    box(x-14,y-28,29,13,'#f9f2d9');rect(x-12,y-22,23,5,'#2a344c');
    box(x-12,y-32,24,6,'#62738b');rect(x-10,y-31,20,2,'#cfeaff');
    rect(x-9,y-25,6,2,mint);rect(x+8,y-25,2,2,printing?'#fd564e':'#56b678');
    for(const j of [6,12]){rect(x-10,y-j,19,1,'#797b8d');rect(x-4,y-j+1,7,1,'#778397')}
    rect(x-8,y-20,15,printing?3+round((t*8)%8):4,'#ffffff');
  }
  function sofa(u,v,color){
    block(u,v,2.8,1.25,0,9,shade(color,-.22));
    block(u,v,2.8,.3,8,14,color);
    for(let j=0;j<2;j++)block(u+.2+j*1.23,v+.3,1.2,.86,8,4,shade(color,.14));
    for(const i of [0,2.55])block(u+i,v+.1,.3,1,7,10,color);
    const [x,y]=P(u+.65,v+.6,16);box(x-5,y-4,11,9,'#ffb857');rect(x-3,y-2,7,4,'#fff2af');
  }
  function station(u,v,r,screen,t,id,rank=0){
    const [x,y]=P(u,v);
    const d=u+.63,b=v-1.19;
    flat(d-.15,b,1.68,2.48,0,'#34203040');
    for(const i of [0,1.12])for(const j of [0,2.06])block(d+i,b+j,.14,.16,0,12,'#875340');
    block(d,b,1.32,2.36,12,3,[r.table,'#ffc27b','#da9170','#ae6353'][rank]);
    const [mx,my]=P(d+.78,v,15);
    flat(d+.43,v-.37,.52,.73,15,'#536181',ink);
    rect(mx-2,my-7,4,8,ink);rect(mx-1,my-7,2,7,'#8e93a5');
    const a=(i,j)=>[mx+i,my-j-i*.35];
    poly([a(-10,5),a(11,5),a(11,21),a(-10,21)],'#30334e',ink);
    poly([a(-9,7),a(9,7),a(9,19),a(-9,19)],screen?'#2c9dca':'#475671','#162338');
    if(screen){
      poly([a(-8,14),a(8,14),a(8,18),a(-8,18)],'#78e2ec');
      for(let j=0;j<3;j++)line(...a(-7,8+j*2),...a(-6+((id+j*4+floor(t*3))%11),8+j*2),j===1?'#ffe395':'#b9ffff');
      glow(mx,my-12,17,'#5bd8ff',.2+night*.18);
    }
    rect(mx,my-5,2,1,screen?'#62ffd3':'#ffb63b');
    flat(d-.1,v-.44,.29,.89,15.1,'#ffeab5','#4d3444');
    if(rank===3){
      box(mx+9,my-6,9,4,'#583b4a');box(mx+12,my-11,3,6,'#f4ae37');
      box(mx+8,my-17,11,7,'#f6b533');box(mx+10,my-18,7,10,'#ffda50');rect(mx+11,my-16,2,5,paper);
    }else if(id%3===1)cup(mx+13,my-4);
    else{box(mx+10,my-10,6,7,id%2?'#5bd5a4':'#fc8469');rect(mx+11,my-15,1,5,ink);rect(mx+13,my-13,2,3,'#3c6ab0')}
    if(rank){
      box(mx-12,my-1,11,6,'#423650');
      for(let n=0;n<rank;n++)rect(mx-11+n*3,my,2,3,'#ffde67');
    }else if(id%2===0){rect(mx-12,my+2,7,3,'#f6edce');rect(mx-11,my+3,5,1,'#ab9e92')}
  }
  function chair(u,v,r){
    const [x,y]=P(u,v);
    oval(x,y,10,4,'#32213741');rect(x-6,y-1,13,2,ink);rect(x-1,y-9,3,9,ink);
    box(x-7,y-11,15,5,shade(r.trim,.1));box(x-8,y-23,8,14,r.trim);
    rect(x-6,y-21,4,9,shade(r.trim,.25));
  }
  function carpet(u,v,w,d,col){
    flat(u,v,w,d,0,col,shade(col,-.32));
    flat(u+.15,v+.15,w-.3,d-.3,0,col,shade(col,.46));
    for(let i=.4;i<w;i+=.45)flat(u+i,v+.4,.14,.14,0,shade(col,.55));
  }
  function restroom(open){
    const x=12.35,w=1.6,pt=(u,z)=>P(x+u,0,z);
    poly([pt(0,0),pt(w,0),pt(w,43),pt(0,43)],'#334455',ink);
    if(!open)poly([pt(.1,1),pt(w-.1,1),pt(w-.1,41),pt(.1,41)],'#528984');
    const [a,b]=pt(.77,25);
    sign(a,b-8,'WC','#f6e5b9',ink);rect(a+6,b+5,3,3,'#ffce70');
    rect(a-4,b-14,7,3,open?'#e54745':'#5aff9a');
  }
  function officeShell(level,slots,floorNo){
    const r=rooms[level+1],home=level===0,shop=level===1,exec=level>2;
    const rng=dice(level+923);
    const far=P(0,0),left=P(0,11.5),right=P(15,0);
    block(0,0,15,11.5,-10,10,r.tile);
    for(let u=0;u<15;u++)for(let v=0;v<12;v++){
      flat(u,v,1,Math.min(1,11.5-v),0,shade(r.tile,rng(9)*.014-.05),shade(r.tile,-.095));
      if(home||shop)line(...P(u+.25,v+.52),...P(u+.6,v+.52),shade(r.tile,-.075));
    }
    for(const off of [2,7,12]){
      poly([P(off,0),P(off+2,0),P(off+1,8),P(off-1,8)],'#ffffce25');
    }
    const h=home||shop?55:58;
    wall(left,far,h,r.wall,r.trim,false);
    wall(far,right,h,level>=2?'#76cafa22':'#def9fa31',r.trim,true);
    if(shop||home){
      // Terracotta tiles, striped fabric awning and shoplot beams.
      for(let k=0;k<4;k++)for(let i=0;i<22;i++){
        const x=153-i*7.6-k*1.5,y=5+i*3.8+k*3.5;
        box(x-9,y-3,11,7,['#af4c35','#d65937','#ed7b44','#bc4431'][rng(4)],'#72303c');
        rect(x-8,y-2,7,1,'#ffa562');
      }
      if(shop)for(let i=0;i<30;i++){
        const [x,y]=P(i*.5,0,h);
        poly([[x,y-7],[x+8,y-4],[x+8,y+10],[x,y+7]],i%2?'#fff1ba':'#e76240','#813434');
        line(x,y+4,x+8,y+7,i%2?'#dba775':'#ffba79');
      }
    }
    for(const v of [0,11.5])line(...P(0,v,h),...P(0,v),ink);
    jalur(26,82);
    sign(110,47,r.name,r.trim,paper);
    vine(4,93,9);vine(12,89,6);vine(19,86,4);
    vine(149,19,10);vine(140,23,5);vine(157,22,6);
    pendant(72,57,9,exec);
    pendant(184,34,12,exec);
    pendant(310,80,9,exec);
    if(level===5){
      for(let i=0;i<3;i++)clockFace(164+i*22,38+i*8,600+240*i);
      sign(253,72,'WORLD','#33517c','#ffe197');
    }else if(exec) {
      sign(235,56,r.name,'#283a5a','#ffd571',2);
      for(let i=0;i<5;i++)rect(203+i*13,74+i*5,8,2,'#fbd975');
    }else{
      box(196,50,36,23,'#fff3df','#754d45');
      for(let j=0;j<5;j++)rect(200+5*j,67-j*2,3,3+j*2,[mint,'#ec7551','#4198bd'][j%3]);
      line(199,65,220,55,'#c85156');rect(222,53,6,4,'#ffcd57');
    }
    kitchen();plant(153,85,4,1);plant(16,155,7,1.2);
    if(home){carpet(5.7,6.05,4.2,3.7,r.rug);sofa(5.95,6.25,'#f48f64')}
    else if(shop){
      for(let k=0;k<3;k++){
        const u=7.1+k*.88;block(u,.1,.82,.75,0,14,'#dc9256');
        const [x,y]=P(u+.36,.52,11);rect(x-2,y-2,4,10,'#ffe0a3');
      }
    }else{
      block(6.75,.1,3,.78,0,13,r.trim);
      for(let k=0;k<4;k++){const [x,y]=P(6.9+k*.77,.62,13);box(x-4,y-6,8,6,k%2?paper:'#ffc665')}
      if(level===2){
        // Server rack in the city suite.
        block(7.6,.15,1.42,.81,13,25,'#52677c');
        for(let j=0;j<4;j++){
          box(265,90+j*5,17,5,'#1b354f');
          rect(267,92+j*5,6,1,'#6396b2');rect(278,92+j*5,2,1,j===1?'#ffb042':'#5ffdae');
        }
      }else if(level===3){
        // Award shelf at TRX.
        for(let j=0;j<3;j++){
          const x=266+j*12,y=102+j*4,h=j===1?15:11;
          box(x-5,y-4,10,5,'#7a4042');box(x-2,y-h+5,5,h-8,'#ffb733');
          oval(x,y-h+2,6,4,ink);oval(x,y-h+2,5,3,'#ffd25e');
          box(x-4,y-h-2,9,6,'#ffbf37');rect(x-2,y-h,2,4,'#fff2aa');
        }
      }else if(level===4){
        // A scale model of the tower with its angled spire.
        box(260,103,29,5,'#99725c');
        poly([[266,103],[266,81],[278,66],[283,103]],'#bbebfa',ink);
        poly([[272,102],[278,67],[282,102]],'#5174a8',ink);
        line(278,67,278,52,ink);rect(277,51,3,3,'#ff5e49');
        for(let j=0;j<6;j++)line(267,83+j*3,280,86+j*3,'#e2f6ff');
      }else if(level===5) {
        oval(275,97,13,13,ink);oval(275,97,12,12,'#44bce0');
        for(let i=0;i<6;i++)oval(275+rng(15)-7,97+rng(14)-7,rng(3)+2,3,'#77ce75');
      }
    }
    if(level===2||exec)plant(...P(11.15,.5),10,1.26);
    if(!slots.some(a=>a[0]>10&&a[1]>6)&&!home){sofa(10.1,7.9,r.rug)}
    if(home) {plant(...P(9.8,7),7,1.3);plant(...P(10.6,9),12)}
    if(!home)carpet(5.45,5.31,6.86,1.05,r.rug);
    if(level>=2){
      sign(383,126,'L'+(floorNo+1),'#353750','#ffe5ab');
      for(let i=0;i<5;i++)plant(...P(2+2.2*i,11.48),i+8,.55+(i%2)*.22);
    }
    if(level<2){
      // A line of hibiscus planters along the verandah.
      for(const x of [2.3,4.6,10.6]){
        block(x,11,1.85,.46,0,7,'#bd623e');
        const [px,py]=P(x+.98,11.2,7);
        bush(px,py,8,x*10);
        for(let k=0;k<3;k++){
          oval(px-7+k*7,py-3+k%2*3,2,2,'#f7604c');rect(px-7+k*7,py-4+k%2*3,1,2,'#ffe282');
        }
      }
    }
  }

  function storefront(x,y,w,color,name,high){
    const h=high?85:56;
    box(x,y-h,w,h,shade(color,-.18));
    if(high){
      for(let j=6;j<w-12;j+=18){
        box(x+j,y-h+7,14,24,'#233851');
        rect(x+j+1,y-h+9,5,18,night>.3?'#ffd476':'#75afc9');
        rect(x+j+8,y-h+9,5,18,'#f59554');rect(x+j,y-h+14,14,1,ink);
      }
    }
    for(let j=0;j<w-6;j+=8){
      box(x+j,y-h-5,10,8,'#a14538');rect(x+j+1,y-h-4,7,2,'#fe8160');
    }
    box(x+4,y-35,w-8,35,'#553244');
    for(let j=8;j<w-17;j+=16){
      rect(x+j,y-32,14,22,night>.3?'#ffb441':'#ffda76');rect(x+j+2,y-31,11,7,'#fff6b2');
      rect(x+j,y-11,14,7,'#9f5540');
    }
    for(let j=0;j<w-8;j+=9)box(x+j,y-43,11,10,j%2?paper:color);
    sign(x+w/2,y-54,name,shade(color,-.55),'#fff1a6');
  }
  function road(street,level){
    if(street){
      rect(0,138,480,132,'#d59069');
      for(let i=0;i<15;i++)line(0,145+6*i,479,145+6*i,'#a47763');
      for(let i=0;i<28;i++)line(24*i,143,24*i-118,220,'#ac7061');
      storefront(-6,155,98,'#ed6749','KOPITIAM',true);
      storefront(90,155,89,'#00acab','MAMAK',true);
      storefront(177,155,96,'#edac43','KEDAI',false);
      storefront(271,155,78,'#337965','KOPI',false);
      storefront(347,155,63,'#e3643e','NASI',false);
      storefront(408,155,75,'#a03e56','ROTI',true);
      palm(84,154,87);palm(465,153,65);
      jalur(41,79);
      // Two opposing lanes. The kerbside rider can pull in for a pickup.
      rect(0,195,W,75,'#4a4960');rect(0,235,W,35,'#403e54');
      rect(0,195,W,6,'#332d46');rect(0,194,W,2,'#fff0a7');
      for(let i=0;i<16;i++){
        rect(i*32,196,14,3,'#ffb546');
        rect(i*32,233,18,2,'#ffe6ad');rect(i*32+23,233,2,1,'#fff7c2');
      }
      const rng=dice(791);
      for(let i=0;i<94;i++)rect(rng(480),212+rng(60),2+rng(8),1,'#73718a');
      for(let i=0;i<8;i++)poly([[39-i*11,202+i*9],[73-i*11,202+i*9],[67-i*11,207+i*9],[33-i*11,207+i*9]],'#eadfc0');
      for(const x of [181,270]){rect(x,203,2,12,'#ffcc56');rect(x,203,9,2,'#ffcc56')}
      for(let i=0;i<4;i++)rect(184+23*i,224,16,2,'#ffcc56');
      for(const x of [22,126,212,339,465]){
        for(let i=0;i<24;i++){
          const y=218+rng(50);
          rect(x-10+rng(18),y,3+rng(13),1,i%2?'#ffd66458':'#ff897042');
        }
      }
      for(let x=0;x<480;x+=14){
        const y=60+9*sin(x/33);
        line(x,y,x+14,60+9*sin((x+14)/33),ink);
        oval(x,y+3,2,3,x%3?'#ffee82':'#f35a53');glow(x,y+3,11,'#ff9a47',.55);
      }
      return;
    }
    if(level<2){
      poly([[0,130],[480,120],[480,270],[0,270]],'#dbb492');
      for(let k=0;k<26;k++)line(k*26-70,270,k*26+180,146,'#bc9173');
      for(let k=0;k<19;k++)line(k*36-190,141,k*36+153,270,'#be967c');
      for(let i=0;i<10;i++)bush(308+i*22,126,14,i+4);
      palm(473,141,68);
      poly([[176,270],[480,118],[480,270]],'#c68c75');
      poly([[245,270],[480,153],[480,270]],'#494762');
      for(let i=0;i<12;i++){
        const x=243+i*22,y=270-(x-245)/2;
        line(x,y,x+22,y-11,paper);line(x,y+1,x+22,y-10,'#f0b662');
        line(x+42,y+12,x+55,y+6,'#d4c394');line(x+42,y+13,x+55,y+7,'#d4c394');
      }
      polygonKerb();
      for(let i=0;i<9;i++)bush(i*30-4,213+i*11,12,i+1);
    }else{
      const rng=dice(2);
      for(let i=0;i<32;i++){
        const x=rng(480),y=130+rng(75);
        box(x,y,29,135,i%2?'#366584':'#4d709b','#334976');
        for(let j=3;j<119;j+=7)for(let k=2;k<28;k+=6)rect(x+k,y+j,4,4,rng(4)?'#7cbbcc':'#f8cd80');
      }
      poly([[285,270],[480,173],[480,211],[363,270]],'#213351');
      for(let k=0;k<8;k++)line(285,270+k*4,480,173+k*4,k%2?'#45627c':'#6c87a0');
      for(let k=0;k<12;k++)bush(6+k*16,224+k*6,13,k+20);
    }
  }
  function polygonKerb(){
    poly([[0,237],[90,270],[0,270]],'#41435d');
    for(let i=0;i<8;i++)line(0,231+i,103,269+i,'#f7ca91');
  }
  function wheel(x,y,t,tilt=false){
    oval(x,y,6,7,ink);oval(x,y,tilt?4:5,5,'#263448');
    oval(x,y,tilt?3:4,4,'#e7e1d1');oval(x,y,2,2,'#635669');
    rect(x+round(2*cos(t*12)),y+round(2*sin(t*12)),1,1,'#fff7d9');
  }
  // A compact hatchback and a two-tone city taxi, seen from above or side on.
  function car(x,y,t,kind,diagonal=false){
    c.save();c.translate(round(x),round(y));
    const taxi=kind===1,col=['#4d9ee6','#eb4e48','#ede9cf','#54b8a4'][kind];
    const shadeCol=shade(col,-.26),roof=taxi?'#fff5dc':shade(col,.28),glass=night>.32?'#304367':'#315873';
    if(diagonal){
      const face=(points,fill)=>poly(points,fill,ink);
      poly([[-42,7],[9,-21],[41,-7],[-9,21]],'#1b153d77');
      oval(-31,5,5,6,ink);
      face([[-39,-9],[-9,4],[39,-19],[10,-31]],shade(col,.23));
      face([[-9,4],[39,-19],[39,-5],[-9,19]],shadeCol);
      face([[-39,-9],[-9,4],[-9,19],[-39,6]],col);
      line(-8,9,38,-14,col);line(-8,16,38,-7,'#31334b');
      face([[-28,-14],[-14,-34],[12,-22],[1,-1]],glass);
      face([[1,-1],[12,-22],[31,-31],[34,-17]],shadeCol);
      face([[-14,-34],[6,-44],[31,-32],[12,-22]],roof);
      line(-11,-33,7,-42,'#fff4cd');line(-12,-32,8,-23,'#9cd8e1');
      line(-10,-30,-19,-16,'#6daec6');line(-8,-29,-17,-15,'#8acedc');
      face([[5,-5],[13,-20],[20,-23],[21,-13]],glass);
      face([[23,-14],[22,-24],[29,-27],[31,-18]],glass);
      line(12,-16,18,-19,'#70beda');line(24,-22,28,-24,'#95d5eb');
      line(21,-11,22,2,ink);line(16,-6,19,-7,paper);line(28,-12,31,-13,paper);
      box(2,-5,7,4,col);box(35,-16,4,5,'#fa4540');
      for(const u of [-3,28])wheel(u,round(12-u*.5),t,true);
      line(-37,2,-11,13,shadeCol);box(-28,1,10,5,'#273345');rect(-26,3,6,1,paper);
      for(const [a,b] of [[-35,-4],[-15,5]]){
        box(a-3,b-2,7,5,'#fff6bc');
        if(night>.2){line(a,b,a-5,b+2,'#fffbbd');glow(a-5,b+2,16,'#ffe089',.7*night)}
      }
      if(taxi)sign(8,-42,'TAXI','#ffe46d',ink);
    }else{
      oval(0,0,42,4,'#22162d77');
      poly([[-33,-14],[-17,-32],[21,-32],[34,-15]],roof,ink);
      poly([[-27,-16],[-15,-30],[1,-30],[1,-16]],glass,ink);
      poly([[4,-16],[4,-30],[19,-30],[29,-16]],glass,ink);
      for(const dx of [-10,-6,17])line(dx,-28,dx-7,-18,'#86c8df');
      poly([[-40,-13],[-28,-18],[35,-18],[39,-13],[39,-3],[-40,-3]],col,ink);
      rect(-38,-13,75,2,shade(col,.35));rect(-39,-7,77,4,shadeCol);
      rect(1,-17,1,13,shadeCol);rect(-6,-15,5,2,ink);rect(18,-15,5,2,ink);
      box(-41,-6,81,4,'#636073');box(-40,-13,8,6,'#fff8b9');box(33,-15,6,7,'#ff413a');
      box(-22,-20,8,5,shadeCol);
      for(const dx of [-25,24])wheel(dx,-4,t);
      if(taxi)sign(2,-40,'TAXI','#ffcf47',ink);
      if(night>.2){glow(-39,-10,24,'#ffe87e',.82*night);glow(37,-11,12,'#ff5340',.55*night)}
    }
    c.restore();
  }
  function bike(x,y,t,dir,rain,hero,parked=false){
    c.save();c.translate(round(x),round(y));c.scale(dir,1);
    const col=hero?'#06afa7':'#fa6e54',spin=parked?0:t*15;
    oval(0,0,23,3,'#18142880');
    for(const a of [-13,13]){
      oval(a,-5,6,6,ink);oval(a,-5,3,3,paper);
      line(a-3*cos(spin),-5-3*sin(spin),a+3*cos(spin),-5+3*sin(spin),'#90644a');
    }
    box(-19,-14,29,7,col);box(-16,-18,15,5,'#714341');
    person(-1,-9,hero?0:4,'ride',t,1,{hat:'lid',suit:rain?'#8191ea':col,ride:true,hero});
    box(-23,-32,15,17,hero?'#ffca16':col);rect(-22,-29,13,2,paper);burger(-16,-17);
    box(9,-24,5,15,col);box(9,-23,8,6,'#ffec9d');
    rect(11,-13,8,3,col);rect(-18,-10,25,3,ink);rect(-21,-12,8,2,'#ff5547');
    if(rain){poly([[-5,-25],[-15,-16],[7,-16],[2,-25]],hero?'#ffc535':'#8191ea',ink);rect(-9,-19,14,2,paper)}
    if(parked){line(0,-8,-5,0,ink);rect(-6,-1,5,2,ink)}
    if(night>.3)glow(16,-19,15,'#fadc73',.73);
    c.restore();
  }
  function steam(x,y,t){
    for(let i=0;i<3;i++){
      const age=(t*14+7*i)%21;
      rect(x+sin(age*.4)*2+i*2,y-age,2,3,'#fff9dc99');
    }
  }
  function grill(x,y,t,hero=false){
    c.save();c.translate(round(x),round(y));
    oval(0,1,35,5,'#40213066');
    rect(-28,-63,3,62,ink);rect(25,-63,3,62,ink);
    box(-29,-34,58,30,'#ab3838');rect(-25,-29,48,20,'#f6a840');
    person(2,-14,hero?0:5,'cook',t,1,{hat:'chef',suit:'#ed7147',hero});
    box(-30,-22,61,21,'#cd3b3d');rect(-27,-20,54,4,'#f56a3e');box(-33,-25,66,6,'#f5c988');
    sign(0,-15,'BURGER','#c23631','#fff1a5');
    box(-15,-25,23,3,'#282540');oval(-5,-26,6,2,'#fff1bb');oval(-5,-27,2,1,'#f8ad34');
    const k=cl(sin(t*3.4));oval(5,-27-12*k,5,2,'#68332e');
    burger(-23,-24);burger(22,-24);
    for(let b=0;b<2;b++){box(12+b*5,-35,5,11,b?'#ef5542':'#f4cd3c');rect(13+b*5,-37,3,3,paper)}
    steam(-8,-29,t);steam(-2,-26,t+.8);
    for(let j=0;j<8;j++){
      const xx=-36+j*9, col=j%2?'#fff4bf':'#f04b3c';
      poly([[xx,-60],[xx+9,-60],[xx+6,-73],[xx+1,-73]],col,ink);
      box(xx,-61,10,6,col);
    }
    for(const xx of [-25,25]){oval(xx,-53,2,3,'#ffffce');glow(xx,-51,14,'#ffb94c',.65)}
    c.restore();
  }
  function lamp(x,y){
    rect(x-2,y-52,4,51,ink);rect(x-1,y-52,1,51,'#6b6a72');
    box(x-6,y-63,12,16,'#fcd76c');rect(x-4,y-61,8,10,'#fff8ce');rect(x-8,y-65,16,3,ink);
    box(x-5,y-5,10,6,'#604757');glow(x,y-56,27,'#ffca5a',.15+.45*night);
  }
  function ambience(env,t,street,level,lit,lights,flashlight){
    const {night:n,dusk:d,rain:r}=env;
    rect(0,0,W,H,'rgba(251,105,41,'+d*.09+')');
    rect(0,0,W,H,'rgba(20,11,70,'+(n*(street?.13:lit?.19:.49)+.06*r)+')');
    if(n>.05){
      for(const [x,y] of lights)glow(x,y,31,'#ffbf5e',.21*n);
      if(street){
        for(const x of [26,130,220,300,396,459])glow(x,130,43,'#ffb13b',.21*n);
        for(let j=0;j<36;j++)glow(j*14,63+9*sin(j*14/33),10,'#ffb734',.56*n);
        glow(223,170,64,'#ffc553',.1*n);
      }else if(level<2)glow(431,131,48,'#ffb53d',.17*n);
      if(flashlight){
        const [x,y,dir]=flashlight;
        poly([[x,y-14],[x+dir*78,y-9],[x+dir*67,y+18]],'#fff79f50');
        glow(x+dir*63,y+3,28,'#fff89f',.55);
      }
    }
    if(r>.01){
      const rng=dice(33);
      for(let i=0;i<r*160;i++){
        const x=round((rng(480)+480-t*45%480)%480),y=round((rng(270)+t*165)%270);
        if(!street&&x<397 && y<250 && y>Math.max(2,Math.abs(x-152)*.4+7) && x<415-(y-155)*2)continue;
        line(x,y,x-2,y+5,'#b3f3ff91');
        if(y>196&&i%4===0)oval(x,y,3,1,'#8addff6b');
      }
      if(!env.reduced&&r>.6&&((t+2)%13<.11||(t+2)%13>.25&&(t+2)%13<.32)){
        line(352,0,334,21,'#fffadc');line(334,21,345,19,'#fffadc');line(345,19,328,43,'#fffadc');
        rect(0,0,W,H,'#e1deff33');
      }
    }
  }
  return {W,H,layer,use,P,rooms,weather,sky,road,officeShell,restroom,clockFace,printer,chair,station,plant,bush,
    person,kitten,car,bike,grill,steam,ambience,glow,rect,line,oval,box,block,flat,poly,label,sign,lamp,cup,burger,carpet,sofa,ink,paper,foreground,train,bubble,playerBadge};
})();
