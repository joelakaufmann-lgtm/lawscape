// Reviewed excerpts shared by the game and the Worker. Sitting bench revision
// joelakaufmann-lgtm/ask-supreme-court @ 50a94d006caa8217a0ed4696da6654c2945d0efa.
// Links use PDF pagination. Pins use the printed slip or U.S. Reports page.
// The keys are permanent skill IDs, independent of seating and player saves.
import { CHIEF_SOURCES } from './chief-sources.js';
export const JUSTICE_SOURCES = {
  ...CHIEF_SOURCES,
  'scj-104': {
    id:'scj-104',surname:'Kennedy',title:'Justice Kennedy',source:'obergefell',
    short:'Obergefell',caption:'Obergefell v. Hodges',credit:'Opinion of the Court',
    docket:'Nos. 14-556, 14-562, 14-571 & 14-574',date:'June 26, 2015',
    facts:'Same-sex couples asked their states to let them marry or recognize their marriages from other states. How should history inform the scope of the right?',
    url:'https://www.govinfo.gov/content/pkg/USREPORTS-576/pdf/USREPORTS-576-644.pdf',
    passages:{
      history:{quote:'History and tradition guide and discipline this inquiry but do not set its outer boundaries.',pin:'576 U.S. 664',page:21},
      marriage:{quote:'the right to marry is protected by the Constitution.',pin:'576 U.S. 664',page:21,context:', the Court has long held'},
    },
  },
  'scj-108': {
    id:'scj-108',surname:'Breyer',title:'Justice Breyer',source:'booker',
    short:'Booker',caption:'United States v. Booker',credit:'Opinion of the Court on the remedy',
    docket:'Nos. 04-104 & 04-105',date:'January 12, 2005',
    facts:'After the Court found a Sixth Amendment problem with mandatory federal sentencing guidelines, Justice Breyer wrote the opinion on the remedy. What would judges still have to consider?',
    url:'https://www.govinfo.gov/content/pkg/USREPORTS-543/pdf/USREPORTS-543-220.pdf',
    passages:{
      advisory:{quote:'makes the Guidelines effectively advisory.',pin:'543 U.S. 245',page:26,context:', the modified sentencing statute'},
      ranges:{quote:'It requires a sentencing court to consider Guidelines ranges',pin:'543 U.S. 245',page:26},
    },
  },
  'scj-101': {
    id:'scj-101',surname:'Stevens',title:'Justice Stevens',source:'apprendi',
    short:'Apprendi',caption:'Apprendi v. New Jersey',credit:'Opinion of the Court',
    docket:'No. 99-478',date:'June 26, 2000',
    facts:'A judge found a biased purpose and imposed a sentence above the usual maximum. Who must find a disputed fact that raises that ceiling? The Court made an exception for the fact of a prior conviction.',
    url:'https://www.govinfo.gov/content/pkg/USREPORTS-530/pdf/USREPORTS-530-466.pdf',
    passages:{
      jury:{quote:'must be submitted to a jury, and proved beyond a reasonable doubt.',pin:'530 U.S. 490',page:25,context:', apart from a prior conviction, a fact that raises the statutory maximum'},
      maximum:{quote:'beyond the prescribed statutory maximum',pin:'530 U.S. 490',page:25,context:', the issue was whether the fact increased the penalty'},
    },
  },
  'scj-107': {
    id:'scj-107',surname:'Ginsburg',title:'Justice Ginsburg',source:'virginia',
    short:'Virginia',caption:'United States v. Virginia',credit:'Opinion of the Court',
    docket:'Nos. 94-1941 & 94-2107',date:'June 26, 1996',
    facts:'Virginia reserved admission to its military institute for men. The state proposed a separate program for women.',
    url:'https://www.govinfo.gov/content/pkg/USREPORTS-518/pdf/USREPORTS-518-515.pdf',
    passages:{
      justification:{quote:'The justification must be genuine, not hypothesized or invented post hoc in response to litigation.',pin:'518 U.S. 533',page:19},
      generalizations:{quote:'it must not rely on overbroad generalizations',pin:'518 U.S. 533',page:19},
    },
  },
  'scj-103': {
    id:'scj-103',surname:'Scalia',title:'Justice Scalia',source:'crawford',
    short:'Crawford',caption:'Crawford v. Washington',credit:'Opinion of the Court',
    docket:'No. 02-9410',date:'March 8, 2004',
    facts:'Prosecutors played a recorded police interview for a jury. The accused had no opportunity to cross-examine the witness.',
    url:'https://www.govinfo.gov/content/pkg/USREPORTS-541/pdf/USREPORTS-541-36.pdf',
    passages:{
      confrontation:{quote:'It commands, not that evidence be reliable, but that reliability be assessed in a particular manner',pin:'541 U.S. 61',page:26},
      testing:{quote:'by testing in the crucible of cross-examination.',pin:'541 U.S. 61',page:26},
    },
  },
  "scj-115": {
    "id": "scj-115",
    "surname": "Barrett",
    "title": "Justice Barrett",
    "source": "moody",
    "short": "Moody",
    "caption": "Moody v. NetChoice, LLC",
    "credit": "Concurrence",
    "docket": "Nos. 22-277 & 22-555",
    "date": "July 1, 2024",
    "facts": "Florida and Texas passed laws limiting how social media companies could moderate content on their platforms.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/22-277_d18f.pdf",
    "passages": {
      "algorithm": {
        "quote": "might be different for that kind of algorithm.",
        "pin": "slip p. 2",
        "page": 39,
        "context": ", the First Amendment implications of the two laws"
      },
      "scope": {
        "quote": "the dangers of bringing a facial challenge",
        "pin": "slip p. 1",
        "page": 38,
        "context": ", the cases illustrate"
      },
      "editorial": {
        "quote": "the First Amendment protects their exercise of editorial judgment",
        "pin": "slip p. 2",
        "page": 39,
        "context": " about human editors using algorithms,"
      }
    }
  },
  "scj-113": {
    "id": "scj-113",
    "surname": "Gorsuch",
    "title": "Justice Gorsuch",
    "source": "coinbase",
    "short": "Coinbase",
    "caption": "Coinbase, Inc. v. Suski",
    "credit": "Concurrence",
    "docket": "No. 23-3",
    "date": "May 23, 2024",
    "facts": "Coinbase users signed up for an account, then entered a sweepstakes. The two agreements pointed to different ways to settle disputes.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/23-3_879d.pdf",
    "passages": {
      "agreements": {
        "quote": "the primacy of the parties’ agreements",
        "pin": "slip p. 2",
        "page": 12,
        "context": ", the Court reaffirmed"
      },
      "result": {
        "quote": "does not endorse the reasoning",
        "pin": "slip p. 2",
        "page": 12,
        "context": ", the Court affirmed the result but"
      }
    }
  },
  "scj-111": {
    "id": "scj-111",
    "surname": "Sotomayor",
    "title": "Justice Sotomayor",
    "source": "cunningham",
    "short": "Cunningham",
    "caption": "Cunningham v. Cornell University",
    "credit": "Opinion of the Court",
    "docket": "No. 23-1007",
    "date": "April 17, 2025",
    "facts": "Cornell employees challenged the fees their retirement plans paid outside service providers.",
    "url": "https://www.supremecourt.gov/opinions/24pdf/23-1007_h3ci.pdf",
    "passages": {
      "defenses": {
        "quote": "the §1108 exemptions must be pleaded and proved by the defendant",
        "pin": "slip p. 8",
        "page": 11
      },
      "allegations": {
        "quote": "Section 1106(a)(1)(C) contains three elements.",
        "pin": "slip p. 6",
        "page": 9
      }
    }
  },
  "scj-106": {
    "id": "scj-106",
    "surname": "Thomas",
    "title": "Justice Thomas",
    "source": "starbucks",
    "short": "Starbucks",
    "caption": "Starbucks Corp. v. McKinney",
    "credit": "Opinion of the Court",
    "docket": "No. 23-367",
    "date": "June 13, 2024",
    "facts": "The National Labor Relations Board (NLRB) asked a judge to put fired Starbucks employees back to work while their case was pending.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/23-367_f3b7.pdf",
    "passages": {
      "factors": {
        "quote": "district courts must apply the traditional four factors articulated in Winter",
        "pin": "slip p. 11",
        "page": 14
      },
      "threshold": {
        "quote": "it substantively lowers the bar for securing a preliminary injunction",
        "pin": "slip p. 8",
        "page": 11,
        "context": " about the reasonable-cause test,"
      }
    }
  },
  "scj-109": {
    "id": "scj-109",
    "surname": "Roberts",
    "title": "Chief Justice Roberts",
    "source": "bissonnette",
    "short": "Bissonnette",
    "caption": "Bissonnette v. LePage Bakeries",
    "credit": "Opinion of the Court",
    "docket": "No. 23-51",
    "date": "April 12, 2024",
    "facts": "Two drivers who distributed baked goods wanted a court to hear their wage claims. Their contracts called for arbitration.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/23-51_6647.pdf",
    "passages": {
      "reserved": {
        "quote": "We do not decide those issues.",
        "pin": "slip p. 5 n. 2",
        "page": 8
      },
      "industry": {
        "quote": "A transportation worker need not work in the transportation industry",
        "pin": "slip p. 9",
        "page": 12
      }
    }
  },
  "scj-110": {
    "id": "scj-110",
    "surname": "Alito",
    "title": "Justice Alito",
    "source": "cunningham",
    "short": "Cunningham",
    "caption": "Cunningham v. Cornell University",
    "credit": "Concurrence",
    "docket": "No. 23-1007",
    "date": "April 17, 2025",
    "facts": "Cornell employees challenged the fees their retirement plans paid outside service providers.",
    "url": "https://www.supremecourt.gov/opinions/24pdf/23-1007_h3ci.pdf",
    "passages": {
      "reply": {
        "quote": "District courts should strongly consider utilizing this option",
        "pin": "slip p. 3",
        "page": 21,
        "context": " about ordering a reply,"
      }
    }
  },
  "scj-112": {
    "id": "scj-112",
    "surname": "Kagan",
    "title": "Justice Kagan",
    "source": "muldrow",
    "short": "Muldrow",
    "caption": "Muldrow v. City of St. Louis",
    "credit": "Opinion of the Court",
    "docket": "No. 22-193",
    "date": "April 17, 2024",
    "facts": "A police sergeant challenged a transfer that changed her duties and schedule while leaving her rank and pay intact.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/22-193_q86b.pdf",
    "passages": {
      "harm": {
        "quote": "a transferee must show some harm",
        "pin": "slip p. 6",
        "page": 9
      },
      "schedule": {
        "quote": "Her schedule became less regular",
        "pin": "slip p. 10",
        "page": 13
      }
    }
  },
  "scj-114": {
    "id": "scj-114",
    "surname": "Kavanaugh",
    "title": "Justice Kavanaugh",
    "source": "muldrow",
    "short": "Muldrow",
    "caption": "Muldrow v. City of St. Louis",
    "credit": "Concurrence in the judgment",
    "docket": "No. 22-193",
    "date": "April 17, 2024",
    "facts": "A police sergeant challenged a transfer that changed her duties and schedule while leaving her rank and pay intact.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/22-193_q86b.pdf",
    "passages": {
      "harm": {
        "quote": "The discrimination is harm.",
        "pin": "slip p. 2",
        "page": 21
      },
      "damages": {
        "quote": "can affect the amount of any damages",
        "pin": "slip p. 2",
        "page": 21,
        "context": ", a transfer without a pay cut"
      }
    }
  },
  "scj-116": {
    "id": "scj-116",
    "surname": "Jackson",
    "title": "Justice Jackson",
    "source": "coinbase",
    "short": "Coinbase",
    "caption": "Coinbase, Inc. v. Suski",
    "credit": "Opinion of the Court",
    "docket": "No. 23-3",
    "date": "May 23, 2024",
    "facts": "Coinbase users signed up for an account, then entered a sweepstakes. The two agreements pointed to different ways to settle disputes.",
    "url": "https://www.supremecourt.gov/opinions/23pdf/23-3_879d.pdf",
    "passages": {
      "judge": {
        "quote": "a court must decide which contract governs.",
        "pin": "slip p. 8",
        "page": 10
      },
      "reserved": {
        "quote": "We decline to consider auxiliary questions",
        "pin": "slip p. 8",
        "page": 10
      }
    }
  }
};

// Only trusted passage records supply quotations, attribution and URLs.
export function justiceCitation(justiceId, passageId) {
  const source = JUSTICE_SOURCES[justiceId];
  if (!source || !Object.hasOwn(source.passages, passageId)) return null;
  const p = source.passages[passageId];
  return {
    ...(source.historical ? {author:source.title} : {}),
    caption: source.caption, short: source.short, credit: source.credit,
    pin: p.pin, quote: p.quote, context: p.context || ',',
    url: source.url + '#page=' + p.page,
  };
}

// Only trusted source metadata speaks in the first person about past writing.
// The simulation's new reasoning always follows the closing quotation mark.
export function writingIntro(source) {
  if (source.author) return source.author+' · '+source.caption+' · '+source.credit+'. The passage reads,';
  const separate=!source.credit.startsWith('Opinion of the Court');
  const writing=(separate?'my '+source.credit.toLowerCase()+' in ':'')+source.caption;
  // Some excerpts start mid-sentence. Supply the missing subject outside the quote.
  if(source.context && source.context!==',')return 'As I wrote in '+writing+source.context;
  return separate?'In '+writing+', I wrote,':'I wrote in '+writing+',';
}

export function spokenJusticeReply(reply) {
  if(!reply.source)return reply.text;
  const {source}=reply;
  const stop=/[.?!]$/.test(source.quote)?'':'.';
  return writingIntro(source)+' “'+source.quote+'”'+stop+' '+reply.text;
}

export function officialOpinion(link){
  return typeof link==='string' && (/^https:\/\/tile\.loc\.gov\/storage-services\/service\/ll\/usrep\/usrep\d+\/usrep\d+[a-z]?\/usrep\d+[a-z]?\.pdf#page=\d+$/.test(link)
    || /^https:\/\/www\.(?:supremecourt|govinfo)\.gov\/[\w./-]+\.pdf#page=\d+$/.test(link));
}
