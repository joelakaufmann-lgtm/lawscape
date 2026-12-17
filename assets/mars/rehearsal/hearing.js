// Local practice session. Only the selected, dated brief packet enters the scheduler.
// A recorded exercise can seed a separate practice session with one explicit question.
(function(root) {
  'use strict';
  const exchange = root.Exchange || require('./exchange.js');
  const count = text => (text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;
  const budget = (minutes,reserve) => Math.max(0,Math.min(Number(reserve)||0,minutes<=20?3:5,minutes))*60;
  const duration = (text,rate) => count(text)*60/(rate || 155);
  const seniority = [109,106,110,111,112,113,114,115,116].map(n=>'scj-'+n);
  const phases = {opening:'Opening',open:'Open questions',round:'Individual questions',rebuttal:'Rebuttal',short:'Short drill',branch:'Practice continuation'};
  function delivery(step, seat, speed=1) {
    const text=step.question;
    // Use articulation rate when placing explicit clause gaps. Overall WPM already includes them.
    const pieces=text.split(/(?<=[.?!,;:])\s+(?=[A-Z“a-z])/).filter(Boolean);
    const rate=(pieces.length>1 && seat?.articulation) || seat?.wpm || 155;
    const quiet=(seat?.quiet || 0)/100;
    const gapBudget=duration(text,rate)*quiet/Math.max(.5,1-quiet);
    const gap=Math.min((seat?.gap || 400)/1000,gapBudget/Math.max(1,pieces.length-1));
    const seconds=(duration(text,rate)+Math.max(0,pieces.length-1)*gap)/speed;
    return {pieces,rate:Math.max(.55,Math.min(1.4,rate/170*speed)),gap:gap/speed,seconds};
  }
  const topics = [
    ['assurances',/\bassurances?\b/i],
    ['remand',/remand|sending .*back|send .*back|further proceedings|fact.finding/i],
    ['threshold',/jurisdiction|standing|threshold|reviewable|preserved/i],
    ['record',/record|found|finding|fact|allegation|evidence/i],
    ['authority',/authority|text|words|precedent|source|history|constitutional/i],
    ['relief',/judgment|relief|disposition|vacate|affirm|reverse/i],
    ['application',/suppose|example|hypothetical|imagine|compare/i]
  ];
  function topic(text){return topics.find(([,pattern])=>pattern.test(text))?.[0]||'rule'}
  function prompts(seat,adv) {
    const key=adv.amicus?'amicus':adv.side;
    return [...new Set([...(seat.bySide?.[key]||[]),...(seat.prompts||[])])].filter(Boolean);
  }
  // Select the next fresh prompt by observed length and prior use, preserving seniority in the last round.
  function pick(state,packet,seat,adv) {
    const used=new Set(state.history.filter(t=>t.advocate===adv.name).map(t=>t.question));
    const bank=prompts(seat,adv).filter(q=>!used.has(q));
    if(state.clock.phase==='open' && bank.length<=1)return;
    const last=state.history.at(-1);
    const target=(last?.jid===seat.jid?seat.back:seat.other)||seat.words||25;
    const reserved=seat.bySide?.[adv.amicus?'amicus':adv.side]||[];
    if(!reserved.length && bank.includes(seat.prompts[0]))return seat.prompts[0];
    const cost=q=>(reserved.includes(q)?0:80)+Math.abs(count(q)-target);
    return bank.sort((a,b)=>cost(a)-cost(b))[0];
  }
  function schedule(state,packet) {
    const adv=state.advocates[state.index];
    const seats=packet.panel.filter(s=>state.ids.includes(s.jid)).sort((a,b)=>seniority.indexOf(a.jid)-seniority.indexOf(b.jid));
    const s=state.clock;
    if (!adv || !seats.length) { state.step=null;return }
    function show(phase,question,seat,extra={}) {
      const side=adv.amicus?'amicus':adv.side;
      const ref=seat?.bySideSources?.[side]?.[seat.bySide[side].indexOf(question)];
      state.step={phase,question,jid:seat?.jid||null,advocate:adv.name,side:adv.side,role:adv.role,issue:topic(question),
        source:ref?.url||packet.questionUrl,sourceTitle:ref?.title||'Question presented',...extra};
    }
    if (s.phase==='opening') return show('opening','State your proposed rule and the judgment you seek. Explain why the record supports both.');
    if (s.phase==='rebuttal') return show('rebuttal','Respond to the strongest point raised against your position and identify the narrowest disposition you can accept.');
    if (s.phase==='open' && s.remaining<=0) s.phase='round';
    if (s.phase==='open'||s.phase==='short'||s.phase==='branch') {
      const past=state.history.filter(h=>h.advocate===adv.name && h.jid && !h.follow);
      const short=s.phase!=='open';
      if (short && past.length>=3) {state.step=null;return}
      const last=state.history.at(-1);
      const choices=seats.map(seat=>{
        const n=past.filter(h=>h.jid===seat.jid).length;
        // Prefer a frequent opener, then rotate. No seat is required to speak in open questioning.
        const weight=Math.sqrt(Math.max(1,seat.perArgument||6));
        const rate=seat.returns/seat.questions||0;
        // Keep a short run of related checks together. A pass or an express
        // uncertainty always gives the floor back to the other seats.
        const consecutive=last?.jid===seat.jid && last.advocate===adv.name;
        const run=consecutive?state.history.length-1-state.history.findLastIndex(r=>r.jid!==seat.jid):0;
        const keep=!short && consecutive && !last.passed && !['pass','uncertainty','retraction'].includes(last.kind)
          && run<Math.min(4,Math.round(1/Math.max(.2,1-rate)));
        const first=seat.first || (seat.jid==='scj-106' ? .1 : 0);
        const rank=!past.length?-first:keep?-1:(n+1)/weight+(consecutive?1:0);
        return {seat,rank,q:pick(state,packet,seat,adv)};
      }).filter(c=>c.q).sort((a,b)=>a.rank-b.rank);
      const chosen=choices[0];
      if(chosen)return show(s.phase,chosen.q,chosen.seat);
      if(short){state.step=null;return}
      // A finite prompt bank should never silently debit the rest of counsel's time.
      if (s.remaining>0) return show('open','Continue your submission or yield the balance of your time.',null,{floor:true});
      s.phase='round';
    }
    if (s.phase==='round') {
      while (s.round<seats.length) {
        const seat=seats[s.round++];
        // Use an unused question where possible. Everyone has an opportunity to pass.
        const q=pick(state,packet,seat,adv);
        if(!q)continue;
        return show('round',q,seat,{ordinal:s.round});
      }
    }
    if(state.format==='full' && state.index+1<state.advocates.length){
      state.index++;startBlock(state,packet);return;
    }
    if(state.format==='full' && state.reserve && s.phase!=='rebuttal'){
      state.index=0;
      state.clock={phase:'rebuttal',remaining:state.reserve,round:0,protected:0,extra:0};
      return schedule(state,packet);
    }
    state.step=null;
  }
  function startBlock(state,packet) {
    const adv=state.advocates[state.index], first=state.index===0;
    const seconds=adv.minutes*60-(first?state.reserve:0);
    const additional=adv.amicus||packet.advocates.slice(0,packet.advocates.findIndex(a=>a.name===adv.name)).some(a=>a.side===adv.side);
    state.clock={phase:state.format==='full'?'opening':state.format,remaining:seconds,round:0,protected:Math.min(seconds,additional?60:120),extra:0};
    schedule(state,packet);
  }
  function begin(packet,opts={}) {
    const {format='short',jid='',advocate=0,reserve=3,clock='estimate',recorded=null}=opts;
    if (!['full','short','round','branch'].includes(format)||!['estimate','voice','untimed'].includes(clock)) throw Error('Unknown format or clock.');
    const ids=seniority.filter(id=>(!jid||jid===id)&&packet.panel.some(p=>p.jid===id&&!packet.nonparticipation?.includes(p.surname)));
    const advocates=advocate==='all'?packet.advocates:[packet.advocates[Number(advocate)]];
    if (!ids.length || !advocates[0] || (!!recorded !== (format==='branch')) || (advocate==='all'&&format!=='full')) throw Error('Check the chosen advocate, bench and mode.');
    const first=advocates[0];
    const state={docket:packet.docket,mode:recorded?'practice':'briefs',format,ids,advocates,index:0,history:[],clockType:clock,
      reserve:format==='full'&&first.side==='petitioner'&&!first.amicus?budget(first.minutes,reserve):0};
    startBlock(state,packet);
    if(recorded) {
      if(!ids.includes(recorded.jid)) throw Error('Speaker outside this panel.');
      state.step={phase:'branch',jid:recorded.jid,turn:recorded.n,source:recorded.pdf,sourceTitle:'Original recorded question',advocate:first.name,side:first.side,role:first.role,issue:topic(recorded.text),question:recorded.text,recorded:true};
    }
    return state;
  }
  function submit(state,packet,answer='',options={}) {
    if(!state.step||state.docket!==packet.docket)throw Error('No current question for this case.');
    const before={step:state.step,clock:{...state.clock},index:state.index};
    const step=state.step, clock=state.clock, passed=!!options.pass;
    const adv=state.advocates[state.index], seat=packet.panel.find(p=>p.jid===step.jid);
    const timed=state.clockType!=='untimed';
    const voice=state.clockType==='voice';
    const questionTime=seat&&!passed?(voice&&options.spoken>0?options.spoken:delivery(step,seat,options.speed).seconds):0;
    const answerTime=passed?0:voice&&options.elapsed>0?options.elapsed:duration(answer,145);
    const elapsed=timed?Math.round((answerTime+questionTime)*10)/10:0;
    const chargeable=state.format==='full' && step.phase!=='round';
    if (chargeable) clock.remaining=Math.max(0,Math.round((clock.remaining-elapsed)*10)/10);
    else if(step.phase==='round')clock.extra+=elapsed;
    const exhausted=chargeable&&clock.remaining<=0;
    const last=state.history.at(-1);
    const nextSeat=state.ids[(state.ids.indexOf(step.jid)+1)%state.ids.length];
    const cross=step.phase!=='round' && step.jid && (step.follow || step.jid==='scj-114' || (last?.jid===step.jid && !step.recorded));
    const row={...step,docket:state.docket,mode:state.mode,answer:answer.trim(),passed,elapsed,remaining:clock.remaining,
      source:step.source||packet.questionUrl,before};
    // A recorded continuation can model an individual opportunity that passes without speech.
    // Brief-only sessions never consult recorded turns or a transcript-derived schedule.
    const handoff=step.recorded && step.jid==='scj-109' && step.issue==='remand' &&
      state.ids.includes('scj-106') && state.ids.includes('scj-110');
    const reply=exchange.respond({...row,history:state.history,nextJid:handoff?'scj-110':cross?nextSeat:step.jid});
    state.history.push({...row,...reply});
    if(step.phase==='opening'){
      clock.protected=Math.max(0,clock.protected-elapsed);
      if(!exhausted && options.continueOpening && (clock.protected>0||!timed))return;
      clock.phase='open';
    }
    if(step.phase==='rebuttal'){state.step=null;return}
    if(step.phase==='open' && (exhausted || options.yieldTime || step.floor))clock.phase='round';
    const already=state.history.some(r=>r.advocate===adv.name&&r.question===reply.followup);
    if(!passed && !options.yieldTime && !exhausted && reply.followup && !already && (step.follow||0)<3) {
      const jid=reply.followupJid||step.jid;
      state.step={phase:step.phase,jid,question:reply.followup,issue:step.issue,advocate:adv.name,side:adv.side,role:adv.role,
        follow:(step.follow||0)+1,origin:state.history.length,ordinal:step.ordinal,source:step.source,sourceTitle:step.sourceTitle,
        chair:handoff?'Roberts calls the next seats · Thomas passes in this exercise':'',callback:reply.callback};
      return;
    }
    schedule(state,packet);
  }
  function rewind(state,index){
    const row=state.history[index];
    if(!row)throw Error('Unknown exchange.');
    Object.assign(state,JSON.parse(JSON.stringify(row.before)));
    state.history=state.history.slice(0,index);
    return row.answer;
  }
  const api={count,duration,delivery,phases,begin,submit,rewind,seniority,budget,topic};
  root.Hearing=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
