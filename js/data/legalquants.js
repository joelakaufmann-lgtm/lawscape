// The lobby stays public. Keep membership separate from a firm invitation,
// apartment assignment or saved visit. A future members-only release needs a
// verified membership from the identity service for both account and room.
export const LQ_FLOORS = ['lq_lobby','lq_hq','lq_lab','lq_conference','lq_regulatory'];
export const LQ_PREVIEW = true;
export function upperFloor(id) { return LQ_FLOORS.indexOf(id)>0; }
export function allowsLQEntry(from,to,{preview=LQ_PREVIEW,member=false,resume=false,teleport=false}={}) {
  if (!upperFloor(to)) return true;
  return (preview || member===true) && (resume ? from===to : teleport || LQ_FLOORS.includes(from));
}

export const LQ_PROGRAMS = {
  lq_assess: ['Take LQ Assess','Work through a timed client matter with Claude Code or Codex. See the application process, sample work and assessment criteria.','https://www.legalquants.com/assess'],
  lq_residency: ['Join the Residency','Build a tool for your practice with a legal quant as your mentor. Explore the four-week programme and upcoming cohorts.','https://residency.legalquants.com/'],
  lq_foundations: ['Foundations','Spend a week learning to work with AI agents in Claude Code and Codex, then try a mock matter.','https://foundations.legalquants.com/'],
};

export const FOUNDERS = {
  'jamie-tso': {
    name:'Jamie Tso', role:'Founder',
    bio:[
      'A funds lawyer by training, Jamie started automating fund document reviews as a trainee in 2020. At his former firm he single-handedly built internal AI tools used by around 500 lawyers across 18 offices.',
      'In late 2025 he rebuilt the core tabular review feature of Harvey and Legora in an afternoon and open-sourced it. His demos of lawyer-built tools have drawn more than 160,000 views on LinkedIn. His essay “The Jane Street of Law” is credited with coining the term “legal quant”.',
      'In March 2026 he left practice to build LegalQuants full time. Anthropic named this selective network of legal quants an early contributor to Claude for Legal, and OpenAI selected it as a launch partner for Astra for Law.',
      'Jamie built the Residency programme, featured in Law.com and The Lawyer. It has delivered more than 800 hours of one-on-one mentoring to 65 senior lawyers from 14 countries. He also built Foundations, a one-week course in Claude Code and Codex, the LQ Assess admissions test, the LQBrain knowledge base, The Mirror self-assessment, the LQClaw community agent and the member platform.',
    ],
  },
  'raymond-sun': {
    name:'Raymond Sun', role:'Co-founder',
    bio:[
      'Raymond founded techieray labs, the regulatory intelligence lab behind the Global AI Regulation Tracker. The first tracker of its kind with global coverage, it spans more than 2,000 AI regulations across over 200 jurisdictions and serves more than 70,000 active users a month. AI safety institutes, governance platforms and universities worldwide use its commercial API.',
      'He created the Synctrainer app and algorithm to analyse dance synchronisation. K-pop and J-pop companies use it to train their dancers.',
      'Named Australian 30 Under 30 Technology Lawyer of the Year in 2023 and a LinkedIn Top Voice on AI, Raymond also runs the Data Science and AI Association of Australia. He previously built legal document automation at LawPath as a legal engineer and smart contract infrastructure at IBM on secondment as a software engineer.',
    ],
  },
};

// Edited dispatches with permanent story links, available even when offline.
// The fictional mineral case and its on-air actions are a separate desk.
export const JANE_STREET = 'insights/the-jane-street-of-law-the-rise-of-the-legal-quant';
export const LQ_STORIES = [
  ['Newsroom','18 Oct 2026','Weil and Sheppard Mullin lawyers finish the Residency','The first three cohorts brought 45 lawyers through the programme. Each paired up with a mentor to build a working tool for their practice.','newsroom/residency-weil-sheppard-mullin'],
  ['Newsroom','13 Oct 2026','How well can AI forecast a ruling?','John J. Hughes III put models to the test with briefs from 91 federal cases. LegalForecastBench checks the predictions against what judges actually decided.','newsroom/legalforecastbench'],
  ['Insights','27 Jul 2026 · Joel Kaufmann','How Cheating at Video Games Created a LegalQuant','A teenager with limited computer time wanted to skip the grind. Tinkering with game scripts became an attorney’s first lesson in automation.','insights/how-cheating-at-video-games-created-a-legalquant'],
  ['Insights','7 Mar 2026 · Jamie Tso','The Jane Street of Law','What could a law firm learn from a trading firm? Jamie Tso explores what changes when lawyers build the tools they work with.',JANE_STREET],
];
export const LQ_AI = 'https://www.legalquants.com/lqai';

// Public weekly records in LegalQuants/lq-ai-community at f99bc96.
// Short subject labels come from the decision log, including the two cancellations.
export const MEETING_INDEX = 'https://github.com/LegalQuants/lq-ai-community/tree/main/meetings';
export const MEETINGS = [
  ['11-29','Document intake'],
  ['11-22','New interface'],
  ['11-15','Progress videos'],
  ['11-08','Project direction'],
  ['11-01','Gateway proposal'],
  ['10-25','Release 0.9.1'],
  ['10-18','Workspace events'],
  ['10-11','Canceled'],
  ['10-04','Contributor stories'],
  ['09-27','Canceled'],
  ['09-20','Request budgets'],
  ['09-13','Review process'],
  ['09-06','Survey proposals'],
  ['08-30','Operator trust'],
  ['08-23','Release timing'],
  ['08-16','Document tools'],
  ['08-09','Version policy'],
  ['07-26','Governance'],
  ['07-19','Decision process'],
].map(([day,topic])=>{
  const date='2026-'+day;
  return {date,topic,url:'https://github.com/LegalQuants/lq-ai-community/blob/main/meetings/'+date+'-weekly/notes.md'};
});

// Original dialogue dramatizing the published, anonymous committee summary.
export const COMMITTEE_DATE='November 29, 2026';
export const DISCUSSION_RECORD=MEETINGS.find(record=>record.date==='2026-11-29').url;
export const DISCUSSION=[
  [0,'What should a new contributor try first?'],
  [1,'Start in Labs. A small project makes a good introduction.'],
  [2,'Could we help people bring Word files into a matter?'],
  [0,'Yes. Let’s start with the document ingestion proposal.'],
  [1,'What if a firm already keeps matters in Clio or Filevine?'],
  [2,'Try reading one matter through the official MCP server.'],
  [0,'Read only for the first version?'],
  [1,'Right. We can test the connection without changing a file.'],
  [2,'I’ll ask who still wants to pick up an open task.'],
];
export const HOLOGRAMS=[
  {x:5,y:3,facing:1,style:6},
  {x:10,y:6,facing:-1,style:3},
  {x:9,y:3,facing:-1,style:9},
];
export function conferenceLine(t){
  const [index,text]=DISCUSSION[Math.floor(t/5)%DISCUSSION.length];
  return {...HOLOGRAMS[index],index,text,lift:98};
}
