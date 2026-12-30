/* Pure game rules. Time is measured in whole seconds, money in ringgit rounded to sen. */
const Game = (() => {
  const TARGET = 5000, SALE = 75000, MIN_WINS = 5;
  const legacies = [
    { id:'repeat', icon:'log', name:'Repeat business', cost:3,
      desc:'Queue ten runs instead of three for any Local or Major project.' },
    { id:'reserve', icon:'coins', name:'Safety net', cost:4,
      desc:'Recover at RM 5,000 the first time each company runs out of cash.' },
    { id:'fast', icon:'bolt', name:'Fast track', cost:4,
      desc:'Add 25% speed to new in-house projects. An 8m job takes 6m 24s.' },
    { id:'slot', icon:'case', name:'Extra capacity', cost:6,
      desc:'Run one more in-house project at a time, even before hiring.' },
    { id:'keys', icon:'building', name:'Shoplot keys', cost:7,
      desc:'Move out of the home office for free. Start future companies in the shoplot.' },
    { id:'partner', icon:'ceo', name:'Co-founder', cost:9,
      desc:'Bring back one employee from your last sale per company. No salary or contributions.' }
  ];
  const newLegacy = () => ({ unlocked: [], history: [], alumni: [], best: 0, credit: 0 });
  const focuses = [
    {id:'steady',icon:'coins',name:'Safety first',desc:'15% smaller losses'},
    {id:'swift',icon:'bolt',name:'Fast delivery',desc:'+12% project speed'},
    {id:'bold',icon:'rocket',name:'Big bets',desc:'12% more on Bold wins'}
  ];
  const focusOf = id => focuses.find(f=>f.id===id);
  // A founder with stars from an earlier version may choose once before the next sale.
  function chooseFocus(s,id) {
    const focus=focusOf(id);
    if (!focus || !working(s) || !s.stars || focusOf(s.legacy.focus)) return false;
    s.legacy.focus=id;
    log(s,focus.name+' · '+focus.desc+' in-house.','win');
    return true;
  }
  const has = (s, id) => s.legacy.unlocked.includes(id);
  const available = s => Math.max(0,s.stars + (s.legacy.credit||0) + (s.legacy.bidPoints||0) - legacies.reduce((n, p) => n + (has(s, p.id) ? p.cost : 0), 0));
  const bidReward = s => Number(s.accounts?.boldWins>=5 && s.accounts?.boldNet>0);
  const capital = stars => TARGET + Math.min(5, stars) * 2500;
  const openingOffice = s => has(s, 'keys') ? 1 : 0;
  const earned = s => s.stars * 10;
  // A tier is awarded by one qualifying exit, never by adding smaller sales together.
  const milestone = (s, tier) => s.legacy.best >= tier;
  const seats = (s, level=s.office) => offices[level].seats + Number(milestone(s,3));
  const round = n => Math.round((n + Number.EPSILON)*100)/100;
  const autoDefaults = () => ({enabled:false, risk:35, bold:false, minutes:10, principal:100, extra:500});
  const cfoDefaults = () => ({enabled:false, minutes:10, extra:1000});
  const validCfo = p => !!p && typeof p.enabled==='boolean' && Number.isInteger(p.minutes) &&
    p.minutes>=1 && p.minutes<=1440 && Number.isInteger(p.extra) && p.extra>=0 && p.extra<=999999999;
  function validPolicy(p) {
    const integer=(n,min,max)=>Number.isInteger(n) && n>=min && n<=max;
    return p && integer(p.risk,5,100) && p.risk%5===0 && typeof p.bold==='boolean' &&
      integer(p.minutes,0,1440) && [0,25,50,75,100].includes(p.principal) && integer(p.extra,0,999999999);
  }
  const batchSize = s => has(s,'repeat') ? 10 : 3;
  const major = j => !!j.office && !j.local;
  function unlock(s, id) {
    const perk = legacies.find(p => p.id === id);
    if (!perk || has(s, id) || available(s) < perk.cost || !working(s)) return false;
    s.legacy.unlocked.push(id);
    if (id === 'keys' && s.phase === 'owner' && s.office === 0) {
      s.office = 1;
      s.accounts.impact.offices += offices[1].cost;
    }
    log(s, 'Permanent perk unlocked · ' + perk.name + '.', 'win');
    return true;
  }
  const perks = [
    { name:'Kopi O', icon:'coffee', cost:150, click:.5 },
    { name:'New Keyboard', icon:'keyboard', cost:550, click:.5, idle:1.20 },
    { name:'Office Chair', icon:'chair', cost:400, idle:1.80 },
    { name:'Faster PC', icon:'pc', cost:1200, idle:6 }
  ];
  const offices = [
    { name:'Home office', image:'founder', seats:2, bonus:0, cost:0, unlock:'Admin & Marketing' },
    { name:'Shoplot office', image:'studio', seats:5, bonus:12, cost:12000, unlock:'Developer, Manager & HR' },
    { name:'City suite', image:'suite', seats:10, bonus:25, cost:45000, unlock:'CFO & major projects' },
    { name:'TRX headquarters', image:'trx', seats:14, bonus:40, cost:160000, unlock:'CEO & ASEAN Campaign' },
    { name:'Menara BukaBoss', image:'tower', seats:20, bonus:60, cost:620000, unlock:'Smart City Grid' },
    { name:'Global HQ', image:'world', seats:28, bonus:80, cost:2200000, unlock:'Worldwide offices & outsourcing' }
  ];
  const roles = [
    { id:'admin', name:'Admin', office:0, gross:2400, points:1, speed:5 },
    { id:'marketing', name:'Marketing', office:0, gross:3200, points:1, field:'Brand', extra:4 },
    { id:'developer', name:'Developer', office:1, gross:4800, points:1, field:'Tech', extra:4 },
    { id:'manager', name:'Manager', office:1, gross:6600, points:2, speed:10, max:2 },
    { id:'cfo', name:'CFO', office:2, gross:10000, points:2, protection:15, max:1 },
    { id:'ceo', name:'CEO', office:3, gross:16000, points:4, profit:18, max:1 },
    { id:'hr', name:'HR Manager', office:1, gross:5600, points:1, max:1 }
  ];
  const jobs = [
    { name:'Kopitiam Menu', icon:'coffee', field:'Brand', seconds:90, chance:55, gain:1150, loss:650, staff:0 },
    { name:'Batik Web Store', icon:'pc', field:'Tech', seconds:150, chance:47, gain:2750, loss:1450, staff:1 },
    { name:'Delivery App', icon:'phone', field:'Tech', seconds:240, chance:43, gain:6000, loss:3600, staff:2 },
    { name:'Citywide Launch', icon:'rocket', field:'Brand', seconds:360, chance:39, gain:14000, loss:8000, staff:4, office:1, local:true, publicSector:true },
    { name:'Cloud Rollout', icon:'pc', field:'Tech', seconds:480, chance:36, gain:36000, loss:18500, staff:6, office:2 },
    { name:'ASEAN Campaign', icon:'rocket', field:'Brand', seconds:720, chance:33, gain:78000, loss:39000, staff:9, office:3, publicSector:true },
    { name:'Smart City Grid', icon:'building', field:'Tech', seconds:960, chance:30, gain:180000, loss:80000, staff:13, office:4, publicSector:true },
    { name:'Fintech Hub', city:'Singapore', region:'Asia', cost:0, icon:'pc', field:'Tech', seconds:1200, chance:28, gain:300000, loss:150000, staff:16, office:5, fee:55000, partner:58 },
    { name:'Solar Network', city:'Nairobi', region:'Africa', cost:320000, icon:'sun', field:'Tech', seconds:1440, chance:27, gain:380000, loss:195000, staff:19, office:5, fee:72000, partner:56, publicSector:true },
    { name:'Sports Festival', city:'São Paulo', region:'South America', cost:520000, icon:'star', field:'Brand', seconds:1620, chance:26, gain:500000, loss:260000, staff:22, office:5, fee:90000, partner:54 },
    { name:'Fashion Week', city:'London', region:'Europe', cost:850000, icon:'case', field:'Brand', seconds:1800, chance:25, gain:650000, loss:330000, staff:25, office:5, fee:125000, partner:52 }
  ];
  const regions = jobs.flatMap((j, i) => j.city ? [i] : []);
  const worldLevel = offices.length - 1;
  // Each client's introduction uses a normal project. Later commissions borrow
  // its staffing, specialty and slot, priced separately in the client book.
  const clients=[
    {name:'Uncle Lim',shop:'Lim Kopitiam',icon:'lim',steps:[
      [0,'Kopitiam Menu',1150,'Add a QR menu for the breakfast crowd?'],
      [1,'Online ordering',3500,'Can add delivery tracking also ah?'],
      [3,'Second outlet',12000,'Can you design our new signboard too?'],
      [5,'Nationwide franchise',85000,'Our franchisees need a training kit. Can help?'],
      [6,'International expansion',350000,'One last thing. Can we launch in two languages?']
    ]},
    {name:'Kak Mira',shop:'Mira Batik',icon:'mira',steps:[
      [1,'Batik Web Store',2750,'Could shoppers preview the colours on a model?'],
      [2,'Batik fitting app',7200,'Can we add a size guide before Raya?'],
      [3,'Raya collection',17500,'Can you book a live fashion show too?'],
      [4,'Warehouse system',44000,'Can you link the pop-up stalls to our stock?'],
      [5,'ASEAN fashion tour',105000,'Can we stream the runway show to our fans?']
    ]},
    {name:'Ravi',shop:'Roda Express',icon:'ravi',steps:[
      [2,'Delivery App',6000,'Can we add live rider locations?'],
      [3,'KL rider launch',16800,'Can your team run a rider sign-up booth?'],
      [4,'Fleet dashboard',45000,'Can dispatch see fuel costs too?'],
      [5,'Regional delivery pass',98000,'Can you add a student campaign?'],
      [6,'Smart logistics grid',250000,'Can we include cold storage on the map?']
    ]}
  ];
  const newClients=()=>clients.map(()=>({stage:0,net:0,extras:0,attempts:0}));
  const clientStep=(s,c)=>clients[c]?.steps[s.accounts.clients[c].stage];
  function commission(s,c,bold=false){
    const step=clientStep(s,c);
    if(!step)return null;
    const [id,name,fee]=step,stage=s.accounts.clients[c].stage;
    const j=offer(s,id,false,bold);
    const scale=fee/jobs[id].gain;
    for(const key of ['gain','loss','adjustment','protected','premium','daring']){
      if(j[key])j[key]=Math.round(j[key]*scale);
    }
    // Loyal clients give repeat work a small edge, leaving room for losses.
    j.chance=Math.min(j.bold?88:98,j.chance+stage);
    return {...j,name,client:c,stage};
  }
  function needs(s,j){
    if(!j)return 'Story complete';
    if(s.active.some(a=>a.id===j.id))return 'Project busy';
    if(s.office<(j.office||0))return offices[j.office].name+' needed';
    if(s.staff<j.staff)return j.staff+' staff needed';
    if(inHouse(s)>=slots(s))return 'All slots busy';
    return '';
  }
  function startClient(s,c,bold=false,random=Math.random){
    if(s.phase!=='owner'||!clients[c])return false;
    const j=commission(s,c,bold);
    if(needs(s,j))return false;
    sign(s,j,random);
    log(s,clients[c].name+' · Started '+j.name+'.');
    return true;
  }
  const pending=(s,j)=>j?.askAt!=null && !j.answer && j.askAt<=s.time && j.due>s.time;
  function requestQuote(j,choice){
    if(choice==='pass')return {gain:0,loss:0,seconds:0,chance:100};
    if(choice==='extend')return {gain:Math.round(j.gain*.20),loss:0,seconds:Math.ceil(j.seconds*.25),chance:100};
    if(choice==='express')return {gain:Math.round(j.gain*.45),loss:Math.round(j.loss*.45),seconds:0,chance:Math.max(15,j.chance-15)};
  }
  function fitsRequest(s,j,q){
    const b=s.auto.enabled?managerBudget(s):managerBudget(s,{minutes:0,extra:0,principal:0,risk:100});
    return fitsBudget(b,{loss:q.loss,seconds:j.due-s.time+q.seconds});
  }
  function answer(s,j,choice,random=Math.random,byManager=false){
    const q=requestQuote(j,choice);
    if(!q||s.phase!=='owner'||!s.active.includes(j)||!pending(s,j))return false;
    if(choice!=='pass'&&!fitsRequest(s,j,q))return false;
    j.answer=choice;
    if(choice!=='pass'){
      // Add-ons settle separately. The original win check and payout never change.
      j.extra={...q,roll:q.loss?random():0};
      j.loss+=q.loss;
      j.due+=q.seconds;
      j.seconds+=q.seconds;
    }
    log(s,(byManager?'Manager · ':'')+clients[j.client].name+' · '+({pass:'Kept original scope',extend:'Added work',express:'Express delivery'})[choice]+'.');
    return true;
  }
  function handleRequests(s,random){
    if(!s.auto.enabled||!s.auto.requests||!s.team.manager)return;
    for(const j of s.active.filter(j=>pending(s,j))){
      const q=requestQuote(j,'express');
      const express=s.auto.risk>=60&&q.chance*q.gain>(100-q.chance)*q.loss;
      if(express&&answer(s,j,'express',random,true))continue;
      const extra=requestQuote(j,'extend');
      if(extra.gain<=burn(s)*extra.seconds||!answer(s,j,'extend',random,true))answer(s,j,'pass',random,true);
    }
  }
  const goals = [
    {id:'win',icon:'coffee',name:'Win a project',reward:150,met:s=>s.won>0},
    {id:'hire',icon:'admin',name:'Hire your first employee',reward:200,met:s=>s.people.some(p=>!p.partner)},
    {id:'five',icon:'star',name:'Win 5 projects',reward:500,met:s=>s.won>=5},
    {id:'cash',icon:'coins',name:'Hold RM 100,000 after debt',reward:2500,met:s=>round(s.cash-outstanding(s))>=100000},
    {id:'tower',icon:'building',name:'Own Menara BukaBoss',reward:15000,met:s=>s.office>=4},
    {id:'world',icon:'rocket',name:'Open an overseas office',reward:50000,met:s=>s.branches.length>0}
  ];
  function awardGoals(s) {
    const a=s.accounts;
    for (const g of goals) {
      if (a.goals.includes(g.id) || !g.met(s)) continue;
      a.goals.push(g.id);
      a.bonuses+=g.reward;
      s.cash=round(s.cash+g.reward);
      log(s,'Milestone · '+g.name+' · +'+cash(g.reward)+'.','win');
    }
  }
  // Market news changes quotes, never an existing signature or a staff reserve.
  const events = [
    {id:'viral',name:'Kopi goes viral',icon:'cat',scope:'Brand',pct:20},
    {id:'cloud',name:'Cloud credits',icon:'pc',scope:'Tech',pct:18},
    {id:'tender',name:'Government tender',icon:'building',scope:'Government',pct:25},
    {id:'rush',name:'Festive rush',icon:'star',scope:'All',pct:12},
    {id:'launch',name:'Launch fever',icon:'rocket',scope:'Bold',pct:20},
    {id:'repairs',name:'Equipment repairs',icon:'keyboard',scope:'All',pct:-8},
    {id:'costs',name:'Hosting price hike',icon:'pc',scope:'Tech',pct:-10}
  ];
  const eventOf=id=>events.find(e=>e.id===id);
  const currentEvent=s=>s.accounts?.news?.left ? eventOf(s.accounts.news.id) : null;
  const matchesEvent=(e,j)=>e.scope==='All' || e.scope===j.field ||
    (e.scope==='Government' && j.publicSector) || (e.scope==='Bold' && j.bold);
  const eventTerms=e=>e.scope+' wins '+(e.pct>0?'+':'−')+Math.abs(e.pct)+'%';
  const newNews=random=>({seed:Math.floor(random()*4294967296)>>>0,after:3,id:'',left:0,count:0,net:0,recent:[]});
  function newsAfterResult(s) {
    const n=s.accounts.news;
    if (n.after>0) n.after--;
    if (n.after || n.left) return;
    // An independent, saved stream means previews and reloads cannot redraw events
    // or consume a contract roll. Never start with a setback or draw two in a row.
    const draw=max=>Math.floor(((n.seed=(Math.imul(n.seed,1664525)+1013904223)>>>0)/4294967296)*max);
    const pool=events.filter(e=>e.id!==n.id && (e.pct>0 || eventOf(n.id)?.pct>0) &&
      (e.scope!=='Tech' || s.staff>=1) && (e.scope!=='Government' || (s.office>=1 && s.staff>=4)) &&
      (n.count || e.scope!=='Bold'));
    const e=pool[draw(pool.length)];
    n.id=e.id;
    n.left=2;
    n.count++;
    n.after=4+draw(3);
    n.recent.unshift({...clock(s.time),id:e.id});
    n.recent.length=Math.min(4,n.recent.length);
    log(s,e.name+' · '+eventTerms(e)+' for the next 2 signings.',e.pct>0?'win':'goal');
  }
  const firstNames = ['Aina','Ryan','Priya','Amir','Mei','Lina','Daniel','Nur','Arif','Hana','Asha','Jin',
    'Sofia','Kai','Devi','Ken','Farah','Adam','Chloe','Irfan','Anya','Ravi','Lily','Sam','Maya','Ray','Isha','Zack','Alya','Drew'];
  const surnames = ['Tan','Ali','Lim','Rao','Lee','Noor','Chan','Kaur','Aziz','Wong'];
  const traits = [
    { title: 'Storyteller', good: 'Brand', weak: 'Tech', quote: 'I can turn a rough idea into a pitch people remember. I need help checking the technical details.' },
    { title: 'Problem solver', good: 'Tech', weak: 'Brand', quote: 'I spot technical problems before we ship. I’m less confident when a client wants a big creative pitch.' },
    { title: 'Big planner', good: 'Major', weak: 'Local', quote: 'I’m good at keeping several teams on schedule. I tend to overplan the small jobs.' },
    { title: 'Local expert', good: 'Local', weak: 'Major', quote: 'I know what local businesses need. Coordinating large rollouts across time zones is my weak spot.' }
  ];
  const ranks=['Junior','Senior','Team Lead','Director'];
  const thresholds=[0,6,28,120];
  const personalities=[
    {name:'Workaholic',perk:'+4% speed'},
    {name:'Perfectionist',perk:'+3 win points, −2% speed'},
    {name:'Social butterfly',perk:'+1 team win point'},
    {name:'Risk-taker',perk:'+5% base pay on Bold wins'}
  ];
  const grade=p=>p.rank||0;
  const gift=(p,type)=>p.nature===type?grade(p):0;
  const rankName=p=>ranks[grade(p)];
  const ready=p=>grade(p)<3&&(p.xp||0)>=thresholds[grade(p)+1];
  function rolePay(p){
    const base=roles.find(r=>r.id===p.role);
    return grade(p)?{...base,gross:Math.round(base.gross*(1+grade(p)*.12))}:base;
  }
  function raisePlan(s,p){
    if(!ready(p))return null;
    const next={...p,rank:grade(p)+1};
    const extra=p.partner?0:rolePay(next).gross-rolePay(p).gross;
    const rate=round(wage(s,next)-wage(s,p));
    const b=sharedBuffer(s,s.auto.enabled?s.auto:null,s.cfo.enabled?s.cfo:null);
    const hold=s.auto.enabled?round(outstanding(s)*s.auto.principal/100):0;
    const needed=round(b.exposure+b.extra+hold+(b.running+rate)*(b.horizon+Math.max(1,b.minutes)*60));
    return {next,extra,rate,needed,affordable:!rate||s.cash>=needed};
  }
  function promote(s,p,hr=false){
    if(s.phase!=='owner'||!s.people.includes(p))return false;
    const plan=raisePlan(s,p);
    if(!plan?.affordable)return false;
    if(hr&&(!s.team.hr||!s.hr.enabled||!s.hr.promote||hrPlan(s).targetGross+plan.extra>s.hr.budget))return false;
    p.rank=plan.next.rank;
    s.accounts.promotions++;
    log(s,(hr?'HR promoted ':'Promoted ')+p.name+' to '+rankName(p)+' · '+cash(wage(s,p))+'/s.','win');
    return true;
  }
  function autoPromote(s){
    if(!s.hr.enabled||!s.hr.promote||!s.team.hr)return;
    for(const p of s.people)if(ready(p))promote(s,p,true);
  }
  // Optional office moments never remove a person or spend cash without consent.
  function moment(p){
    if(p.partner||grade(p)===3)return null;
    const offset=(p.face+3*p.nature)%7;
    if(!p.party&&p.xp>=8+offset)return {key:'party',title:'Birthday',price:250,bonus:3,free:'Send birthday wishes',paid:'Throw a party'};
    if(!p.rival&&p.xp>=24+offset)return {key:'rival',title:'Rival offer',price:Math.round(rolePay(p).gross/4),bonus:5,free:'Offer mentoring',paid:'Give a loyalty gift'};
    return null;
  }
  function recognize(s,p,paid){
    if(s.phase!=='owner'||!s.people.includes(p))return false;
    const m=moment(p);
    if(!m||paid&&s.cash<=m.price)return false;
    p[m.key]=true;
    if(paid){
      s.cash=round(s.cash-m.price);
      s.accounts.payroll=round(s.accounts.payroll+m.price);
      s.accounts.gifts+=m.price;
    }
    p.xp+=paid?m.bonus:1;
    log(s,p.name+' · '+(paid?m.paid+' · −'+cash(m.price):m.free)+' · +'+(paid?m.bonus:1)+' XP.','win');
    return true;
  }
  const personName = n => firstNames[n % firstNames.length] + ' ' + surnames[(n * 7 + Math.floor(n / firstNames.length)) % surnames.length];
  function shortlist(s, id) {
    const role = roles.findIndex(r => r.id === id);
    if (role < 0 || s.phase !== 'owner') return [];
    const round = s.round, offset = role * 7 + round * 13;
    const used = new Set(s.people.map(p => p.name));
    const referred=!!s.team.ceo && id!=='ceo';
    return [0, 1, 2].map(index => {
      const trait = (index + offset) % 3;
      let n = offset + index * 11;
      while (used.has(personName(n))) n++;
      used.add(personName(n));
      const power = (role + 2 * round + index) % 3;
      return { uid: id + '-' + round + '-' + index, role: id, name: personName(n),
        face: (offset + index * 5) % roles.length, trait: trait === 2 ? 2 + (round % 2) : trait,
        referred, nature:(role+round+index)%4,rank:0,xp:0,
        strength:(referred ? 8 : 5)+power, weakness:(referred ? 1 : 3)+power };
    });
  }
  function modifier(person, job) {
    const trait = traits[person.trait];
    if (!trait) return 0;
    const matches = tag => tag === job.field || tag === (major(job) ? 'Major' : 'Local');
    return matches(trait.good) ? person.strength : matches(trait.weak) ? -person.weakness : 0;
  }
  const emptyTeam = () => Object.fromEntries(roles.map(r => [r.id, 0]));
  const HR_INTERVAL=60;
  const hiringRoles=roles.filter(r=>r.id!=='hr');
  const targetLimit=r=>r.max||offices[worldLevel].seats+1;
  const hrDefaults=()=>({enabled:false,budget:0,focus:'balanced',targets:Object.fromEntries(hiringRoles.map(r=>[r.id,0])),next:0});
  const validHr=p=>!!p && typeof p.enabled==='boolean' && Number.isInteger(p.budget) &&
    p.budget>0 && p.budget<=999999999 && ['balanced','Tech','Brand'].includes(p.focus) &&
    hiringRoles.every(r=>Number.isInteger(p.targets?.[r.id]) && p.targets[r.id]>=0 && p.targets[r.id]<=targetLimit(r));
  function restoreTeam(s) {
    // Keep pre-interview employees at their old odds without assigning random trade-offs.
    const counts = { ...emptyTeam(), ...(s.team || { admin: s.staff }) };
    if (!Array.isArray(s.people)) {
      s.people = [];
      roles.forEach((r, i) => {
        for (let n = 0; n < counts[r.id]; n++) {
          const k = s.people.length;
          s.people.push({ uid: 'legacy-' + k, name: personName(k), role: r.id, face: i, trait: -1 });
        }
      });
    }
    s.team = emptyTeam();
    s.people.forEach(p => s.team[p.role]++);
    s.staff = roles.reduce((sum, r) => sum + s.team[r.id], 0);
    s.round ??= s.staff;
    s.branches ??= [];
    s.legacy ??= newLegacy();
    s.legacy.alumni??=[];
    for(const p of [...s.people,...s.legacy.alumni]){
      p.nature??=(p.face||0)%4;
      p.rank??=0;
      p.xp??=0;
    }
    // Keep existing perks at the price originally paid.
    s.legacy.credit ??= legacies.reduce((n,p,i)=>n+(has(s,p.id) ? p.cost-[1,1,1,2,2,3][i] : 0),0);
    s.legacy.best ??= Math.max(s.legacy.global ? 5 : 0, ...s.legacy.history.map(h=>h.stars));
    s.partnerClaimed ??= false;
    s.loans ??= [];
    s.creditStep ??= 0;
    s.debt ??= 0;
    s.debtPaid ??= 0;
    s.stars ??= 0;
    if (!validPolicy(s.auto)) s.auto=autoDefaults();
    if (s.phase!=='owner' || !s.team.manager || s.auto.enabled!==true) s.auto.enabled=false;
    if (!validCfo(s.cfo)) s.cfo=cfoDefaults();
    if (!s.team.cfo || s.phase==='bankrupt') s.cfo.enabled=false;
    if (!validHr(s.hr)) s.hr=hrDefaults();
    if (!s.team.hr || s.phase!=='owner') s.hr.enabled=false;
    if (!s.hr.enabled) s.hr.next=0;
    else if (!Number.isInteger(s.hr.next) || s.hr.next<=s.time || s.hr.next>s.time+HR_INTERVAL) s.hr.next=s.time+HR_INTERVAL;
    // Preserve signed terms, including the old five-run queues.
    s.active.forEach(j => { if (j.remaining != null) j.batch ??= 5; });
    if (s.accounts) {
      s.accounts.clients??=newClients();
      s.accounts.promotions??=0;
      s.accounts.gifts??=0;
      for(const p of s.people)onboard(s,p);
      s.accounts.outsourcing ??= 0;
      s.accounts.rescue ??= 0;
      s.accounts.impact ??= newImpact();
      s.accounts.managed ??= {won:0,lost:0,net:0};
      s.accounts.cfoPaid ??= 0;
      s.accounts.cfoLast ??= null;
      s.accounts.hrHires ??= 0;
      // Credit visible achievements on old saves without changing their balance on load.
      if (!s.accounts.goals) {
        s.accounts.goals=goals.filter(g=>g.met(s)).map(g=>g.id);
        s.accounts.pastGoals=s.accounts.goals.slice();
      }
      s.accounts.bonuses ??= 0;
      s.accounts.news ??= newNews(Math.random);
      s.accounts.impact.focus ??= 0;
      for (const key of ['borrowed','repaid','interest','writeOff','boldWins','boldNet']) s.accounts[key] ??= 0;
    }
  }
  const total = (s, key) => roles.reduce((sum, r) => sum + s.team[r.id] * (r[key] || 0), 0);
  // One fictional pay month lasts four 9-minute workdays. Simplified flat contributions.
  const PAY_PERIOD = 2160;
  // A pay month is four shifts. Pay is per employee and only affects future in-house signings.
  const SHIFT=PAY_PERIOD/4;
  const bonusTiers=[10,25,50,100,200].map((percent,i)=>({percent,cut:[5,10,15,20,25][i]}));
  const staffState=(s,p)=>s.accounts?.retention?.[p.uid];
  function onboard(s,p){
    if(p.partner||!s.accounts)return;
    const rows=s.accounts.retention??={};
    rows[p.uid]??={check:s.time+SHIFT*2,missed:0,until:0,cut:0,passed:false,notice:0};
  }
  function staffMood(s,p){
    if(p.partner)return {partner:true,cut:0,risk:0};
    const row=staffState(s,p);
    if(!row)return {cut:0,risk:3,check:SHIFT*2};
    const cut=row.until>s.time?row.cut:0;
    return {cut,remaining:Math.max(0,row.until-s.time),notice:row.notice,
      check:Math.max(0,row.check-s.time),missed:row.missed,passed:row.passed,
      risk:cut?0:Math.min(22,3+row.missed*3+(row.passed?7:0))};
  }
  function staffOutput(s,recipients=[],cut=0){
    const paid=s.people.filter(p=>!p.partner);
    if(!paid.length)return 0;
    return round(paid.reduce((sum,p)=>sum+(recipients.includes(p)?cut:staffMood(s,p).cut),0)/paid.length);
  }
  function bonusQuote(s,uid='all',percent=25){
    const tier=bonusTiers.find(t=>t.percent===percent);
    if(!tier||s.phase!=='owner')return null;
    const eligible=s.people.filter(p=>!p.partner&&!staffMood(s,p).cut);
    const selected=eligible.filter(p=>uid==='all'||p.uid===uid);
    if(!selected.length)return null;
    const amount=round(selected.reduce((n,p)=>n+round(rolePay(p).gross*percent/100),0));
    const left=round(s.cash-amount),costs=burn(s);
    const exposed=round(s.active.reduce((total,j)=>total+j.loss,0));
    const horizon=Math.max(60,...s.active.map(j=>j.due-s.time));
    const reserve=round(costs*horizon+exposed);
    return {selected,amount,left,cut:tier.cut,output:staffOutput(s,selected,tier.cut),ignored:eligible.length-selected.length,
      allowed:left>0&&amount>0&&Number.isSafeInteger(Math.round(amount*100)),runway:costs?Math.max(0,Math.floor(left/costs)):Infinity,
      reserve,risky:left<reserve};
  }
  function payBonus(s,uid,percent){
    const q=bonusQuote(s,uid,percent);
    if(!q?.allowed)return false;
    const a=s.accounts;
    s.cash=q.left;
    a.payroll=round(a.payroll+q.amount);
    a.staffBonuses=round((a.staffBonuses||0)+q.amount);
    for(const p of s.people){
      if(p.partner)continue;
      onboard(s,p);
      const row=staffState(s,p);
      if(q.selected.includes(p)){
        Object.assign(row,{until:s.time+PAY_PERIOD,check:s.time+PAY_PERIOD+SHIFT,missed:0,passed:false,cut:q.cut,notice:0,seen:false});
      }else if(row.until<=s.time)row.passed=true;
    }
    if(q.amount>(s.legacy.biggestBonus||0)){
      s.legacy.biggestBonus=q.amount;
      s.legacy.bonusCount=q.selected.length;
    }
    const who=q.selected.length===1?q.selected[0].name:q.selected.length+' employees';
    log(s,who+' · Bonus paid '+cash(q.amount)+' · New projects take '+q.output+'% less time.','win');
    return true;
  }
  // Only a public nickname, a save-specific ID and two personal bests travel with a score.
  const scoreURL='https://terre1997nce.github.io/BukaBoss/#score=';
  const validName=name=>typeof name==='string'&&name===name.trim()&&/^[\p{L}\p{M}\p{N} ._-]{1,18}$/u.test(name)&&/[\p{L}\p{N}]/u.test(name);
  function profile(s){
    if(!s.legacy.board){
      const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
      s.legacy.board={id,name:'Boss '+id.slice(-4).toUpperCase(),friends:[]};
    }
    return s.legacy.board;
  }
  function scoreCode(s){
    const {id,name}=profile(s),{sale,bonus}=bestScores(s);
    const encoded=btoa(encodeURIComponent(name)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
    return ['BB1',id,Math.round(sale*100),Math.round(bonus*100),encoded].join('.');
  }
  function readScore(raw){
    if(typeof raw!=='string'||raw.length>512)return null;
    const code=raw.trim().replace(/^https:\/\/terre1997nce\.github\.io\/BukaBoss\/(?:\?[^#]*)?#score=/i,'');
    const match=/^BB1\.([a-f0-9]{16})\.(\d{1,16})\.(\d{1,16})\.([\w-]{1,240})$/.exec(code);
    if(!match)return null;
    const [,id,a,b,encoded]=match,sale=Number(a),bonus=Number(b);
    if(!Number.isSafeInteger(sale)||!Number.isSafeInteger(bonus)||(!sale&&!bonus)||(sale>0&&sale<SALE*100))return null;
    try{
      const name=decodeURIComponent(atob(encoded.replaceAll('-','+').replaceAll('_','/')));
      if(validName(name))return {id,name,sale:sale/100,bonus:bonus/100};
    }catch{}
    return null;
  }
  function addScore(s,raw){
    const incoming=readScore(raw),board=profile(s);
    if(!incoming||incoming.id===board.id)return false;
    const old=board.friends.find(f=>f.id===incoming.id);
    if(!old){
      if(board.friends.length>=100)return false;
      board.friends.push(incoming);
    }else{
      if(incoming.sale<=old.sale&&incoming.bonus<=old.bonus)return false;
      old.name=incoming.name;
      old.sale=Math.max(incoming.sale,old.sale);
      old.bonus=Math.max(incoming.bonus,old.bonus);
    }
    return true;
  }
  function standings(s,key){
    const {id,name,friends}=profile(s);
    const rows=[{id,name,...bestScores(s)},...friends].filter(f=>f[key]>0).sort((a,b)=>b[key]-a[key]);
    let rank=0;
    return rows.map((f,i)=>{
      if(!i||rows[i-1][key]!==f[key])rank=i+1;
      return {rank,me:f.id===id,name:f.name,id:f.id,value:f[key]};
    });
  }
  function bestScores(s){
    return {sale:Math.max(s.legacy.biggestSale||0,...s.legacy.history.map(h=>Number.isFinite(h.cash)?h.cash:0)),bonus:s.legacy.biggestBonus||0};
  }
  // The UI arms each countdown only after displaying the warning.
  function showNotices(s){
    for(const p of s.people){
      const row=staffState(s,p);
      if(row?.notice)row.seen=true;
    }
  }
  function nextReview(s,away){
    let wait=Infinity;
    for(const p of s.people){
      const row=staffState(s,p);
      if(row?.notice){if(row.seen&&!away)wait=Math.min(wait,row.notice);}
      else if(row)wait=Math.min(wait,Math.max(1,row.check-s.time));
    }
    return wait;
  }
  function reviewPay(s,dt,away,random){
    for(const p of [...s.people]){
      const row=staffState(s,p);
      if(!row)continue;
      // Never take away the opportunity to counter a resignation while the game is closed.
      if(row.notice){
        if(!away&&row.seen)row.notice-=dt;
        if(row.notice<=0){
          removeEmployee(s,p);
          s.accounts.resignations=(s.accounts.resignations||0)+1;
          log(s,p.name+' resigned after missing bonuses. Signed projects keep their terms.','loss');
        }
        continue;
      }
      if(row.check>s.time)continue;
      const risk=staffMood(s,p).risk;
      row.missed=Math.min(7,row.missed+1);
      row.check=s.time+SHIFT;
      if(random()*100<risk){
        row.notice=180;
        log(s,p.name+' gave notice. Pay a bonus within 3 minutes of play to keep them.','loss');
      }
    }
  }
  function slip(r) {
    const gross = r.gross;
    const epf = round(gross * .11), socso = round(gross * .005);
    const companyEPF = round(gross * (gross > 5000 ? .12 : .13)), companySOCSO = round(gross*.0175);
    return {gross,epf,socso,companyEPF,companySOCSO,net:round(gross-epf-socso),cost:round(gross+companyEPF+companySOCSO)};
  }
  const staffRate = (s,r) => round(slip(r).cost * (milestone(s,2) ? .9 : 1) / PAY_PERIOD);
  const wage = (s,p) => p.partner ? 0 : staffRate(s,rolePay(p));
  const payroll = s => round(s.people.reduce((n,p)=>n+wage(s,p),0));
  function specialty(p, job) {
    if (!job) return 0;
    const role=roles.find(r=>r.id===p.role);
    return (role.field===job.field ? 8 : 0) + Math.max(0,modifier(p,job))+4*gift(p,0)-2*gift(p,1);
  }
  function speed(s, job) {
    const fit=s.people.reduce((n,p)=>n+specialty(p,job),0);
    const matched=fit<=15 ? fit : 15 + Math.round(90*(fit-15)/(90+fit-15));
    return Math.min(25,total(s,'speed')) + Math.max(-20,matched) + (has(s,'fast') ? 25 : 0) + (s.legacy.focus==='swift'?12:0);
  }
  // Large teams help with difficult projects but can never guarantee a win.
  // Headcount increases reliability independently of the team's fit for a specific job.
  const headcountBonus = count => count+Math.min(count,10)+Math.min(count,4);
  function odds(base,boost,count=0) {
    const fit=boost>12 ? Math.round(12+(boost-12)*.42) : boost;
    const total=base+headcountBonus(count)+fit;
    return Math.min(95,Math.max(8,total>80 ? 80+Math.round((total-80)*.45) : total));
  }
  const prestigeGain = s => Math.max(1, s.office - 1) + (s.branches.length === regions.length ? 1 : 0);
  const points = (r, field) => r.points + (r.field === field ? r.extra : 0);
  function contribution(person, job) {
    const role = roles.find(r => r.id === person.role);
    return points(role, job.field) + modifier(person, job)+3*gift(person,1)+gift(person,2);
  }
  const inHouse = s => s.active.filter(j => !j.outsourced).length;
  const cash = n => 'RM ' + round(n).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(round(n)) ? 0 : 2, maximumFractionDigits:2});
  const rate = s => 1 + s.stars / 10;
  const price = (s, i) => perks[i].cost * (2 ** s.levels[i]);
  const pay = (s, type) => round(rate(s) * perks.reduce(
    (total, p, i) => total + (p[type] || 0) * s.levels[i], type === 'click' ? 1 : 6
  ));
  function idleWait(s) {
    const idle=pay(s,'idle');
    const clear = Math.ceil(Math.round(s.debt*100) / Math.round(round(idle*.7)*100));
    const save = Math.ceil(Math.round((TARGET+s.debt-s.cash)*100)/Math.round(idle*100));
    return Math.max(0,clear,save);
  }
  function upgradeWait(s,i) {
    if (s.levels[i]>=5) return Infinity;
    const gross=pay(s,'idle'),net=round(gross-round(gross*.7));
    const missing=price(s,i)-s.cash;
    const seconds=(amount,income)=>Math.ceil(Math.round(amount*100)/Math.round(income*100));
    // Net pay is available immediately. Full pay is available after clearing the debt.
    const t=Math.max(0,Math.min(seconds(missing,net),seconds(missing+s.debt,gross)));
    return !s.rehired && t>=idleWait(s) ? Infinity : t;
  }
  // Compare saving on salary alone with buying one item at the earliest affordable second.
  function upgradeForecast(s,i) {
    const wait=upgradeWait(s,i);
    if (!Number.isFinite(wait)) return {wait,saved:0};
    const forecast={...s,levels:[...s.levels]};
    const salary=pay(s,'idle');
    const paid=Math.min(s.debt,round(wait*round(salary*.7)));
    forecast.debt=round(s.debt-paid);
    forecast.cash=round(s.cash+wait*salary-paid-price(s,i));
    forecast.levels[i]++;
    return {wait,saved:idleWait(s)-wait-idleWait(forecast)};
  }
  const slots = s => 1 + [1, 4, 9].filter(n => n <= s.staff).length + Number(has(s,'slot'));
  const working = s => s.phase === 'employee' || s.phase === 'owner';
  // Four nine-minute days still make one pay period. Only the displayed clock
  // speeds up overnight. All financial calculations use elapsed seconds.
  const clockMinute = t => {
    const tick=t%540;
    return tick<450 ? 540+2*tick : tick<492 ? (tick-450)*10 : 420+(tick-492)*2.5;
  };
  const clock = t => {
    const minutes=Math.floor(clockMinute(t));
    return {
      day: 1 + Math.floor((t+90)/540),
      time: String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
    };
  };
  function log(s, message, tone = '') {
    s.log.unshift({ ...clock(s.time), message, tone });
    s.log.length = Math.min(s.log.length, 80);
  }
  // Counterfactual savings are for the report only. They never enter the cash ledger twice.
  function newImpact() {
    return { funding:0, winnings:0, recruiting:0, payroll:0, offices:0, outsourcing:0, focus:0 };
  }
  function impact(s) {
    const a=s.accounts, benefits={ ...a.impact, rescue:a.rescue };
    return {...benefits, total:round(Object.values(benefits).reduce((n,b)=>n+b,0))};
  }
  function accounts(s,random) {
    const impact = newImpact();
    impact.funding = capital(s.stars) - TARGET;
    if (s.office === 1) impact.offices = offices[1].cost;
    return { capital:s.cash, projects:0, payroll:0, recruiting:0, offices:0, outsourcing:0, rescue:0, borrowed:0, repaid:0, interest:0, writeOff:0, boldWins:0, boldNet:0, lastResult:null, impact, managed:{won:0,lost:0,net:0}, cfoPaid:0, cfoLast:null, hrHires:0,
      goals:[],bonuses:0,news:newNews(random),clients:newClients(),promotions:0,gifts:0 };
  }
  function fresh(stars = 0, failures = 0, legacy = newLegacy()) {
    const s = {
      phase: 'employee', cash: 0, time: 0, levels: perks.map(() => 0),
      rehired: false, stars, failures, staff: 0, team: emptyTeam(), office: 0,
      people: [], round: 0, branches: [], active: [], won: 0, lost: 0, log: [], auto:autoDefaults(), cfo:cfoDefaults(), hr:hrDefaults(),
      legacy, partnerClaimed: false, loans: [], creditStep: 0, debt: 0, debtPaid: 0
    };
    log(s, failures ? 'Back at work with your prestige intact.' : 'Started your first job as an employee.');
    log(s, 'Save RM 5,000 to buka company!', 'goal');
    return s;
  }
  function checkSavings(s) {
    if (!s.debt && !s.rehired && s.cash >= TARGET) {
      s.phase = 'terminated';
      log(s, 'You’ve been terminated. Time for a new chapter!', 'loss');
    }
  }
  function employeeIncome(s, amount) {
    const paid = Math.min(s.debt,round(amount*.7));
    s.debt = round(s.debt - paid);
    s.debtPaid = round(s.debtPaid + paid);
    s.cash = round(s.cash + amount - paid);
    if (paid && !s.debt) log(s, 'Old business debt cleared. Full pay restored.', 'win');
    checkSavings(s);
    return round(amount-paid);
  }
  function settleDebt(s) {
    if (s.phase!=='employee' || !s.debt || !s.cash) return false;
    const payment = Math.min(s.cash,s.debt);
    s.cash = round(s.cash - payment);
    s.debt = round(s.debt - payment);
    s.debtPaid = round(s.debtPaid + payment);
    log(s,s.debt ? cash(payment)+' paid toward old debt.' : 'Debt cleared! Keep your full pay.', 'win');
    checkSavings(s);
    return true;
  }
  function work(s) {
    if(s.phase!=='employee')return 0;
    if(s.gigs?.ready>s.time&&s.gigs.boosts>0){
      s.gigs.ready=Math.max(s.time,s.gigs.ready-BONUS_STEP);
      s.gigs.boosts--;
    }
    return employeeIncome(s,pay(s,'click'));
  }
  // Optional employee jobs. Only a completed board pays, so time away never
  // generates bonus income or changes the normal salary forecast.
  const bonusJobs=[
    {kind:'kopi',name:'Kopi run',icon:'coffee'},
    {kind:'sort',name:'Invoice rush',icon:'log'},
    {kind:'pairs',name:'Parcel pairs',icon:'parcel'}
  ];
  const BONUS_WAIT=30,BONUS_STEP=4;
  const tipChances=(kind,job)=>(kind==='pairs'?2:0)-(job?.mistakes||0);
  function bonusOffer(s){
    const g=s.gigs,offer=bonusJobs[(g?.done||0)%bonusJobs.length];
    const chances=tipChances(offer.kind,g?.current);
    return {...offer,base:round(180*rate(s)),tip:chances>=0?round(60*rate(s)):0,chances,boosts:g?.boosts||0,
      wait:Math.max(0,(g?.ready||0)-s.time),current:g?.current,last:g?.last};
  }
  function startBonus(s,random=Math.random){
    if(s.phase!=='employee')return false;
    const {kind,wait,current}=bonusOffer(s);
    if(wait||current)return false;
    const pick=n=>Math.floor(random()*n);
    const shuffle=items=>{
      for(let i=items.length-1;i>0;i--){
        const j=pick(i+1);
        [items[i],items[j]]=[items[j],items[i]];
      }
      return items;
    };
    let items;
    if(kind==='kopi'){
      items=shuffle([0,1,2]);
      items.push(items[pick(2)]);
    }else if(kind==='sort'){
      items=shuffle([0,1,2,3].map(i=>10+i*22+pick(22)));
      if(items.every((n,i)=>!i||n>items[i-1]))items.reverse();
    }else items=shuffle([0,0,1,1,2,2]);
    s.gigs??={done:0,ready:0,earned:0,tips:0};
    s.gigs.current={items,solved:[],flipped:[],mistakes:0,wrong:-1};
    return true;
  }
  function playBonus(s,index){
    const {kind,name,base,tip,current:job}=bonusOffer(s);
    if(s.phase!=='employee'||!job||!Number.isInteger(index))return null;
    const {items,solved}=job;
    if(index<0||index>=(kind==='kopi'?3:items.length)||(kind!=='kopi'&&solved.includes(index)))return null;
    job.wrong=-1;
    if(kind==='pairs'){
      // Leave missed cards visible until the next pick. No timed turns.
      if(job.flipped.length===2)job.flipped=[];
      if(job.flipped[0]===index)return null;
      job.flipped.push(index);
      if(job.flipped.length===2){
        if(items[job.flipped[0]]===items[index]){
          solved.push(...job.flipped);
          job.flipped=[];
        }else job.wrong=index;
      }
    }else if(kind==='kopi'){
      if(index===items[solved.length])solved.push(index);
      else job.wrong=index;
    }else{
      const lowest=Math.min(...items.filter((_,i)=>!solved.includes(i)));
      if(items[index]===lowest)solved.push(index);
      else job.wrong=index;
    }
    if(job.wrong!==-1)job.mistakes++;
    if(solved.length<items.length)return {complete:false,wrong:job.wrong!==-1};
    const earnedTip=tipChances(kind,job)>=0?tip:0;
    const gross=round(base+earnedTip),before=idleWait(s);
    s.gigs.done++;
    s.gigs.earned=round(s.gigs.earned+gross);
    s.gigs.tips+=Number(earnedTip>0);
    s.gigs.current=null;
    s.gigs.ready=s.time+BONUS_WAIT;
    s.gigs.boosts=3;
    log(s,name+' · +'+cash(gross)+(earnedTip?' including '+cash(earnedTip)+' tip':''),'win');
    const net=employeeIncome(s,gross);
    const last={gross,net,paid:round(gross-net),tip:earnedTip,saved:before-idleWait(s)};
    s.gigs.last=last;
    return {complete:true,...last};
  }
  function buy(s, i) {
    if (s.phase !== 'employee' || !perks[i] || s.levels[i] >= 5 || s.cash < price(s, i)) return false;
    s.cash = round(s.cash - price(s, i));
    log(s, perks[i].name + ' upgraded to Lv. ' + (++s.levels[i]) + '.', 'win');
    return true;
  }
  function rehire(s) {
    if (s.phase !== 'terminated') return;
    s.phase = 'employee';
    s.rehired = true;
    log(s, 'New job! You can buka company anytime with RM 5,000.', 'goal');
  }
  function open(s,random=Math.random) {
    if (!(s.phase === 'terminated' || (s.phase === 'employee' && s.rehired)) || s.debt || s.cash < TARGET) return false;
    s.phase = 'owner';
    delete s.gigs;
    s.cash = round(s.cash + capital(s.stars) - TARGET);
    s.office = openingOffice(s);
    s.accounts = accounts(s,random);
    log(s, 'Opened your company with ' + cash(s.cash) + '!', 'win');
    awardGoals(s);
    return true;
  }
  function offer(s, i, outsourced = false, bold = false) {
    const j=baseOffer(s,i,outsourced);
    if (bold) {
      j.bold=true;
      j.chance=Math.max(5,j.chance-10);
      j.gain=Math.round(j.gain*1.85);
      if(!j.outsourced){
        const daring=Math.min(6,s.people.reduce((n,p)=>n+gift(p,3),0));
        if(daring){j.daring=Math.round(jobs[i].gain*daring*.05);j.gain+=j.daring}
      }
      j.loss=Math.round(j.loss*1.60);
    }
    const focus=focusOf(s.legacy.focus);
    if (focus && !j.outsourced && (focus.id!=='bold' || bold)) {
      j.focus=focus.id;
      if (j.focus==='steady') {
        j.protected=Math.round(j.loss*.15);
        j.loss-=j.protected;
      }
      if (j.focus==='bold') {
        j.premium=Math.round(j.gain*.12);
        j.gain+=j.premium;
      }
    }
    const event=currentEvent(s);
    if (event && matchesEvent(event,j)) {
      j.event=event.id;
      j.adjustment=Math.round(j.gain*event.pct/100);
      j.gain+=j.adjustment;
    }
    return j;
  }
  function baseOffer(s,i,outsourced) {
    const j = jobs[i];
    if (outsourced && j.city) {
      return { ...j, id: i, outsourced: true, chance: j.partner, seconds: Math.ceil(j.seconds * 0.60),
        fee: milestone(s,5) ? Math.round(j.fee / 2) : j.fee,
        gain: Math.round(j.gain * rate(s)), loss: Math.round(j.loss * 0.4), contributors: [] };
    }
    const contributors = s.people.map(person => ({
      uid:person.uid,name: person.name, role: person.role, bonus: contribution(person, j),
      speed: specialty(person,j) + (roles.find(r=>r.id===person.role).speed||0)
    }));
    const boost = contributors.reduce((sum, item) => sum + item.bonus, 0);
    const ordinaryOdds=odds(j.chance,boost,s.people.length);
    const baseSeconds=Math.max([72,84,100][i] || 120, Math.ceil(j.seconds*100 / (100 + speed(s,j))));
    const bonusCut=staffOutput(s);
    const network=s.team.ceo ? Math.min(j.publicSector?14:8,(j.publicSector?98:97)-ordinaryOdds) : 0;
    return {
      ...j, id: i, contributors,
      gain: Math.round(j.gain * (rate(s) + (offices[s.office].bonus + total(s, 'profit')) / 100)),
      loss: Math.round(j.loss * (1 - total(s, 'protection') / 100)),
      headcount:headcountBonus(s.people.length),
      network, chance: ordinaryOdds+network,
      speed: speed(s,j),
      ...(bonusCut?{bonusCut,baseSeconds}:{}),
      seconds: baseSeconds-Math.round(baseSeconds*bonusCut/100)
    };
  }
  function start(s, i, random = Math.random, outsourced = false, repeat = false, bold = false) {
    const base = jobs[i];
    if (s.phase !== 'owner' || !base || s.office < (base.office || 0) ||
        (base.city && !s.branches.includes(i)) || s.active.some(a => a.id === i)) return false;
    if (repeat && (base.city || outsourced)) return false;
    const j = offer(s, i, outsourced, bold);
    if (outsourced) {
      if (!base.city || s.cash <= j.fee) return false;
      s.cash = round(s.cash-j.fee);
      s.accounts.outsourcing += j.fee;
      if (bold) s.accounts.boldNet -= j.fee;
      s.accounts.impact.outsourcing += base.fee - j.fee;
    } else if (s.staff < base.staff || inHouse(s) >= slots(s)) return false;
    if (repeat) { j.batch = batchSize(s); j.remaining = j.batch - 1; }
    sign(s,j,random);
    log(s, (bold?'Bold bid · ':'') + (outsourced ? 'Outsourced ' + j.name + ' for ' + cash(j.fee) + '.' : 'Started ' + j.name + (repeat ? ' ×'+j.batch+'.' : '.')));
    return true;
  }
  function sign(s,j,random) {
    // Commit the odds, payout and roll only at signing, never while previewing the next job.
    const signed={...j,due:s.time+j.seconds,roll:random()};
    if(!j.outsourced && j.client==null && clients[j.id] && !s.accounts.clients[j.id].stage){
      signed.client=j.id;
      signed.stage=0;
    }
    if(signed.client!=null)signed.askAt=s.time+Math.floor(j.seconds/3);
    s.active.push(signed);
    if (s.accounts.news.left) s.accounts.news.left--;
  }
  function stopRepeat(s, id) {
    const job = s.active.find(j => j.id === id);
    if (!job?.remaining) return false;
    delete job.remaining;
    log(s, job.name + ' will stop after this run.');
    return true;
  }
  function openBranch(s, i) {
    const j = jobs[i];
    if (s.phase !== 'owner' || s.office !== worldLevel || !j?.city || s.branches.includes(i)) return false;
    const cost = i === regions[1] && milestone(s,4) ? 0 : j.cost;
    if (s.cash <= cost) return false;
    s.cash = round(s.cash-cost);
    s.accounts.offices += cost;
    s.accounts.impact.offices += j.cost - cost;
    s.branches.push(i);
    log(s, 'Opened our ' + j.city + ' office!', 'win');
    awardGoals(s);
    return true;
  }
  function hire(s, id, uid) {
    return addHire(s,id,uid,false);
  }
  function addHire(s,id,uid,byHr) {
    const role = roles.find(r => r.id === id);
    if (!role || s.phase !== 'owner' || s.office < role.office || s.team[id] >= (role.max || Infinity)
        || s.staff >= seats(s)) return false;
    const candidate = shortlist(s, id).find(p => p.uid === uid);
    if (!candidate) return false;
    if (byHr) {
      candidate.byHr=true;
      s.accounts.hrHires++;
    }
    s.people.push(candidate);
    onboard(s,candidate);
    s.round++;
    s.team[id]++;
    s.staff++;
    log(s, (byHr?'HR hired ':'Hired ') + candidate.name + ' · ' + role.name + ' · ' + cash(staffRate(s,role)) + '/s.', 'win');
    awardGoals(s);
    return true;
  }
  function canInvite(s, person) {
    return s.phase === 'owner' && has(s,'partner') && !s.partnerClaimed &&
      s.staff < seats(s) && s.legacy.alumni.includes(person) &&
      !s.people.some(p => p.name === person.name) &&
      s.team[person.role] < (roles.find(r => r.id === person.role).max || Infinity);
  }
  function invite(s, index) {
    const p = s.legacy.alumni[index];
    if (!canInvite(s, p)) return false;
    s.people.push({ ...p, uid: 'partner-' + s.round, partner: true });
    s.round++;
    s.staff++;
    s.team[p.role]++;
    s.partnerClaimed = true;
    log(s, p.name + ' joined as co-founder.', 'win');
    return true;
  }
  function release(s, uid) {
    const person = s.people.find(p => p.uid === uid);
    if (!person || s.phase !== 'owner' || s.active.length) return false;
    removeEmployee(s,person);
    log(s, 'Released ' + person.name + '. Payroll is ' + cash(payroll(s)) + '/sec.');
    return true;
  }
  function removeEmployee(s,person){
    if(s.accounts.retention)delete s.accounts.retention[person.uid];
    s.people = s.people.filter(p => p!==person);
    s.team[person.role]--;
    s.staff--;
    if (!s.team.manager) s.auto.enabled=false;
    if (!s.team.cfo) s.cfo.enabled=false;
    if (!s.team.hr) { s.hr.enabled=false; s.hr.next=0; }
  }
  function upgrade(s) {
    const next = offices[s.office + 1];
    if (s.phase !== 'owner' || !next || s.cash <= next.cost) return false;
    s.office++;
    s.cash = round(s.cash-next.cost);
    s.accounts.offices += next.cost;
    if (s.office === worldLevel) {
      openBranch(s, regions[0]);
      if (milestone(s,4)) openBranch(s, regions[1]);
    }
    log(s, s.office === 4 ? 'You own Menara BukaBoss!' : 'Moved into ' + next.name + '!', 'win');
    awardGoals(s);
    return true;
  }
  function canSell(s) {
    return s.phase === 'owner' && !s.active.length && s.cash >= SALE && s.won >= MIN_WINS && !outstanding(s);
  }
  function sell(s,focus=s.legacy.focus || 'steady',random=Math.random) {
    if (!canSell(s) || !focusOf(focus)) return false;
    s.legacy.biggestSale=Math.max(bestScores(s).sale,s.cash);
    const gain = prestigeGain(s);
    const extra=bidReward(s);
    s.legacy.bidPoints=(s.legacy.bidPoints||0)+extra;
    s.legacy.history.unshift({day: clock(s.time).day, cash:s.cash, office:s.office, staff:s.staff,extra,
      paidBonuses:s.accounts.staffBonuses||0,won:s.won, lost:s.lost, branches:s.branches.length, stars:gain, previousBest:s.legacy.best, benefit:impact(s).total,
      focus:s.legacy.focus,goals:s.accounts.goals.length});
    s.legacy.history.length = Math.min(s.legacy.history.length, 30);
    s.legacy.alumni = s.people.slice();
    s.legacy.best = Math.max(s.legacy.best,gain);
    s.legacy.focus=focus;
    s.stars += gain;
    s.cash = capital(s.stars);
    s.office = openingOffice(s);
    s.accounts = accounts(s,random);
    s.staff = s.won = s.lost = 0;
    s.partnerClaimed = false;
    s.creditStep = 0;
    s.auto = autoDefaults();
    s.cfo = cfoDefaults();
    s.hr = hrDefaults();
    s.loans = [];
    s.team = emptyTeam();
    s.people = [];
    s.branches = [];
    log(s, 'Company sold! +' + gain + ' ★ · ' + cash(s.cash) + ' starting cash.', 'win');
    return true;
  }
  // These are fictional, accelerated game terms. Cash interest is paid as time passes.
  const lenders = [
    {name:'Credit card 1', amount:4000, rate:.75, icon:'keyboard'},
    {name:'Credit card 2', amount:6000, rate:1.2, icon:'pc'},
    {name:'Bank loan', amount:12000, rate:.9, icon:'building'},
    {name:'Ah Long', amount:20000, rate:3, icon:'coins'}
  ];
  const outstanding = s => round(s.loans.reduce((n,l)=>n+l.balance,0));
  const interest = s => round(s.loans.reduce((n,l)=>n+l.balance*lenders[l.id].rate/6000,0));
  const burn = s => round(payroll(s)+interest(s));
  function bankrupt(s) {
    s.phase='bankrupt';
    s.cfo.enabled=false;
    s.failures++;
    s.active=[];
    log(s,'Bankrupt! Unpaid principal follows you to your next job.','loss');
  }
  function insolvent(s) {
    if (s.cash>0) return false;
    if (s.hr.enabled) {
      s.hr.enabled=false;
      s.hr.next=0;
      log(s,'HR hiring paused after a cash crisis.','goal');
    }
    if (s.auto.enabled) {
      s.auto.enabled=false;
      log(s,'Auto projects paused after a cash crisis.','goal');
    }
    if (has(s,'reserve') && !s.accounts.rescue) {
      s.accounts.rescue = round(TARGET - s.cash);
      s.cash = TARGET;
      log(s,'Safety net used! Restored RM 5,000.','goal');
      return false;
    }
    // Contract losses are limited to available cash. Principal is never forgiven.
    s.accounts.writeOff = round(s.accounts.writeOff - s.cash);
    s.cash = 0;
    for (const j of s.active) delete j.remaining;
    if (s.creditStep >= lenders.length) bankrupt(s);
    else {
      s.phase='funding';
      log(s,'Out of cash. Review your financing options.','loss');
    }
    return true;
  }
  function borrow(s) {
    if (s.phase!=='funding' || s.creditStep>=lenders.length) return false;
    const id=s.creditStep++, deal=lenders[id];
    s.loans.push({id,balance:deal.amount});
    s.cash=deal.amount;
    s.accounts.borrowed+=deal.amount;
    s.phase='owner';
    log(s,deal.name+' · borrowed '+cash(deal.amount)+'. Interest now '+cash(interest(s))+'/s.','goal');
    return true;
  }
  function reject(s) {
    if (s.phase!=='funding') return false;
    log(s, 'Declined '+lenders[s.creditStep].name+'.');
    if (++s.creditStep===lenders.length) bankrupt(s);
    return true;
  }
  const loanOrder = s => [...s.loans].sort((a,b)=>lenders[b.id].rate-lenders[a.id].rate);
  function allocation(s,amount) {
    let left=round(amount);
    return loanOrder(s).map(({id,balance})=>{
      const payment=Math.min(balance,left);
      left=round(left-payment);
      return {id,balance,payment,remaining:round(balance-payment)};
    });
  }
  function repay(s,amount,automatic=false) {
    if (s.phase!=='owner' || !Number.isFinite(amount) || amount<=0 || !outstanding(s)) return false;
    const paid=Math.min(round(amount),outstanding(s));
    if (paid<=0 || paid>=s.cash) return false;
    const split=allocation(s,paid);
    s.cash=round(s.cash-paid);
    s.accounts.repaid=round(s.accounts.repaid+paid);
    for (const loan of s.loans) loan.balance=split.find(item=>item.id===loan.id).remaining;
    s.loans=s.loans.filter(l=>l.balance>0);
    if (automatic) {
      s.accounts.cfoPaid=round(s.accounts.cfoPaid+paid);
      s.accounts.cfoLast={...clock(s.time),amount:paid,parts:split.filter(part=>part.payment>0)};
    }
    log(s,(automatic?'CFO · ':'')+cash(paid)+' repaid · '+(outstanding(s) ? cash(outstanding(s))+' left.' : 'Debt free!'),'win');
    return true;
  }
  // Use the stricter operating limits from both staff. The manager's loan reserve
  // is earmarked for repayment and can be used for that purpose by the CFO.
  function sharedBuffer(s,manager,cfo) {
    const minutes=Math.max(manager?.minutes||0,cfo?.minutes||0);
    const extra=Math.max(manager?.extra||0,cfo?.extra||0);
    const running=burn(s),operating=round(running*minutes*60);
    const exposure=s.active.reduce((n,j)=>n+j.loss,0);
    const horizon=Math.max(0,...s.active.map(j=>j.due-s.time));
    return {running,minutes,extra,operating,exposure,horizon};
  }
  const monthlyGross=s=>s.people.reduce((n,p)=>n+(p.partner?0:rolePay(p).gross),0);
  function configureHr(s,p) {
    if (s.phase!=='owner' || !s.team.hr || !validHr(p)) return false;
    const targets=Object.fromEntries(hiringRoles.map(r=>[r.id,p.targets[r.id]]));
    const next=p.enabled ? s.hr.enabled?s.hr.next:s.time+HR_INTERVAL : 0;
    s.hr={enabled:p.enabled,budget:p.budget,targets,focus:p.focus,next};
    if(p.promote===true)s.hr.promote=true;
    autoPromote(s);
    log(s,p.enabled?'HR hiring on · '+cash(p.budget)+' monthly salary budget.':'HR hiring paused.','goal');
    return true;
  }
  // Forecast the next interview without promising future wins. All current employees
  // count toward headcount. Only salaried employees count toward the gross budget.
  function hrPlan(s,p=s.hr) {
    const wait=s.hr.enabled?Math.max(0,s.hr.next-s.time):HR_INTERVAL;
    const gross=monthlyGross(s);
    const vacancies=hiringRoles.filter(r=>p.targets[r.id]>s.team[r.id]);
    const remaining=vacancies.reduce((n,r)=>n+p.targets[r.id]-s.team[r.id],0);
    const targetGross=vacancies.reduce((n,r)=>n+r.gross*(p.targets[r.id]-s.team[r.id]),gross);
    const base={gross,remaining,targetGross,wait};
    if (!s.team.hr || s.phase!=='owner') return {...base,reason:'Hire an HR Manager first.'};
    if (!remaining) return {...base,reason:'All targets met.'};
    if (s.staff>=seats(s)) return {...base,reason:'All desks are full.'};
    // Fill the least complete targets first. Skip locked or unaffordable roles.
    const open=vacancies.filter(r=>s.office>=r.office).sort((a,b)=>
      s.team[a.id]/p.targets[a.id]-s.team[b.id]/p.targets[b.id]);
    if (!open.length) return {...base,reason:'Waiting for an office upgrade.'};
    const allowed=open.filter(r=>gross+r.gross<=p.budget);
    if (!allowed.length) return {...base,reason:'Monthly budget reached.'};
    const b=sharedBuffer(s,s.auto.enabled?s.auto:null,s.cfo.enabled?s.cfo:null);
    const principal=s.auto.enabled?round(outstanding(s)*s.auto.principal/100):0;
    for (const role of allowed) {
      const rate=round(b.running+staffRate(s,role));
      const duration=Math.max(0,b.horizon-wait)+60*Math.max(1,b.minutes);
      const needed=round(b.running*wait+b.exposure+rate*duration+b.extra+principal);
      if (s.cash>=needed) return {...base,role,needed,after:gross+role.gross};
    }
    return {...base,reason:'Waiting for spare cash.'};
  }
  // Compare the actual offers for each of the same three people available to the
  // player. Normalise for project length so fast jobs do not dominate the score.
  function hrInterview(s,role,focus=s.hr.focus) {
    const sample=jobs.map((j,i)=>({j,i})).filter(({j,i})=>
      (j.office||0)<=s.office && (!j.city || s.branches.includes(i)) &&
      j.staff<=s.staff+1 && (focus==='balanced' || focus===j.field));
    const ranked=shortlist(s,role.id).map(person=>{
      const team={...s.team,[role.id]:s.team[role.id]+1};
      const future={...s,team,staff:s.staff+1,people:[...s.people,person]};
      const score=sample.reduce((n,{j,i})=>{
        const offerAfter=offer(future,i);
        return n+offerAfter.chance*j.seconds/offerAfter.seconds;
      },0);
      return {person,score};
    });
    return ranked.sort((a,b)=>b.score-a.score || b.person.strength-a.person.strength);
  }
  function interviewRound(s) {
    const {role}=hrPlan(s);
    if (role) addHire(s,role.id,hrInterview(s,role)[0].person.uid,true);
    s.hr.next=s.time+HR_INTERVAL;
  }
  function cfoPlan(s,p=s.cfo) {
    const b=sharedBuffer(s,s.auto.enabled?s.auto:null,p);
    // The entire emergency buffer must still be there after the last active job,
    // even if every contract fails. Budget at pre-payment interest rates.
    const bills=round(b.running*b.horizon);
    const reserve=Math.max(1,round(b.operating+b.extra+b.exposure+bills));
    const surplus=Math.max(0,round(s.cash-reserve));
    const payment=s.phase==='owner' && s.team.cfo ? Math.min(surplus,outstanding(s)) : 0;
    const split=allocation(s,payment);
    const nextInterest=round(split.reduce((n,l)=>n+l.remaining*lenders[l.id].rate/6000,0));
    return {...b,bills,reserve,payment,split,nextInterest,after:round(s.cash-payment)};
  }
  function paySurplus(s) {
    if (!s.cfo.enabled || !s.team.cfo || !s.loans.length || s.phase!=='owner') return false;
    return repay(s,cfoPlan(s).payment,true);
  }
  function configureCfo(s,p) {
    if (!s.team.cfo || s.phase!=='owner' || !validCfo(p)) return false;
    s.cfo={enabled:p.enabled,minutes:p.minutes,extra:p.extra};
    log(s,p.enabled?'CFO auto-pay on. Highest interest first.':'CFO auto-pay paused.','goal');
    paySurplus(s);
    return true;
  }
  function restart(s) {
    if (s.phase!=='bankrupt') return s;
    const next=fresh(s.stars,s.failures,s.legacy);
    next.debt=outstanding(s);
    if (next.debt) log(next,'70% of wages and clicks go to your '+cash(next.debt)+' debt. Interest has stopped.','goal');
    return next;
  }
  function managerBudget(s,p=s.auto) {
    const b=sharedBuffer(s,p,s.cfo.enabled?s.cfo:null);
    const principal=round(outstanding(s)*p.principal/100);
    const reserve=round(b.extra+b.operating+principal);
    const spare=Math.max(0,round(s.cash-reserve));
    const limit=Math.floor(Math.round(spare*100)*p.risk/100)/100;
    return {...b,principal,reserve,spare,limit};
  }
  function fitsBudget(b,j) {
    const losses=b.exposure+j.loss;
    // Preserve the whole reserve AFTER all losses and expenses through the last deadline.
    const worst=round(losses+b.running*Math.max(b.horizon,j.seconds));
    return losses<=b.limit && worst<=b.spare && (b.reserve>0 || worst<b.spare);
  }
  function managerPlan(s,p=s.auto) {
    const budget=managerBudget(s,p);
    const plan={...budget,orders:[],reason:''};
    if (s.phase!=='owner' || !s.team.manager) return {...plan,reason:'Hire a manager to start.'};
    const free=s.people.filter(m=>m.role==='manager' && !s.active.some(j=>j.manager===m.uid));
    const capacity=Math.min(free.length,slots(s)-inHouse(s));
    if (!free.length) return {...plan,reason:'All managers are on a project.'};
    if (!capacity) return {...plan,reason:'Waiting for a project slot.'};
    if (!budget.spare) return {...plan,reason:'Cash is below the reserve.'};
    // Price each manager's bid in order. The first can use the final event signing.
    const news={...s.accounts.news}, forecast={...s,accounts:{...s.accounts,news}};
    for (const manager of free.slice(0,capacity)) {
      const choices=[];
      jobs.forEach((job,i)=>{
        if (job.staff>s.staff || (job.office||0)>s.office || (job.city && !s.branches.includes(i)) ||
            s.active.some(j=>j.id===i) || plan.orders.some(order=>order.id===i)) return;
        const commissions=p.requests?clients.map((_,c)=>c).filter(c=>s.accounts.clients[c].stage>0&&clientStep(s,c)?.[0]===i):[];
        for (const bold of p.bold ? [false,true] : [false]) {
          for(const c of [null,...commissions]){
            const j=c==null?offer(forecast,i,false,bold):commission(forecast,c,bold);
            const score=(j.gain*j.chance-j.loss*(100-j.chance))/(100*j.seconds);
            if (score>0) choices.push({job:j,score});
          }
        }
      });
      choices.sort((a,b)=>Number(b.job.client!=null)-Number(a.job.client!=null)||b.score-a.score || a.job.loss-b.job.loss);
      const pick=choices.find(c=>fitsBudget(budget,c.job));
      if (!pick) {
        if (!plan.orders.length) plan.reason=choices.length ? 'No bid fits the cash and risk limits.' : 'Waiting for an eligible project.';
        break;
      }
      plan.orders.push({...pick.job,manager:manager.uid});
      budget.exposure+=pick.job.loss;
      budget.horizon=Math.max(budget.horizon,pick.job.seconds);
      if (news.left) news.left--;
    }
    return plan;
  }
  function dispatch(s,random) {
    if (!s.auto.enabled || s.phase!=='owner' || !s.team.manager ||
        s.active.filter(j=>j.manager).length>=s.team.manager || inHouse(s)>=slots(s)) return;
    for (const job of managerPlan(s).orders) sign(s,job,random);
  }
  function configureManager(s,p,random=Math.random) {
    if (s.phase!=='owner' || !s.team.manager || !validPolicy(p) || typeof p.enabled!=='boolean') return false;
    s.auto={enabled:p.enabled,risk:p.risk,bold:p.bold,minutes:p.minutes,principal:p.principal,extra:p.extra};
    if(p.requests===true)s.auto.requests=true;
    handleRequests(s,random);
    dispatch(s,random);
    log(s,p.enabled ? 'Auto projects on · '+p.risk+'% risk limit · '+cash(managerBudget(s).reserve)+' protected.' :
      'Auto projects off. Signed projects will finish.', 'goal');
    return true;
  }
  function canRepeat(s,next) {
    if (s.auto.enabled) return fitsBudget(managerBudget(s),next);
    if (s.cfo.enabled) return fitsBudget(managerBudget(s,{minutes:0,extra:0,risk:100,principal:0}),next);
    const horizon=Math.max(next.seconds,...s.active.map(a=>a.due-s.time));
    return s.cash>round(next.loss+burn(s)*horizon+s.active.reduce((n,a)=>n+a.loss,0));
  }
  function advance(s, seconds, away = false, random = Math.random) {
    if (!working(s) || seconds < 1) return;
    let left = Math.floor(seconds);
    if (s.phase === 'employee') {
      const idle=pay(s,'idle');
      // Find the exact second the player clears both the savings and debt gates.
      if (!s.rehired) left = Math.min(left,Math.max(1,idleWait(s)));
      const paid=Math.min(s.debt,round(left*round(idle*.7)));
      s.debt = round(s.debt-paid);
      s.debtPaid = round(s.debtPaid+paid);
      if (paid && !s.debt) log(s,'Debt cleared! Keep your full pay.','win');
      s.cash = round(s.cash+left*idle-paid);
      s.time += left;
      checkSavings(s);
      return;
    }
    const before = s.cash, wins = s.won, losses = s.lost, paidBefore=s.accounts.cfoPaid, hiresBefore=s.accounts.hrHires;
    const managed=s.accounts.managed, autoBefore=managed.won+managed.lost, raised=s.accounts.promotions;
    const beforeNews=s.accounts.news.count, beforeBonuses=s.accounts.bonuses;
    settle(s,left,away,random);
    const hires=s.accounts.hrHires-hiresBefore;
    if (away && seconds >= 30 && s.phase === 'owner' && (hires || s.won+s.lost > wins+losses)) {
      const net = s.cash - before;
      const completed=managed.won+managed.lost-autoBefore;
      const paid=round(s.accounts.cfoPaid-paidBefore);
      const news=s.accounts.news.count-beforeNews, bonuses=s.accounts.bonuses-beforeBonuses;
      log(s, 'While away · ' + (s.won-wins) + ' won, ' + (s.lost-losses) + ' lost · ' +
        (completed ? completed+' by managers · ' : '') +
        (hires ? 'HR hired '+hires+' · ' : '') +
        (s.accounts.promotions>raised?'HR promoted '+(s.accounts.promotions-raised)+' · ':'') +
        (paid ? 'CFO repaid '+cash(paid)+' · ' : '') +
        (news ? news+' event'+(news===1?'':'s')+' · ' : '') +
        (bonuses ? cash(bonuses)+' milestones · ' : '') +
        (net < 0 ? '−' : '+') + cash(Math.abs(net)) + ' net.', net < 0 ? 'loss' : 'win');
    }
  }
  function settle(s,left,away,random) {
    handleRequests(s,random);
    dispatch(s,random);
    // Offline idle time stops once neither a contract nor an affordable interview remains.
    while (left>0 && (!away || s.active.length || (s.hr.enabled && hrPlan(s).role))) {
      // Pay each wage and interest rate only for the seconds it applied.
      const wages=payroll(s);
      const ordinary=round(s.people.reduce((n,p)=>n+round(slip(rolePay(p)).cost/PAY_PERIOD),0));
      const salarySaved=round(ordinary-wages);
      const fees=interest(s),costs=round(wages+fees);
      const dt = Math.min(left,nextReview(s,away),s.hr.enabled?s.hr.next-s.time:Infinity,
        costs ? Math.ceil(Math.round(s.cash*100)/Math.round(costs*100)) : Infinity,
        ...s.active.map(j=>s.auto.enabled&&s.auto.requests&&j.askAt>s.time&&!j.answer?j.askAt-s.time:j.due-s.time));
      s.time += dt;
      s.accounts.payroll = round(s.accounts.payroll+dt*wages);
      s.accounts.interest = round(s.accounts.interest+dt*fees);
      s.accounts.impact.payroll = round(s.accounts.impact.payroll+dt*salarySaved);
      s.cash = round(s.cash-dt*costs);
      left -= dt;
      // Settle every contract at this instant before checking for a cash crisis.
      const due=s.active.filter(a=>a.due<=s.time);
      s.active=s.active.filter(j=>j.due>s.time);
      const projectBefore=s.accounts.projects;
      for (const j of due) {
        const won = j.roll*100 < j.chance;
        const extra=j.extra;
        const change=extra?(extra.roll*100<extra.chance?extra.gain:-extra.loss):0;
        const net = (won ? j.gain : -(j.loss-(extra?.loss||0)))+change;
        if(j.client!=null){
          const record=s.accounts.clients[j.client];
          record.attempts++;
          record.net+=net;
          record.extras+=change;
          if(won&&record.stage===j.stage)record.stage++;
        }
        if(!j.outsourced){
          for(const person of s.people){
            if(j.contributors?.some(c=>c.uid?c.uid===person.uid:c.name===person.name&&c.role===person.role))person.xp+=won?2:1;
          }
        }
        if (j.manager) {
          const m=s.accounts.managed;
          m[won?'won':'lost']++;
          m.net+=net;
        }
        s.cash = round(s.cash+net);
        s.accounts.projects += net;
        if (won) s.accounts.news.net+=j.adjustment||0;
        s.accounts.impact.focus+=won ? (j.premium||0) : (j.protected||0);
        if (won) s.accounts.impact.winnings += Math.round(jobs[j.id].gain*s.stars*(j.bold?1.85:1)/10);
        if (j.bold) {
          if (won) s.accounts.boldWins++;
          s.accounts.boldNet+=net;
        }
        s.accounts.lastResult={id:j.id,net,name:j.name,won};
        if(j.client!=null)s.accounts.lastResult.client=j.client;
        s[won?'won':'lost']++;
        log(s,(j.manager?'Auto · ':'')+(j.bold?'Bold · ':'')+j.name+(net>=0?' +':' −')+cash(Math.abs(net))+
          (extra?' · Includes extra '+(change<0?'−':'+')+cash(Math.abs(change)):'')+
          (j.client!=null?' · '+clients[j.client].name+' '+s.accounts.clients[j.client].stage+'/5':'')+'.',won?'win':'loss');
        newsAfterResult(s);
      }
      if (due.length) awardGoals(s);
      reviewPay(s,dt,away,random);
      if (insolvent(s)) return;
      handleRequests(s,random);
      if(due.length)autoPromote(s);
      for (const j of due) {
        if (!j.remaining) continue;
        const next=offer(s,j.id,false,!!j.bold);
        if (s.staff<next.staff || inHouse(s)>=slots(s) || !canRepeat(s,next)) {
          log(s,'Repeat stopped to protect cash · '+next.name+'.','goal');
          continue;
        }
        sign(s,{...next,batch:j.batch,remaining:j.remaining-1},random);
      }
      // Settle obligations before hiring. Use the new team for future signings only.
      if (s.accounts.projects>projectBefore) paySurplus(s);
      const interview=s.hr.enabled && s.time===s.hr.next;
      if (interview) {interviewRound(s);autoPromote(s)}
      if (due.length || interview) dispatch(s,random);
    }
  }
  return { TARGET, SALE, perks, offices, jobs, roles, cash, price, pay, slots, working,
    scoreURL,validName,profile,scoreCode,readScore,addScore,standings,
    bonusTiers,bonusQuote,payBonus,staffMood,staffOutput,bestScores,showNotices,
    clients,clientStep,commission,needs,startClient,pending,requestQuote,fitsRequest,answer,
    ranks,thresholds,personalities,grade,rankName,ready,rolePay,raisePlan,promote,moment,recognize,
    BONUS_WAIT, BONUS_STEP, bonusOffer, startBonus, playBonus,
    goals,events,eventOf,currentEvent,eventTerms,focuses,focusOf,chooseFocus,
    legacies, has, unlock, available, capital, openingOffice, earned, wage, canInvite, invite, stopRepeat,
    milestone, seats, impact, round, major, batchSize, odds, slip, staffRate, PAY_PERIOD, MIN_WINS, idleWait, upgradeWait, upgradeForecast,
    lenders, outstanding, interest, burn, repay, borrow, reject, restart, settleDebt, canRepeat, bidReward,
    configureManager,managerBudget,managerPlan,validPolicy,headcountBonus,
    configureCfo,cfoPlan,validCfo,loanOrder,
    HR_INTERVAL,hiringRoles,targetLimit,validHr,configureHr,monthlyGross,hrPlan,hrInterview,
    payroll, speed, prestigeGain, restoreTeam, shortlist, contribution, traits, regions, openBranch, inHouse, worldLevel,
    clock, clockMinute, fresh, work, buy, rehire, open, offer, start, hire, release, upgrade, canSell, sell, advance };
})();
if (typeof module !== 'undefined') module.exports = Game;
