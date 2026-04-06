export const rules = [
  {
    id: "R001",
    name: "Hacking (Unauthorized Access and Data Manipulation)",
    conditions: {
      unauthorizedAccess: true,
      dataManipulated: true
    },
    diagnosis: "Unauthorized Computer Access and Alteration",
    lawBasis: {
      law: "RA 10175 (Cybercrime Prevention Act of 2012)",
      sections: ["Section 4(a)", "Section 4(c)"],
      description: "Unauthorized Access and Data Interference"
    },
    explanation:
      "Unauthorized access and data tampering are both present. This aligns with cybercrime provisions on unlawful access and interference.",
    recommendedAction:
      "Preserve logs and screenshots, then report to PNP-ACG or NBI Cybercrime Division."
  },
  {
    id: "R002",
    name: "Estafa or Online Scam",
    conditions: {
      moneyLost: true,
      deception: true,
      notInvestmentRelated: true
    },
    diagnosis: "Estafa (Swindling)",
    lawBasis: {
      law: "Revised Penal Code",
      sections: ["Article 315"],
      description: "Deception resulting in financial loss"
    },
    explanation:
      "The user suffered financial loss due to deception, outside investment-securities context.",
    recommendedAction:
      "Collect transaction proofs, account details, and chat records; file a complaint with authorities and prosecutor's office."
  },
  {
    id: "R003",
    name: "Voyeurism or Revenge Porn",
    conditions: {
      intimateContentShared: true,
      withoutConsent: true
    },
    diagnosis: "Non-consensual sharing of intimate content",
    lawBasis: {
      law: "RA 9995",
      sections: ["Section 4", "Section 5"],
      description: "Anti-Photo and Video Voyeurism"
    },
    explanation:
      "Intimate material appears to have been distributed without consent.",
    recommendedAction:
      "Secure evidence, request immediate takedown on the platform, and report to NBI or PNP cybercrime units."
  },
  {
    id: "R004",
    name: "Online Harassment or Cyberbullying",
    conditions: {
      harassed: true,
      onlinePlatform: true,
      repeated: true
    },
    diagnosis: "Online harassment",
    lawBasis: {
      law: "RA 11313",
      sections: ["Section 4(a)", "Section 4(b)"],
      description: "Gender-based online harassment and abusive conduct"
    },
    explanation:
      "The harassment is online and repeated, which strengthens applicability.",
    recommendedAction:
      "Document timestamps and messages, report to platform moderators, and escalate to law enforcement when threats are serious."
  },
  {
    id: "R005",
    name: "Investment Scam",
    conditions: {
      moneyLost: true,
      investmentRelated: true,
      fraud: true
    },
    diagnosis: "Cyber-enabled investment fraud",
    lawBasis: {
      law: "RA 10175 Sec. 4(b)(2) and Securities Regulation Code",
      sections: ["RA 10175 Sec. 4(b)(2)", "SRC anti-fraud provisions"],
      description: "Online fraudulent investment solicitation"
    },
    explanation:
      "The pattern points to deceptive investment solicitation with financial loss.",
    recommendedAction:
      "Report to SEC and cybercrime authorities, and organize all transaction receipts and promotional claims."
  }
];

export const questions = {
  layer1: [
    {
      id: "q1",
      flag: "unauthorizedAccess",
      question: "Was any account, device, or system accessed without your permission?"
    },
    {
      id: "q2",
      flag: "moneyLost",
      question: "Did you lose money or send money because of what happened?"
    },
    {
      id: "q3",
      flag: "intimateContentShared",
      question: "Were intimate photos or videos shared online without your permission?"
    },
    {
      id: "q4",
      flag: "harassed",
      question: "Are you being harassed, threatened, or bullied online?"
    }
  ],
  layer2: {
    unauthorizedAccess: [
      {
        id: "q1a",
        flag: "dataManipulated",
        question: "Was any file, account data, or information modified, stolen, or deleted?"
      }
    ],
    moneyLost: [
      {
        id: "q2a",
        flag: "deception",
        question: "Did the suspect use false identity, fake promises, or deception?"
      },
      {
        id: "q2b",
        flag: "investmentRelated",
        question: "Was this linked to investment offers such as crypto, forex, stocks, or guaranteed returns?"
      }
    ],
    intimateContentShared: [
      {
        id: "q3a",
        flag: "withoutConsent",
        question: "Were the intimate materials captured or shared without your consent?"
      }
    ],
    harassed: [
      {
        id: "q4a",
        flag: "onlinePlatform",
        question: "Did the harassment occur through social media, chat apps, or online platforms?"
      },
      {
        id: "q4b",
        flag: "repeated",
        question: "Has the harassment happened repeatedly, not just once?"
      }
    ]
  }
};

export const defaultAnswers = () => ({
  unauthorizedAccess: false,
  dataManipulated: false,
  moneyLost: false,
  deception: false,
  investmentRelated: false,
  fraud: false,
  notInvestmentRelated: false,
  intimateContentShared: false,
  withoutConsent: false,
  harassed: false,
  onlinePlatform: false,
  repeated: false
});

export function evaluateRules(userAnswers) {
  const enriched = {
    ...userAnswers,
    notInvestmentRelated: userAnswers.moneyLost && !userAnswers.investmentRelated,
    fraud: userAnswers.moneyLost && userAnswers.deception && userAnswers.investmentRelated
  };

  const matchedRules = rules.filter(rule => {
    return Object.entries(rule.conditions).every(([flag, expected]) => {
      return enriched[flag] === expected;
    });
  });

  return { matchedRules, userAnswers: enriched };
}

export function getLayer2Questions(userAnswers) {
  const list = [];
  if (userAnswers.unauthorizedAccess) {
    list.push(...questions.layer2.unauthorizedAccess);
  }
  if (userAnswers.moneyLost) {
    list.push(...questions.layer2.moneyLost);
  }
  if (userAnswers.intimateContentShared) {
    list.push(...questions.layer2.intimateContentShared);
  }
  if (userAnswers.harassed) {
    list.push(...questions.layer2.harassed);
  }
  return list;
}
