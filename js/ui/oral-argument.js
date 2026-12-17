import { justiceReader } from '../audio/justice.js';

// An invented rule and a closed record. The player can argue either side.
// Each response gets specific feedback, with the answers kept off the ledger.
const record = 'Tram Rule 8 permits a refund when “a cancellation by the operator prevents the passenger from reaching the booked destination that sol.” The last train to Crater End was cancelled. A free replacement rover stopped 2 km away. The passenger could not safely walk outside the dome. The transit board denied a refund.';
const rounds = [
  [
    ['Counsel for the passenger, why was the board wrong?',
      ['Every cancellation earns a refund.', 'Read the rest of Rule 8. You still need to show that the passenger could not reach Crater End.'],
      ['No safe route led from the substitute stop to Crater End that sol.', 'You tied the missing two kilometres to the booked destination.',true],
      ['The rover charged a second fare.', 'The parties agree the rover was free. Stay with the record.']],
    ['Does your reading rule out every replacement service?',
      ['No. A safe connection to the booked stop that sol would defeat this claim.', 'That draws a line between a substitute route and a different destination.',true],
      ['Yes. The ticket was for a train.', 'Rule 8 speaks of reaching a destination. It says nothing about the type of vehicle.'],
      ['The board has never offered one before.', 'We have no evidence about other trips.']],
    ['The operator says the passenger could have arranged a private ride. Your reply?',
      ['Private rides on Mars are illegal.', 'Nothing in the record or Rule 8 says that.'],
      ['It should pay for a new rover.', 'That skips the question about another available route.'],
      ['There is no evidence of an available ride before the sol ended.', 'You acknowledged the theory and identified the gap in the record.',true]],
    ['What precise order do you seek?',
      ['Close the entire tram line.', 'That goes well beyond one refund decision.'],
      ['Set aside the denial and return the claim to the board under Rule 8.', 'You respected the board’s discretion. The rule permits a refund.',true],
      ['Refund every ticket sold that sol.', 'The record concerns a single passenger.']],
  ],
  [
    ['Counsel for the transit board, what supports the denial?',
      ['Rule 8 permits a refund. It leaves the decision to the board.', 'You found the discretionary wording. Be ready to address the facts too.',true],
      ['The passenger got to Crater End.', 'The record ends two kilometres short of that stop.'],
      ['The train was on time.', 'The cancellation is stipulated.']],
    ['Is a stop outside the dome the same as the booked destination?',
      ['Yes, two kilometres always counts.', 'There is no distance exception in the rule.'],
      ['The passenger could simply walk.', 'The parties agree that walk was unsafe.'],
      ['No. Even if the condition is met, the rule still gives the board discretion.', 'You conceded a difficult fact without giving away your reading of the rule.',true]],
    ['If discretion is enough, what work does “prevents” do?',
      ['None. Ignore it.', 'An interpretation that accounts for the whole rule is more persuasive.'],
      ['It limits which passengers the board can consider for a refund.', 'You separated eligibility from the decision whether to pay.',true],
      ['It requires proof the operator intended to strand the passenger.', 'Where does the rule require intent?']],
    ['If we disagree with you, what is the narrowest alternative?',
      ['Return this claim for reconsideration without ordering payment.', 'That gives the passenger another review while preserving the word “permits.”',true],
      ['Make the passenger pay twice.', 'Rule 8 contains no penalty.'],
      ['Rewrite the rule for every route.', 'This case concerns one decision, and the board writes its own rules.']],
  ],
];

export function oralArgument(show) {
  const title = 'Vale v. Dome Transit · Practice argument';
  const reader = justiceReader();
  function bench(scene) {
    show({...scene, onClose:reader.stop, choices:[...scene.choices,
      {label:'Replay line',fn:()=>bench(scene)}]});
    reader.play('mars-bench', scene.text);
  }
  const brief = () => show({ name:title, text:record, choices:[
    { label:'Argue for the passenger', fn:()=>question(0,0,[]) },
    { label:'Defend the board', fn:()=>question(1,0,[]) },
    { label:'Leave the lectern' },
  ] });
  function question(side,index,review) {
    const [text,...replies] = rounds[side][index];
    const next = index + 1;
    const choices = replies.map(([label,feedback,strong]) => ({label,fn:()=>{
      const answers = [...review,!!strong];
      const last = next === rounds[side].length;
      bench({name:strong?'Bench · Point taken':'Bench · A concern', text:feedback, choices:[
        {label:last?'Finish argument':'Next question', fn:()=>last ? debrief(side,answers) : question(side,next,answers)},
        ...(!strong?[{label:'Try that answer again',fn:()=>question(side,index,review)}]:[]),
      ]});
    }}));
    choices.push({label:'Read Rule 8 and the record',fn:()=>show({name:title,text:record,
      choices:[{label:'Back to the question',fn:()=>question(side,index,review)}]})});
    bench({name:'Supreme Court of Mars · '+next+' / 4',text,choices});
  }
  function debrief(side,answers) {
    const revisit = ['the opening','the hard fact','the other side’s argument','the requested order'].filter((_,i)=>!answers[i]);
    const feedback = revisit.length ? 'Revisit '+revisit.join(', ')+'.' : 'You addressed the text, the facts and the limits of your proposed order.';
    show({name:'Argument concluded · '+(4-revisit.length)+'/4 persuasive replies',
      text:feedback+' This fictional exercise leaves your gold and Ethics unchanged.',
      choices:[{label:'Argue the other side',fn:()=>question(1-side,0,[])},{label:'Read the case again',fn:brief},{label:'Leave the lectern'}]});
  }
  brief();
}
