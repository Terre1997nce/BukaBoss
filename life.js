/* Visual schedules only. No gameplay rolls, timers or save state are consumed. */
const OfficeLife=(()=>{
  'use strict';
  const A=Kampung,{P,W,H,box,rect,oval,line,ink,paper}=A, floor=Math.floor,round=Math.round;
  const crew=['Priya','Nur','Amir','Mei','Daniel'];
  // Preferred outfits for the game's fictional cast. No changes to recruitment or saves.
  const wardrobe=[
    {style:'sari',name:'Sari',cast:['Priya','Asha','Devi','Isha','Maya']},
    {style:'kurung',name:'Baju kurung',cast:['Nur','Aina','Hana','Farah','Alya','Sofia','Lina']},
    {style:'melayu',name:'Baju Melayu',cast:['Amir','Arif','Adam','Irfan','Zack']},
    {style:'cheongsam',name:'Cheongsam',cast:['Mei','Chloe','Lily','Anya']},
    {style:'samfu',name:'Samfu',cast:['Daniel','Jin','Ken','Kai','Ryan','Ray','Sam','Drew']}
  ];
  const looks=new Map(wardrobe.flatMap((item,i)=>item.cast.map((name,j)=>[name,{...item,offset:(i+j)%5}])));
  const photoDay=day=>day%6===2;
  function outfitFor(actor,day){
    const look=looks.get(actor.name.split(' ')[0]);
    return look&&(photoDay(day)||(day+look.offset)%5===1)?look:null;
  }
  const deskPlan=[[4,8],[4,3],[7.8,3],[11.5,8],[11.5,3],[7.8,8]];
  const entry=[15.3,2.6], aisle=5.87, wc=[13.06,.73],kopi=[2.35,2.8],copier=[2.43,8.5];
  const actions={
    type:'Typing',fake:'Suddenly very busy',stress:'Deadline stress',slack:'Checking messages',doze:'Desk nap',jam:'Paper jam',
    walk:'On the move',queue:'Printer queue',sip:'Kopi break',rush:'Rushing to the loo',toilet:'Bathroom break',lunch:'Lunch break',
    print:'Printing',coffee:'Getting kopi',cheer:'Project won!',chat:'Pantry chat',late:'Working OT',exit:'Clocking out',arrive:'Clocking in',
    patrol:'Checking on the team',bring:'Coffee run',copies:'Collecting printouts',browse:'Taking five',clean:'Morning clean-up',guard:'Night patrol',pose:'Team photo'
  };
  const loc=(p,act='type',opt={})=>({p,act,dir:1,...opt});
  // Timed waypoints follow the clear aisles. Each stop can add a separate activity.
  function path(at,start,steps,speed=2.4,loop=false) {
    let from=start,dir=1,pieces=[],duration=0;
    for(const [to,wait=0,act='walk',flags={}] of steps){
      const move=Math.hypot(to[0]-from[0],to[1]-from[1])/(flags.fast?speed*1.55:speed);
      if(move>0)dir=P(...to)[0]>=P(...from)[0]?1:-1;
      pieces.push({from,to,move,dir,wait,act,flags});
      duration+=move+wait;from=to;
    }
    if(loop)at%=duration;
    if(at<0 || at>=duration)return null;
    for(const {from,to,move,dir,wait,act,flags} of pieces){
      if(at<move){
        const p=from.map((v,i)=>v+(to[i]-v)*(at/move));
        return loc(p,flags.go||'walk',{walk:true,dir,carry:flags.carry});
      }
      at-=move;
      if(at<wait)return loc(to,act,{dir:flags.face||dir,carry:flags.hold});
      at-=wait;
    }
    return null;
  }
  function shift(actor,idx,seat,sec,day,boss,working,group){
    const [u,v]=seat,turn=[u,aisle],near=[2.65,aisle],far=[14.13,aisle],door=[14.13,2.6];
    const step=(p,go='walk',carry)=>[p,0,'walk',{go,carry,fast:go==='rush'}];
    const waiting=sec<0?sec+540:sec;
    const arrival=524+idx*2;
    const ot=actor.hero || actor.role==='ceo' || (idx+day)%3===0;
    const leave=270+(ot?(working?116:69)+idx*3:idx*2);
    if(waiting>=480){
      if(waiting<arrival)return null;
      return path(waiting-arrival,entry,[door,far,turn,seat].map(p=>step(p,'arrive','case')),3.3)||loc(seat);
    }
    if(sec>=leave)return path(sec-leave,seat,[turn,far,door,entry].map(p=>step(p,'exit','case')));
    if(group){
      const order=[1,2,0,5,3,4].filter(i=>i<group);
      const spot=[8.15+2.2*(order.indexOf(idx)-(group-1)/2),9.38];
      const side=v>6?u:idx===1?2.55:idx===2?6.2:14.1;
      const route=v>6?[[side,spot[1]]]:[turn,[side,aisle],[side,spot[1]]];
      if(sec<23){
        const at=sec-1-idx*.42;
        if(at<0)return loc(seat);
        return path(at,seat,[...route,spot].map(p=>step(p)))||loc(spot,'pose',{dir:spot[0]>7?-1:1});
      }
      return path(sec-23,spot,[...route.reverse(),seat].map(p=>step(p)))||loc(seat);
    }
    const normal=()=>loc(seat,sec>=270&&((sec+idx*7)%28)<7?'doze':'type',{late:sec>=270});
    function trip(at,dest,act,wait,carry){
      return path(at,seat,[step(turn),step(near),[dest,wait,act,{face:-1}],step(near,carry==='cup'?'bring':'copies',carry),
        step(turn,'walk',carry),step(seat,'walk',carry)]);
    }
    if(sec<38){
      const at=sec-[.4,17,-6,12,-4,22][idx];
      const going=[0,1,2].includes(idx);
      return trip(at,going?kopi:copier,going?'coffee':'print',going?3:4,going?'cup':'paper')||normal();
    }
    if(sec>=38&&sec<86){
      // Colleagues join a real queue while the jam is cleared.
      if(idx===1||idx===3||idx===4||idx===0){
        const rank=[0,1,0,2,3][idx],spot=[copier[0]+.05*rank,copier[1]-rank*1.23];
        const at=sec-40-rank*3;
        const task=path(at,seat,[step(turn),step(near),[spot,12-rank*1.25,rank?'queue':'jam',{face:-1}],
          [spot,1,'print'],step(near,'copies','paper'),step(turn,'copies','paper'),step(seat,'copies','paper')]);
        if(task)return task;
      }
      if(sec>67 && idx%2===0 && sec<74)return loc(seat,'stress');
      if(idx===2 && sec<59)return loc(seat,'slack');
      if(idx===5)return trip(sec-59,kopi,'sip',4,'cup')||normal();
    }
    if(sec>=86&&sec<128){
      const dest=[[2.35,4.55],[3.45,4.92],[2.24,2.26]][idx%3];
      const at=sec-87-idx*1.45;
      if(idx<3 && at>=0){
        const task=path(at,seat,[step(turn),step(near),[dest,12,'sip',{face:idx===1?-1:1}],
          [dest,5,'chat',{face:idx===1?-1:1}],step(near),step(turn),step(seat)]);
        if(task)return task;
      }
      return loc(seat,(sec+idx*3)%19<12?'lunch':'slack');
    }
    if(sec>=128&&sec<217){
      // A coffee, a second coffee and a dash to the bathroom.
      const at=sec-128-idx*11;
      const task=path(at,seat,[step(turn),step(near),[kopi,2.3,'sip',{face:-1}],step(near,'bring','cup'),step(turn,'bring','cup'),
        [seat,1.8,'sip',{carry:'cup'}],step(turn,'rush'),step(far,'rush'),step(door,'rush'),[wc,4.5,'toilet',{go:'rush',fast:true}],
        step(door),step(far),step(turn),step(seat)]);
      if(task)return task;
      if((sec+idx*5)%36<5)return loc(seat,'stress');
    }
    if(sec>=217&&sec<258){
      if(actor===boss){
        const task=path(sec-218,seat,[step(turn,'patrol'),[near,3,'chat',{go:'patrol'}],[far,2,'chat',{go:'patrol'}],
          [near,1,'chat',{go:'patrol'}],step(turn,'patrol'),step(seat,'patrol')],1.4);
        if(task)return task;
      }else if(sec<246)return loc(seat,'slack');
      if(idx===3)return loc(seat,'doze');
    }
    if(sec>=258&&sec<270&&idx%2)return loc(seat,'stress');
    if(sec>285 && ot){
      const at=(sec-285-idx*5)%46;
      if(at>=0&&sec<leave-18)return trip(at,kopi,'sip',4,'cup')||normal();
    }
    return normal();
  }
  const accents={developer:'#4d9fd4',marketing:'#ed7b5c',manager:'#9463b4',ceo:'#314b74',cfo:'#54778a',hr:'#ec779e',admin:'#51bf9b'};
  function occupants(s,level,floorNo){
    const lead={hero:true,role:'founder',name:'You',face:0};
    if(level<0)return [lead,...crew.map((name,i)=>({name,face:i+1,role:i===4?'ceo':'staff'}))];
    return [lead,...s.people].slice(floorNo*6,floorNo*6+6);
  }
  function office(s,view,ctx){
    const {t,sec,level,actors,seats,day,env,win,loss,typing,arrivals}=view;
    const r=A.rooms[level+1],items=[],lights=[],focus=[],people=[];
    const queue=(z,draw)=>items.push({z,draw});
    const boss=actors.find(p=>p.role==='ceo')||actors[0];
    const onDuty=sec<420 || sec>=524;
    const busy=s.active.length>0;
    const group=photoDay(day)&&actors.length>1&&sec<38?actors.length:0;
    let flashlight;
    if(level<2){
      if(level!==0||sec<430) {A.grill(433,173,t);A.lamp(477,167)}
      const pass=t*32+86,carX=528-pass%332,bikeX=206+(t*46+97)%334;
      A.bike(bikeX,409-bikeX*.5,t,1,env.rain>.2,false);
      A.car(carX,449-carX*.5,t,floor(pass/332)%4,true);
    }else{
      A.train(t);
    }
    const seatIndices=new Set();
    if(onDuty)actors.forEach((a,i)=>{
      const seat=seats[i];
      let pos=shift(a,i,seat,sec,day,boss,busy,group);
      if(!pos)return;
      const since=t-arrivals.get(a.uid);
      if(since>=0 && since<10 && sec<270){
        const pathIn=path(since,entry,[[[14,2.6]],[[14,aisle]],[[seat[0],aisle]],[seat]]);
        if(pathIn)pos={...pathIn,act:'arrive',carry:'case'};
      }
      const atSeat=pos.p===seat;
      if(atSeat)seatIndices.add(i);
      if(win && pos.act!=='toilet')pos={...pos,act:'cheer',walk:false,carry:null};
      else if(atSeat&&loss)pos.act='stress';
      else if(a.hero&&atSeat&&typing)pos.act='type';
      people.push({...pos,a,i,atSeat});
    });
    const passing=people.find(p=>p.a===boss&&p.act==='patrol');
    if(passing)for(const p of people)if(p.act==='slack'&&Math.abs(p.p[0]-passing.p[0])<2.4)p.act='fake';
    const inside=people.some(p=>p.act==='toilet');
    A.restroom(inside);
    A.clockFace(68,74,view.minutes);
    if(inside)A.bubble(357,114,'!',t);
    if(sec<400 || sec>514)A.steam(128,60,t);
    const jammed=people.some(p=>p.act==='jam'||p.act==='queue');
    queue(142,()=>A.printer(...P(1.1,8.55),jammed||people.some(a=>a.act==='print'),t));
    // Draw chairs, staff, desks and animals by depth so walking paths pass behind furniture.
    seats.forEach(([u,v],i)=>{
      const [x,y]=P(u,v);
      if(!seatIndices.has(i))queue(y-.5,()=>A.chair(u,v,r));
      queue(y+8,()=>A.station(u,v,r,seatIndices.has(i),t,i,actors[i]?.rank||0));
      if(seatIndices.has(i))lights.push([x+18,y-18]);
    });
    for(const p of people){
      const {a,act,dir,walk,carry,i}=p,[x,y]=P(...p.p);
      const what=p.late&&act==='type'?'late':act;
      const look=outfitFor(a,day),activity=actions[what]||'At work';
      const badge=a.rank?Game.rankName(a)+' · ':'';
      focus.push({x,y:y-(a.hero?26:20),name:a.name,what,text:badge+(look?look.name+' · '+activity:activity),i});
      if(act==='toilet')continue;
      queue(y+(act==='pose'?14:0),()=>{
        A.person(x,y,a.face%7,act,t,dir,{walk,carry,hero:a.hero,rank:a.rank,suit:accents[a.role],outfit:look?.style});
      });
    }
    if(sec>=416&&sec<497){
      const p=path(sec-416,entry,[[[14,aisle]],[[2.6,aisle],1],[[2.6,10.4]],[[14,10.4]],[[14,1.4]],[entry,1]],1.7,true);
      const [x,y]=P(...p.p);
      queue(y,()=>A.person(x,y,5,'guard',t,p.dir,{walk:p.walk,hat:'cap',suit:'#354381'}));
      flashlight=[x,y,p.dir];
      focus.push({x,y:y-20,name:'Security',what:'guard',text:actions.guard});
    }
    if(sec>=492&&sec<535){
      const p=path(sec-492,entry,[[[14,aisle]],[[2.6,aisle],1],[[2.6,10.5]],[[14,10.5]],[entry,1]],1.18,true);
      const [x,y]=P(...p.p);
      queue(y,()=>A.person(x,y,1,'clean',t,p.dir,{walk:p.walk,hat:'clean',suit:mintGreen}));
      focus.push({x,y:y-20,name:'Cleaner',what:'clean',text:actions.clean});
    }
    const target=seats[0],lunch=sec>=88&&sec<129;
    const kitty=catPath(target,sec,lunch);
    const [kx,ky]=P(...kitty.p);
    queue(ky+10,()=>A.kitten(kx,ky-kitty.height,t,kitty.dir,kitty.act));
    if(kitty.act==='steal'||kitty.act==='nap')focus.push({x:kx,y:ky-12-kitty.height,name:'Kopi',what:kitty.act,text:kitty.act==='steal'?'Stole a burger!':'Asleep on the keyboard'});
    if(level===0){
      queue(182,()=>{A.block(6.9,8,1.6,1,0,10,'#ffcd80');A.cup(...P(7.6,8.5,10))});
    }
    if(level===1&&!group){
      queue(211,()=>{A.block(7.8,10.38,1.4,.89,0,15,'#eaaa69');A.block(8.1,10.45,.95,.7,15,10,'#ffd18c')});
    }
    if(!group)queue(229,()=>A.plant(...P(12.2,10.76),11,1));
    items.sort((a,b)=>a.z-b.z).forEach(q=>q.draw());
    A.foreground(level);
    if(level>=2){
      // Reflections along the front glass.
      line(...P(15,0,4),...P(15,11.5,4),'#e8ffffa6');
      line(...P(15,11.5,4),...P(0,11.5,4),'#ffffff99');
    }
    A.ambience(env,t,false,level,people.length>0,lights,flashlight);
    return focus;
  }
  const mintGreen='#36c5aa';
  function catPath(seat,sec,lunch){
    const [u,v]=seat;
    const bed=[u+.95,v+.3],foyer=[13.7,10.55],table=[3.4,5.45],door=[13.9,5.9],rug=[2.67,10.66];
    let k;
    if(lunch){
      k=path(sec-88,table,[[table,3,'sit'],[door,1,'steal',{go:'steal'}],[foyer,2,'steal',{go:'steal'}],
        [rug,3,'steal',{go:'steal'}],[table,2]],2.05,true);
    }else{
      k=path(sec,foyer,[[rug,1],[table,3,'sit'],[door],[foyer],[bed,7,'nap'],[rug],[foyer]],2.75,true);
    }
    return {...k,height:k.act==='nap'?16:0};
  }

  // Left-hand traffic. The delivery rider has the shop-side lane to themselves.
  // Opposing vehicles share a speed and an offset so they never catch one another.
  function traffic(t,riding){
    const distance=t*65+170,loop=1030;
    const car={x:548-distance%loop,y:263,kind:floor(distance/loop)%4};
    const bike={x:548-(distance+483)%loop,y:266};
    const cycle=(t%540-270)%14;
    const x=cycle<4?-31+258*(1-Math.pow(1-cycle/4,1.45)):cycle<7?227:227+Math.pow((cycle-7)/7,1.3)*291;
    const pullIn=Math.max(0,Math.min(1,(cycle-3)*1.5,(8-cycle)*1.5));
    const rider=riding?{x,y:217-4*pullIn,pickup:cycle>=4&&cycle<7}:{x:(t*49)%641-90,y:217};
    return {rider,car,bike};
  }
  function street(view){
    const {t,day,env,mode}=view;
    const lunch=mode==='mamak',riding=mode==='deliver',flipping=mode==='grill';
    const {rider,car,bike}=traffic(t,riding);
    A.lamp(10,188);A.lamp(335,176);A.lamp(465,187);
    // Outside the mamak. Tables, plastic stools, teh tarik and lunch companions.
    for(const x of [52,134,386]){
      const hero=x===134&&lunch;
      const id=hero?0:x===52?2:4;
      A.person(x-20,177,id,(t+x)%8<4?'sip':'lunch',t,1,{hero});
      A.person(x+23,173,x===52?5:1,'slack',t,-1);
      box(x-2,164,5,20,'#c13f37');rect(x-10,183,21,2,ink);
      oval(x,166,21,7,ink);oval(x,164,20,6,'#f4ba71');oval(x,164,10,4,paper);
      A.burger(x,165);A.cup(x-12,163);A.cup(x+12,164);
      A.steam(x+8,154,t);box(x-6,177,14,10,'#d64840');rect(x-4,181,10,7,'#8d3d45');
    }
    A.grill(224,181,t,flipping);
    A.person(276,182,2,'chat',t,-1,{outfit:outfitFor({name:'Nur'},day)?.style});
    A.person(303,187,3,'browse',t,-1,{carry:'case',outfit:outfitFor({name:'Amir'},day)?.style});
    const walk=(t*22)%550;
    A.person(515-walk,193,1,'walk',t,-1,{walk:true,carry:'cup',outfit:outfitFor({name:'Priya'},day)?.style});
    const cat=(t*29)%490;
    A.kitten(cat,192,t,1,cat>227?'steal':'sit');
    A.bike(rider.x,rider.y,t,1,env.rain>.1,riding,rider.pickup);
    if(rider.pickup)A.burger(rider.x-16,rider.y-38+Math.sin(t*4)*2);
    A.bike(bike.x,bike.y,t,-1,env.rain>.1,false);
    A.car(car.x,car.y,t,car.kind);
    A.ambience(env,t,true,-1,true,[[52,155],[134,155],[225,150],[386,155]]);
    return [];
  }
  function bedroom(t,sec,env) {
    const awake=sec>=492;
    A.block(4.1,2,4.35,2.88,0,11,'#aa6942');
    A.block(4,2,.35,2.88,0,26,'#bb6d45');
    A.block(4.18,2,4.25,2.82,10,6,'#fff0d9');
    A.block(4.45,2.38,.98,2.06,16,4,'#fffee8');
    const [x,y]=P(5.35,3.43);
    A.block(5.9,2,2.5,2.84,16,5,'#64c6c6');
    for(let i=0;i<4;i++)A.flat(6.3+i*.5,2,.14,2.8,21.4,'#f9f5d3');
    if(!awake)A.person(x-7,y-15,0,'sleep',t);
    A.block(3.3,8,2.9,1.5,0,12,'#d4834d');
    A.clockFace(...P(3.78,8.6,20),awake?427:140);
    A.cup(...P(5,8.5,12));
    A.plant(...P(12,3),4,1.4);
    A.kitten(x+29,y+2,t,1,awake?'sit':'nap');
    if(awake){
      const p=path(sec-492,[5.2,5.75],[[[2.5,5.75]],[[2.35,2.8],7,'sip'],[[2.5,5.75],1],[[14,5.75]], [entry,8]],1.25);
      if(p)A.person(...P(...p.p),0,p.act,t,p.dir,{walk:p.walk,hero:true,carry:p.p[0]>6?'case':null});
    }
    A.ambience(env,t,false,0,false,[[x+46,y]]);
    return [];
  }
  function phase(sec,employee){
    if(employee){
      if(sec>=450&&sec<524)return 'home';
      if(sec>=90&&sec<122)return 'mamak';
      if(sec>=270&&sec<345)return 'deliver';
      if(sec>=345&&sec<450)return 'grill';
    }
    return 'office';
  }
  function describe(view,people){
    const {sec,mode,env,level}=view;
    if(mode==='home')return sec>=492?'Wake up · Kopi before work':'Home · Asleep with Kopi';
    if(mode==='grill')return 'Night market · Flipping burgers';
    if(mode==='deliver')return env.rain>.1?'Raincoats on · Food delivery':'Evening shift · Food delivery';
    if(mode==='mamak')return 'Lunch · At the mamak';
    if(people.some(p=>p.what==='cheer'))return 'Team celebration · Project won!';
    if(people.some(p=>p.what==='pose'))return 'Traditional dress · Team photo';
    if(people.some(p=>p.what==='clean'))return 'Getting ready · Morning clean-up';
    if(people.some(p=>p.what==='guard'))return 'After hours · Security rounds';
    if(sec>=524)return 'Morning · Clocking in';
    if(people.some(p=>p.what==='exit'))return 'Knock-off time · Heading home';
    if(sec>=270){
      const ot=people.filter(p=>p.i!=null).length;
      return ot?'Overtime · '+ot+' still at work':'Lights out · Back tomorrow';
    }
    if(people.some(p=>p.what==='fake'))return 'Boss nearby · Everyone looks busy!';
    if(people.some(p=>p.what==='jam'))return 'Paper jam · Printer queue';
    if(people.some(p=>p.what==='steal'))return 'Kopi made off with lunch!';
    if(people.some(p=>p.what==='rush'))return 'Too much kopi · Toilet dash';
    if(people.some(p=>p.what==='stress'))return 'Deadline rush';
    if(sec>=86&&sec<128)return 'Lunch · Pantry break';
    if(sec<38)return 'Morning · Coffee run';
    if(people.some(p=>p.what==='nap'))return 'Kopi · Keyboard nap';
    return env.rain>.16?'Afternoon thunderstorm':sec<90?'Morning · At work':'Afternoon · At work';
  }
  // Reduced motion uses a single pose per activity. The clock and daylight still progress.
  const poses=[[38,4],[86,52],[90,89],[122,96],[128,126],[217,139],[258,224],
    [270,262],[300,274],[345,307],[416,370],[450,437],[492,465],[524,501],[540,531]];
  function create(canvas,ui){
    const ctx=canvas.getContext('2d',{alpha:false});
    const base=A.layer(),bg=base.getContext('2d');
    let baseKey='',last=0,mark=0,epoch=0,previous=null,reference,level,room=0;
    let sinceWork=-100,sinceWin=-100,sinceLoss=-100,arrivals=new Map(),known=[],focus=[],inspect=null,occasion='';
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const update=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt};
    function tick(now,force=false){
      const s=ui.state();
      if(!s||document.hidden)return;
      const reduced=ui.reduced()||motion.matches, paused=ui.paused();
      const nextLevel=s.accounts && s.phase!=='employee'&&s.phase!=='terminated'?s.office:-1;
      const changed=reference!==s||nextLevel!==level||s.accounts!==previous;
      if(changed){
        room=0;level=nextLevel;reference=s;previous=s.accounts;inspect=null;
        known=s.people.map(p=>p.uid);arrivals.clear();sinceWork=sinceWin=sinceLoss=-100;
        baseKey='';
      }
      if(epoch>s.time||s.time>epoch+1){
        arrivals.clear();sinceWork=sinceWin=sinceLoss=-100;inspect=null;
      }
      if(epoch!==s.time||changed){epoch=s.time;mark=now}
      if(!force && (paused||reduced||now-last<60))return;
      last=now;
      const live=s.time+(paused||reduced?0:Math.min(.999,Math.max(0,now-mark)/1000));
      const day=Game.clock(live).day;
      const still=photoDay(day)&&live%540<38?15:poses.find(([end])=>live%540<end)[1];
      const t=reduced?live-live%540+still:live;
      const sec=t%540;
      const minutes=Game.clockMinute(live);
      const mode=phase(sec,level===-1),streetMode=['mamak','deliver','grill'].includes(mode);
      const env=A.weather(minutes,day);
      env.reduced=reduced;
      const rooms=level<0?1:Math.ceil((s.people.length+1)/6);
      if(!changed&&known.length!==s.people.length){
        const ids=s.people.map(p=>p.uid);
        s.people.forEach((p,i)=>{
          if(!known.includes(p.uid)){if(!reduced)arrivals.set(p.uid,t);if(!p.byHr)room=floor((i+1)/6)}
        });
        known=ids;
        for(const id of arrivals.keys())if(!ids.includes(id))arrivals.delete(id);
      }
      room=Math.min(rooms-1,room);
      ui.floor.hidden=rooms===1;
      if(rooms>1)update(ui.floor,'Floor '+(room+1)+'/'+rooms+' ›');
      const actors=occupants(s,level,room);
      const n=level<0?6:Math.min(6,Math.max(actors.length,Game.seats(s)-room*6+1));
      const seats=deskPlan.slice(0,n);
      const key=[mode,level,room,n,round(env.dusk*32),round(env.night*32),round(env.rain*16)].join('/');
      if(key!==baseKey){
        A.use(bg);bg.clearRect(0,0,W,H);
        A.sky(env);A.road(streetMode,level);
        if(!streetMode)A.officeShell(mode==='home'?0:level,mode==='home'?[]:seats,room);
        baseKey=key;
      }
      A.use(ctx);ctx.drawImage(base,0,0);
      const view={mode,level,actors,seats,t,sec,minutes,day,env,floorNo:room,arrivals,
        win:live-sinceWin>=0&&live-sinceWin<3,loss:live-sinceLoss>=0&&live-sinceLoss<3,typing:live-sinceWork>=0&&live-sinceWork<1.1};
      focus=mode==='home'?bedroom(t,sec,env):streetMode?street(view):office(s,view,ctx);
      const pick=inspect&&now<inspect.until?focus.find(p=>p.name===inspect.name):null;
      const text=pick?pick.name+' · '+pick.text:view.win&&occasion?occasion:describe(view,focus);
      update(ui.caption,text);
      if(canvas.getAttribute('aria-label')!==text)canvas.setAttribute('aria-label',text);
      if(canvas.dataset.mode!==mode)canvas.dataset.mode=mode;
      const period=minutes<420||minutes>=1140?'night':minutes>=1050?'sunset':minutes<720?'morning':'day';
      if(canvas.dataset.period!==period)canvas.dataset.period=period;
      const weather=env.rain>.1?'rain':'clear',count=String(focus.filter(p=>p.i!=null).length);
      if(canvas.dataset.weather!==weather)canvas.dataset.weather=weather;
      if(canvas.dataset.people!==count)canvas.dataset.people=count;
      update(ui.verb,mode==='grill'?'Cook':mode==='deliver'?'Deliver':mode==='home'||mode==='mamak'?'Collect':'Work');
      ui.board.classList.add('drawn');
    }
    function render(){tick(performance.now(),true)}
    let frame=0;
    function animate(now){
      frame=0;
      if(document.hidden||motion.matches||ui.reduced()||ui.paused())return;
      tick(now);frame=requestAnimationFrame(animate);
    }
    function sync(){
      render();
      if(!frame&&!document.hidden&&!motion.matches&&!ui.reduced()&&!ui.paused())frame=requestAnimationFrame(animate);
    }
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',sync);
    ui.floor.onclick=()=>{const s=ui.state();room=(room+1)%Math.ceil((s.people.length+1)/6);inspect=null;sync()};
    canvas.addEventListener('click',e=>{
      if(level<0&&!ui.preview)return;
      const r=canvas.getBoundingClientRect(),x=(e.clientX-r.x)/r.width*W,y=(e.clientY-r.y)/r.height*H;
      const distance=p=>Math.hypot(p.x-x,p.y-y);
      const actor=focus.filter(p=>distance(p)<25).sort((a,b)=>distance(a)-distance(b))[0];
      inspect=actor?{name:actor.name,until:performance.now()+4700}:null;
      sync();
    });
    return {sync,work:()=>{sinceWork=ui.state().time},result:(won,label='')=>{occasion=label;if(won)sinceWin=ui.state().time;else sinceLoss=ui.state().time}};
  }
  return {create,phase,traffic};
})();
