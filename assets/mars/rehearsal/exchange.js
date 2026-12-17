// Offline practice only. This module has no transcript, answer key, case list or network input.
// Preserve the user's words for review. The cues below route questions, not legal conclusions.
(function (root) {
  'use strict';

  const clean = value => String(value ?? '').toLowerCase().replace(/['’]/g, '')
    .replace(/[^a-z0-9§]+/g, ' ').trim();
  const pinpoint = /(?:§{1,2}\s*|\b(?:sections?|rule|art(?:icle)?|pp?|pages?|para(?:graph)?|j\.?\s*a|app(?:endix)?|r|tr|pet\.?\s*app|br(?:ief)?)\.?\s+(?:at\s+)?|¶\s*)[0-9]+[a-zA-Z]?(?:\([a-z0-9]+\))*(?:[-–:]\d+)?|\b\d+\s+U\.?\s*S\.?\s+\d+(?:,\s*\d+)?/i;
  const replace = /\b(?:correction|i misspoke|i meant|let me correct (?:that|myself)|(?:i|we) (?:take that back|withdraw|retract)(?: (?:that|it|(?:my|our|the) (?:earlier |prior )?(?:answer|statement|concession)))?|to correct (?:my|our) (?:answer|statement))\b/gi;
  const retract = /withdraw|retract|take that back/i;
  const reject = /\b(?:wrong premise|thats incorrect|thats not (?:right|correct|what i said|my position)|that is (?:incorrect|wrong|not (?:right|correct|our position))|the premise is (?:wrong|incorrect))\b/;
  const hedge = /\b(?:unsure|uncertain|not (?:sure|certain)|(?:dont|do not) (?:know|recall)|cannot (?:say|answer|recall)|cant (?:say|answer|recall|identify)|cannot identify|it depends(?! on)|maybe|perhaps|possibly|might|may need|im not prepared to)\b/;
  const accept = /\b(?:i|we) (?:would )?(?:concede|accept|agree|acknowledge|stipulate)\b|^(?:granted|agreed|i will give you that)\b/;
  const why = /\b(?:because|therefore|since|as a result|thus|so that|on the ground that|(?:that|which) (?:means|requires|shows|would)|for that reason)\b/;
  const result = /\b(?:affirm|reverse|vacate|remand|dismiss|deny|grant|prevail|lose|win|must|should|requires|would|cannot|no relief|nothing remains|controls|precludes|bars|permits)\b/;
  const authority = /§|\b(?:section|statute|rule \d+|clause|article|amendment|precedent|constitution|v \w+|u s \d+)\b/;
  const selection = /^(?:the )?(?:first|second|former|latter|both|neither|broader principle|particular facts)\b/;
  const recordRequest = /\b(?:(?:where|point|cite|citation|page|pinpoint)\b.*\b(?:record|appendix|preserved|raised|transcript|brief)|(?:what|which) (?:record )?page|record (?:cite|citation|page|pinpoint))\b/;
  const recordPage = /\b(?:pp?|pages?|para(?:graph)?|j\.?\s*a|app(?:endix)?|r|tr|pet\.?\s*app|br(?:ief)?)\.?\s+(?:at\s+)?\d+(?:[a-z]|[-–:]\d+)?|¶\s*\d+/i;
  const provision = /^(?:§|sections?\b|rule\b|art(?:icle)?\b)/i;
  const textRequest = /\b(?:source|statutory basis|authority|language|words?|terms?|phrase|text|provision|clause)\b/;
  const noFinding = /\b(?:(?:before|without|never|did not|didnt|has not|had not|failed to) (?:making |make |reaching |reach |entering |enter )?(?:any |a |the )?(?:factual )?findings?|(?:made |reached |entered )?no (?:factual )?findings?|(?:nobody|no one|neither court) (?:found|made findings)|(?:never|did not|didnt) find|findings? (?:was|were) (?:never|not) made)\b/;
  const condition = /\b(?:depends? (?:on|upon)|turns? on|hinges? on|only if|contingent on)\b/;
  const remedy = /\b(?:remed(?:y|ies)|relief|damages|injunction|cause of action)\b/;

  // The last *explicit* replacement controls. Do not infer a concession from a yes,
  // an opponent's argument, a hypothetical or a denial. Preserve the raw turn separately.
  function read(answer, question) {
    const marker = Array.from(answer.matchAll(replace)).filter(match =>
      !/\b(?:no|not a|not my|without)\s*$/i.test(answer.slice(0, match.index))).pop();
    const phrase = marker ? answer.slice(marker.index + marker[0].length).replace(/^[\s.,:;—-]+/, '') : answer;
    const a = clean(phrase);
    const corrected = Boolean(marker) || reject.test(a);
    const basis = /\b(?:assum(?:e|ing)|hypothetical(?:ly)?|suppose|if we|for the sake of argument)\b/.test(a)
      || /^(?:assume|suppose|imagine|what if)\b/.test(question) ? 'hypothetical'
      : /\b(?:alleg(?:ed|ation|es)|complaint says|claims that)\b/.test(a) ? 'allegation'
      : /\b(?:court|judge|jury|tribunal) (?:below )?(?:found|determined|made a finding)\b/.test(a) ? 'finding'
      : 'claim';
    const source = phrase.match(pinpoint)?.[0] || '';
    const uncertain = hedge.test(a);
    const conceded = basis === 'claim' && accept.test(a)
      && !/\b(?:reject|deny|oppose|disagree|not concede|other side|opponent|other party)\b/.test(a);
    const withdrawn = marker && retract.test(marker[0]) && !a;
    const rationale = why.test(a);
    const supported = rationale && (source || authority.test(a) || result.test(a)) && a.split(' ').length >= 8;
    const kind = withdrawn ? 'retraction' : uncertain ? 'uncertainty' : corrected ? 'correction'
      : conceded ? 'concession' : 'answer';
    return {a, corrected, uncertain, conceded, withdrawn, rationale, supported, kind, basis, source, phrase};
  }

  // Templates are original exercises, keyed by the seat taking the next turn.
  // A row supplies the unresolved point, ordinary probe, correction, and concession.
  const probes = {
    'scj-109': ['Effect on the judgment', 'Which route changes the judgment?',
      'On the corrected account, what changes in the judgment?',
      'Given that concession, what judgment should the Court enter?'],
    'scj-106': ['First step in the analysis', 'What is the first step in your analysis?',
      'What starting point should we use now?', 'What follows from that premise?'],
    'scj-110': ['Boundary of the rule', 'Suppose only the parties switched places. Would the rule work the same way?',
      'If we change only that detail, does the outcome change?',
      'Suppose the other side had made that same concession. Would it matter?'],
    'scj-111': ['Scope of the remaining dispute', 'Who decides the remaining issue?',
      'With that correction, what remains to be decided?', 'What relief is still available to your client?'],
    'scj-112': ['Hard application of the rule', 'Take someone encountering that rule for the first time. How would that person recognize the exception?',
      'How does your revised account change the simplest example?',
      'Give me an everyday example where that concession matters. What happens there?'],
    'scj-113': ['Authority for the rule', 'Where does that rule come from?',
      'Which step in the analysis changes?', 'What authority takes you beyond that point?'],
    'scj-114': ['Rule or application', 'Does that turn on a general rule or on this particular record?',
      'Does the correction change the rule or its application?',
      'Could the lower court accept that point and still rule for you?'],
    'scj-115': ['Additional showing', 'Assume that premise. What else must your client establish?',
      'Which premise still needs independent support?', 'Even granting that point, what more would you have to show?'],
    'scj-116': ['Finding and review', 'Which part of that account did the court below actually find?',
      'On that account, what exactly is the reviewing court being asked to decide?',
      'How much of the ruling below would that leave intact?']
  };

  // A remand can be for legal reconsideration without reopening the facts.
  // Match a negation together with its object, then look for an independent contrary claim.
  const complete = [
    /\b(?:record|evidence) (?:is |looks |seems )?(?:complete|sufficient|adequate)\b/g,
    /\b(?:on|from|using|only) (?:the |this )?(?:present|existing|current|same) record\b/g,
    /\b(?:no|without|no need (?:for|to)|(?:do not|dont|does not|doesnt|would not|wouldnt) (?:need|require)(?: (?:a )?remand)?(?: to)?|need not|unnecessary to) (?:(?:any |a )?(?:more |new |further |additional )?(?:evidence|facts?|fact ?finding|factual development)|(?:develop|find|reopen|reopening|developing|supplement) (?:the )?(?:facts|record))\b/g,
    /\b(?:more |new |further |additional )?(?:evidence|facts|fact ?finding|factual development) (?:is |are )?(?:isnt |arent |not )(?:needed|necessary|required)\b/g,
    /\b(?:evidence|facts|fact ?finding|factual development) (?:is |are )?unnecessary|nothing (?:else )?to find\b/g
  ];
  const disputed = /\b(?:(?:do not|dont|cannot|cant|wouldnt|would not) (?:concede|accept|agree|say|stipulate|admit)|dispute that|my (?:opponent|friend) says|the other (?:side|party) (?:argues|says))\b/;
  const needs = /\b(?:incomplete|insufficient|missing (?:fact|evidence)|(?:isnt|not) (?:complete|sufficient|adequate)|(?:need|requires?) (?:a |to |the )?(?:know|find|hear|develop|determine|learn|evidence)|(?:more|new|further|additional) (?:evidence|facts|fact ?finding|factual development)|(?:evidence|facts|fact ?finding) (?:is |are )?(?:necessary|required|needed)|(?:reopen|supplement|develop) the (?:record|facts)|fact ?finding on remand)\b/;
  const reconsider = /\b(?:reconsider|reassess|revisit|reweigh|reevaluate|legal (?:review|reconsideration|remand)|role of the|apply the (?:proper|correct|right|new) (?:test|standard|rule))\b/;
  const noIssue = /\b(?:nothing (?:else )?remains|no (?:unresolved |open |remaining )?(?:legal )?(?:question|issue)|no (?:need for )?remand|(?:dont|do not) need (?:a )?remand$|remand (?:is )?(?:unnecessary|not necessary)|no reason to remand)\b/;
  const detail = /\b(?:how (?:much|many)|whether|quantity|amount|value|knew|knowledge|prior (?:convictions|offenses|conduct)|history|frequency|worth|identity|date|number of|age|distance|duration|who|when|evidence (?:of|about|on|that)|missing fact is)\b/;
  const impact = /\b(?:affects?|changes?|determines?|matters?|bears on|goes to|would (?:show|make|establish|change|affect))\b/;
  const remandTopic = /\b(?:remand|send(?:ing)? (?:it|this|the case) back|further proceedings|reopen the record)\b/;
  const remandPrompts = {
    legal: ['Scope of legal reconsideration', 'What legal issue, if any, remains for the lower court to resolve?'],
    record: ['Whether the existing record suffices', 'Could the lower court do that on the existing record?'],
    fact: ['Missing fact', 'Which one fact would the lower court need to find?'],
    consequence: ['Effect of the proposed finding', 'How would that finding change the analysis?'],
    scope: ['Purpose of sending the case back', 'What, if anything, would the lower court do differently on remand?'],
    conflict: ['Scope of fact-finding', 'Are you asking to reopen the facts or to use the existing record?']
  };

  function decideRemand(reading, requested, state) {
    const {a, rationale, supported} = reading;
    if (disputed.test(a)) return 'conflict';
    const unavailable = /\b(?:cannot|cant|couldnt|could not|not) (?:do (?:it|that) |decide (?:it|that) )?(?:on|from) (?:the |this )?(?:present|existing|current|same) record\b/g;
    const unqualified = a.replace(unavailable, ' ');
    const remaining = complete.reduce((text, pattern) => text.replace(pattern, ' '), unqualified);
    const onRecord = remaining !== unqualified || (requested === 'record' && /^yes\b/.test(a));
    const missing = unqualified !== a || needs.test(remaining) || (requested === 'record' && /^no\b/.test(a));
    const legal = reconsider.test(a);
    if ((onRecord && missing) || (requested !== 'conflict' &&
        ((onRecord && state.record === 'develop') || (missing && state.record === 'existing')))) return 'conflict';
    if (onRecord || missing) {
      state.record = onRecord ? 'existing' : 'develop';
      if (onRecord) delete state.fact;
    }
    if (legal) state.legal = true;
    if (noIssue.test(a) && !missing) return '';
    if (requested === 'legal' && !missing && !reading.corrected) return '';
    if (requested === 'consequence' && !onRecord && !reading.corrected) return '';
    if (state.record === 'existing') return state.legal || supported ? '' : 'legal';
    if (state.record === 'develop' || requested === 'fact') {
      const named = detail.test(remaining) || (requested === 'fact' && !missing && !/^(?:yes|no|more|facts?|evidence)$/.test(a));
      if (named) state.fact = reading.phrase;
      if (!state.fact) return 'fact';
      return rationale || impact.test(a) ? '' : 'consequence';
    }
    if (legal) return 'record';
    if (supported || /^(?:no|none|nothing|no your honor)$/.test(a)) return '';
    return 'scope';
  }

  // Reconstruct from the supplied history, never global state. A rewind or new client
  // can discard later turns without undoing mutations. A side is not an advocate.
  function respond(input) {
    const {history = [], jid, nextJid, advocate, issue, docket, side, mode = 'practice'} = input;
    const seat = nextJid || jid;
    const question = clean(input.question ?? input.prompt);
    const answer = String(input.answer ?? '').trim();
    const records = history.map((row, index) => ({row, index})).filter(({row}) =>
      row.advocate === advocate && row.side === side && row.docket === docket &&
      (row.mode ?? 'practice') === mode && !row.passed && row.kind !== 'pass');
    const thread = records.filter(({row}) => row.issue === issue);
    const previous = thread.at(-1);
    const earlier = previous?.row;
    const {a, basis, kind, source, phrase, corrected, conceded, withdrawn, uncertain, supported} = read(answer, question);
    const memory = {...(earlier?.memory || {})};
    const out = {
      followup: '', followupJid: null, action: 'yield', target: '', reason: '', open: '',
      position: '', evidence: phrase, citation: source, revision: phrase, basis, kind, memory, callback: null
    };
    const stop = (action, reason, open = '') => ({...out, action, reason, open});
    if (!answer || /^(?:pass|skip|next|no further answer|i yield)$/.test(a) || input.passed) {
      return {...stop('yield', 'Counsel passed.'), kind: 'pass', evidence: '', revision: '', citation: ''};
    }
    if (earlier) out.callback = previous.index + 1;
    if (corrected) {
      for (const key of Object.keys(memory)) delete memory[key];
      out.replaces = previous ? previous.index + 1 : null;
    }
    if (withdrawn || (corrected && !phrase)) {
      return {...stop('yield', 'The prior position was withdrawn.', 'Replacement position'), kind: 'retraction',
        position: 'Prior position withdrawn', evidence: answer, revision: ''};
    }
    if (!uncertain && basis !== 'hypothetical') {
      if (conceded) memory.concession = phrase;
      if (source) memory.citation = source;
      if ((seat === 'scj-114' || jid === 'scj-114' || /\bor\b/.test(question)) && selection.test(a)) memory.choice = phrase;
    }
    out.position = uncertain ? 'Uncertain' : corrected ? 'Corrected account' : conceded ? 'Concession'
      : ({claim: 'Counsel’s position', finding: 'Reported finding', allegation: 'Allegation', hypothetical: 'Hypothetical'})[basis];
    // Only tighten wording by removing a courtesy or a verbal preface. Do not change
    // qualifications, add a citation or turn counsel's submission into a finding.
    out.revision = phrase.replace(/^(?:(?:thank you|respectfully|your honor|with respect(?=,)|in (?:my|our) submission|it is (?:my|our) (?:position|submission) that)[,.]?\s+)+/i, '')
      .replace(/^([a-z])/, c => c.toUpperCase());
    const seen = new Set([question, ...thread.map(({row}) => clean(row.question ?? row.prompt))]);
    function ask(target, open, prompt, reason, action = 'clarify') {
      if (seen.has(clean(prompt))) return stop('yield', 'This question was already put to counsel.', open);
      return {...out, action, reason, target, open, followup: prompt, followupJid: seat};
    }
    const close = () => stop('close', 'Counsel addressed the point. Let the answer stand.');
    if (!jid) return stop('continue', 'Allow the submission to continue.');
    if (uncertain) {
      const gap = 'Unresolved premise';
      if (jid === 'scj-115' || earlier?.kind === 'uncertainty') return stop('yield', 'Leave the uncertainty open.', gap);
      return ask('uncertain', gap, seat === 'scj-112' ? 'Keep that example. Which detail would you change to put it on the other side of the line?'
        : 'What would you need to check to answer that point?', 'Keep the uncertain premise open.');
    }

    const linked = earlier?.followup && clean(earlier.followup) === question;
    // An answer may correct the actor but leave the original request for a page unresolved.
    // A statutory section alone is not a citation to the record.
    if (recordRequest.test(question) || (linked && earlier.target === 'recordPage')) {
      const page = phrase.match(recordPage)?.[0] || (/^\d+[a-z]?[.]?$/i.test(phrase) ? phrase : '');
      if (page) {
        out.citation = page;
        if (basis !== 'hypothetical') memory.citation = page;
        return close();
      }
      if (/\b(?:never (?:raised|preserved)|not (?:raised|preserved|in the record)|no (?:page|citation)|cannot (?:locate|cite))\b/.test(a))
        return stop('yield', 'Counsel identified a gap in the record.', 'Record citation');
      const raised = /\b(?:raised|preserved)\b/.test(question);
      return ask('recordPage', 'Record citation', raised
        ? 'Which page shows where the issue was first raised?' : 'Which page of the record supports that account?',
        'The answer leaves the requested page open.');
    }
    if (noFinding.test(a) && (seat === 'scj-116' || /\b(?:findings?|found|ruled|court below)\b/.test(question))) {
      if (supported || /\b(?:de novo|standard of review|clear error|abuse of discretion)\b/.test(a)) return close();
      const dismissal = /\bdismiss(?:ed|al|ing)?\b/.test(a);
      return ask('legalReview', 'Legal standard before fact-finding', dismissal
        ? 'With no finding on that point, what standard governed the dismissal?'
        : 'In the absence of findings, what legal question is open for review?',
        'Use the procedural account counsel supplied without assuming a factual finding.');
    }
    if (condition.test(a) && remedy.test(a) && !supported) {
      return ask('remedy', 'Effect of another remedy',
        'Suppose another remedy is available. Would that alone foreclose the claim?',
        'Test the consequence of the legal condition counsel identified.', 'test');
    }
    const requested = linked ? earlier.target : Object.keys(remandPrompts).find(key => clean(remandPrompts[key][1]) === question);
    const remand = remandTopic.test(question) || remandTopic.test(clean(issue)) || remandTopic.test(a)
      || Object.hasOwn(remandPrompts, requested);
    if (remand) {
      const working = {...memory};
      const key = decideRemand({a, phrase, corrected, supported, rationale: why.test(a)}, requested, working);
      if (basis === 'hypothetical' || key === 'conflict') {
        // Questions may pursue a hypothetical. Never persist it as the advocate's position.
        out.memory = corrected ? {} : {...(earlier?.memory || {})};
      } else out.memory = working;
      if (key === 'conflict') {
        out.kind = 'ambiguity';
        out.position = 'Record scope unclear';
      } else if (basis === 'hypothetical') out.position = 'Hypothetical';
      else if (working.record === 'existing') out.position = 'No additional fact-finding requested';
      else if (working.record === 'develop') out.position = 'Further fact-finding requested';
      else if (working.legal) out.position = 'Legal reconsideration requested';
      if (!key) return close();
      const [open, prompt] = remandPrompts[key];
      return ask(key, open, prompt, 'Separate the proposed legal task from the facts needed to perform it.',
        key === 'consequence' ? 'test' : 'clarify');
    }

    if (supported) return close();
    // Cite only words supplied by counsel. Asking for language within an identified
    // provision is different from asking which law governs.
    const namedText = provision.test(source) || /\b(?:statute|provision|clause|amendment|regulation)\b/.test(a);
    const declinesSource = /\b(?:no statute|no rule|no source|no authority|without authority|does not say|silent on)\b/.test(a);
    if (namedText && !declinesSource && (textRequest.test(question) || seat === 'scj-106' || seat === 'scj-113')) {
      if (/["“‘][^"”’]+["”’]|\b(?:says|reads|states|provides|uses the (?:word|term|phrase))\b/i.test(phrase)) return close();
      const law = provision.test(source) ? source.replace(/^Section/, 'section') : 'that provision';
      return ask('source', 'Operative language', seat === 'scj-106'
        ? 'Which words in ' + law + ' supply your rule?' : 'Which words in ' + law + ' control?',
        'Counsel identified the source. Isolate the words doing the work.');
    }
    if (linked && !corrected && !conceded && !/^(yes|no|maybe)$/.test(a)) return close();
    if ((jid === 'scj-114' || /\bor\b/.test(question)) && selection.test(a)) return close();
    if (memory.choice && earlier && !corrected && !conceded && !selection.test(a)) {
      return ask('instruction', 'Instruction on the chosen reading', 'How would you put that earlier choice into one instruction for the lower court?',
        'Apply the alternative this advocate previously selected.', 'test');
    }
    if (linked && !corrected && !conceded) return stop('yield', 'Leave room for another issue.', earlier.open);
    const probe = probes[seat] || ['Application', 'How does that apply here?', 'What changes on that account?', 'What remains in dispute?'];
    if (corrected) return ask('correction', probe[0], probe[2], 'Use counsel’s replacement premise.');
    if (conceded && seat === 'scj-109' && /\b(?:only|limited to|solely|no further|narrow)\b/.test(a)) {
      return ask('concession', 'Effect of the limited ruling', 'If we decide only that issue, what judgment should we enter?',
        'Ask what follows from the limit counsel accepted.', 'test');
    }
    if (conceded) return ask('concession', probe[0], probe[3], 'Test the limit of this advocate’s concession.', 'test');
    // A precise answer can resolve the narrow request even without a long explanation.
    if (source && /^(?:where|at what page|which page|what page|identify (?:the|a) (?:source|page))\b/.test(question)) return close();
    if (seat === 'scj-106' && /\b(?:compar(?:e|able|ison)|analog(?:y|ous))\b/.test(question)) {
      if (why.test(a) || /\b(?:both|share|same)\b/.test(a)) return close();
      return ask('method', 'Basis for comparison', 'What makes those two things comparable?',
        'Ask for the link between the two examples.');
    }
    if (seat === 'scj-110' && condition.test(a)) {
      return ask('assumption', 'Effect of one changed fact', 'Suppose that fact is established in your favor. Does anything else stand in the way?',
        'Supply the missing condition as a hypothetical.', 'test');
    }
    if (seat === 'scj-112' && /\b(?:distinguish|unlike|different from)\b/.test(a)) {
      return ask('distinction', 'Effect of the distinction', 'Take that difference away, but leave everything else unchanged. Would the earlier case now control?',
        'Explore the qualification counsel offered.', 'test');
    }
    if (seat === 'scj-111' && /\b(?:trial court|jury|court below|district court|appellate court|agency)\b/.test(a)) {
      if (/\b(?:on appeal|at trial|during|when|before|after|at the)\b/.test(a)) return close();
      return ask('stage', 'Procedural stage', 'At what stage would that happen?',
        'Keep the decision maker fixed and check timing.');
    }
    if (seat === 'scj-116' && basis === 'finding') {
      if (/\b(?:de novo|clear error|abuse of discretion|standard of review)\b/.test(a)) return close();
      return ask('review', 'Review of the reported finding', 'Take that finding as you have described it. What standard governs review of that step?',
        'Separate the reported finding from how it is reviewed.');
    }
    if (memory.concession && earlier && /\b(?:concession|point i accepted|as i said|as we said|agreed earlier)\b/.test(a)) {
      return ask('limit', 'Limit of the earlier concession', 'What does the point you accepted earlier leave open for decision?',
        'Continue this advocate’s earlier qualification.', 'test');
    }
    if (!declinesSource
        && (source || authority.test(a) || memory.citation) && (seat === 'scj-113' || seat === 'scj-115')) {
      return ask('source', 'Reach of the source', seat === 'scj-113' ? 'Which words in the source support your reading?'
        : 'What does that source establish on its own?', 'Identify the work done by the source counsel supplied.');
    }
    return ask('probe', probe[0], probe[1], 'Clarify one step in this answer.');
  }

  const api = Object.freeze({respond});
  root.Exchange = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
