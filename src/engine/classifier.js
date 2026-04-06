import { normalizeIncidentText, collectIncidentSignals } from "./parser.js";

export function classifyIncident(tokens, lowerText) {
  const hasAny = words => words.some(word => tokens.includes(word) || lowerText.includes(word));
  const scoreWords = words => words.reduce((score, word) => {
    if (word.includes(" ")) {
      return lowerText.includes(word) ? score + 1 : score;
    }
    return tokens.includes(word) ? score + 1 : score;
  }, 0);

  const profiles = [
    {
      name: "Hacking / Unauthorized Access",
      strong: ["hacked", "unauthorized", "breach", "compromised", "account takeover"],
      weak: ["login", "password", "email", "account", "access", "one time password", "otp"],
      threshold: 2
    },
    {
      name: "Scam / Estafa",
      strong: ["scam", "fraud", "swindle", "deceived", "bogus", "fake seller"],
      weak: ["money", "sent", "transfer", "paid", "refund", "gcash", "bank", "account number", "wallet"],
      threshold: 3
    },
    {
      name: "Investment Scam",
      strong: ["investment", "crypto", "forex", "ponzi", "trading platform", "guaranteed return"],
      weak: ["returns", "profit", "capital", "earnings"],
      threshold: 2
    },
    {
      name: "Online Harassment",
      strong: ["harass", "threat", "bully", "bullied", "bashing", "stalk", "blackmail"],
      weak: ["abuse", "intimidate", "humiliate", "shame", "mock", "mocking", "bash"],
      threshold: 2
    },
    {
      name: "Voyeurism / Revenge Porn",
      strong: ["private video", "private photo", "nude", "intimate", "revenge porn", "without consent", "leak"],
      weak: ["explicit", "sex video", "sex photo"],
      threshold: 2
    }
  ];

  const categories = profiles
    .filter(profile => {
      const score = scoreWords(profile.strong) * 2 + scoreWords(profile.weak);
      return score >= profile.threshold;
    })
    .map(profile => profile.name);

  if (hasAny(["scam", "fraud"]) && !categories.includes("Scam / Estafa")) {
    categories.push("Scam / Estafa");
  }
  if (hasAny(["hack", "hacked", "access", "login", "password", "email", "account"]) && !categories.includes("Hacking / Unauthorized Access")) {
    categories.push("Hacking / Unauthorized Access");
  }
  if (hasAny(["bully", "bullied", "bashing", "harass", "harassed", "harassment", "threat", "threatened", "stalk", "mock", "mocking"]) && !categories.includes("Online Harassment")) {
    categories.push("Online Harassment");
  }

  if (!categories.length) {
    categories.push("General cybercrime concern (needs clarification)");
  }

  return categories;
}

function scoreCueSet(lower, strong = [], weak = []) {
  const strongScore = strong.reduce((score, pattern) => score + (pattern.test(lower) ? 2 : 0), 0);
  const weakScore = weak.reduce((score, pattern) => score + (pattern.test(lower) ? 1 : 0), 0);
  return strongScore + weakScore;
}

export function extractHackingSubtypes(text) {
  const lower = normalizeIncidentText(text);
  const signals = collectIncidentSignals(text);
  const subtypes = [];

  const addSubtype = subtype => {
    if (!subtypes.includes(subtype)) {
      subtypes.push(subtype);
    }
  };

  if (signals.hasUnauthorizedAccess || signals.hasPasswordChange || signals.hasEmailChange || /\b(account takeover|locked out|cannot login|can't login)\b/.test(lower)) {
    addSubtype("Account Takeover / Unauthorized Access");
  }

  if (/\b(deleted|modified|altered|encrypted|stolen data|data leak|data breach|ransomware)\b/.test(lower)) {
    addSubtype("Data Interference or Exfiltration");
  }

  if (/\b(ransom|extort|extortion|pay or else|pay us|bitcoin payment|release data|leak your data)\b/.test(lower)) {
    addSubtype("Ransom or Cyber Extortion");
  }

  if (/\b(company|business|office|employee|client data|server|database|admin panel|corporate)\b/.test(lower)) {
    addSubtype("Business System Compromise");
  }

  if (/\b(used my account|messaged my contacts|posted from my account|impersonated me|pretended to be me)\b/.test(lower)) {
    addSubtype("Identity Abuse via Compromised Account");
  }

  return subtypes.slice(0, 4);
}

export function extractScamSubtypes(text) {
  const lower = normalizeIncidentText(text);
  const signals = collectIncidentSignals(text);
  const subtypes = [];

  const addSubtype = subtype => {
    if (!subtypes.includes(subtype)) {
      subtypes.push(subtype);
    }
  };

  const nonDeliveryScore = scoreCueSet(
    lower,
    [/\b(fake seller|bogus seller|did not deliver|non delivery|no delivery|item not received)\b/],
    [/\b(parcel|delivery|ordered|purchase)\b/]
  );
  if (nonDeliveryScore >= 2) {
    addSubtype("Fake Seller or Non-Delivery");
  }

  const misrepresentationScore = scoreCueSet(
    lower,
    [/\b(wrong item|counterfeit|fake product|misrepresented)\b/],
    [/\b(instead of|not as described|different item)\b/]
  ) + (signals.hasDeliveryMismatch ? 1 : 0);
  if (misrepresentationScore >= 2) {
    addSubtype("Wrong Item or Misrepresentation");
  }

  const advanceFeeScore = scoreCueSet(
    lower,
    [/\b(down payment|reservation fee|processing fee|advance payment|pay first)\b/],
    [/\b(fee|deposit|reserve)\b/]
  );
  if (advanceFeeScore >= 2) {
    addSubtype("Advance-Fee Fraud");
  }

  const diversionScore = scoreCueSet(
    lower,
    [/\b(diverted payment|wrong account|different account|account changed)\b/],
    [/\b(wallet|gcash|bank account|account number)\b/]
  ) + (signals.hasRecipientAccount ? 1 : 0);
  if (diversionScore >= 2) {
    addSubtype("Account or Wallet Diversion");
  }

  const refundScore = scoreCueSet(
    lower,
    [/\b(refund scam|refund processing|chargeback scam|refund not received)\b/],
    [/\b(refund|chargeback)\b/]
  );
  if (refundScore >= 2) {
    addSubtype("Refund Scam Pattern");
  }

  return subtypes.slice(0, 4);
}

export function extractInvestmentScamSubtypes(text) {
  const lower = normalizeIncidentText(text);
  const subtypes = [];

  const addSubtype = subtype => {
    if (!subtypes.includes(subtype)) {
      subtypes.push(subtype);
    }
  };

  const guaranteedReturnScore = scoreCueSet(
    lower,
    [/\b(guaranteed return|sure profit|risk free return|fixed daily income)\b/],
    [/\b(return|profit|earn daily)\b/]
  );
  if (guaranteedReturnScore >= 2) {
    addSubtype("Guaranteed-Return Scheme");
  }

  const ponziRecruitmentScore = scoreCueSet(
    lower,
    [/\b(ponzi|recruit|invite others|referral bonus|network earnings)\b/],
    [/\b(referral|invite|team earnings)\b/]
  );
  if (ponziRecruitmentScore >= 2) {
    addSubtype("Ponzi or Recruitment Pattern");
  }

  const fakePlatformScore = scoreCueSet(
    lower,
    [/\b(fake platform|trading app|investment website|dashboard balance only)\b/],
    [/\b(platform|dashboard|trading)\b/]
  );
  if (fakePlatformScore >= 2) {
    addSubtype("Fake Investment Platform");
  }

  const blockedWithdrawalScore = scoreCueSet(
    lower,
    [/\b(cannot withdraw|withdrawal blocked|frozen withdrawal|need more deposit to withdraw)\b/],
    [/\b(withdraw|withdrawal|frozen funds)\b/]
  );
  if (blockedWithdrawalScore >= 2) {
    addSubtype("Blocked Withdrawal Pattern");
  }

  const advisorBrokerScore = scoreCueSet(
    lower,
    [/\b(fake advisor|fake broker|impersonated broker|investment coach scam)\b/],
    [/\b(advisor|broker|coach)\b/]
  );
  if (advisorBrokerScore >= 2) {
    addSubtype("Impersonated Advisor or Broker");
  }

  return subtypes.slice(0, 4);
}

export function extractHarassmentSubtypes(text) {
  const lower = normalizeIncidentText(text);
  const subtypes = [];

  const addSubtype = subtype => {
    if (!subtypes.includes(subtype)) {
      subtypes.push(subtype);
    }
  };

  const repeatedScore = scoreCueSet(
    lower,
    [/\b(repeated|every day|every night|many times|ongoing|continuous)\b/],
    [/\b(always|again and again|nonstop)\b/]
  );
  if (repeatedScore >= 2) {
    addSubtype("Repeated Cyberbullying");
  }

  const threatScore = scoreCueSet(
    lower,
    [/\b(threat|threatened|intimidate|harm you|kill|attack)\b/],
    [/\b(or else|warning you|i will)\b/]
  );
  if (threatScore >= 2) {
    addSubtype("Threat or Intimidation");
  }

  const doxxingScore = scoreCueSet(
    lower,
    [/\b(address|phone number|personal info|doxx|doxxing|family details)\b/],
    [/\b(exposed my details|posted my information)\b/]
  );
  if (doxxingScore >= 2) {
    addSubtype("Doxxing or Privacy Exposure");
  }

  const defamationScore = scoreCueSet(
    lower,
    [/\b(bashing|defame|defamation|smear|public shaming|ruin my business)\b/],
    [/\b(bashing me|damage my reputation|ruin reputation)\b/]
  );
  if (defamationScore >= 2) {
    addSubtype("Defamation-Style Bashing");
  }

  const stalkingScore = scoreCueSet(
    lower,
    [/\b(stalk|follow me|watching me|track me)\b/],
    [/\b(monitored me|keeps following)\b/]
  );
  if (stalkingScore >= 2) {
    addSubtype("Stalking or Targeted Abuse");
  }

  return subtypes.slice(0, 4);
}

export function extractVoyeurismSubtypes(text) {
  const lower = normalizeIncidentText(text);
  const subtypes = [];

  const addSubtype = subtype => {
    if (!subtypes.includes(subtype)) {
      subtypes.push(subtype);
    }
  };

  const nonConsentShareScore = scoreCueSet(
    lower,
    [/\b(shared without consent|posted without consent|leaked my|uploaded my private)\b/],
    [/\b(without consent|without permission)\b/]
  );
  if (nonConsentShareScore >= 2) {
    addSubtype("Non-Consensual Sharing");
  }

  const recordingScore = scoreCueSet(
    lower,
    [/\b(recorded me|secretly recorded|hidden camera|captured without consent)\b/],
    [/\b(recorded|captured)\b/]
  );
  if (recordingScore >= 2) {
    addSubtype("Recording Without Consent");
  }

  const leakThreatScore = scoreCueSet(
    lower,
    [/\b(threat to leak|will leak|leak your video|leak your photos|send money or i post)\b/],
    [/\b(leak|post your video|post your photos)\b/]
  );
  if (leakThreatScore >= 2) {
    addSubtype("Threat to Leak Intimate Content");
  }

  const redistributionScore = scoreCueSet(
    lower,
    [/\b(reposted|redistributed|shared to many groups|viral spread)\b/],
    [/\b(reposted|forwarded|reshared)\b/]
  );
  if (redistributionScore >= 2) {
    addSubtype("Repost or Distribution Escalation");
  }

  const intimateExtortionScore = scoreCueSet(
    lower,
    [/\b(extort|blackmail|pay me or i post|pay to delete)\b/],
    [/\b(pay me|give money or)\b/]
  );
  if (intimateExtortionScore >= 2) {
    addSubtype("Intimate-Content Extortion");
  }

  return subtypes.slice(0, 4);
}
