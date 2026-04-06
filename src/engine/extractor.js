import { collectIncidentSignals, normalizeIncidentText, tokenizeText } from "./parser.js";
import {
  classifyIncident,
  extractHackingSubtypes,
  extractScamSubtypes,
  extractInvestmentScamSubtypes,
  extractHarassmentSubtypes,
  extractVoyeurismSubtypes
} from "./classifier.js";

export function extractDetailPoints(text) {
  const signals = collectIncidentSignals(text);
  const details = [];
  const seen = new Set();

  const addDetail = detail => {
    const normalized = detail.trim();
    if (!normalized || normalized.length > 100 || seen.has(normalized)) {
      return;
    }
    seen.add(normalized);
    details.push(normalized);
  };

  if (signals.amount) {
    addDetail("Financial angle: alleged amount involved is PHP " + signals.amount);
  }
  if (signals.hasTransfer || signals.hasFinancial) {
    addDetail("Financial angle: alleged transfer/payment or monetary loss");
  }
  if (signals.hasRecipientAccount) {
    addDetail("Financial angle: recipient account/wallet details are referenced");
  }

  if (signals.purchasedItem.length >= 3) {
    addDetail("Transaction angle: alleged item/service involved is " + signals.purchasedItem);
  }
  if (signals.hasDeliveryContext) {
    addDetail("Transaction angle: delivery/parcel process is part of the report");
  }
  if (signals.hasDeliveryArrived) {
    addDetail("Transaction angle: delivery status indicates parcel/package arrived");
  }
  if (signals.deliveredContent.length >= 2) {
    addDetail("Transaction angle: stated delivered content is " + signals.deliveredContent);
  }
  if (signals.expectedDeliveryItem.length >= 2) {
    addDetail("Transaction angle: expected delivered item is " + signals.expectedDeliveryItem);
  }
  if (signals.hasDeliveryMismatch) {
    addDetail("Transaction angle: alleged mismatch between expected and delivered item");
  }

  if (signals.hasUnauthorizedAccess) {
    addDetail("Access angle: alleged unauthorized login/account access");
  }
  if (signals.hasPasswordChange) {
    addDetail("Access angle: alleged password reset or change");
  }
  if (signals.hasEmailChange) {
    addDetail("Access angle: alleged email/account profile update");
  }

  if (signals.hasDeception) {
    addDetail("Communication angle: alleged deception or impersonation tactic");
  }
  if (signals.hasHarassment) {
    addDetail("Communication angle: alleged harassment/threat/abusive behavior");
  }
  if (signals.hasIntimate) {
    addDetail("Communication angle: alleged non-consensual intimate content sharing");
  }
  if (signals.hasOnlineChannel) {
    addDetail("Communication angle: online platform/channel is mentioned");
  }

  if (signals.timelineSnippet) {
    addDetail("Timeline angle: stated time reference is " + signals.timelineSnippet);
  }

  if (signals.hasEvidenceHint) {
    addDetail("Evidence angle: potential digital evidence is referenced");
  }

  if (signals.hasImpactHint || signals.hasFinancial || signals.hasHarassment) {
    addDetail("Impact angle: potential harm or loss is indicated");
  }

  if (!details.length) {
    addDetail("Initial allegations captured; additional facts are needed for legal triage");
  }

  return details.slice(0, 7);
}

export function extractMissingFacts(text, context = {}) {
  const signals = collectIncidentSignals(text);
  const missing = [];
  const categories = context.categories || [];
  const hackingSubtypes = context.hackingSubtypes || [];
  const scamSubtypes = context.scamSubtypes || [];
  const investmentScamSubtypes = context.investmentScamSubtypes || [];
  const harassmentSubtypes = context.harassmentSubtypes || [];
  const voyeurismSubtypes = context.voyeurismSubtypes || [];

  const addMissing = item => {
    if (!missing.includes(item)) {
      missing.push(item);
    }
  };

  if (!signals.hasEvidenceHint) {
    addMissing("Available evidence for your records (screenshots, receipts, chat logs, references) - no upload needed in this chat");
  }

  if (categories.includes("Hacking / Unauthorized Access")) {
    if (!/\b(phishing|malware|sim swap|stolen session|credential stuffing|otp)\b/.test(signals.lower)) {
      addMissing("Hacking detail: suspected access method (phishing link, malware, SIM swap, OTP theft, etc.)");
    }
    if (!signals.hasTimelineHint) {
      addMissing("Hacking detail: when unauthorized access was first detected");
    }
    if (!/\b(recovered|locked|reset|2fa|mfa|two factor)\b/.test(signals.lower)) {
      addMissing("Hacking detail: current account status and recovery steps already done");
    }
  }

  if (hackingSubtypes.includes("Account Takeover / Unauthorized Access")) {
    if (!/\b(password|passcode|otp|login|email|device)\b/.test(signals.lower)) {
      addMissing("Hacking subtype detail: which login credential or device was affected");
    }
  }

  if (hackingSubtypes.includes("Data Interference or Exfiltration")) {
    if (!/\b(file|folder|database|photo|video|message|contact|record|data)\b/.test(signals.lower)) {
      addMissing("Hacking subtype detail: what file, data, or information was changed, stolen, or deleted");
    }
  }

  if (hackingSubtypes.includes("Ransom or Cyber Extortion")) {
    if (!/\b(pay|bitcoin|crypto|deadline|release|leak|restore)\b/.test(signals.lower)) {
      addMissing("Hacking subtype detail: ransom demand, deadline, or payment instruction");
    }
  }

  if (categories.includes("Scam / Estafa")) {
    if (!/\b(promised|offer|advertised|as described|instead of|wrong item)\b/.test(signals.lower)) {
      addMissing("Scam detail: what was promised versus what actually happened");
    }
    if (!/\b(seller|profile|username|contact|phone number)\b/.test(signals.lower)) {
      addMissing("Scam detail: suspect profile/account identifier");
    }
    if (!/\b(payment|transfer|gcash|bank|wallet)\b/.test(signals.lower)) {
      addMissing("Scam detail: payment channel used and transaction trail");
    }
  }

  if (scamSubtypes.includes("Fake Seller or Non-Delivery")) {
    if (!/\b(order|parcel|delivery|tracking|shipment|courier|package)\b/.test(signals.lower)) {
      addMissing("Scam subtype detail: order, delivery, or shipment reference");
    }
  }

  if (scamSubtypes.includes("Wrong Item or Misrepresentation")) {
    if (!signals.hasDeliveryMismatch) {
      addMissing("Scam subtype detail: what item was expected versus what was received");
    }
  }

  if (scamSubtypes.includes("Advance-Fee Fraud")) {
    if (!/\b(fee|deposit|reservation|processing|advance)\b/.test(signals.lower)) {
      addMissing("Scam subtype detail: which fee or deposit was requested upfront");
    }
  }

  if (categories.includes("Investment Scam")) {
    if (!/\b(return|roi|profit|guaranteed|earnings)\b/.test(signals.lower)) {
      addMissing("Investment detail: promised return/risk claim");
    }
    if (!/\b(withdraw|withdrawal|frozen|blocked)\b/.test(signals.lower)) {
      addMissing("Investment detail: withdrawal attempt result and platform response");
    }
    if (!/\b(sec|registered|licensed|broker)\b/.test(signals.lower)) {
      addMissing("Investment detail: whether platform/broker appeared SEC-registered");
    }
  }

  if (investmentScamSubtypes.includes("Guaranteed-Return Scheme")) {
    if (!/\b(daily|weekly|monthly|fixed|guaranteed|percent|roi)\b/.test(signals.lower)) {
      addMissing("Investment subtype detail: exact return rate or payout promise");
    }
  }

  if (investmentScamSubtypes.includes("Blocked Withdrawal Pattern")) {
    if (!/\b(withdraw|withdrawal|frozen|blocked|unlock|release)\b/.test(signals.lower)) {
      addMissing("Investment subtype detail: what message or reason was given for blocking withdrawal");
    }
  }

  if (categories.includes("Online Harassment")) {
    if (!/\b(public|comment|post|group|private message|dm)\b/.test(signals.lower)) {
      addMissing("Harassment detail: whether abuse was public posts/comments or private messages");
    }
    if (!/\b(known|anonymous|dummy|fake account|identity)\b/.test(signals.lower)) {
      addMissing("Harassment detail: whether offender identity is known or anonymous");
    }
    if (!/\b(repeated|ongoing|single|once)\b/.test(signals.lower)) {
      addMissing("Harassment detail: whether incidents are one-time or ongoing");
    }
  }

  if (harassmentSubtypes.includes("Threat or Intimidation")) {
    if (!/\b(threat|kill|harm|attack|or else|warning)\b/.test(signals.lower)) {
      addMissing("Harassment subtype detail: exact threat or intimidation wording");
    }
  }

  if (harassmentSubtypes.includes("Doxxing or Privacy Exposure")) {
    if (!/\b(address|phone|email|family|work|private info|personal data)\b/.test(signals.lower)) {
      addMissing("Harassment subtype detail: what personal information was exposed");
    }
  }

  if (categories.includes("Voyeurism / Revenge Porn")) {
    if (!/\b(recorded|captured|stolen|obtained)\b/.test(signals.lower)) {
      addMissing("Voyeurism detail: how the intimate content was obtained");
    }
    if (!/\b(posted|uploaded|reposted|shared|threat)\b/.test(signals.lower)) {
      addMissing("Voyeurism detail: whether content was already posted or only threatened");
    }
    if (!/\b(ex|partner|known|stranger|relationship)\b/.test(signals.lower)) {
      addMissing("Voyeurism detail: relationship to the person distributing or threatening");
    }
  }

  if (voyeurismSubtypes.includes("Threat to Leak Intimate Content")) {
    if (!/\b(leak|post|send|pay|delete|release)\b/.test(signals.lower)) {
      addMissing("Voyeurism subtype detail: exact leak threat or extortion demand");
    }
  }

  if (voyeurismSubtypes.includes("Recording Without Consent")) {
    if (!/\b(recorded|camera|hidden|secretly|captured)\b/.test(signals.lower)) {
      addMissing("Voyeurism subtype detail: how the content was recorded without consent");
    }
  }

  if ((signals.hasFinancial || signals.hasTransfer) && !signals.amount) {
    addMissing("Exact amount involved (with currency)");
  }
  if ((signals.hasFinancial || signals.hasTransfer) && !signals.hasRecipientAccount) {
    addMissing("Recipient account/wallet identifier");
  }
  if (signals.hasDeliveryContext && !signals.expectedDeliveryItem) {
    addMissing("Expected item/service in the transaction");
  }
  if ((signals.hasUnauthorizedAccess || signals.hasPasswordChange || signals.hasEmailChange) && !signals.hasTimelineHint) {
    addMissing("Approximate date/time when access incident occurred");
  }
  if ((signals.hasDeception || signals.hasHarassment || signals.hasIntimate) && !signals.hasOnlineChannel) {
    addMissing("Platform/app/channel where incident occurred");
  }

  if (!/\b(consent|permission|authorized|allowed|without permission|without consent)\b/.test(signals.lower)) {
    addMissing("Consent or authorization status");
  }

  if (!/\b(fake|pretend|impersonat|copied account|cloned account|fake profile|alias)\b/.test(signals.lower)) {
    addMissing("Possible identity or impersonation angle");
  }

  if (!/\b(extort|blackmail|threaten|threatened|pay up|or else|expose|release)\b/.test(signals.lower)) {
    addMissing("Possible extortion or blackmail angle");
  }

  if (!/\b(address|home address|phone number|workplace|family|doxx|doxxing|private info|personal data)\b/.test(signals.lower)) {
    addMissing("Possible privacy breach or doxxing angle");
  }

  if (!/\b(screenshot|screen record|screen recording|receipt|invoice|order id|order number|tracking number|reference|reference number|transaction id|transaction history|chat log|email thread|url|link|device log|audit log|bank statement|photo|video|message history)\b/.test(signals.lower)) {
    addMissing("Evidence trail and records (for preservation outside this text-only chat)");
  }

  if (!/\b(one time password|otp|sim swap|malware|phishing|account takeover|device|phone|email|cloud)\b/.test(signals.lower)) {
    addMissing("Device or account compromise details");
  }

  if (!/\b(single|once|repeated|repeat|ongoing|continuous|many times|multiple times)\b/.test(signals.lower)) {
    addMissing("Whether the incident is repeated or ongoing");
  }

  if (!/\b(minor|child|underage|elderly|vulnerable)\b/.test(signals.lower)) {
    addMissing("Whether a vulnerable person is involved");
  }

  if (!/\b(local|outside the country|overseas|international|cross-border|foreign)\b/.test(signals.lower)) {
    addMissing("Any local or cross-border jurisdiction clue");
  }

  return missing.slice(0, 5);
}

export function extractKeyPoints(text) {
  const normalized = normalizeIncidentText(text);
  if (!normalized) {
    return {
      categories: ["General cybercrime concern (needs clarification)"],
      details: [],
      missingFacts: [],
      hackingSubtypes: [],
      scamSubtypes: [],
      investmentScamSubtypes: [],
      harassmentSubtypes: [],
      voyeurismSubtypes: []
    };
  }

  const tokens = tokenizeText(normalized);
  const lower = normalized.toLowerCase();
  const categories = classifyIncident(tokens, lower);
  const isHackingCategory = categories.includes("Hacking / Unauthorized Access");
  const isScamCategory = categories.includes("Scam / Estafa");
  const isInvestmentScamCategory = categories.includes("Investment Scam");
  const isHarassmentCategory = categories.includes("Online Harassment");
  const isVoyeurismCategory = categories.includes("Voyeurism / Revenge Porn");
  const hackingSubtypes = isHackingCategory ? extractHackingSubtypes(normalized) : [];
  const scamSubtypes = isScamCategory ? extractScamSubtypes(normalized) : [];
  const investmentScamSubtypes = isInvestmentScamCategory ? extractInvestmentScamSubtypes(normalized) : [];
  const harassmentSubtypes = isHarassmentCategory ? extractHarassmentSubtypes(normalized) : [];
  const voyeurismSubtypes = isVoyeurismCategory ? extractVoyeurismSubtypes(normalized) : [];

  return {
    categories,
    details: extractDetailPoints(normalized),
    missingFacts: extractMissingFacts(normalized, {
      categories,
      hackingSubtypes,
      scamSubtypes,
      investmentScamSubtypes,
      harassmentSubtypes,
      voyeurismSubtypes
    }),
    hackingSubtypes,
    scamSubtypes,
    investmentScamSubtypes,
    harassmentSubtypes,
    voyeurismSubtypes
  };
}
