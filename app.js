(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const G = Game, { cash } = G;
  const KEY = 'bukaboss.save.1';
  let major = false, bold = false, selected = 0;
  let recruiting = 'admin', candidate, member;
  let section = 'overview', chosenPerk, inviteIndex;
  let state = G.fresh(), sound = true, music = true, clicks = true, reduced = false, tab = 'projects';
  let lastTime = Date.now(), lastSaved = 0, logTop, paneKey, panelKey;
  let modal = '', audio, toastId, pressId;
  let hidden = document.hidden;
  const dialog = $('dialog');
  Kampung.playerBadge($('player-badge'));
  const life=OfficeLife.create($('district'),{
    state:()=>state,paused:()=>!!modal||!G.working(state),reduced:()=>reduced,
    board:$('neighborhood'),caption:$('life-caption'),floor:$('life-floor'),verb:$('work-verb')
  });
  function expandScene(value) {
    $('neighborhood').classList.toggle('enlarged',value);
    document.body.classList.toggle('watching',value);
    const b=$('life-zoom');
    b.setAttribute('aria-pressed',String(value));
    b.title=value?'Return to game':'Expand scene';
    b.setAttribute('aria-label',b.title);
    for(const selector of ['header','aside','footer','.wallet']) document.querySelector(selector).inert=value;
    if(value)b.focus({preventScroll:true});
  }
  $('life-zoom').onclick=()=>expandScene(!document.body.classList.contains('watching'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&document.body.classList.contains('watching')){
      effect('tap');expandScene(false);
    }
  });
  const paths = {
    up: 'M3 17 10 10l4 4 7-8m-6 0h6v6',
    down: 'M3 7 10 14l4-4 7 8m-6 0h6v-6',
    close: 'M6 6l12 12M6 18 18 6',
    sound: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
    muted: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
    lock: 'M6 10h12v10H6zM8 10V7a4 4 0 1 1 8 0v3'
  };
  const icon = id => `<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
  const btn = (id, text, css = 'secondary', off = false) =>
    `<button class="${css}" data-action="${id}" ${off ? 'disabled' : ''}>${text}</button>`;
  const tile = (sprite, size = 40) => `<span class="tile ${sprite}">${pixel(sprite, size)}</span>`;
  const detail = (label, value) => `<div class="detail-row"><span>${label}</span><strong>${value}</strong></div>`;
  const escape = str => String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const company = () => ['owner', 'bankrupt','funding'].includes(state.phase);
  const forced = () => !G.working(state);
  const bonus = () => G.earned(state);
  const fullTime = () => G.clock(state.time);
  const duration = n => n<60 ? n+'s' : Math.floor(n/60)+'m'+(n%60?' '+n%60+'s':'');
  const longDuration = seconds => seconds>=3600 ? Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m' : duration(seconds);
  const saleTerms = 'RM 75,000 · 5 wins · No loans or active projects';
  const runway = () => {
    if (!G.burn(state)) return 'No fixed costs';
    const seconds = Math.ceil(state.cash / G.burn(state));
    return longDuration(seconds);
  };
  const signedCash = n => (n < 0 ? '−' : '+') + cash(Math.abs(n));
  const signed = n => (n > 0 ? '+' : '') + n;
  const worldwide = () => state.office === G.worldLevel;
  const roleById = id => G.roles.find(r => r.id === id);
  function setText(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }

  document.querySelectorAll('[data-sprite]').forEach(el => {
    el.outerHTML = pixel(el.dataset.sprite, el.dataset.size);
  });
  $('favicon').href = 'data:image/svg+xml,' + encodeURIComponent(sprites.cat);

  function notify(message) {
    clearTimeout(toastId);
    setText('toast', message);
    $('toast').classList.add('show');
    toastId = setTimeout(() => $('toast').classList.remove('show'), 2800);
  }
  // The first gesture unlocks audio. Keep the loop position through mute and tab switches.
  let soundtrack, engaged=false;
  function syncMusic() {
    if (!engaged || !sound || !music || document.hidden) {
      soundtrack?.pause();
      return;
    }
    if (!soundtrack) {
      soundtrack=new Audio(window.BUKA_MUSIC || 'assets/kopi-break.mp3');
      soundtrack.loop=true;
      soundtrack.volume=.34;
    }
    if (soundtrack.paused) soundtrack.play().catch(()=>{ /* Retry on the next gesture. */ });
  }
  function engage(e) {
    if (e.target.closest?.('#sound,[data-action="sound"],[data-action="music"]')) return;
    engaged=true;
    if (!soundtrack || soundtrack.paused) syncMusic();
  }
  // Use the control's activation event, so a tap, keyboard press or label
  // activation each plays once. Scrolling past a control stays silent.
  document.addEventListener('click',e=>{
    engage(e);
    const control=e.target.closest('button,summary,#scene,input:not([type="range"])');
    if(!control||control.matches(':disabled,#sound,[data-action="sound"],[data-action="clicks"]'))return;
    // Work also has a Space shortcut and plays its own stronger key press.
    if(control.id==='work'||(control.id==='scene'&&state.phase==='employee'))return;
    effect('tap');
  },true);
  document.addEventListener('change',e=>{
    if(e.target.matches('select,input[type="range"]'))effect('tap');
  },true);
  document.addEventListener('keydown',engage,true);

  // One short keycap sample per audio context. A crisp contact, a hollow pop
  // and a softer rebound keep it tactile even on small phone speakers.
  let keycap,pressIndex=0,lastWork=-Infinity;
  function makeKeycap(ctx){
    const rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.ceil(rate*.072),rate);
    const samples=buffer.getChannelData(0);
    let seed=23,previous=0;
    for(let i=0;i<samples.length;i++){
      const t=i/rate,after=Math.max(0,t-.012);
      // Keep sound variation independent of the game's project rolls.
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      const contact=(noise+previous)*.1*Math.exp(-t/.0034);
      previous=noise;
      const pop=.205*Math.sin(2*Math.PI*(312*t+1.95*(1-Math.exp(-t/.004))))*Math.exp(-t/.011);
      const tick=.093*Math.sin(2*Math.PI*1620*t)*Math.exp(-t/.0038);
      const rebound=(.069*Math.sin(2*Math.PI*980*after)+.04*noise)*Math.exp(-after/.005)*Math.min(1,after/.0006);
      samples[i]=(contact+pop+tick+rebound)*Math.min(1,t/.00065,(.072-t)/.004);
    }
    return buffer;
  }
  function playKey(work){
    const source=audio.createBufferSource(),gain=audio.createGain(),now=audio.currentTime;
    keycap??=makeKeycap(audio);
    source.buffer=keycap;
    const variation=[1,1.045,.963,1.023][pressIndex++%4];
    const rapid=work&&now-lastWork<.14;
    source.playbackRate.value=(work?1:1.23)*variation;
    gain.gain.value=work ? (rapid ? .76 : 1) : .72;
    if(work)lastWork=now;
    source.connect(gain).connect(audio.destination);
    source.start();
  }
  function effect(type) {
    const press=type==='tap'||type==='work';
    if (!sound || document.hidden || (press&&!clicks)) return;
    try {
      if (!audio) {
        if (!engaged && !navigator.userActivation?.hasBeenActive) return;
        audio = new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
      }
      if (audio.state === 'suspended'||audio.state==='interrupted') audio.resume().catch(() => {});
      if (press) return playKey(type==='work');
      const osc = audio.createOscillator(), gain = audio.createGain();
      const now = audio.currentTime;
      const [from, to, len] = {
        buy: [590, 1050, .12], loss: [210, 70, .26], win: [710, 1560, .21]
      }[type];
      osc.type = 'square';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + len);
      gain.gain.setValueAtTime(.035, now);
      gain.gain.exponentialRampToValueAtTime(.0001, now + len);
      osc.connect(gain).connect(audio.destination);
      osc.start(); osc.stop(now + len);
    } catch { /* Audio is optional. */ }
  }
  function preferences() {
    document.body.classList.toggle('reduce-motion', reduced);
    $('sound').innerHTML = icon(sound ? 'sound' : 'muted');
    $('sound').title = sound ? 'Mute all sound' : 'Turn on sound';
    $('sound').setAttribute('aria-label', $('sound').title);
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ state, sound, music, clicks, reduced, lastTime }));
      lastSaved = Date.now();
      setText('save-status', 'Autosave on');
    } catch {
      setText('save-status', 'Unable to save');
    }
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (!saved) return;
      const s = saved.state;
      if (!s || !['owner','employee','bankrupt','terminated','funding'].includes(s.phase) ||
          !Number.isFinite(s.cash) || !Number.isFinite(s.time) || !Number.isFinite(saved.lastTime) ||
          !Array.isArray(s.levels) || !Array.isArray(s.log) || !Array.isArray(s.active) ||
          !G.offices[s.office] || s.active.some(j => !G.jobs[j.id] || !Number.isFinite(j.due) || j.due <= s.time)) return;
      if (s.phase === 'owner' && !s.accounts) {
        s.accounts = { capital: s.cash, projects: 0, payroll: 0, recruiting: 0, offices: 0, lastResult: null };
      }
      G.restoreTeam(s);
      const away = Math.max(0, Math.min(8 * 3600, Math.floor((Date.now() - saved.lastTime) / 1000)));
      const before = s.cash, projects = s.active.length, results=s.won+s.lost, hires=s.accounts?.hrHires;
      G.advance(s, away, true);
      state = s;
      sound = saved.sound!==false; music=saved.music!==false; clicks=saved.clicks!==false; reduced = !!saved.reduced;
      if (away > 5 && !forced() && (projects || s.cash > before || s.won+s.lost>results || s.accounts?.hrHires>hires)) {
        notify(company() ? (s.log[0]?.message.startsWith('While away') ? s.log[0].message : 'Welcome back! Check the activity log.') :
          'You earned ' + cash(s.cash - before) + ' while away.');
      }
    } catch { setText('save-status', 'Unable to load'); }
  }
  function renderLog(expanded) {
    return state.log.slice(0, expanded ? 80 : 3).map(entry =>
      `<li><time>${expanded ? 'Day ' + escape(entry.day) + ' · ' : ''}${escape(entry.time)}</time><span class="${['win','loss','goal'].includes(entry.tone) ? entry.tone : ''}">${escape(entry.message)}</span></li>`
    ).join('');
  }
  function initPerks() {
    $('perks').innerHTML = G.perks.map((p, i) =>
      `<div class="row">${tile(p.icon)}
        <div class="copy"><div class="name">${p.name}<span class="level" id="level-${i}"></span></div>
          <div class="desc" id="desc-${i}"></div>
        </div>
        <div class="perk-action"><button class="cost" id="buy-${i}" data-buy="${i}" aria-describedby="eta-${i}"></button>
          <small id="eta-${i}"></small></div>
      </div>`
    ).join('');
  }
  function renderEmployee() {
    const s = state;
    const key = [s.stars, s.levels.join(), s.rehired, !!s.debt].join('.');
    if (panelKey !== key) {
      panelKey = key;
      $('rate').className = 'rate';
      const income = type => { const pay=G.pay(s,type); return G.round(pay-(s.debt ? G.round(.7*pay) : 0)); };
      $('rate').innerHTML = icon('up') + '+' + cash(income('idle')) + '/sec';
      setText('per-click', '+' + cash(income('click')));
      $('open').hidden = !s.rehired;
      G.perks.forEach((p, i) => {
        const button = $('buy-' + i), max = s.levels[i] >= 5;
        const types = ['click','idle'].filter(type=>p[type]);
        const next = { ...s, levels: [...s.levels] };
        next.levels[i]++;
        const delta = types.map(type=>'+'+cash(G.pay(next,type)-G.pay(s,type))+(type==='click' ? '/click' : '/s')).join(' · ');
        setText('level-' + i, 'Lv. ' + s.levels[i]);
        setText('desc-' + i, max ? 'Fully upgraded' : delta);
        const label = max ? 'Max' : cash(G.price(s, i));
        button.setAttribute('aria-label', 'Upgrade ' + p.name + ', ' + label);
        button.innerHTML = max ? 'Max' : pixel('coin', 18) + label;
      });
    }
    let best=null;
    G.perks.forEach((p, i) => {
      const button=$('buy-'+i),eta=$('eta-'+i),max=s.levels[i]>=5;
      const {wait,saved}=G.upgradeForecast(s,i);
      button.disabled=max || s.cash<G.price(s,i);
      if (saved>0 && (!best || saved>best.saved)) best={name:p.name,saved,wait};
      eta.className=wait===0 && saved>0?'win':'';
      eta.textContent=max?'':!Number.isFinite(wait)?'After rehire':wait>0?'In '+duration(wait):
        !p.idle?'Click bonus':!G.idleWait(s)?'Ready':saved>0?'Save '+duration(saved):saved<0?'Delays goal':'Ready';
      button.title=wait>0 || !p.idle || !G.idleWait(s)?eta.textContent:
        saved===0?'Same time to goal':(saved>0?'Reach RM 5,000 sooner by ':'Adds to your wait by ')+duration(Math.abs(saved))+' on salary alone';
    });
    setText('kopi-tip',s.debt?'Part of every paycheck clears your old loans. The timer includes that debt.':
      s.cash>=G.TARGET?'Ready to be your own boss? Extra savings become company cash.':
      best?(best.wait?'Save for ':'Buy ')+best.name+' to reach your goal '+duration(best.saved)+' sooner on salary alone.':
      'You’re close! Saving your salary now is faster than buying another upgrade.');
    $('old-debt').hidden=!s.debt;
    if (s.debt) $('old-debt').innerHTML=`<b>Old debt · ${cash(s.debt)}</b><span>70% of pay goes to debt. Interest is frozen.</span>
      ${btn('settleDebt','Pay '+cash(Math.min(s.cash,s.debt))+' from savings','secondary',s.cash<=0)}`;
    $('open').disabled = s.cash < G.TARGET || !!s.debt;
    if (s.rehired) setText('open', 'Buka Company · ' + cash(s.cash + G.capital(s.stars) - G.TARGET));
    const savings = Math.min(s.cash, G.TARGET);
    const remaining = G.idleWait(s);
    setText('idle-eta',remaining ? (s.debt?'Debt and savings':'Salary only')+' · '+longDuration(remaining)+' to goal' : 'Ready to buka company!');
    setText('current', cash(savings));
    $('progress').setAttribute('aria-valuenow', savings);
    $('fill').style.width = savings / G.TARGET * 100 + '%';
    renderBonus(s);
  }
  // Keep the board inline so salary, the animated office and upgrades stay live.
  const drinks=[['coffee','Kopi'],['tea','Teh'],['lime','Limau']];
  const contents=[['cat','Kopi the cat'],['rocket','Rocket'],['star','Star']];
  let playing=null;
  function renderBonus(s){
    const offer=G.bonusOffer(s),job=offer.current,button=$('bonus-job'),board=$('bonus-board');
    const active=!!job&&job===playing&&s.phase==='employee';
    board.hidden=!active;
    $('employee-actions').hidden=active;
    if(active){
      if(!board.childElementCount)drawBonus(offer);
      return;
    }
    const {kind,base,tip,icon:art,name,wait,last,boosts}=offer;
    const key=[kind,base,tip,!!job,!!wait,last?.gross,last?.net,last?.saved].join('.');
    if(button.dataset.offer!==key){
      button.dataset.offer=key;
      button.disabled=wait>0;
      const title=wait?'+'+cash(last.net)+(last.saved?' · '+duration(last.saved)+' saved':''):name;
      button.innerHTML=pixel(wait?'coins':art,40)+'<span class="bonus-copy"><small>'+
        (wait?'Job complete':job?'Resume job':'Bonus job')+'</small><strong>'+title+'</strong></span>'+
        (wait?'<span class="bonus-payout"><b id="bonus-clock"></b><span id="bonus-skip"></span></span><i></i>':
          '<span class="bonus-payout">'+(tip?'Up to':'Pays')+'<b>'+cash(G.round(base+tip))+'</b></span><span class="bonus-go">›</span>');
    }
    if(wait){
      setText('bonus-clock','Next in '+wait+'s');
      setText('bonus-skip',boosts?$('work-verb').textContent+' −'+Math.min(wait,G.BONUS_STEP)+'s ×'+Math.min(boosts,Math.ceil(wait/G.BONUS_STEP)):name);
      button.style.setProperty('--ready',100*(1-wait/G.BONUS_WAIT)+'%');
    }
  }
  function drawBonus({kind,name,base,tip,chances:tipsLeft,current:job}){
    const {items,solved,wrong,flipped}=job;
    const progress=solved.length,board=$('bonus-board');
    const focus=board.contains(document.activeElement)?document.activeElement.dataset.pick:undefined;
    const pairs=kind==='pairs';
    let hint,tiles,ticket='';
    const choice=(i,label,body,style='',off=false)=>
      `<button data-pick="${i}" class="${style}" aria-label="${label}" ${off?'disabled':''}>${body}</button>`;
    if(kind==='kopi'){
      hint=wrong<0?'Serve the drinks from left to right.':'Next up is '+drinks[items[progress]][1]+'. Try again.';
      ticket='<div class="drink-order">'+items.map((id,i)=>{
        const [img,label]=drinks[id];
        return `<span class="${i<progress?'served':i===progress?'due':''}">${i<progress?'<b>✓</b>':pixel(img,23)}${label}</span>`;
      }).join('')+'</div>';
      tiles=drinks.map(([img,label],i)=>choice(i,label,pixel(img,32)+label,i===wrong?'miss':'')).join('');
    }else if(kind==='sort'){
      hint=wrong<0?'File the invoices from lowest to highest.':'A smaller invoice number is still waiting.';
      tiles=items.map((n,i)=>choice(i,'Invoice '+n,solved.includes(i)?'✓':'#'+n,
        solved.includes(i)?'done':wrong===i?'miss':'',solved.includes(i))).join('');
    }else{
      hint=wrong>=0?'No match. Pick a parcel to try again.':'Find three matching pairs. Flip two parcels.';
      tiles=items.map((id,i)=>{
        const done=solved.includes(i),up=flipped.includes(i),[img,label]=contents[id];
        return choice(i,'Parcel '+(i+1)+(done?' matched':up?' · '+label:''),pixel(done||up?img:'parcel',32),
          done?'done':up?wrong>=0?'miss':'due':'',done);
      }).join('');
    }
    const tipText=tipsLeft<0?'Finish for base pay':pairs?'Tip · '+tipsLeft+(tipsLeft===1?' miss':' misses')+' left':'Tip for no mistakes';
    board.innerHTML=`<div class="bonus-title"><strong>${name}</strong><span>${cash(base)}${tipsLeft>=0?' + '+cash(tip)+' tip':''}</span>
      <button class="icon-button" id="park-job" aria-label="Save job for later" title="Save job for later">${icon('close')}</button></div>
      <div class="bonus-hint${wrong>=0?' incorrect':''}" role="status">${hint}</div>${ticket}
      <div class="bonus-tiles ${kind}">${tiles}</div>
      <div class="bonus-foot"><span>${tipText}</span><span>${pairs?progress/2+' / 3 pairs':progress+' / '+items.length}</span></div>`;
    if(focus!==undefined){
      const choices=board.querySelectorAll('[data-pick]');
      (choices[focus]?.disabled?board.querySelector('[data-pick]:enabled'):choices[focus])?.focus({preventScroll:true});
    }
  }
  function openBonus(){
    tick();
    if(modal||state.phase!=='employee')return;
    if(!state.gigs?.current&&!G.startBonus(state))return;
    playing=state.gigs.current;
    $('bonus-board').replaceChildren();
    renderBonus(state);save();
    const board=$('bonus-board');
    board.querySelector('[data-pick]').focus({preventScroll:true});
    board.scrollIntoView({block:'nearest'});
  }
  $('bonus-job').onclick=openBonus;
  function parkBonus(){
    playing=null;renderBonus(state);
    $('bonus-job').focus({preventScroll:true});
  }
  $('bonus-board').onclick=e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled)return;
    if(button.id==='park-job')return parkBonus();
    tick();
    if(modal||state.phase!=='employee')return;
    const result=G.playBonus(state,Number(button.dataset.pick));
    if(!result)return;
    if(!result.complete){
      drawBonus(G.bonusOffer(state));save();return;
    }
    playing=null;
    render();save();effect('win');
    if(!modal){
      $('work').focus({preventScroll:true});
      coinDrop(3);reward('+'+cash(result.net));
      notify(result.paid?cash(result.net)+' saved · '+cash(result.paid)+' repaid':
        cash(result.gross)+' earned'+(result.tip?' · Includes '+cash(result.tip)+' tip':''));
    }
  };
  const artPath = image => window.BUKA_ART?.[image] || 'assets/' + image + '.webp';
  const saleBonus = () => 10 * G.prestigeGain(state);
  const nextBonus = () => bonus() + saleBonus();
  function eventBanner() {
    const e=G.currentEvent(state), n=state.accounts.news;
    if (!e) return '';
    return `<button class="market ${e.pct<0?'setback':''}" data-action="goals">
      ${pixel(e.icon,34)}<span><b>${e.name}</b><small>${G.eventTerms(e)}</small></span>
      <strong>${n.left===1?'Next signing':'Next 2 signings'} ›</strong></button>`;
  }
  function modifiers(j) {
    const e=G.eventOf(j.event), f=G.focusOf(j.focus);
    return (e ? detail(e.name,signedCash(j.adjustment)+' on win'):'')+
      (f ? detail(f.name,f.desc):'')+
      (j.daring?detail('Risk-takers',signedCash(j.daring)+' before other bonuses'):'');
  }
  function eventBadge(j) {
    const e=G.eventOf(j.event);
    return e ? `<span class="market-tag ${e.pct<0?'loss':'win'}">${pixel(e.icon,15)} ${e.name} · ${signed(e.pct)}%</span>` : '';
  }
  function goalsView() {
    const a=state.accounts, n=a.news, active=G.currentEvent(state);
    const rows=G.goals.map(g=>{
      const done=a.goals.includes(g.id), prev=a.pastGoals?.includes(g.id);
      return `<li class="${done?'achieved':''}">${pixel(g.icon,29)}
        <span>${g.name}${!done && g.id==='five'?' · '+state.won+'/5':''}</span>
        <b>${done?'✓ ':''}${prev?'Reached':'+'+cash(g.reward)}</b></li>`;
    }).join('');
    return `<div class="goal-count">${a.goals.length} / ${G.goals.length} reached <strong>+${cash(a.bonuses)} earned</strong></div>
      <ul class="goal-list">${rows}</ul>
      <div class="tip">Paid automatically once per company. Selling or starting over resets the list.${a.pastGoals?.length?' Older achievements keep their check marks without a new payout.':''}</div>
      <h3 class="news-head">${pixel('log',25)} Business events <small>${n.count} so far</small></h3>
      ${active?`<div class="market ${active.pct<0?'setback':''}">${pixel(active.icon,32)}<span><b>${active.name}</b>
        <small>${G.eventTerms(active)} · ${n.left} signing${n.left>1?'s':''} left</small></span></div>`:
      `<div class="news-next">Next event in ${n.after} project result${n.after===1?'':'s'}</div>`}
      <p>Events change winning payouts for the next two contracts. Each signing counts, even outside the featured category. Look for the tag on matching offers.</p>
      <p>Repeats, managers and partners count too. Prices include the change. Signed terms stay fixed.</p>
      ${n.count?detail('Included in project results',signedCash(n.net)):''}
      ${n.recent.slice(active?1:0).map(item=>{const e=G.eventOf(item.id);return e?`<div class="news-item">Day ${Number(item.day)} · ${e.name}<b>${G.eventTerms(e)}</b></div>`:''}).join('')}
      ${btn('close','Back to company','primary')}`;
  }
  function bids() {
    return `<div class="bid-picker" role="group" aria-label="Bid type">
      <button data-bid="standard" aria-pressed="${!bold}">Standard</button>
      <button data-bid="bold" aria-pressed="${bold}">${pixel('bolt',16)} Bold bid</button>
      <button data-action="riskGuide" class="link">How bids work</button></div>
      ${bold?'<div class="risk-banner">−10 pts to win · +85% payout · +60% loss</div>':''}${eventBanner()}`;
  }
  function bidProgress(s) {
    return `<div class="sale-awards"><strong>${G.bidReward(s)?'✓ +1 perk point on sale':'Bold bids · Extra point on sale'}</strong>
      ${s.accounts.boldWins}/5 wins · ${signedCash(s.accounts.boldNet)} after partner fees<br>
      Win at least five and keep total Bold results positive before wages and interest.</div>`;
  }
  let clientIndex=0,clientBold=false;
  const clientRun=c=>state.active.find(j=>j.client===c);
  const clientsDone=s=>s.accounts.clients.reduce((n,a)=>n+a.stage,0);
  // A player browsing lower panels can still answer a resignation in time.
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    $('pay-reminder').classList.toggle('in-view',entry.isIntersecting);
  }).observe($('team-mail'));
  function inbox(s){
    const ask=s.active.find(j=>G.pending(s,j));
    const free=G.clients.findIndex((_,i)=>s.accounts.clients[i].stage&&!G.needs(s,G.commission(s,i)));
    const leaving=noticeCount(s);
    $('pay-reminder').hidden=!leaving||s.phase!=='owner';
    if(leaving){
      const seconds=Math.min(...s.people.map(p=>G.staffMood(s,p).notice||Infinity));
      if(!document.hidden&&!hidden&&!modal)G.showNotices(s);
      setText('pay-urgency',leaving+' on notice · Pay in '+duration(seconds));
      if($('leave-time'))setText('leave-time',duration(seconds));
    }
    const key=[leaving,ask?.client,free,clientsDone(s),s.accounts.promotions,s.people.map(p=>[G.ready(p)?1:0,G.moment(p)?.key].join()).join()].join('|');
    if($('company-inbox').dataset.key===key)return;
    $('company-inbox').dataset.key=key;
    const mail=$('client-mail'),team=$('team-mail'),active=ask?.client??free;
    mail.dataset.client=String(Math.max(0,active));
    mail.classList.toggle('incoming',!!ask);
    const label=ask?'New request':free>=0?'Client project':'Clients';
    const sub=active>=0?G.clients[active].name:clientsDone(s)+' / 15 won';
    mail.innerHTML=pixel(G.clients[active]?.icon||'lim',35)+`<span><b>${label}</b><small>${sub}</small></span><strong>${ask?'Reply':'Open'} ›</strong>`;
    const n=s.people.filter(G.ready).length,notes=s.people.filter(G.moment).length;
    team.hidden=!s.staff;
    team.dataset.action=leaving?'payrollBonus':'careers';
    team.classList.toggle('leaving',!!leaving);
    if(leaving){
      const seconds=Math.min(...s.people.map(p=>G.staffMood(s,p).notice||Infinity));
      team.innerHTML=pixel('coins',27)+'<span><b>'+leaving+' on notice</b><small>Pay in <span id="leave-time">'+duration(seconds)+'</span></small></span><strong>›</strong>';
      return;
    }
    team.innerHTML=pixel(n?'star':notes?'coffee':'case',27)+`<span><b>${n?'Promotions':notes?'Team news':'Careers'}</b><small>${n?n+' ready':notes?notes+' updates':s.staff+' staff'}</small></span><strong>›</strong>`;
  }
  function requestView(j,c){
    const step=c.steps[j.stage];
    const options=['extend','express','pass'].map((choice,i)=>{
      const q=G.requestQuote(j,choice);
      const safe=!q.gain||G.fitsRequest(state,j,q);
      const label=['Add time','Express','Keep original'][i];
      const text=[`+${cash(q.gain)} guaranteed · +${duration(q.seconds)}`,`${q.chance}% · +${cash(q.gain)} / −${cash(q.loss)}`,'No extra work or risk'][i];
      return `<button data-reply="${choice}" ${safe?'':'disabled'}><b>${label}</b><small>${text}</small>${safe?'':'<small>Over cash or risk limit</small>'}</button>`;
    }).join('');
    return `<div class="client-chat">${pixel(c.icon,56)}<span><b>${c.name}</b><br>“${step[3]}”</span></div>
      <div class="ask-choices">${options}</div><p class="quiet">Only the extra work is at stake. Express keeps the deadline. Ignore this message to keep the original deal.</p>`;
  }
  function clientsView(){
    const s=state,i=clientIndex,c=G.clients[i],a=s.accounts.clients[i],run=clientRun(i);
    const j=run||G.commission(s,i,clientBold);
    const waiting=run&&G.pending(s,run);
    const tabs=G.clients.map((cl,k)=>{
      const active=clientRun(k);
      const info=active&&G.pending(s,active)?'Reply':s.accounts.clients[k].stage+'/5';
      return `<button data-client="${k}" aria-pressed="${i===k}">${pixel(cl.icon,42)}<span>${cl.name}<small>${info}</small></span></button>`;
    }).join('');
    const route=c.steps.map(([,name],k)=>{
      const won=k<a.stage;
      return `<li class="${won?'done':k===a.stage?'current':''}"><i>${won?'✓':k+1}</i>${name}
        <small>${won?'Won':k===a.stage?run?duration(j.due-s.time)+' left':'Next':'Locked'}</small></li>`;
    }).join('');
    const block=G.needs(s,j);
    let deal;
    if(!j)deal=`<div class="client-chat">${pixel('star',42)}<span><b>Lifetime client</b><br>“From our first job to this. Terima kasih, boss!”</span></div>`;
    else if(waiting)deal=requestView(run,c);
    else if(run){
      const extra=j.extra;
      const info=extra?j.answer==='express'?`Express · ${extra.chance}% for +${cash(extra.gain)} / −${cash(extra.loss)}`:`Extra work · +${cash(extra.gain)} guaranteed`:j.answer?'Original scope kept':`Client message in ${duration(j.askAt-s.time)}`;
      deal=`<div class="client-chat">${pixel(c.icon,44)}<span><b>${j.name} · ${duration(j.due-s.time)} left</b><br>${info}</span></div>
        ${btn('clientInfo','See signed terms','secondary')}`;
    }else{
      const minutes=G.burn(s)*j.seconds;
      deal=`<div class="client-deal">
        <div class="quote-head"><b>${j.name}</b><button data-action="toggleClientBid" aria-pressed="${clientBold}">${clientBold?'⚡ Bold':'Standard'} ⇄</button></div>
        <div>${j.chance}% win · ${duration(j.seconds)} · ${j.staff} staff</div>
        <strong class="win">+${cash(j.gain)}</strong> / <strong class="loss">−${cash(j.loss)}</strong>
        <small>${a.stage?'Shares a slot with '+G.jobs[j.id].name+' · +'+a.stage+' loyalty pts before caps':j.field+' · First project'}${j.event?' · '+G.eventOf(j.event).name:''}</small>
        ${minutes?`<small>Payroll &amp; interest during work · ${cash(minutes)}</small>`:''}
        ${btn('startClient',block||'Start project','primary',!!block)}</div>`;
    }
    return `<div class="client-tabs">${tabs}</div>
      <div class="story-brand">${c.shop}<small>${signedCash(a.net)} net · ${a.attempts} finished</small></div>
      ${deal}<ol class="client-route">${route}</ol>
      <div class="tip">${a.extras?'Extra work · '+signedCash(a.extras)+' included in results. ':''}Win to unlock each step. Losses keep your place. Client stories reset on sale.</div>`;
  }
  function careerView(p){
    const rank=G.grade(p),next=G.thresholds[rank+1],plan=G.raisePlan(state,p),story=G.moment(p);
    const type=G.personalities[p.nature];
    const promotion=plan?`<div class="raise-offer"><b>${escape(p.name.split(' ')[0])} is asking for a promotion</b>
      <small>${p.partner?'Salary-free co-founder':cash(G.rolePay(p).gross)+' → '+cash(G.rolePay(plan.next).gross)+'/mo · +'+cash(plan.rate)+'/sec incl. contributions'}</small>
      ${state.hr.enabled&&G.monthlyGross(state)+plan.extra>state.hr.budget?'<small class="loss">This manual raise exceeds your HR budget.</small>':''}
      ${btn('promote',plan.affordable?'Promote to '+G.rankName(plan.next):'Need '+cash(plan.needed)+' in reserve','primary',!plan.affordable)}</div>`:'';
    const moment=story?`<div class="staff-event"><b>${story.title}</b> · ${story.key==='party'?'A little celebration?':'Another firm called. I’d like to stay.'}
      ${btn('praise',story.free+' · +1 XP','secondary')}
      ${btn('staffGift',story.paid+' · '+cash(story.price)+' · +'+story.bonus+' XP','secondary',state.cash<=story.price)}</div>`:'';
    return `<div class="career-card"><div class="quote-head"><b>${type.name}</b><small>${p.xp} ${next&&!plan?'/ '+next+' ':''}XP</small></div>
      <div class="rank-road">${G.ranks.map((r,k)=>`<span class="${k<=rank?'earned':''}">${r}<small>${k<rank?'✓':k===rank?'Current':G.thresholds[k]+' XP'}</small></span>`).join('')}</div>
      <div class="track"><div style="width:${next?Math.min(100,p.xp/next*100):100}%"></div></div>
      <small>${type.perk} per promotion${rank?' · ×'+rank:''}. ${p.nature===3?'Team cap +30%. ':''}In-house work earns 2 XP per win and 1 per loss.</small>${promotion}</div>${moment}`;
  }
  function projectMenu() {
    const s = state, full = G.inHouse(s) >= G.slots(s);
    const categories = `<div class="categories" role="group" aria-label="Project size">
      <button data-category="local" aria-pressed="${!major}">Local</button>
      <button data-category="major" aria-pressed="${major}">Major</button>
    </div>`;
    const list = G.jobs.map((job, i) => {
      if (job.city || G.major(job) !== major) return '';
      const running = s.active.find(a => a.id === i);
      const j = running || G.offer(s, i, false, bold);
      const needOffice = s.office < (job.office || 0);
      const locked = needOffice || j.staff > s.staff;
      const label = needOffice ? 'Office ' + (job.office + 1) : locked ? j.staff + ' staff' : running ? 'Active' : full ? 'Busy' : 'Start';
      const pts = j.chance - job.chance;
      return `<div class="row">
        <button class="offer-info" data-info="${i}" aria-label="Odds for ${job.name}" title="See odds and payroll">
          ${tile(job.icon, 34)}
          <span class="copy">
            <span class="name">${j.bold?pixel('bolt',16):''}${running?escape(j.name):job.name}<span class="field ${job.field}">${job.field}</span></span>
            ${j.client!=null?'<span class="client-tag">'+G.clients[j.client].name+' · '+(j.stage+1)+'/5</span>':G.clients[i]&&!s.accounts.clients[i].stage?'<span class="client-tag">'+G.clients[i].name+' · 1/5</span>':''}
            ${networkBadge(j)}
            ${eventBadge(j)}
            <span class="desc"><b>${j.chance}% win</b> ${pts ? '<b class="' + (pts > 0 ? 'win' : 'loss') + '">(' + signed(pts) + ')</b>' : ''} · <span ${running ? 'id="due-' + i + '"' : ''}>${duration(j.seconds)}</span></span>
            <span class="desc"><b class="win">+${cash(j.gain)}</b> / <b class="loss">−${cash(j.loss)}</b></span>
          </span>
        </button>
        <div class="job-actions">
          <button data-job="${i}" class="cost" aria-label="${label} ${job.name}" ${running || full || locked ? 'disabled' : ''}>${label}</button>
          ${!running && !full && !locked ? `<button class="multi" data-job="${i}" data-repeat aria-label="Run ${job.name} ${G.batchSize(s)} times">Run ×${G.batchSize(s)}</button>` : ''}
        </div>
      </div>`;
    }).join('');
    return categories + bids() + '<div class="offers">' + list + '</div><div class="tip">' +
      ('Run ×'+G.batchSize(s)+' queues jobs, even offline. Repeats stop if cash gets low. Tap a title for the odds.') + '</div>';
  }
  function projectDetails(i) {
    const s = state, base = G.jobs[i], running = s.active.find(j => j.id === i);
    const job = running || G.offer(s, i, false, bold);
    const team = job.contributors || [];
    const total = base.chance + (job.headcount||0) + (job.network||0) + team.reduce((sum, r) => sum + r.bonus, 0);
    const wages = G.payroll(s) * (running ? running.due - s.time : job.seconds);
    const horizon=Math.max(...s.active.map(j=>j.due-s.time),running?running.due-s.time:job.seconds);
    const worst=G.round(s.cash-G.burn(s)*horizon-s.active.reduce((sum,j)=>sum+j.loss,0)-(running?0:job.loss));
    const needed = s.office < base.office ? 'Unlock at ' + G.offices[base.office].name + '.' :
      s.staff < base.staff ? 'Hire at least ' + base.staff + ' staff to start.' : '';
    if (job.outsourced) return `<p><b>${job.bold?'Bold · ':''}${base.city} partner</b> · Independent of your staff</p>
      ${modifiers(job)}
      ${detail('Outsourcing fee paid', cash(job.fee))}
      ${detail('Win chance', job.chance + '%')}
      ${detail('Win / loss', '+' + cash(job.gain) + ' / −' + cash(job.loss))}
      ${detail('Time left', duration(running.due - s.time))}
      ${btn('close','Back to world','primary')}`;
    return `<p><b>${job.bold?'Bold · ':''}${base.field} · ${G.major(base) ? 'Major' : 'Local'}</b> · Each contribution includes role and interview traits.</p>
      ${detail('Base win chance', base.chance + '%')}
      ${job.client!=null?detail(G.clients[job.client].name,'Project '+(job.stage+1)+'/5 · +'+job.stage+' loyalty pts before caps'):''}
      ${job.extra?detail('Extra work · '+(job.answer==='express'?'Express':'Added time'),job.extra.chance+'% · +'+cash(job.extra.gain)+' / −'+cash(job.extra.loss)):''}
      ${job.headcount?detail('Team size · '+team.length+' staff','<span class="win">+'+job.headcount+' pts</span>'):''}
      ${job.network ? detail('CEO · '+sector(base)+' network','<span class="win">+'+job.network+' pts</span>'):''}
      ${team.map(r => detail(escape(r.name) + (r.role ? ' · ' + roleById(r.role).name : ' × ' + Number(r.count)), signed(Number(r.bonus)) + ' pts' + (r.speed ? ' · '+signed(Number(r.speed))+'% speed' : ''))).join('')}
      ${!job.contributors ? detail('Original team bonus', '+' + (job.chance - base.chance) + ' pts') : ''}
      ${job.bold ? detail('Bold bid','−10 pts, down to 5%') : ''}
      ${detail(job.chance !== total ? 'Adjusted win chance' : 'Final win chance', job.chance + '%')}
      ${detail(job.extra?'Updated duration':'Time at signing',duration(base.seconds)+' → '+duration(job.seconds))}
      ${job.bonusCut?detail('Staff bonuses','−'+job.bonusCut+'% work time'):''}
      ${job.speed ? detail('Speed after caps',signed(job.speed)+'%') : ''}
      ${modifiers(job)}
      ${detail(job.extra?'Original win / loss':'Win / loss', '+' + cash(job.gain) + ' / −' + cash(job.loss-(job.extra?.loss||0)))}
      ${detail('Payroll until result', cash(wages))}
      ${G.interest(s) ? detail('Interest until result',cash(G.interest(s)*(running?running.due-s.time:job.seconds))) : ''}
      ${!needed?detail('If all open jobs fail',worst>0?cash(worst)+' left':'<span class="loss">'+(worst===0?'No cash left':cash(-worst)+' short')+'</span>'):''}
      ${!needed?'<div class="auto-help">Includes this job and bills through the last deadline at current rates. Excludes future repeats and new work.</div>':''}
      <p>${needed || (running ? 'Terms were fixed at signing.' : 'Terms are fixed when you start.')} Wages are shared across projects and deducted before the result.</p>
      ${base.city && !running ? btn('backToPlan', 'Compare delivery options', 'primary') :
        btn('close', base.city ? 'Back to world' : 'Back to projects','primary')}`;
  }
  function roleBenefit(r) {
    if (r.id==='hr') return '+1 all · Auto hiring';
    if (r.id==='manager') return '+2 all · +10% speed · Auto projects';
    if (r.id==='cfo') return '+2 all · −15% loss · Auto-pay';
    if (r.id==='ceo') return '+4 all · +18% profit · Network';
    if (r.field) return '+' + (r.points + r.extra) + ' ' + r.field + ' · +8% speed';
    const effect = r.speed ? '+' + r.speed + '% speed' : r.protection ? '−' + r.protection + '% loss' : '+' + r.profit + '% profit';
    return '+' + r.points + ' all · ' + effect;
  }
  let recipient='all',bonusPercent=25;
  const noticeCount=s=>s.people.filter(p=>G.staffMood(s,p).notice).length;
  function moodText(p){
    const m=G.staffMood(state,p);
    if(m.notice)return 'Leaving in '+duration(m.notice);
    if(m.cut)return '−'+m.cut+'% time · '+duration(m.remaining)+' left';
    return m.risk+'% notice risk in '+duration(m.check);
  }
  function payrollBonus(){
    const s=state,staff=s.people.filter(p=>!p.partner);
    const due=staff.filter(p=>!G.staffMood(s,p).cut);
    const alerts=due.filter(p=>G.staffMood(s,p).notice);
    const q=G.bonusQuote(s,recipient,bonusPercent);
    const first=staff.length&&Math.min(...staff.map(p=>G.staffMood(s,p).remaining));
    const options=due.map(p=>`<option value="${s.people.indexOf(p)}" ${recipient===p.uid?'selected':''}>${escape(p.name)} · ${roleById(p.role).name}</option>`).join('');
    return `${alerts.length?`<div class="notice-pay"><b>Pay a bonus to keep them</b>${alerts.map(p=>`<div>${escape(p.name)} · ${moodText(p)}</div>`).join('')}</div>`:''}
      ${q?`<label class="score-field">Who gets paid?
        <select id="pay-to"><option value="all">All eligible staff (${due.length})</option>${options}</select></label>
        <div class="pay-label">Bonus as a share of monthly salary</div>
        <div class="pay-tiers">${G.bonusTiers.map(t=>`<button data-pay-tier="${t.percent}" aria-pressed="${bonusPercent===t.percent}">${t.percent}%</button>`).join('')}</div>
        <div class="pay-total"><span>Team time saved on new projects</span><strong>${G.staffOutput(s)}% → ${q.output}%</strong></div>
        ${detail('Company cash',cash(s.cash))}
        ${detail('Bonus · '+q.selected.length+' paid','−'+cash(q.amount))}
        ${detail('Cash left',cash(q.left))}
        ${detail('Payroll & interest covered',Number.isFinite(q.runway)?longDuration(q.runway):'No running costs')}
        ${!q.allowed?'<div class="notice-pay">Keep some cash in the company. Try a smaller payout.</div>':q.risky?`<div class="notice-pay">Low buffer. To cover running costs and possible losses through your current jobs, keep ${cash(q.reserve)} for at least ${duration(Math.ceil(Math.max(60,...s.active.map(j=>j.due-s.time))))}.</div>`:''}
        ${q.ignored?`<p class="score-rule loss">Passing over ${q.ignored} eligible staff raises their notice risk by 7 points, up to 22%.</p>`:''}
        ${btn('sendBonus','Pay '+cash(q.amount)+' now','primary',!q.allowed)}`:
        `<p class="win">${staff.length?'Everyone has a bonus. Next payout available in '+duration(first)+'.':'Hire an employee to start paying bonuses.'}</p>`}
      <p class="score-rule">${q?'Recipients stay for '+duration(G.PAY_PERIOD)+' and take '+q.cut+'% less time on their share of the work. ':''}The team average applies to new in-house projects. Signed jobs keep their timings.</p>
      <details class="pay-list" ${staff.length<=4?'open':''}><summary>Retention · ${staff.length} staff</summary>
        ${staff.map(p=>detail(escape(p.name),moodText(p))).join('')}
        <p class="score-rule">First check after 18 minutes, then every 9 minutes without a bonus. Each missed review adds 3 points of risk, up to 22%. You have 3 minutes of play to respond to notice.</p></details>
      ${btn('rankBonus',pixel('trophy',21)+' Bonus rankings','link')}`;
  }
  function teamMenu() {
    const s = state, full = s.staff >= G.seats(s);
    const rows = [...G.roles].sort((a,b)=>a.office-b.office).map(r => {
      const count = s.team[r.id], locked = r.office > s.office;
      const label = locked ? 'Office ' + (r.office + 1) : count >= r.max ? 'Max' : full ? 'Full' : 'Interview';
      return `<div class="row employee-row">
        ${tile(r.id, 39)}
        <div class="copy">
          <div class="name">${r.name}<span class="level">× ${count}</span></div>
          <div class="benefit">${roleBenefit(r)}</div>
          <div class="wages">${s.accounts.promotions?'Base · ':''}${cash(r.gross)}/mo · ${cash(G.staffRate(s,r))}/s</div>
        </div>
        <div class="staff-controls">
          <button data-hire="${r.id}" class="cost" aria-label="${label} ${r.name}" ${label !== 'Interview' ? 'disabled' : ''}>${label}</button>
        </div>
      </div>`;
    }).join('');
    return `<div class="team-top"><b>${s.staff}/${G.seats(s)} desks</b><button class="link" data-action="roster">View staff (${s.staff})</button><button class="link" data-action="staffGuide">Staff guide</button></div>
      ${s.people.some(p=>!p.partner)?`<button data-action="payrollBonus" class="pay-entry">${pixel('coins',28)} Pay bonuses <span>${noticeCount(s)?noticeCount(s)+' on notice':G.staffOutput(s)?G.staffOutput(s)+'% less time':'Boost output'} ›</span></button>`:''}
      <div class="size-boost">${pixel('star',18)} Team size bonus <b>+${G.headcountBonus(s.staff)} pts</b>
        ${full ? '':`<span>Next hire → +${G.headcountBonus(s.staff+1)} pts</span>`}</div>
      ${s.team.manager || s.team.hr || s.team.cfo || s.team.ceo ? `<div class="team-execs">
        ${s.team.manager ? btn('automation',pixel('manager',23)+'<span>Auto projects<small>'+(s.auto.enabled?'On':'Set up')+'</small></span>','exec-link') : ''}
        ${s.team.hr ? btn('hiring',pixel('hr',23)+'<span>HR hiring<small id="hr-status">Set up</small></span>','exec-link') : ''}
        ${s.team.cfo ? btn('treasury',pixel('cfo',23)+'<span>CFO auto-pay<small>'+(s.cfo.enabled?'On':'Set up')+'</small></span>','exec-link') : ''}
        ${s.team.ceo ? btn('network',pixel('ceo',23)+'<span>CEO network<small>Active</small></span>','exec-link') : ''}
      </div>` : ''}
      ${G.milestone(s,2) ? '<div class="tip win">TRX perk · 10% payroll subsidy applied.</div>' : ''}
      ${invitation()}
      <div class="roster">${rows}</div>`;
  }
  const portrait = (p, size = 54) => tile(G.roles[p.face].id, size);
  function traitsOf(p) {
    const t = G.traits[p.trait];
    return t ? `<span class="win">+${p.strength} ${t.good}</span><span class="loss">−${p.weakness} ${t.weak}</span>` : '<span>Original staff · Base odds</span>';
  }
  function shortlistView() {
    const role = roleById(recruiting);
    return `${state.team.ceo ? '<div class="referral-note">'+pixel('ceo',25)+'<span><b>CEO referrals</b> · +3 to strengths, 2 fewer penalty points. Same salary.</span></div>' :
      '<div class="interview-lead">Choose one of three applicants. Each adds these points to the role’s base odds.</div>'}
      <div class="candidates">${G.shortlist(state, recruiting).map((p,i) => `<button class="applicant" data-interview="${i}">
        ${portrait(p, 64)}
        <span class="person"><strong>${p.name}</strong>${G.traits[p.trait].title}<small class="nature">${G.personalities[p.nature].name}</small></span>
        <span class="traits">${traitsOf(p)}</span>
        <span class="cost">Interview</span>
      </button>`).join('')}</div>
      <div class="interview-foot"><b>${roleBenefit(role)}</b><span>${cash(role.gross)}/mo · ${cash(G.staffRate(state,role))}/s</span></div>`;
  }
  function comparison(p) {
    const future = { ...state, staff:state.staff+1, people:[...state.people,p], team:{...state.team,[p.role]:state.team[p.role]+1} };
    const samples = [[0,1,2,3],[0,1,2,3],[1,2,3,4],[2,3,4,5],[3,4,5,6],G.regions][state.office];
    return `<div class="size-boost">${pixel('star',18)} Team size bonus <b>+${G.headcountBonus(state.staff)} → +${G.headcountBonus(future.staff)} pts</b></div>
      <div class="odds-head">Standard bids · Odds and duration</div>
      <div class="comparisons">${samples.map(i => {
        const now=G.offer(state,i), next=G.offer(future,i);
        return `<div><b>${G.jobs[i].name}</b><span>${now.chance}% → <b class="${next.chance===now.chance?'':next.chance>now.chance?'win':'loss'}">${next.chance}%</b></span>
          <span>${duration(now.seconds)} → <b class="${next.seconds<now.seconds?'win':''}">${duration(next.seconds)}</b></span></div>`;
      }).join('')}</div>`;
  }
  function interviewView() {
    const p = candidate, t = G.traits[p.trait], role = roleById(p.role);
    return `<div class="candidate-hero">${portrait(p,56)}<div><strong>${p.name}</strong><div>${t.title} · ${role.name}</div>
      <div class="traits">${traitsOf(p)}</div></div></div>
      ${p.referred?'<div class="referral-note">'+pixel('ceo',23)+' CEO referral · Improved traits included</div>':''}
      <blockquote>“${t.quote}”</blockquote>
      <div class="referral-note">${pixel('star',24)} <span><b>${G.personalities[p.nature].name}</b> · ${G.personalities[p.nature].perk} per promotion. First promotion at 6 XP.</span></div>
      ${role.id==='manager'?'<div class="tip win">Unlocks one automatic project at a time, even offline.</div>':''}
      ${role.id==='hr'?'<div class="tip win">Interviews three people per minute, even offline. Set roles, headcounts and monthly salary limits under Team → HR hiring.</div>':''}
      ${role.id==='cfo'?'<div class="tip win">Cuts project losses by 15% and unlocks automatic loan repayments.</div>':''}
      ${role.id==='ceo'?'<div class="tip win">Includes network bonuses up to +8 pts on business deals and +14 on government contracts. Future applicants get stronger traits.</div>':''}
      ${comparison(p)}
      <div class="tip">Includes role and traits · Payroll after hiring ${cash(G.payroll(state) + G.staffRate(state,role))}/s</div>
      ${salaryView(role)}
      ${btn('offer', 'Hire ' + p.name.split(' ')[0] + ' · ' + cash(G.staffRate(state,role))+'/s', 'primary')}
      ${btn('applicants', 'Compare candidates again')}`;
  }
  function rosterView() {
    const s = state;
    return `<p>${s.staff?'Select a teammate to review pay, promotions and personal news. Every in-house win earns 2 XP, every loss earns 1.':'Interview someone in Team to fill your first desk.'}</p>
      ${s.people.map((p,i) => `<button class="member" data-member="${i}">
        ${portrait(p, 40)}
        <span class="person"><strong>${escape(p.name)}</strong>${roleById(p.role).name} · ${p.partner ? 'Co-founder' : cash(G.wage(s,p))+'/s'}
          <small class="nature">${G.rankName(p)} · ${p.xp} XP · ${G.personalities[p.nature].name}</small>
          ${G.ready(p)?'<small class="win">↑ Promotion ready</small>':''}${G.moment(p)?'<small class="staff-note">'+G.moment(p).title+'</small>':''}
          ${p.byHr?'<small class="win">HR pick</small>':''}${p.referred?'<small class="win">CEO referral</small>':''}</span>
        <span class="traits">${traitsOf(p)}</span>
      </button>`).join('')}
      ${btn('close','Back to team','primary')}`;
  }
  function memberView() {
    const role = roleById(member.role);
    return `<div class="candidate-hero">${portrait(member)}<div><strong>${escape(member.name)}</strong>
      <div>${role.name} · ${member.partner ? 'Co-founder · ' : ''}${cash(G.wage(state,member))}/s</div><div class="traits">${traitsOf(member)}</div></div></div>
      ${member.partner?'':btn('bonusMember',pixel('coins',21)+' Bonus · '+moodText(member))}
      ${careerView(member)}
      ${member.partner ? '<p class="loss">If released, you can only invite another co-founder in your next company.</p>' : ''}
      ${member.referred?'<div class="referral-note">'+pixel('ceo',23)+' CEO referral · Enhanced traits retained</div>':''}
      ${state.hr.enabled && state.hr.targets[member.role]>=state.team[member.role]?'<div class="tip loss">HR will try to refill this position. Lower its target in HR hiring to keep the desk free.</div>':''}
      <p>Role bonus · ${roleBenefit(role)}</p>${member.partner?'':salaryView(G.rolePay(member))}
      ${[0,1,3,4].map(i => detail(G.jobs[i].name, signed(G.contribution(member,G.jobs[i])) + ' pts')).join('')}
      ${btn('release',state.active.length ? 'Finish projects before releasing staff' : 'Release ' + escape(member.name),'secondary danger', !!state.active.length)}
      ${btn('roster','Back to staff','primary')}`;
  }
  function worldMenu() {
    const s = state;
    return `<div class="team-top"><strong>Overseas offices · ${s.branches.length}/4</strong><button class="link" data-action="global">How it works</button></div>
      ${bids()}<div class="offers regions">${G.regions.map(i => {
        const j = G.jobs[i], open = s.branches.includes(i), running = s.active.find(a=>a.id===i);
        return `<div class="row">
          ${tile(j.icon, 34)}
          <div class="copy">
            <div class="name">${j.city} <span class="field ${j.field}">${j.field}</span></div>
            <div class="desc">${j.name} · ${j.region}</div>
            ${eventBadge(running || G.offer(s,i,true,bold))}
            <div class="desc">${running ? `<b class="win">${running.outsourced ? 'Partner' : 'In-house'} · <span id="due-${i}"></span></b>` : open ? '<b class="win">Office open</b>' : cash(j.cost) + ' to open'}</div>
          </div>
          <button class="cost" ${running ? 'data-info' : open ? 'data-plan' : 'data-branch'}="${i}" ${!open && s.cash <= j.cost ? 'disabled' : ''}>${running ? 'Details' : open ? 'Plan' : 'Open'}</button>
        </div>`;
      }).join('')}</div><div class="tip">${G.milestone(s,5) ? 'Global network · 50% off partner fees forever' : s.branches.length === 4 ? 'Sell now for 5 stars and 50% off future partner fees.' : 'Sell with all four offices for 5 stars and half-price partner fees.'}</div>`;
  }
  function planView() {
    const s = state, job = G.jobs[selected];
    const option = partner => {
      const j = G.offer(s, selected, partner, bold);
      const blocked = partner ? s.cash <= j.fee : s.staff < j.staff || G.inHouse(s) >= G.slots(s);
      const label = !blocked ? partner ? 'Outsource' : 'Start in-house' :
        partner ? 'Need more cash' : s.staff < j.staff ? j.staff + ' staff needed' : 'All slots busy';
      return `<div class="plan-card">
        <h3>${partner ? 'Outside partner' : 'In-house team'}</h3>
        <div>${partner ? 'No team slot needed' : j.staff + ' staff · 1 project slot'}</div>
        ${detail('Win chance', j.chance+'%')}
        ${networkBadge(j)}
        ${detail('Duration', duration(j.seconds))}
        ${modifiers(j)}
        ${detail(partner && G.milestone(s,5) ? 'Fee (50% off)' : 'Upfront fee', cash(partner ? j.fee : 0))}
        ${detail('Win', '<span class="win">+' + cash(j.gain) + '</span>')}
        ${detail('Loss', '<span class="loss">−' + cash(j.loss) + '</span>')}
        ${detail('Wages until result', cash(j.seconds * G.payroll(s)))}
        ${btn(partner ? 'outsource' : 'internal',label,partner ? 'primary mint' : 'primary',blocked)}
      </div>`;
    };
    return `<div class="interview-lead">${bold?'Bold bid · ':''}${job.city} office · ${job.field} · Choose who handles this project.</div>
      <div class="delivery">${option(false)}${option(true)}</div>
      <div class="tip">Partner fees are paid once, even on a loss. Staff bonuses only apply in-house. Payroll is shared by all projects.</div>
      ${btn('inHouseInfo','See team odds','link')}`;
  }
  function officeMenu() {
    const s = state, next = G.offices[s.office + 1];
    const rows = G.offices.map((o, i) => {
      const label = i < s.office ? 'Done' : i === s.office ? 'Current' : cash(o.cost);
      return `<div class="row office-row ${s.office === i ? 'here' : ''}">
        <img class="office-thumb" alt="" data-scene="${o.image}">
        <div class="copy"><div class="name">${i + 1}. ${o.name}</div>
          <div class="desc">${G.seats(s,i)} desks · +${o.bonus}% profit</div>
          <div class="wages">${o.unlock}</div>
        </div>
        <strong>${label}</strong>
      </div>`;
    }).join('');
    return `<div class="office-list">${rows}
      ${next ? btn('upgrade', 'Upgrade · ' + cash(next.cost), 'primary', s.cash <= next.cost)
        : '<button data-tab="world" class="primary">Manage worldwide offices</button>'}
      ${btn('sell', 'Sell company · +' + starsText(G.prestigeGain(s)), 'secondary', !G.canSell(s))}
      <div class="tip">${saleTerms}</div>
    </div>`;
  }
  function renderCompany() {
    const s = state;
    inbox(s);
    const wages = G.burn(s);
    const pane = [tab, major, bold, G.staffOutput(s),noticeCount(s),s.staff, s.office, s.stars, s.auto.enabled, s.cfo.enabled, s.hr.enabled,s.accounts.promotions,clientsDone(s), s.active.map(a => a.id+':'+a.due).join(), s.branches.join(),
      s.legacy.unlocked.join(), s.partnerClaimed, s.accounts.rescue,s.legacy.focus,s.accounts.news.id,s.accounts.news.left,s.accounts.goals.join(),
      ...G.regions.map(i => s.cash > G.jobs[i].cost),
      G.outstanding(s), ...G.roles.map(r => s.team[r.id]), s.cash > G.offices[s.office + 1]?.cost, G.canSell(s)].join('|');
    if (paneKey !== pane) {
      paneKey = pane;
      document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
      $('world-tab').hidden = !worldwide();
      $('tools').innerHTML = ({ projects: projectMenu, team: teamMenu, office: officeMenu, world: worldMenu })[tab]();
      document.querySelectorAll('.office-thumb').forEach(el => { el.src = artPath(el.dataset.scene); });
      const faces = G.roles.filter(r => s.team[r.id]).map(r => pixel(r.id, 25)).join('');
      $('office-line').innerHTML = `<button data-tab="${worldwide() ? 'world' : 'office'}">${pixel('building', 20)} ${G.offices[s.office].name} <span class="level">${s.office + 1}/${G.offices.length}</span></button>
        <button data-tab="team">${faces}<b>${s.staff}/${G.seats(s)} staff</b></button>`;
      $('rate').className = wages ? 'rate burn' : 'rate';
      $('rate').innerHTML = wages ? icon('down') + '−' + cash(wages) + '/sec' : 'No payroll';
      $('finance-bar').innerHTML = btn('finances', pixel('coins',20)+' '+(G.outstanding(s)? 'Debt · '+cash(G.outstanding(s)):'Payroll & loans'),'link finance-link');
      if (s.team.cfo) $('finance-bar').innerHTML+=btn('treasury',pixel('cfo',20)+' CFO auto-pay · '+(s.cfo.enabled?'On':'Off'),'link finance-link');
      $('manage').innerHTML = pixel('log', 24) + 'Company report';
      const next=G.goals.find(g=>!s.accounts.goals.includes(g.id));
      const completed=s.accounts.goals.length;
      $('goal-strip').innerHTML=`${pixel('flag',21)}<b>Milestones · ${completed}/${G.goals.length}</b>
        <span>${next?next.name:'All milestones earned!'}</span><strong>+${cash(next?next.reward:s.accounts.bonuses)} ›</strong>`;
      const notices = (G.has(s,'reserve') ? '<span>Safety net · ' + (s.accounts.rescue ? 'Used' : 'Ready') + '</span>' : '') + invitation();
      $('protections').hidden = !notices;
      $('protections').innerHTML = notices;
    }
    s.active.forEach(j => {
      if ($('due-' + j.id)) setText('due-' + j.id, duration(j.due - s.time) + ' left');
    });
    const outside = s.active.length - G.inHouse(s);
    setText('active-count', (worldwide() ? 'In-house ' : 'Active projects  ') + G.inHouse(s) + '/' + G.slots(s) + (outside ? ' · ' + outside + ' outsourced' : ''));
    setText('record', s.won + ' won · ' + s.lost + ' lost');
    const last = s.accounts?.lastResult;
    const staffed=s.staff>0,up=G.offices[s.office+1];
    setText('kopi-tip',s.cash<=wages*60 && wages?'Less than a minute of bills left. Check your loans and payroll.':
      !staffed?'Try Kopitiam Menu. Your first hire opens a second project slot.':
      s.active.some(j=>G.pending(s,j))?'Tap New request to review extra work. Ignore it to keep your original deal.':
      s.team.manager && !s.auto.enabled?'Your manager can pick projects while you’re away. Set limits under Auto projects.':
      s.team.cfo && G.outstanding(s) && !s.cfo.enabled?'Enable CFO auto-pay to tackle your most expensive debt first.':
      s.team.hr && !s.hr.enabled?'Set a hiring budget in Team to let HR fill your open desks.':
      up && s.cash>up.cost?'You can move to '+up.name+'. Check the new desks and projects under Office.':
      !s.active.length?'Tap a project name to check how much cash you’d have left after a loss.':
      up?'Next office · '+up.name+' for '+cash(up.cost)+'.':'Explore new markets under World or check your sale value in Company report.');
    const summary = last ? 'Last project · ' + escape(last.name||G.jobs[last.id].name) + ' <strong class="' +
      (last.net > 0 ? 'win' : 'loss') + '">' + signedCash(last.net) + '</strong>' : 'Your team is ready.';
    $('active').innerHTML = s.active.length ? s.active.map(j =>
      `<div class="run">${detail((j.bold?'⚡ ':'') + escape(j.name||G.jobs[j.id].name) + (j.outsourced ? ' · Partner' : j.manager ? ' · Auto' : '') +
        (j.answer==='express'?' · Express':j.answer==='extend'?' · Extra work':'')+
        (j.remaining != null ? ' · '+(j.batch - j.remaining)+'/'+j.batch : '') +
        (j.remaining ? ` <button class="link stop" data-stop="${j.id}">Stop repeats</button>` : ''), duration(j.due - s.time))}
      <div class="track"><div style="width:${100 * (1 - (j.due - s.time) / j.seconds)}%"></div></div></div>`
    ).join('') : '<div class="empty project-jump"><span>'+summary+'</span><button class="link" data-action="seeProjects">Browse projects →</button></div>';
    renderManagerStrip(s);
    if (s.hr.enabled && $('hr-status')) {
      const plan=G.hrPlan(s);
      setText('hr-status',plan.role?'Next in '+duration(plan.wait):plan.remaining?'Waiting':'Targets met');
    }
    $('runway').className = wages && s.cash <= wages * 60 ? 'loss' : '';
    $('runway').innerHTML = wages ? detail('Cash runway', runway()) : s.staff ? detail('Co-founder','No wages due') :
      detail('Next project slot', 'Hire your first staff member');
  }
  function renderManagerStrip(s) {
    $('manager-strip').hidden=!s.team.manager;
    if (!s.team.manager) return;
    const enabled=s.auto.enabled, count=s.active.filter(j=>j.manager).length;
    $('manager-strip').classList.toggle('auto-on',enabled);
    $('auto-quick').dataset.action=enabled?'pauseAuto':'automation';
    setText('auto-quick',enabled?'Pause':'Set up');
    const status=count ? count+'/'+s.team.manager+' busy' : 'Waiting';
    setText('auto-status',enabled ? status+' · '+s.auto.risk+'% limit · '+cash(G.managerBudget(s).reserve)+' reserve' :
      count ? 'Off · Finishing signed work' : 'Let managers work while away');
    $('automation').title='Configure auto projects';
  }
  function managerView() {
    const s=state, p=s.auto, count=s.team.manager;
    const loans=[0,25,50,75,100].map(n=>`<option value="${n}" ${n===p.principal?'selected':''}>${n}%</option>`).join('');
    return `<div class="auto-lead"><strong>${count} manager${count===1?'':'s'}</strong> · One in-house job each, up to 8 hours offline.</div>
      <div id="auto-settings">
        <label for="auto-risk" class="risk-head">Risk limit <output id="risk-amount" for="auto-risk">${p.risk}%</output></label>
        <input type="range" id="auto-risk" min="5" max="100" step="5" value="${p.risk}">
        <div class="risk-scale"><span>Careful</span><span>Aggressive</span></div>
        <div class="auto-help">Limit losses on all open projects to this share of cash after reserves.</div>
        <label class="auto-check"><input type="checkbox" id="auto-bold" ${p.bold?'checked':''}>Allow Bold bids <span>+85% payout · +60% loss · −10 pts</span></label>
        <label class="auto-check"><input type="checkbox" id="auto-requests" ${p.requests?'checked':''}>Handle clients <span>Bid on follow-ups and answer all requests, even offline. Add time or pass. From 60% risk, consider profitable Express deals within limits.</span></label>
        <h3>Keep in reserve</h3>
        <div class="reserve-fields">
          <label>Payroll &amp; interest <span class="auto-input"><input type="number" id="auto-minutes" min="0" max="1440" step="1" required inputmode="numeric" value="${p.minutes}"><span>min</span></span></label>
          <label>Loan principal <select id="auto-principal">${loans}</select></label>
          <label>Extra cash <span class="auto-input"><span>RM</span><input type="number" id="auto-extra" min="0" max="999999999" step="1" required inputmode="numeric" value="${p.extra}"></span></label>
        </div>
      </div>
      <div id="auto-preview" aria-live="polite"></div>
      <div class="auto-help">Managers budget for bills through the last deadline. Signed deals stay fixed. Manual spending and bills can use reserves.</div>
      <div class="auto-actions">${p.enabled?btn('pauseAuto','Pause','secondary'):''}
      ${btn('saveAuto',p.enabled?'Save limits':'Start auto projects','primary')}</div>`;
  }
  function readPolicy() {
    return {enabled:true, risk:$('auto-risk').valueAsNumber, bold:$('auto-bold').checked,requests:$('auto-requests').checked,
      minutes:$('auto-minutes').valueAsNumber, principal:Number($('auto-principal').value), extra:$('auto-extra').valueAsNumber};
  }
  function previewManager() {
    const p=readPolicy(), box=$('auto-preview'), valid=G.validPolicy(p);
    setText('risk-amount',p.risk+'%');
    dialog.querySelector('[data-action="saveAuto"]').disabled=!valid;
    if (!valid) {
      box.innerHTML='<strong class="loss">Use whole numbers from 0 to 1,440 minutes and RM 0 to RM 999,999,999.</strong>';
      return;
    }
    const plan=G.managerPlan(state,p);
    const lines=plan.orders.map(j=>`<div class="auto-pick">
      ${pixel(j.icon,26)}<div><strong>${j.name}${j.bold?' · Bold':''}</strong>
      <small>${j.chance}% win · ${duration(j.seconds)} · <span><b class="win">+${cash(j.gain)}</b> / <b class="loss">−${cash(j.loss)}</b></span></small></div></div>`).join('');
    box.innerHTML=`<div class="reserve-total"><span>${pixel('coins',21)} Protected cash</span><strong>${cash(plan.reserve)}</strong></div>
      <div class="auto-help">${cash(plan.operating)} bills + ${cash(plan.principal)} loans + ${cash(plan.extra)} extra</div>
      ${plan.extra>p.extra||plan.minutes>p.minutes?'<div class="auto-help">Includes higher CFO reserves.</div>':''}
      <div class="reserve-total"><span>Current risk / limit</span><b>${cash(plan.exposure)} / ${cash(plan.limit)}</b></div>
      <div class="auto-next">${lines?'<span>Next picks</span>'+lines:'<strong>'+plan.reason+'</strong>'}</div>`;
  }
  const starsText = n => n + (n === 1 ? ' star' : ' stars');
  const pointsText = n => n + (n === 1 ? ' point' : ' points');
  const allPerks = () => state.legacy.unlocked.length === G.legacies.length;
  function invitation() {
    if (!G.has(state,'partner') || state.partnerClaimed || !state.legacy.alumni.length) return '';
    return btn('alumni', pixel('star',17) + ' Invite co-founder', 'link recruit');
  }
  function alumniView() {
    const s = state;
    return `<p>Invite one person from your last sale. They bring their role and traits to any office, free of charge. They take one desk and count toward role limits.</p>
      ${s.staff >= G.seats(s) ? '<p class="loss">Free up a desk to invite someone.</p>' : ''}
      ${s.legacy.alumni.map((p,i) => `<button class="member" data-invite="${i}" ${G.canInvite(s,p) ? '' : 'disabled'}>
        ${portrait(p, 40)}
        <span class="person"><strong>${escape(p.name)}</strong>${roleById(p.role).name}${G.canInvite(s,p) ? '' : ' · Unavailable'}<small class="nature">${G.rankName(p)} · ${p.xp} XP · ${G.personalities[p.nature].name}</small></span>
        <span class="traits">${traitsOf(p)}</span></button>`).join('')}
      ${btn('close','Decide later')}`;
  }
  function partnerView() {
    const p = state.legacy.alumni[inviteIndex], role = roleById(p.role);
    return `<div class="candidate-hero">${portrait(p)}<div><strong>${escape(p.name)}</strong>
      <div>${role.name} · No salary</div><div class="traits">${traitsOf(p)}</div></div></div>
      <p>${roleBenefit(role)}. Keeps ${G.rankName(p)} rank, ${p.xp} XP and the ${G.personalities[p.nature].name} personality.</p>
      ${comparison(p)}
      <p>This is your only invitation for this company, even if they leave.</p>
      ${btn('confirm-partner','Invite ' + escape(p.name),'primary')}
      ${btn('alumni','Compare others')}`;
  }
  function rewards(stars) {
    return `<div class="rewards-grid">
      <div><b>${pixel('star',21)}${stars}</b>Lifetime stars</div>
      <div><b>+${stars * 10}%</b>Earnings</div>
      <div><b>${cash(G.capital(stars))}</b>Starting cash</div>
    </div>`;
  }
  const tierBenefits = ['',
    '10% ongoing payroll subsidy',
    'One extra desk at every office',
    'Nairobi included with Global HQ',
    '50% off all outsourcing fees'
  ];
  function focusPicker(s) {
    const pick=s.legacy.focus || 'steady';
    return `<fieldset class="focus-options"><legend>Choose a company focus</legend>
      <div class="focus-cards">${G.focuses.map(f=>`<label>
        <input type="radio" value="${f.id}" name="focus" ${pick===f.id?'checked':''}>
        ${pixel(f.icon,28)}<span><b>${f.name}</b><small>${f.desc}</small></span></label>`).join('')}</div>
      <div class="tip">Free for in-house projects. Choose again when you sell.</div></fieldset>`;
  }
  function focusSummary(s) {
    const f=G.focusOf(s.legacy.focus);
    if (f) return `<div class="focus-now">${pixel(f.icon,26)}<span><b>${f.name}</b> · ${f.desc} in-house until your next sale.</span></div>`;
    if (s.stars) return focusPicker(s)+btn('setFocus','Apply free focus','primary');
    return '<div class="focus-now">'+pixel('rocket',26)+'<span>Sell to choose smaller losses, faster delivery or bigger Bold wins for your next company.</span></div>';
  }
  const chosenFocus=()=>dialog.querySelector('input[name="focus"]:checked')?.value;
  function windfall(prev, gain) {
    const benefits = tierBenefits.slice(Math.max(1,prev),gain);
    if (!benefits.length) return '';
    return `<div class="sale-awards"><strong>${pixel('star',18)} New permanent benefits</strong>${benefits.map(b=>`<div>${b}</div>`).join('')}</div>`;
  }
  function legacyView() {
    const s = state, gain = G.prestigeGain(s), points = G.available(s), ready = G.canSell(s);
    const tabs = `<div class="tabs legacy-tabs" role="group" aria-label="Prestige">
      ${[['overview','Overview'],['permanent','Perks' + (points && !allPerks() ? ' ('+points+')' : '')],['exits','Sales']]
        .map(([key, text]) => `<button data-section="${key}" aria-pressed="${section===key}">${text}</button>`).join('')}
    </div>`;
    if (section === 'permanent') return tabs + `<div class="point-wallet">${pixel('star',24)} <b>${allPerks() ? 'All perks unlocked' : pointsText(points) + ' available'}</b>
        <span>${s.legacy.unlocked.length} of 6 owned</span></div>
      <div class="perk-grid">${G.legacies.map(p => {
        const owned = G.has(s,p.id);
        return `<button class="perk-card ${owned ? 'owned-perk' : points >= p.cost ? 'affordable' : ''}" data-perk="${p.id}">
          <span class="perk-name">${pixel(p.icon,27)} ${p.name}</span>
          <span>${p.desc}</span><strong>${owned ? '✓ Owned' : pointsText(p.cost)}</strong></button>`;
      }).join('')}</div>
      ${invitation()}
      <div class="tip">Each star gives one point. Spending points keeps your full earnings bonus and starting cash.</div>`;
    if (section === 'exits') {
      const records = s.legacy.history;
      return tabs + (records.length ? `<div class="sales-log">${records.map((x,i) => `<div>
        <img src="${artPath(G.offices[x.office].image)}" alt="">
        <div><strong>${G.offices[x.office].name}</strong>
          <span>Day ${Number(x.day)} · ${cash(Number(x.cash))} · ${Number(x.staff)} staff</span>
          <span>${Number(x.won)} won · ${Number(x.lost)} lost${x.branches ? ' · '+Number(x.branches)+' regions' : ''}</span>
          ${x.goals!=null?`<span>${G.focusOf(x.focus)?.name ? G.focusOf(x.focus).name+' · ' : ''}${Number(x.goals)}/${G.goals.length} milestones</span>`:''}
          ${x.benefit ? '<span class="win">Prestige value · '+cash(Number(x.benefit))+'</span>' : ''}</div>
        <b>+${Number(x.stars)} ${pixel('star',20)}</b></div>`).join('')}</div>
        ${invitation()}<div class="tip">Last 30 sales · Most recent first</div>` :
        `<div class="no-sales">${pixel('log',52)}<h3>${s.stars ? 'Past stars credited' : 'Your first sale awaits'}</h3>
          <p>${s.stars ? 'Your existing stars count toward perks. New sales will appear here.' : 'Sell a company to record its office, team, project results and cash here.'}</p></div>`);
    }
    const tiers = ['Home office to City suite','TRX headquarters','Menara BukaBoss','Global HQ','Global HQ with all 4 offices'];
    return tabs + rewards(s.stars) + `<p>Each star gives <b>+10% base earnings</b>, <b>1 perk point</b> and <b>RM 2,500</b> more starting cash up to RM 17,500. You keep these through bankruptcy.</p>
      ${focusSummary(s)}
      <div class="sale-tiers">${tiers.map((label,i) => `<div class="${company() && gain === i+1 ? 'current-tier' : ''}"><span>${label}
        ${i ? `<small class="${G.milestone(s,i+1) ? 'win' : ''}">${G.milestone(s,i+1) ? '✓ ' : ''}${tierBenefits[i]}</small>` : ''}</span>
        <b>${pixel('star',18)} × ${i+1}</b></div>`).join('')}</div>
      <div class="global-perk">${pixel('building',23)} Each sale unlocks its tier and every tier below it.</div>
      ${ready ? btn('sell','Sell company · +' + starsText(gain),'primary') :
        `<div class="sale-goal"><b>${company() ? G.outstanding(s) ? 'Repay outstanding loans' : state.cash < G.SALE ? cash(G.SALE - s.cash) + ' more cash to sell' : s.won<G.MIN_WINS ? 'Win '+(G.MIN_WINS-s.won)+' more to sell' : 'Finish active projects to sell' : 'Open a company to earn stars'}</b>
        <div class="track"><div style="width:${company() ? Math.min(s.cash/G.SALE*100,100) : 0}%"></div></div>
        ${saleTerms}</div>`}
      ${invitation()}`;
  }
  function unlockView() {
    const s = state, p = chosenPerk, owned = G.has(s,p.id), points = G.available(s);
    const how = {
      repeat:'Use Run ×10 on a project. Each repeat gets fresh odds and a new roll. Repeats stop if cash can’t cover the next loss, outstanding risks and payroll. Stop repeats at any time.',
      reserve:'The first time wages or a project take you to zero, your balance resets to RM 5,000. It recharges when you start another company.',
      fast:'The speed bonus stacks with Admin and Manager bonuses. Active projects and outsourcing keep their original timers.',
      slot:'Gain a second slot before hiring, or run up to five projects with nine staff. Each project still requires its own minimum staff.',
      keys:'Skip the RM 12,000 upgrade and get '+G.seats(s,1)+' desks, Developer and Manager interviews, and +12% base profit. Existing home offices upgrade immediately.',
      partner:'A returning employee keeps their full role and traits at any office level, uses one desk and costs RM 0 per second. You can invite one per company.' +
        (!s.legacy.alumni.length ? ' Sell a company with staff to create your shortlist.' : '')
    };
    return `<p><b>${p.desc}</b></p><p>${how[p.id]}</p>
      ${owned ? '<div class="point-wallet">Permanently unlocked</div>' + (p.id==='partner' ? invitation() : '') :
        detail('Available', pointsText(points)) + detail('Permanent unlock', pointsText(p.cost)) +
        (points >= p.cost ? btn('unlock','Spend ' + pointsText(p.cost),'primary') : '<p>Earn ' + (p.cost-points) + ' more ' + (p.cost-points===1 ? 'star' : 'stars') + ' to unlock.</p>')}
      ${btn('permanent','Back to perks')}`;
  }
  function saleView() {
    const s = state, gain = G.prestigeGain(s);
    return `
      <p>Sell <b>${G.offices[s.office].name}</b> for <b>${starsText(gain)}</b> and go straight into your next company.</p>
      <div class="sale-math">
        ${detail('Earnings bonus', '+' + bonus() + '% → +' + nextBonus() + '%')}
        ${detail('New company cash', cash(G.capital(s.stars + gain)))}
        ${detail('Starting office', G.offices[G.openingOffice(s)].name)}
        ${allPerks() ? '' : detail('Available points', G.available(s) + ' → ' + (G.available(s) + gain + G.bidReward(s)))}
      </div>
      ${G.bidReward(s)?'<div class="global-perk">Includes +1 point for profitable Bold bids.</div>':''}
      ${windfall(s.legacy.best,gain)}
      ${focusPicker(s)}
      <p>Your current ${cash(s.cash)}, team, offices and branches go to the buyer. You keep your perks. ${G.has(s,'partner') && s.staff ? 'You can invite one employee back.' : ''}</p>
      ${btn('confirm-sale', 'Sell and start fresh', 'primary') + btn('close','Keep my company')}`;
  }
  function soldView() {
    const s = state, sale = s.legacy.history[0];
    return `<img class="sale-art" src="${artPath('sale')}" alt="Celebrating the sale with a golden star trophy above Kuala Lumpur">
      <div class="sold-copy"><div class="star-award">${pixel('star',32)} +${starsText(sale.stars)} earned!</div>
      <p>${G.offices[sale.office].name} · ${sale.won + sale.lost ? sale.won + ' won · ' + sale.lost + ' lost' : sale.staff + ' staff · '+ cash(sale.cash)}</p>
      ${rewards(s.stars)}
      ${focusSummary(s)}
      ${sale.extra ? '<div class="global-perk">+1 perk point · Profitable Bold bids</div>':''}
      ${windfall(sale.previousBest,sale.stars)}
      ${btn('rankSales',pixel('trophy',22)+' Sale · '+cash(sale.cash)+' · View rankings')}
      ${allPerks() ? '' : btn('permanent', 'Choose perks · ' + pointsText(G.available(s)), 'primary')}
      ${invitation()}
      ${btn('close','Play new company',allPerks() ? 'primary' : 'secondary')}</div>`;
  }
  function salaryView(r) {
    const pay=G.slip(r);
    return `<details class="impact salary"><summary>Monthly payslip · ${cash(pay.gross)} gross</summary>
      ${detail('Employee EPF', '−'+cash(pay.epf))}
      ${detail('Employee SOCSO','−'+cash(pay.socso))}
      ${detail('Take-home pay',cash(pay.net))}
      ${detail('Employer EPF','+'+cash(pay.companyEPF))}
      ${detail('Employer SOCSO','+'+cash(pay.companySOCSO))}
      ${detail('Total employer cost',cash(pay.cost))}
      ${G.milestone(state,2) ? detail('After 10% subsidy',cash(pay.cost*.9)) : ''}
      <div class="tip">Simplified game rates. One pay month lasts 36 minutes. The company pays gross salary plus its contributions every second, rounded to sen.</div>
    </details>`;
  }
  const sector = j => j.publicSector?'Government':'Business';
  function hiringView() {
    const s=state,p=s.hr;
    const budget=p.budget || Math.ceil((G.monthlyGross(s)+10000)/5000)*5000;
    return `<div class="auto-lead">HR interviews three applicants every minute, even offline. Set the <strong>total headcount</strong> you want in each role. Lower targets never fire staff.</div>
    <div id="hr-settings">
      <div class="reserve-fields">
        <label>Monthly salary budget<span class="auto-input"><span>RM</span><input type="number" id="hr-budget" min="1" max="999999999" step="1" value="${budget}" inputmode="numeric" required></span></label>
        <label>Hiring focus<select id="hr-focus">${['balanced','Tech','Brand'].map(v=>`<option value="${v}" ${p.focus===v?'selected':''}>${v==='balanced'?'Balanced':v}</option>`).join('')}</select></label>
      </div>
      <label class="auto-check"><input type="checkbox" id="hr-promote" ${p.promote?'checked':''}>Auto-promote staff <span>For eligible staff, including offline. Set aside target salaries first, then allow 12% of starting pay per promotion within budget.</span></label>
      <div class="hr-table">
        <div class="hr-head"><span>Role · salary per month</span><span>Now</span><span>Target</span></div>
        ${G.hiringRoles.map(r=>`<div>
          <label for="hr-${r.id}">${pixel(r.id,27)}<span>${r.name}<small>${cash(r.gross)}${s.office<r.office?' · Office '+(r.office+1):''}</small></span></label>
          <b>${s.team[r.id]}</b>
          <div class="hr-stepper">
            <button data-adjust="${r.id}" data-delta="-1" aria-label="Lower ${r.name} target">−</button>
            <input type="number" min="0" max="${G.targetLimit(r)}" value="${p.budget?p.targets[r.id]:s.team[r.id]}" step="1" id="hr-${r.id}" aria-label="${r.name} target" inputmode="numeric" required>
            <button data-adjust="${r.id}" data-delta="1" aria-label="Raise ${r.name} target">+</button>
          </div>
        </div>`).join('')}
      </div>
    </div>
    <div id="hr-preview" aria-live="polite"></div>
    <div class="auto-help">The cap covers all gross salaries, including HR. Cash checks also cover employer EPF and SOCSO, interest, project losses and your manager and CFO reserves. Manual hires can exceed the cap.</div>
    <div class="auto-actions">${p.enabled?btn('pauseHr','Pause','secondary'):''}${btn('saveHr',p.enabled?'Save hiring plan':'Start auto hiring','primary')}</div>`;
  }
  function readHr() {
    return {enabled:true,budget:$('hr-budget').valueAsNumber,focus:$('hr-focus').value,promote:$('hr-promote').checked,
      targets:Object.fromEntries(G.hiringRoles.map(r=>[r.id,$('hr-'+r.id).valueAsNumber]))};
  }
  function previewHr() {
    const s=state,p=readHr(),box=$('hr-preview');
    const valid=G.validHr(p);
    dialog.querySelector('[data-action=saveHr]').disabled=!valid;
    for(const b of dialog.querySelectorAll('[data-adjust]')) {
      const input=$('hr-'+b.dataset.adjust);
      b.disabled=b.dataset.delta==='1'?input.valueAsNumber>=Number(input.max):input.valueAsNumber<=0;
    }
    if (!valid) {
      box.innerHTML='<strong class="loss">Use whole numbers. Enter a positive budget, up to 29 staff per role, 2 managers and 1 CFO or CEO.</strong>';
      return;
    }
    // Show immediate raises before the player commits the new salary cap.
    const forecast=p.promote?structuredClone(s):s;
    if(p.promote)G.configureHr(forecast,p);
    const raises=forecast.accounts.promotions-s.accounts.promotions;
    const plan=G.hrPlan(forecast,p),desks=s.staff+plan.remaining,capacity=G.seats(s);
    const available=p.budget-plan.gross,extra=plan.targetGross-p.budget;
    const candidates=plan.role?G.hrInterview(forecast,plan.role,p.focus):[];
    const pick=candidates[0]?.person;
    box.innerHTML=`<div class="reserve-total"><span>${raises?'After raises':'Gross pay now'}</span><strong>${cash(plan.gross)} / mo</strong></div>
      ${p.promote?`<div class="auto-help">${raises?'HR will promote '+raises+' now · +'+cash(plan.gross-G.monthlyGross(s))+'/mo':s.people.some(G.ready)?'Raises waiting for budget or cash reserves.':'No staff eligible yet.'}</div>`:''}
      <div class="hr-meter"><i style="width:${Math.min(100,plan.gross/p.budget*100)}%"></i></div>
      <div class="hr-summary"><span class="${available<0?'loss':''}">${cash(Math.abs(available))} ${available<0?'over budget':'available'}</span>
      <span class="${desks>capacity?'loss':''}">${desks}/${capacity} desks at target</span></div>
      ${extra>0 && plan.remaining?`<div class="auto-help">All targets need ${cash(plan.targetGross)}/mo. HR fills only the roles that fit.</div>`:''}
      ${pick?`<details class="hr-pick">
        <summary>${portrait(pick,32)}<span><b>${plan.role.name} in ${duration(plan.wait)} · ${escape(pick.name)}</b>
        <small>${cash(plan.after)}/mo after hire · Compare 3</small></span></summary>
        ${candidates.map(({person},i)=>`<div><span>${i===0?'★ ':''}${escape(person.name)}</span><span class="traits">${traitsOf(person)}</span></div>`).join('')}
        <p class="auto-help">HR ranks likely wins and delivery speed on available projects${p.focus==='balanced'?'':' in '+p.focus}. The shortlist can change before the next interview.</p>
      </details>`:`<div class="hr-hold">${plan.reason}${plan.remaining?' '+plan.remaining+' still needed.':''}</div>`}`;
  }
  function networkBadge(j) {
    return j.network ? `<span class="network-badge ${j.publicSector?'public':''}">${sector(j)} · CEO +${j.network} pts</span>` : '';
  }
  function networkView() {
    return `<div class="network-pair">
      <div>${pixel('case',31)} Business<b>+8 pts</b><small>Up to 97% win</small></div>
      <div>${pixel('building',31)} Government<b>+14 pts</b><small>Up to 98% win</small></div>
    </div>
    <div class="referral-note">${pixel('ceo',30)}<span><b>CEO referrals</b><br>New applicants add 8–10 points to matching work and lose only 1–3 on weak spots. Same salary.</span></div>
    <h3>Network effect</h3>
    <div class="auto-help">New Standard bids with this team, before and after networking. Both numbers include the CEO’s regular role and traits.</div>
    <div class="network-list">${G.jobs.map((base,i)=>{
      const j=G.offer(state,i);
      return `<div>${pixel(j.publicSector?'building':'case',20)}<span>${j.name}</span><small>+${j.network} pts</small>
        <b>${j.chance-j.network}% → <span class="win">${j.chance}%</span></b></div>`;
    }).join('')}</div>
    <div class="auto-help">Bold bids subtract 10 points. Outsourced work and signed contracts keep their original odds. Hired referrals keep their skills if the CEO leaves.</div>
    ${btn('close','Back to team','primary')}`;
  }
  function treasuryView() {
    const s=state,p=s.cfo;
    return `<div class="auto-lead">The CFO pays the highest rate first when you confirm and after profitable project results, even offline.</div>
      <div id="cfo-settings" class="reserve-fields">
        <label>Payroll &amp; interest <span class="auto-input"><input id="cfo-minutes" type="number" min="1" max="1440" step="1" value="${p.minutes}" inputmode="numeric" required><span>min</span></span></label>
        <label>Extra cash <span class="auto-input"><span>RM</span><input id="cfo-extra" type="number" min="0" max="999999999" step="1" value="${p.extra}" inputmode="numeric" required></span></label>
      </div>
      <div id="cfo-preview" aria-live="polite"></div>
      ${cfoRecord(s)}
      <div class="auto-help">The CFO protects your reserve even if all active projects fail, including bills until the last deadline. Funds held by managers for loan payments can go to lenders.</div>
      <div class="auto-actions">${p.enabled?btn('pauseCfo','Pause','secondary'):''}
        ${btn('saveCfo','Enable auto-pay','primary')}</div>`;
  }
  function cfoRecord(s) {
    const a=s.accounts,last=a.cfoLast;
    if (!last) return '';
    return `<details class="impact salary"><summary>CFO repaid · ${cash(a.cfoPaid)} total</summary>
      <div class="tip">Last payment · Day ${Number(last.day)} · ${escape(last.time)} · ${cash(last.amount)}</div>
      ${last.parts.map(part=>detail(G.lenders[part.id].name,cash(part.payment))).join('')}
    </details>`;
  }
  function readCfo() {
    return {enabled:true,minutes:$('cfo-minutes').valueAsNumber,extra:$('cfo-extra').valueAsNumber};
  }
  function previewCfo() {
    const s=state,p=readCfo(),box=$('cfo-preview'),saveButton=dialog.querySelector('[data-action=saveCfo]');
    saveButton.textContent=s.cfo.enabled?'Save limits':'Enable auto-pay';
    saveButton.disabled=!G.validCfo(p);
    if (saveButton.disabled) {
      box.innerHTML='<p class="loss">Enter 1–1,440 minutes and RM 0–999,999,999 in whole numbers.</p>';
      return;
    }
    const b=G.cfoPlan(s,p);
    if (b.payment) saveButton.textContent='Pay '+cash(b.payment)+(s.cfo.enabled?' & save':' & enable');
    box.innerHTML=`<div class="sale-math cfo-budget">
        ${detail('Available cash',cash(s.cash))}
        ${detail('Possible losses',cash(b.exposure))}
        ${detail('Bills until last result · '+duration(b.horizon),cash(b.bills))}
        ${detail('Reserve · '+b.minutes+' min + '+cash(b.extra).replace(' ','&nbsp;'),cash(b.operating+b.extra))}
        ${detail('Total to protect',cash(b.reserve))}
      </div>
      ${b.extra>p.extra||b.minutes>p.minutes?'<div class="auto-help">Using higher manager limits where applicable.</div>':''}
      <h3>Repayment order</h3>
      ${b.split.length ? `<div class="payment-list">
        <div><span>Loan · Rate/min</span><span>Owed</span><span>Pay now</span></div>
        ${b.split.map(part=>`<div><span>${G.lenders[part.id].name} · ${G.lenders[part.id].rate}%</span>
          <span>${cash(part.balance)}</span><b class="${part.payment?'win':''}">${cash(part.payment)}</b></div>`).join('')}
      </div>` : '<div class="auto-help">Debt free. Auto-pay will wait for a loan and profitable work.</div>'}
      ${b.split.length && !b.payment?'<div class="auto-help">Waiting for cash above your reserve. No payment now.</div>':''}
      <div class="cfo-result">
        ${detail('Cash after payment',cash(b.after))}
        ${detail('Interest per second',cash(G.interest(s))+' → '+cash(b.nextInterest))}
      </div>`;
  }
  function financesView() {
    const s=state, debt=G.outstanding(s), partial=G.round(Math.min(debt,Math.floor(s.cash*.5*100)/100));
    const regular=G.roles.map(r=>[r,s.people.filter(p=>p.role===r.id && !p.partner).length]).filter(x=>x[1]);
    return `<div class="sale-math">
      ${detail('Cash',cash(s.cash))}
      ${detail('Payroll',cash(G.payroll(s))+'/s')}
      ${detail('Interest',cash(G.interest(s))+'/s')}
      ${detail('Cash runway',G.burn(s)?runway():'No fixed costs')}
    </div>
    ${s.team.cfo?btn('treasury',pixel('cfo',24)+' CFO auto-pay · '+(s.cfo.enabled?'Manage':'Set up'),'link recruit'):''}
    ${cfoRecord(s)}
    ${debt ? `<h3>Loans · ${cash(debt)} left</h3>
      ${G.loanOrder(s).map(l=>detail(G.lenders[l.id].name+' · '+G.lenders[l.id].rate+'%/min',cash(l.balance))).join('')}
      ${detail('Interest paid',cash(s.accounts.interest))}
      <p>Repay the highest rate first. Keep cash for payroll and losses.</p>
      ${partial<debt?btn('partPay','Use half my cash · '+cash(partial),'secondary',!partial):''}
      ${btn('payAll','Clear debt · '+cash(debt),'primary',s.cash<=debt)}` :
      `<p>Debt free. ${s.creditStep<G.lenders.length ? 'If you run out of cash, the next offer is <b>'+G.lenders[s.creditStep].name+'</b>.' : 'No financing offers left.'}</p>`}
    <h3>Monthly payroll</h3>
    <div class="tip">${regular.length?'Select a payslip for EPF and SOCSO. Charges run every second.':'No salaried employees.'}</div>
    ${regular.map(([r,n])=>detail(r.name+' × '+n,cash(n*G.staffRate(s,r))+'/s')+salaryView(r)).join('')}
    ${s.people.some(p=>p.partner)?detail('Co-founder','No salary'):''}
    ${btn('close','Back to company','secondary')}`;
  }
  function fundingView() {
    const s=state, i=s.creditStep, deal=G.lenders[i], last=i===G.lenders.length-1;
    const fees=G.round(G.interest(s)+deal.amount*deal.rate/6000);
    return `<div class="credit-steps">${G.lenders.map((d,k)=>`<span class="${k===i?'now':k<i?'past':''}">${['Card 1','Card 2','Bank','Ah Long'][k]}</span>`).join('')}</div>
      <p>Your balance hit zero. Time is paused. ${s.active.length ? s.active.length+' signed projects will resume if you borrow.' : 'Your staff stay if you borrow.'}</p>
      <div class="sale-math ${last?'last-credit':''}">
        <h3>${deal.name} · ${cash(deal.amount)}</h3>
        ${detail('This offer',deal.rate+'% per minute')}
        ${detail('Total debt after borrowing',cash(G.outstanding(s)+deal.amount))}
        ${detail('Combined interest',cash(fees)+'/s')}
        ${detail('Payroll',cash(G.payroll(s))+'/s')}
        ${detail('Time without income',duration(Math.ceil(deal.amount/(G.payroll(s)+fees))))}
      </div>
      <p class="${last?'loss':''}">${last?'Final offer. Ah Long charges RM 10 per second on this advance alone. Declining or running out again means bankruptcy.':'Declining skips this offer for good. Repay from Payroll & loans to cut interest.'}</p>
      <div class="tip">Fictional game terms. After bankruptcy, unpaid principal comes out of your next salary.</div>
      ${btn('borrow','Borrow '+cash(deal.amount),'primary')}
      ${btn('decline',last?'Decline and declare bankruptcy':'Decline · See '+G.lenders[i+1].name,'secondary danger')}`;
  }
  function impactView(s) {
    if (!s.stars) return '';
    const v=G.impact(s);
    return `<details class="impact"><summary>${pixel('star',19)} Prestige value · ${cash(v.total)}</summary>
      ${detail('Extra starting cash', cash(v.funding))}
      ${detail('Extra project winnings', cash(v.winnings))}
      ${v.focus ? detail('Focus savings and winnings',cash(v.focus)):''}
      ${detail('Payroll saved', cash(v.payroll))}
      ${detail('Office costs saved', cash(v.offices))}
      ${detail('Partner fees saved', cash(v.outsourcing))}
      ${v.rescue ? detail('Safety net funding', cash(v.rescue)) : ''}
      <div class="tip">Extra cash and costs waived this run. Includes payroll subsidies and co-founder salary savings. These benefits already count toward your balance.</div>
    </details>`;
  }
  function report() {
    const s = state, a = s.accounts;
    const risk = s.active.reduce((total, j) => total + j.loss, 0);
    return `<p><b>${G.offices[s.office].name}</b> · ${s.staff} ${s.staff === 1 ? 'employee' : 'employees'} · ${s.won} won, ${s.lost} lost</p>
      ${detail('Starting cash', cash(a.capital))}
      ${a.rescue ? detail('Safety net funding', cash(a.rescue)) : ''}
      ${detail('Project results', signedCash(a.projects))}
      ${clientsDone(s)||a.clients.some(c=>c.attempts)?detail(btn('clients','Client stories · '+clientsDone(s)+'/15','link'),signedCash(a.clients.reduce((n,c)=>n+c.net,0))+' included'):''}
      ${a.promotions?detail('Staff promoted',a.promotions+' promotions'):''}
      ${a.staffBonuses?detail('Staff bonuses',cash(a.staffBonuses)+' in payroll'):''}
      ${a.resignations?detail('Resignations',a.resignations):''}
      ${a.gifts?detail('Career gifts',cash(a.gifts)+' in payroll'):''}
      ${a.news.count?detail('From business events',signedCash(a.news.net)):''}
      ${detail(btn('goals','Milestones · '+a.goals.length+'/'+G.goals.length,'link'),signedCash(a.bonuses))}
      ${a.managed.won+a.managed.lost ? detail('From managers · '+a.managed.won+' won, '+a.managed.lost+' lost',signedCash(a.managed.net)) : ''}
      ${detail('Wages paid', cash(a.payroll))}
      ${a.hrHires?detail('Hired by HR',a.hrHires+' staff'):''}
      ${a.recruiting ? detail('Past hiring costs',cash(a.recruiting)) : ''}
      ${a.borrowed ? detail('Borrowed',cash(a.borrowed))+detail('Principal repaid',cash(a.repaid))+detail('Interest paid',cash(a.interest)) : ''}
      ${cfoRecord(s)}
      ${a.writeOff ? detail('Losses beyond cash on hand',cash(a.writeOff)) : ''}
      ${detail('Office upgrades', cash(a.offices))}
      ${worldwide() ? detail('Outsourcing fees', cash(a.outsourcing)) + detail('Regional offices', s.branches.length + ' / ' + G.regions.length) : ''}
      ${detail('Cash left', cash(s.cash))}
      ${impactView(s)}
      ${s.accounts.boldWins || s.accounts.boldNet ? bidProgress(s) : ''}
      <p>${G.burn(s) ? 'Payroll and interest use up your cash in <b>' + runway() + '</b> without new income. ' : ''}${risk ? 'You could lose <b>' + cash(risk) + '</b> on active projects.' : 'No active projects.'}</p>
      <p>${saleTerms}. Sell for ${starsText(G.prestigeGain(s))}, +${saleBonus()}% earnings and a fresh start with ${cash(G.capital(s.stars + G.prestigeGain(s)))}.</p>
      ${btn('sell', 'Sell company · Prestige', 'primary', !G.canSell(s))}
      ${btn('close', 'Back to company')}`;
  }
  function render() {
    const s = state, owner = company();
    const current = fullTime();
    if(!owner)$('pay-reminder').hidden=true;
    const minutes=G.clockMinute(s.time);
    const icon=minutes<420||minutes>=1140?'moon':'sun';
    if($('daylight').dataset.icon!==icon){
      $('daylight').dataset.icon=icon;
      $('daylight').innerHTML=pixel(icon,28);
    }
    setText('day', 'Day ' + current.day);
    setText('time', current.time);
    setText('life-clock',current.time);
    setText('balance', cash(s.cash));
    $('balance').parentElement.classList.toggle('long', s.cash >= 100000 || (s.cash >= 10000 && !Number.isInteger(s.cash)));
    const image = owner ? G.offices[s.office].image : 'employee';
    if ($('art').dataset.image !== image) {
      $('art').dataset.image = image;
      document.body.classList.toggle('owner', owner);
      $('art').src = artPath(image);
      $('art').alt = owner ? 'The founder at ' + G.offices[s.office].name + ' in Kuala Lumpur' : 'An employee working at his desk in Kuala Lumpur';
      $('rewards').replaceChildren();
      $('scene-action').replaceChildren();
      setText('role', owner ? 'Founder' : 'Employee');
      $('employee-panel').hidden = $('shop').hidden = owner;
      $('owner-panel').hidden = $('business').hidden = !owner;
      panelKey = paneKey = null;
    }
    if ($('prestige').dataset.stars !== String(s.stars)) {
      $('prestige').dataset.stars = s.stars;
      $('prestige').hidden = !s.stars;
      $('prestige').innerHTML = pixel('star', 19) + '+' + bonus() + '%';
    }
    const points = G.available(s);
    $('point-count').hidden = !points || allPerks();
    setText('point-count',String(points));
    life.sync();
    if (owner) renderCompany();
    else renderEmployee();
    if (logTop !== s.log[0]) {
      logTop = s.log[0];
      $('log').innerHTML = renderLog(false);
    }
    if (forced() && modal !== s.phase) show(s.phase);
  }

  const motionAllowed=()=>!reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden;
  function deliver() {
    if (!motionAllowed()) return;
    const el=document.createElement('div');
    el.className='delivery-run';
    el.innerHTML=sprites.courier;
    $('scene-action').querySelector('.delivery-run')?.remove();
    $('scene-action').append(el);
    setTimeout(()=>el.remove(),3300);
  }
  function celebrate(sprite,title,caption) {
    if (!motionAllowed()) return;
    const el=document.createElement('div');
    el.className='announcement';
    el.innerHTML=pixel(sprite,43)+'<span><b>'+escape(title)+'</b><small>'+escape(caption)+'</small></span>';
    $('scene-action').querySelector('.announcement')?.remove();
    $('scene-action').append(el);
    setTimeout(()=>el.remove(),2900);
  }
  function coinDrop(count) {
    if (!motionAllowed() || !Element.prototype.animate) return;
    const dest=document.querySelector('.money .pixel').getBoundingClientRect();
    const start=(company()?$('scene'):$('work')).getBoundingClientRect();
    if (dest.bottom<0 || dest.top>innerHeight) return;
    for(let i=0;i<count && document.querySelectorAll('.deposit').length<7;i++) {
      const coin=document.createElement('div');
      coin.className='deposit';
      coin.setAttribute('aria-hidden','true');
      coin.innerHTML=pixel('coin',26);
      document.body.append(coin);
      const x0=start.left+start.width*.5+(i-count/2)*22, y0=start.top+start.height*.5;
      const dx=dest.left+dest.width*.5-x0, dy=dest.top+dest.height*.5-y0;
      const frames=Array.from({length:21},(_,k)=>{
        const t=k/20, x=x0+dx*t, y=y0+dy*t-4*t*(1-t)*(67+i*16);
        return {transform:`translate(${x-13}px,${y-13}px) scaleX(${Math.cos(t*Math.PI*4)}) scale(${1-.35*t})`};
      });
      const a=coin.animate(frames,{duration:525,delay:i*85,fill:'backwards'});
      a.onfinish=a.oncancel=()=>coin.remove();
    }
  }
  function reward(text, loss = false) {
    if (reduced || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return;
    const el = document.createElement('span');
    el.className = 'reward';
    const container = $('rewards');
    if (container.childElementCount >= 3) container.firstChild.remove();
    const lane = (Number(container.dataset.lane || 0) + 1) % 3;
    container.dataset.lane = lane;
    el.style.left = (company() ? 50 : 23 + lane * 27) + '%';
    el.style.top = '70%';
    if (loss) el.style.color = '#ff9b8e';
    el.textContent = text;
    container.append(el);
    setTimeout(() => el.remove(), 900);
  }
  function tick() {
    const now = Date.now();
    if (modal || !G.working(state)) {
      lastTime = now;
      return;
    }
    const elapsed = Math.floor((now - lastTime) / 1000);
    if (elapsed < 1) return;
    lastTime += elapsed * 1000;
    const prev = state.won + state.lost, prevPhase = state.phase, before = state.cash, rescue = state.accounts?.rescue;
    const activeBefore=state.active.length, staffBefore=state.staff, goalsBefore=state.accounts?.goals.length;
    const promotions=state.accounts?.promotions,until=state.time;
    G.advance(state, Math.min(elapsed, 28800), hidden);
    const settled = prev !== state.won + state.lost, bailedOut = state.accounts?.rescue !== rescue;
    if (state.phase !== prevPhase) effect('loss');
    else if (state.staff<staffBefore) { effect('loss'); notify('An employee resigned. Check your team and payroll.'); }
    else if (hidden && elapsed > 5 && state.cash > before && !company()) {
      notify('You earned ' + cash(state.cash - before) + ' while away.');
    } else if (bailedOut) {
      effect('loss'); notify('Safety net used! Cash restored to RM 5,000.');
    } else if (staffBefore<state.staff && !settled) {
      effect('buy'); notify(state.log[0].message);
    } else if (settled) {
      const loss = !state.accounts.lastResult.won;
      life.result(!loss);
      effect(loss ? 'loss' : 'win');
      reward(signedCash(state.accounts.lastResult.net), loss);
      if (!document.hidden) notify(state.log[0].message);
    }
    render();
    if (state.phase==='owner' && !hidden && elapsed<6) {
      const request=state.active.find(j=>j.askAt>until&&G.pending(state,j));
      if(request&&!settled)notify(G.clients[request.client].name+' has a request · Check Clients');
      const result=state.accounts.lastResult;
      const update=settled&&result?.won&&result.client!=null?G.clients[result.client]:null;
      const earned=state.accounts.goals.slice(goalsBefore).map(id=>G.goals.find(g=>g.id===id));
      if (earned.length) celebrate('flag',earned[0].name,'Milestone · +'+cash(earned.reduce((n,g)=>n+g.reward,0)));
      else if(update)celebrate(update.icon,update.name,G.clientStep(state,result.client)?'Next · '+G.clientStep(state,result.client)[1]:'Lifetime client · 5/5!');
      else if (state.accounts.promotions>promotions) celebrate('star','Promotion day','HR promoted '+(state.accounts.promotions-promotions)+' staff');
      else if (state.staff>staffBefore) celebrate(state.people.at(-1).role,state.people.at(-1).name,'Hired by HR');
      if (settled && state.accounts.lastResult.net>0) coinDrop(4);
      if (state.active.some(j=>j.due-j.seconds>=state.time-elapsed+1)) deliver();
    }
    if (settled || staffBefore!==state.staff || activeBefore!==state.active.length || bailedOut || forced() || now - lastSaved >= 4000) save();
  }
  function work() {
    tick();
    if (modal || state.phase !== 'employee') return;
    const amount = G.work(state);
    life.work();
    effect('work');
    if(forced())effect('loss');
    reward('+' + cash(amount));
    coinDrop(1);
    clearTimeout(pressId);
    $('work').classList.add('pressed');
    pressId = setTimeout(() => $('work').classList.remove('pressed'), 95);
    render(); save();
  }
  let ranking='sale',incomingCode='',scoreMessage='';
  const sampleMode=()=>document.body.classList.contains('review');
  function scoreboard(){
    const b=G.profile(state),mine=G.bestScores(state),sale=ranking==='sale';
    const rows=G.standings(state,ranking);
    const me=rows.find(row=>row.me);
    const own=mine[ranking];
    const message=scoreMessage;
    scoreMessage='';
    return `<div class="score-tabs">
      <button data-action="rankSales" aria-pressed="${sale}">${pixel('case',23)}Company sale</button>
      <button data-action="rankBonus" aria-pressed="${!sale}">${pixel('coins',23)}Staff bonus</button></div>
      <div class="score-hero">${pixel('trophy',58)}<div><small>${me?'Your best · Rank #'+me.rank:'Your first record'}</small>
      <b>${own?cash(own):sale?'Sell a company':'Pay a staff bonus'}</b></div></div>
      <p class="score-rule">${sale?'Most cash at a debt-free sale. Win 5 projects and save RM 75,000 to qualify.':'Largest single payout to one employee or the whole team. Open Team → Pay bonuses to enter.'}</p>
      ${message?`<div role="status" class="tip win">${escape(message)}</div>`:''}
      ${rows.length?`<ol class="score-rows">${rows.map(row=>`<li class="${row.me?'mine':''}"><span class="medal m${row.rank}">${row.rank}</span><span>${escape(row.name)}${row.me?' · You':''}</span><b>${cash(row.value)}</b></li>`).join('')}</ol>`:
        '<div class="score-empty">First place is still up for grabs!</div>'}
      ${sampleMode()?'<p>Score sharing is available in your own career.</p>':`
        <div class="score-actions">${btn('shareBest','Share my best','primary',!mine.sale&&!mine.bonus)}${btn('addBest','Add friend')}</div>
        <p class="score-rule">Friends share scores by link or code. Records stay on this device and rely on honest play. Share again to update a best.</p>
        ${b.friends.length?`<details class="score-manage"><summary>Manage friends (${b.friends.length})</summary>${b.friends.map((f,i)=>`<div>${escape(f.name)} · ${escape(f.id.slice(-4))}<button class="link" data-forget="${i}">Remove</button></div>`).join('')}</details>`:''}`}
      ${btn('close','Back to game','link')}`;
  }
  function shareBest(){
    const {name}=G.profile(state),{sale,bonus}=G.bestScores(state);
    return `<label class="score-field">Nickname<input id="score-name" value="${G.validName(name)?name:'Boss'}" maxlength="18" autocomplete="off"></label>
      <p class="score-rule">Use a nickname you’re happy to share. Your link includes both bests and a random player ID for this save.</p>
      ${detail('Best sale',sale?cash(sale):'—')}${detail('Best bonus',bonus?cash(bonus):'—')}
      <div class="score-actions">${btn('copyLink','Copy link','primary')}${btn('copyCode','Copy code')}</div>
      <div role="status" id="score-feedback"></div><textarea readonly hidden id="score-copy" aria-label="Your share text" rows="3"></textarea>
      ${btn('scores','Back to rankings','link')}`;
  }
  async function copyScore(link){
    if(sampleMode()||modal!=='shareBest')return;
    const name=$('score-name').value.trim(),output=$('score-copy'),status=$('score-feedback');
    if(!G.validName(name)){
      status.textContent='Use up to 18 characters including a letter or number. Spaces, dots, dashes and underscores are fine.';
      output.hidden=true;
      return;
    }
    G.profile(state).name=name;
    save();
    output.hidden=false;
    output.value=(link?G.scoreURL:'')+G.scoreCode(state);
    output.focus();
    output.select();
    status.textContent='Select the text and copy it to share.';
    try{
      await navigator.clipboard.writeText(output.value);
      status.textContent=(link?'Link':'Code')+' copied. Send it to a friend!';
    }catch{}
  }
  function addBest(){
    return `<label class="score-field">Friend’s link or code<textarea maxlength="512" id="score-import" rows="3" spellcheck="false" placeholder="Paste a BukaBoss link or BB1 code"></textarea></label>
      <div id="score-check" aria-live="polite"></div>${btn('saveBest','Add to rankings','primary',true)}${btn('scores','Back to rankings','link')}`;
  }
  function checkScore(){
    const f=G.readScore($('score-import').value);
    const b=G.profile(state),old=f&&b.friends.find(i=>i.id===f.id);
    let error='';
    if(!f)error=$('score-import').value.trim()?'That score is incomplete or invalid.':'Ask a friend to share their best from the trophy menu.';
    else if(f.id===b.id)error='This score is already yours.';
    else if(old&&old.sale>=f.sale&&old.bonus>=f.bonus)error='You already have these records or better.';
    else if(!old&&b.friends.length>=100)error='Your board is full. Remove a friend before adding another.';
    $('score-check').innerHTML=error?`<p>${error}</p>`:`<h3>${escape(f.name)}</h3>${detail('Company sale',f.sale?cash(f.sale):'—')}${detail('Staff bonus',f.bonus?cash(f.bonus):'—')}`;
    const submit=dialog.querySelector('[data-action="saveBest"]');
    submit.disabled=!!error;
    submit.textContent=old?'Update bests':'Add to rankings';
  }
  function loadScoreLink(){
    const hash=new URL(document.URL).hash;
    if(sampleMode()||!hash.startsWith('#score='))return;
    incomingCode=hash.slice(7,519);
    if(!forced()&&!modal)show('addBest');
  }
  function scoreAction(id){
    if(id==='rankSales'||id==='rankBonus'||id==='scores'){
      if(id!=='scores')ranking=id==='rankSales'?'sale':'bonus';
      return show(incomingCode?'addBest':'scores');
    }
    if(sampleMode())return;
    if(id==='shareBest'||id==='addBest')return show(id);
    if(id==='copyLink'||id==='copyCode')return copyScore(id==='copyLink');
    if(id==='saveBest'&&modal==='addBest'){
      const raw=$('score-import').value,f=G.readScore(raw);
      if(!G.addScore(state,raw))return checkScore();
      if(!f[ranking])ranking=f.sale?'sale':'bonus';
      scoreMessage=f.name+' added · Best scores saved';
      save();
      return show('scores');
    }
  }
  function show(name) {
    if(document.body.classList.contains('watching'))expandScene(false);
    if (!modal) tick();
    if (forced()) name = state.phase;
    modal = name;
    dialog.dataset.page = name;
    const pages = {
      terminated: ['case', 'You’ve been terminated!', `
        <p>You hit <b>RM 5,000</b> in savings, just as the boss cut your position. What’s next?</p>
        ${state.gigs?.done?`<div class="shift-slip">${pixel('cat',40)}<span><strong>${cash(state.gigs.earned)} in bonus pay</strong>
          <small>${state.gigs.done} ${state.gigs.done===1?'job':'jobs'} · ${state.gigs.tips} ${state.gigs.tips===1?'tip':'tips'} · ${duration(state.time)} to goal</small></span></div>`:''}
        <p>Invest your savings as company cash, or keep your money and upgrades at another job.</p>
        ${state.stars ? '<p>Prestige adds ' + cash(G.capital(state.stars)-G.TARGET) + ' when you open.</p>' : ''}
        ${btn('open', 'Buka Company · ' + cash(state.cash+G.capital(state.stars)-G.TARGET), 'primary')}
        ${btn('rehire', 'Get another job')}`],
      funding: ['coins','Out of cash',name==='funding'?fundingView():''],
      automation: ['manager','Auto projects',name==='automation'?managerView():''],
      hiring: ['hr','HR hiring',name==='hiring'?hiringView():''],
      treasury: ['cfo','CFO auto-pay',name==='treasury'?treasuryView():''],
      network: ['ceo','CEO network',name==='network'?networkView():''],
      riskGuide:['bolt','Standard or Bold?',name==='riskGuide'?`
        <p>Standard uses the usual terms. A <b>Bold bid</b> pays <b>85% more</b> on a win, with a <b>60% larger loss</b> and a 10 percentage point drop in win chance, down to 5%.</p>
        <p>Same timer and staffing. The numbers on each offer already include your bid. Existing jobs and queued repeats keep the bid you signed.</p>
        ${bidProgress(state)}
        ${btn('close','Compare bids','primary')}`:''],
      finances: ['coins','Payroll & loans',name==='finances'?financesView():''],
      bankrupt: ['coins', 'Bankrupt!', `
        <p>Your company ran out of cash after <b>${state.won} wins</b> and <b>${state.lost} losses</b>.</p>
        <p>${G.outstanding(state) ? '<b>'+cash(G.outstanding(state))+' in debt</b> follows you back to work. Interest stops. 70% of pay and clicks goes to debt. Clear it and save RM 5,000 before you reopen.' : 'You owe nothing. Save RM 5,000 at your new job to open again.'}</p>
        ${state.stars?'<p>You keep all prestige and perks.</p>':''}
        ${btn('restart','Back to work', 'primary')}`],
      perks: ['bolt', 'Upgrades', `
        <p>Salary arrives every second, even offline. Kopi adds RM 0.50 per click. The chair and PC raise automatic pay. The keyboard boosts both.</p>
        <p>A green price means you can afford it. Each purchase doubles the next price, up to level 5.</p>
        <p>Each countdown tells you when you can buy that item. Once it’s affordable, see how much sooner you could reach RM 5,000 with salary alone. Kopi the cat compares one upgrade at a time, without guessing how often you’ll click.</p>
        ${btn('close','Got it','primary')}`],
      clients: ['phone','Client book',name==='clients'?clientsView():''],
      guide: ['book', 'How to play', `
        <p><b>Clients.</b> Win a menu, store or delivery app to unlock a returning client. Check Clients for follow-ups. Add-ons are optional and settle separately. Your manager can handle them under Auto projects.</p>
        <p><b>Leaderboards.</b> Tap the trophy to compare company sales and staff bonuses with friends. Share a new link or code to update your records.</p>
        <p><b>Careers.</b> Open Careers to promote staff, celebrate birthdays and respond to rival offers. Each promotion adds 12% of base pay. HR can handle raises within budget.</p>
        <p><b>Work.</b> Tap the scene, use the work button or press Space. Pay keeps coming automatically. A full day takes nine minutes, with a shorter night. Lunch, deliveries and burger shifts keep the same pay.</p>
        <p><b>Bonus jobs.</b> Serve a kopi order, sort invoices or match parcels. Salary continues during each job. Finish for a guaranteed payout and earn a tip for accuracy. You can put a job aside and resume later. The next job arrives in 30 seconds. Your first three Work taps each cut four seconds off that wait. Old loans take the usual share.</p>
        <p><b>Office life.</b> Look for your gold cat ears and teal headphones. Tap staff to see their names and activities. Switch floors as your team grows. Breaks and overtime leave project odds, timers and payroll unchanged.</p>
        <p><b>Save RM 5,000.</b> When your job ends, open a company or keep saving at another job. All savings become company cash when you open.</p>
        <p><b>Take projects.</b> Pick a contract and wait for its timer. The green amount is the possible gain, the red amount is the possible loss.</p>
        <p><b>Milestones & events.</b> Milestones pay automatically. After three results, look for an event banner above your offers. It changes the payout for matching wins over the next two signings. Tap Milestones to see your progress.</p>
        <p><b>Build a team.</b> Interview three applicants and hire one. Pay salary and employer contributions every second. Tap a project name for odds. Run ×3 queues repeats until the next loss and expenses look unaffordable.</p>
        <p><b>Delegate.</b> Hire a Manager from the Shoplot onwards, then open Auto projects. Set your risk limit, reserve cash for payroll and loans, and choose whether to allow Bold bids. Pause new work before selling or releasing staff.</p>
        <p><b>Recruit.</b> Hire an HR Manager from the Shoplot onwards. In Team → HR hiring, set your target headcounts and total monthly salary budget. HR can hire one person per minute, including offline.</p>
        <p><b>Stay solvent.</b> At zero cash, borrow or decline in order. Two cards, a bank loan and finally Ah Long. Interest drains cash until you repay. Bankruptcy sends unpaid principal back to your employee job.</p>
        <p><b>Executives.</b> Set up CFO auto-pay under Team to pay high-interest loans first while protecting payroll and active projects. A CEO improves new in-house offers and brings stronger job applicants automatically.</p>
        <p><b>Grow.</b> Expand to Global HQ. Selling your company earns 1–5 stars. You need RM 75,000, five wins, no loans and no active projects.</p>
        <p><b>Bold bids.</b> Trade 10 points of win chance and 60% higher losses for 85% larger payouts. Five Bold wins and positive total Bold results give an extra perk point when selling.</p>
        <p><b>Prestige.</b> Each sale lets you pick a free focus until you sell again. Each star adds 10% of base salary, clicks and winning payouts. Your first five each add RM 2,500 on launch. Spend points on permanent perks anytime using the gold star.</p>
        <p class="desc">Up to 8 hours of progress count while away. Payroll and interest run while projects or affordable HR interviews remain. Dialogs pause play.</p>
        ${btn('close', 'Back to game', 'primary')}`],
      payrollBonus: ['coins','Pay bonuses',name==='payrollBonus'?payrollBonus():''],
      scores: ['trophy','Leaderboards',name==='scores'?scoreboard():''],
      shareBest: ['trophy','Share my best',name==='shareBest'?shareBest():''],
      addBest: ['cat','Add a friend',name==='addBest'?addBest():''],
      report: ['log', 'Company report', name === 'report' ? report() : ''],
      goals: ['flag','Milestones',name==='goals'?goalsView():''],
      applicants: ['case', roleById(recruiting).name + ' shortlist', name === 'applicants' ? shortlistView() : ''],
      interview: ['log','Candidate interview',name === 'interview' ? interviewView() : ''],
      roster: ['case','Your staff',name === 'roster' ? rosterView() : ''],
      member: ['log','Staff profile',name === 'member' ? memberView() : ''],
      plan: [G.jobs[selected].icon,G.jobs[selected].name,name === 'plan' ? planView() : ''],
      global: ['building','Worldwide offices', `
        <p>${G.milestone(state,4) ? '<b>Singapore and Nairobi are included.</b> Open São Paulo and London' : '<b>Singapore is included.</b> Open Nairobi, São Paulo and London'} for a one-time fee. Each office gives you a repeatable project.</p>
        <p><b>Plan</b> each project in-house for higher payouts or outsource it to a partner with fixed odds and delivery time. You pay their fee immediately.</p>
        <p>Partners use no staff or internal project slots. You keep paying your employees. Each city can run one project at a time.</p>
        <p>Sell at Global HQ for 4 stars. Sell with all four offices for 5 stars and a permanent 50% discount on partner fees.</p>
        ${btn('close','Explore offices','primary')}`],
      info: [G.jobs[selected].icon, escape(state.active.find(j=>j.id===selected)?.name||G.jobs[selected].name), name === 'info' ? projectDetails(selected) : ''],
      staffGuide: ['admin','Staff guide', `
        <p><b>Team → Pay bonuses.</b> Reward one employee or everyone eligible. A payout protects recipients from resigning for 36 minutes. A 10% bonus saves 5% of their work time. Two months’ pay saves 25%. Your team average shortens new in-house contracts.</p>
        <p><b>Team size bonus.</b> The first four staff each add 3 points to all in-house projects. Staff 5–10 add 2 each, then 1 each. A team of ten adds 24 points before role and interview traits.</p>
        <p>Role and trait boosts above 12 points have diminishing returns. Gains slow above 80% and cap at 95% before CEO networking. The interview shows the final odds and times.</p>
        <p><b>Admin and Manager</b> boost all projects up to 25%. <b>Marketing</b> specialises in Brand and <b>Developer</b> in Tech. Matching roles give +8% speed. Matching strengths add 5–7% speed, or 8–10% for CEO referrals. Speciality boosts above 15% have diminishing returns.</p>
        <p>The <b>CFO</b> cuts losses by 15%. Enable auto-pay to clear high-interest debt first after profitable results, including while away. Set the extra cash and minutes of payroll and interest to keep after all signed work finishes.</p>
        <p>The <b>CEO</b> adds 18% of base profit and attracts stronger applicants. Networking adds up to 8 points on business projects (97% cap) and 14 on government projects (98% cap) before Bold risk. You can hire two managers and one of each executive.</p>
        <p>Gain slots at 1, 4 and 9 staff. Release staff between projects. There is no joining fee. Each salary includes employer EPF and SOCSO. Check Payroll & loans for payslips.</p>
        <p><b>Auto projects.</b> Each manager can keep one in-house project running. They use your regular slots and respect cash reserves, including when you are away. They never borrow or outsource.</p>
        <p><b>HR hiring.</b> HR compares three candidates each minute, prioritising roles furthest below target by percentage. Tech and Brand focus on those projects. Balanced considers both. CEO referrals apply automatically. HR checks project losses, bills through the last deadline and at least one extra minute of costs. HR pauses in a cash crisis.</p>
        ${detail('Team size bonus','+'+G.headcountBonus(state.staff)+' pts')}
        ${detail('General speed bonus', '+' + G.speed(state) + '%')}
        ${detail('Current payroll', cash(G.payroll(state)) + '/s')}
        ${btn('close','Back to team','primary')}`],
      tower: ['star','You own the skyline!', `
        <p>From a home desk to <b>Menara BukaBoss</b>. You now own your own tower in Kuala Lumpur.</p>
        <p>Run Smart City Grid and save RM 2,200,000 to open a worldwide network, or sell now for a permanent +30% bonus once eligible.</p>
        ${btn('close','Explore my tower','primary')}`],
      history: ['log', 'Activity Log', '<ol>' + renderLog(true) + '</ol>'],
      settings: ['pc', 'Settings', `
        <div class="setting">All sound<button class="secondary" data-action="sound" aria-pressed="${sound}">${sound ? 'On' : 'Off'}</button></div>
        <div class="setting">Music · Kopi Break<button class="secondary" data-action="music" aria-pressed="${music}">${music ? sound?'On':'Muted' : 'Off'}</button></div>
        <div class="setting">Button clicks<button class="secondary" data-action="clicks" aria-label="Button clicks" aria-pressed="${clicks}">${clicks ? sound?'On':'Muted' : 'Off'}</button></div>
        <div class="setting">Reduce motion<button class="secondary" data-action="motion" aria-pressed="${reduced}">${reduced ? 'On' : 'Off'}</button></div>
        <div class="setting">${btn('legacy','Prestige','link')}<strong>+${bonus()}%</strong></div>
        <div class="setting">Bankruptcies<strong>${state.failures}</strong></div>
        <div class="setting">${btn('guide','How to play','link')}${btn('reset','Reset game','link danger')}</div>
        <p class="desc">Progress saves automatically in this browser. Game paused.</p>`],
      reset: ['flag', 'Reset game?', `
        <p>This erases your savings, company, upgrades and all prestige bonuses on this browser.</p>
        ${btn('erase','Erase all progress','secondary danger')}${btn('settings','Cancel','primary')}`],
      legacy: ['star','Prestige',name === 'legacy' ? legacyView() : ''],
      perkDetail: [chosenPerk?.icon,chosenPerk?.name,name === 'perkDetail' ? unlockView() : ''],
      alumni: ['ceo','Choose a co-founder',name === 'alumni' ? alumniView() : ''],
      partner: ['case','Invite co-founder?',name === 'partner' ? partnerView() : ''],
      sell: ['star','Sell your company?',name === 'sell' ? saleView() : ''],
      sold: ['star','Company sold!',name === 'sold' ? soldView() : '']
    };
    const [sprite, title, content] = pages[name];
    $('dialog-content').innerHTML = `<div class="dialog-title">${pixel(sprite, 32)}<h2 id="dialog-title">${title}</h2>${
      forced() ? '' : '<button class="icon-button" aria-label="Close" data-action="close">' + icon('close') + '</button>'
    }</div>${content}`;
    if(name==='addBest'){
      $('score-import').value=incomingCode;
      if(incomingCode){
        incomingCode='';
        try{history.replaceState(null,'',document.URL.split('#')[0]);}catch{}
      }
      checkScore();
    }
    if (name==='automation') previewManager();
    if (name==='hiring') previewHr();
    if (name==='treasury') previewCfo();
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('button')?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    if (forced()) {
      // Don't let the last Space used for work also make the next career choice.
      $('rewards').replaceChildren();
      $('dialog-title').tabIndex = -1;
      $('dialog-title').focus();
    }
  }
  function close() {
    if (forced()) return;
    modal = '';
    lastTime = Date.now();
    dialog.close();
    render(); save();
  }
  function action(id) {
    if(id==='payrollBonus'||id==='bonusMember'){
      recipient=id==='bonusMember'&&!G.staffMood(state,member).cut?member.uid:'all';
      bonusPercent=25;
      return show('payrollBonus');
    }
    if(id==='sendBonus'&&modal==='payrollBonus'){
      if(!G.payBonus(state,recipient,bonusPercent))return show('payrollBonus');
      effect('buy');paneKey=null;close();
      notify(state.log[0].message);
      return;
    }
    if(['scores','rankSales','rankBonus','addBest','shareBest','copyLink','copyCode','saveBest'].includes(id))return scoreAction(id);
    if (['guide','settings','perks','reset','history','staffGuide','applicants','roster','global','alumni'].includes(id)) return show(id);
    if (id === 'sell') {
      if (!modal) tick();
      if (G.canSell(state)) show('sell');
      return;
    }
    if (id === 'legacy' || id === 'permanent') {
      section = id === 'legacy' ? 'overview' : id;
      return show('legacy');
    }
    if (id === 'sound' || id === 'music' || id === 'clicks' || id === 'motion') {
      if (id === 'sound') sound = !sound;
      else if (id==='music') music=!music;
      else if (id==='clicks') clicks=!clicks;
      else reduced = !reduced;
      engaged=true;
      syncMusic();
      if (!motionAllowed()) {
        $('scene-action').replaceChildren();
        document.querySelectorAll('.deposit').forEach(el=>el.remove());
      }
      if (id==='sound'||id==='clicks') effect('tap');
      preferences(); save();
      if (modal === 'settings') show('settings');
      return;
    }
    switch (id) {
      case 'clients':
        clientIndex=Number($('client-mail').dataset.client)||0;
        clientBold=false;
        return show('clients');
      case 'clientInfo':
        selected=clientRun(clientIndex).id;
        return show('info');
      case 'toggleClientBid':
        clientBold=!clientBold;
        return show('clients');
      case 'startClient':
        if(!G.startClient(state,clientIndex,clientBold))return;
        deliver();effect('buy');notify(state.log[0].message);break;
      case 'careers':return show('roster');
      case 'promote':
        if(!G.promote(state,member))return;
        effect('win');life.result(true,'Promotion day · '+member.name);
        celebrate(member.role,member.name,G.rankName(member)+' · Promoted!');
        notify(state.log[0].message);break;
      case 'praise':
      case 'staffGift':
        if(!G.recognize(state,member,id==='staffGift'))return;
        effect('win');notify(state.log[0].message);save();render();return show('member');
      case 'seeProjects':
        tab='projects';
        if (!G.jobs.some(j=>!j.city && G.major(j)===major && (j.office||0)<=state.office && state.staff>=j.staff)) major=false;
        render();
        $('business').scrollIntoView({block:'nearest'});
        document.querySelector('#tabs [data-tab=projects]').focus({preventScroll:true});
        return;
      case 'hiring':
        if (state.team.hr) show('hiring');
        return;
      case 'pauseHr':
      case 'saveHr': {
        const prefs=id==='pauseHr'?{...state.hr,enabled:false}:readHr();
        if (!G.configureHr(state,prefs)) return;
        notify(prefs.enabled?'HR hiring on · '+cash(prefs.budget)+'/mo budget':'HR hiring paused');
        break;
      }
      case 'network':
        if (state.team.ceo) show('network');
        return;
      case 'treasury':
        if (state.team.cfo) show('treasury');
        return;
      case 'pauseCfo':
      case 'saveCfo': {
        const before=state.accounts.cfoPaid;
        const prefs=id==='pauseCfo'?{...state.cfo,enabled:false}:readCfo();
        if (!G.configureCfo(state,prefs)) return;
        const paid=G.round(state.accounts.cfoPaid-before);
        if(paid)effect('buy');
        notify(paid?'CFO repaid '+cash(paid)+' · Auto-pay on':prefs.enabled?'CFO auto-pay on':'CFO auto-pay paused');
        break;
      }
      case 'automation':
        if (state.team.manager) show('automation');
        return;
      case 'pauseAuto':
      case 'saveAuto': {
        if (!modal) tick();
        if (forced()) return;
        const prefs=id==='saveAuto'? readPolicy():{...state.auto,enabled:false};
        if (!G.configureManager(state,prefs)) return;
        notify(prefs.enabled ? 'Auto projects on · '+cash(G.managerBudget(state).reserve)+' reserved.' : 'Auto projects off. Signed work will finish.');
        break;
      }
      case 'settleDebt':
        tick();
        if (!modal && G.settleDebt(state)) { effect('buy'); render(); save(); }
        return;
      case 'goals': case 'riskGuide': case 'finances': return show(id);
      case 'borrow':
      case 'decline':
        if (!(id==='borrow' ? G.borrow(state) : G.reject(state))) return;
        save(); effect(id==='borrow'?'buy':'loss');
        if (forced()) { show(state.phase); return; }
        break;
      case 'payAll':
      case 'partPay':
        if (!G.repay(state,id==='payAll'?G.outstanding(state):Math.floor(state.cash*50)/100)) return;
        effect('buy'); render(); save(); return show('finances');
      case 'unlock':
        if (!G.unlock(state,chosenPerk.id)) return;
        effect('buy'); render(); save();
        if (chosenPerk.id === 'partner' && invitation()) return show('alumni');
        return action('permanent');
      case 'confirm-partner':
        if (!G.invite(state,inviteIndex)) return;
        celebrate(state.people.at(-1).role,state.people.at(-1).name,'Co-founder');
        effect('win'); notify(state.log[0].message); break;
      case 'offer':
        const firstHire=!state.accounts.goals.includes('hire');
        if (!G.hire(state, recruiting, candidate.uid)) return;
        celebrate(candidate.role,candidate.name,firstHire?'First hire · +RM 200':roleById(recruiting).name+' joined!');
        effect('buy'); notify(candidate.name + ' joined as ' + roleById(recruiting).name + '!'); break;
      case 'release':
        if (!G.release(state, member.uid)) return;
        break;
      case 'inHouseInfo': return show('info');
      case 'backToPlan': return show('plan');
      case 'outsource':
      case 'internal':
        if (!G.start(state, selected, Math.random, id === 'outsource',false,bold)) return;
        deliver();
        effect('buy'); break;
      case 'open':
        if (!G.open(state)) return;
        tab = 'projects'; major = bold = false; effect('win'); break;
      case 'rehire': G.rehire(state); effect('buy'); break;
      case 'restart':
        state=G.restart(state); break;
      case 'erase': state = G.fresh(); break;
      case 'setFocus':
        if (!G.chooseFocus(state,chosenFocus())) return;
        effect('buy'); notify(state.log[0].message); break;
      case 'confirm-sale':
        if (!G.sell(state,chosenFocus())) return;
        $('scene-action').replaceChildren();
        tab = 'projects'; major = bold = false; effect('win');
        render(); save(); window.scrollTo(0,0); return show('sold');
      case 'upgrade':
        tick();
        if (!modal && G.upgrade(state)) {
          major = state.office >= 2;
          if (worldwide()) tab = 'world';
          effect('win'); render(); save();
          if (worldwide()) show('global');
          else if (state.office === 4) show('tower');
          else notify(G.offices[state.office].name + ' unlocked!');
        }
        return;
    }
    close();
    if (['restart','open','erase','rehire'].includes(id)) window.scrollTo(0, 0);
  }
  $('work').onclick = work;
  $('scene').onclick = e => e.target.closest('#prestige') ? action('legacy') : work();
  $('legacy').onclick = () => action('legacy');
  $('open').onclick = () => { tick(); if (!modal) action('open'); };
  $('settings').onclick = () => show('settings');
  $('history').onclick = () => show('history');
  $('guide').onclick = () => show('guide');
  $('upgrade-help').onclick = () => show('perks');
  $('sound').onclick = () => action('sound');
  $('manage').onclick = () => show('report');
  dialog.addEventListener('change',e=>{
    if(e.target.id==='pay-to'){
      recipient=e.target.value==='all'?'all':state.people[Number(e.target.value)].uid;
      show('payrollBonus');
      $('pay-to').focus({preventScroll:true});
    }
  });
  dialog.addEventListener('input',e=>{
    if(e.target.id==='score-import')checkScore();
    if (e.target.closest('#hr-settings')) previewHr();
    if (e.target.closest('#auto-settings')) previewManager();
    if (e.target.closest('#cfo-settings')) previewCfo();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if(d.payTier&&modal==='payrollBonus'){
      bonusPercent=Number(d.payTier);
      show('payrollBonus');
      dialog.querySelector('[data-pay-tier="'+bonusPercent+'"]').focus({preventScroll:true});
      return;
    }
    if(d.forget!==undefined&&modal==='scores'){
      G.profile(state).friends.splice(Number(d.forget),1);
      save();return show('scores');
    }
    if(d.client!==undefined){
      if(!modal)tick();
      clientIndex=Number(b.dataset.client);
      clientBold=false;
      return show('clients');
    }
    if(d.reply){
      if(G.answer(state,clientRun(clientIndex),d.reply)){
        effect('buy');notify(state.log[0].message);
        close();
      }
      return;
    }
    if (d.adjust) {
      const input=$('hr-'+d.adjust);
      input.value=Math.min(Number(input.max),Math.max(0,(input.valueAsNumber||0)+Number(d.delta)));
      previewHr();return;
    }
    if (d.section) { section = d.section; return show('legacy'); }
    if (d.perk) { chosenPerk = G.legacies.find(p => p.id === d.perk); return show('perkDetail'); }
    if (d.invite !== undefined) { inviteIndex = Number(d.invite); return show('partner'); }
    if (d.hire) { recruiting = d.hire; return show('applicants'); }
    if (d.interview !== undefined) {
      candidate = G.shortlist(state, recruiting)[Number(d.interview)];
      return show('interview');
    }
    if (d.member !== undefined) { member = state.people[Number(d.member)]; return show('member'); }
    if (d.plan !== undefined) { selected = Number(d.plan); return show('plan'); }
    if (d.branch !== undefined) {
      tick();
      if (!modal && G.openBranch(state, Number(d.branch))) {
        effect('buy'); notify(state.log[0].message); render(); save();
      }
      return;
    }
    if (d.action) return action(d.action);
    if (modal) return;
    if (d.stop !== undefined) {
      tick();
      if (!modal && G.stopRepeat(state, Number(d.stop))) {
        notify(state.log[0].message); render(); save();
      }
      return;
    }
    if (d.info !== undefined) { selected = Number(d.info); return show('info'); }
    if (d.bid) { bold=d.bid==='bold'; render(); }
    if (d.category) { major = d.category === 'major'; render(); }
    if (d.tab) {
      tab = d.tab; render();
      if (b.closest('#office-line') && innerWidth <= 900) $('business').scrollIntoView();
    }
    if (d.buy !== undefined || d.job !== undefined) {
      tick();
      if (modal) return;
      if (d.buy !== undefined && G.buy(state, Number(d.buy))) {
        effect('buy');
        const row=b.closest('.row');
        if (!reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          row.querySelector('.tile').animate([{transform:'scale(1)'},{transform:'scale(1.17) rotate(-9deg)'},{transform:'scale(1)'}],{duration:360});
        }
        notify(G.perks[d.buy].name+' · Lv. '+state.levels[d.buy]+'  ✓');
      }
      if (d.job !== undefined && G.start(state, Number(d.job), Math.random, false, d.repeat !== undefined, bold)) {
        deliver();
        effect('buy');
        if (innerWidth <= 900) notify(G.jobs[d.job].name + ' started.');
      }
      render(); save();
    }
  });
  document.addEventListener('keydown', e => {
    if(e.key==='Escape'&&!modal&&state.phase==='employee'&&!$('bonus-board').hidden&&!document.body.classList.contains('watching')){
      effect('tap');parkBonus();return;
    }
    if (modal || e.code !== 'Space' || state.phase !== 'employee' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input,select,summary') || (e.target.closest('button:not(#work)') && e.target.matches(':focus-visible'))) return;
    e.preventDefault();
    if (!e.repeat) work();
  });
  function dismiss(){
    if(forced())return;
    effect('tap');close();
  }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
    }
  });
  document.addEventListener('visibilitychange', () => {
    tick(); hidden = document.hidden; syncMusic(); save();
  });
  window.addEventListener('pagehide', () => { soundtrack?.pause(); tick(); save(); });
  window.addEventListener('pageshow',syncMusic);
  initPerks();
  load();
  preferences();
  render();
  save();
  window.addEventListener('hashchange',loadScoreLink);
  loadScoreLink();
  // Settle a hidden interval once, on return, so the 8-hour limit applies to the whole absence.
  setInterval(() => { if (!hidden) tick(); }, 200);
})();
