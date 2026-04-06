export function normalizeIncidentText(text) {
  let normalized = (text || "").toLowerCase();

  const replacements = [
    [/\bacct\b/g, "account"],
    [/\ba\/c\b/g, "account"],
    [/\bpwd\b/g, "password"],
    [/\botp\b/g, "one time password"],
    [/\bfb\b/g, "facebook"],
    [/\big\b/g, "instagram"],
    [/\btg\b/g, "telegram"],
    [/\bdm\b/g, "direct message"],
    [/\bpm\b/g, "private message"],
    [/\bg-cash\b/g, "gcash"],
    [/\be-wallet\b/g, "ewallet"],
    [/\blog[-\s]?in\b/g, "login"],
    [/\bacc\b/g, "account"]
  ];

  replacements.forEach(([pattern, replacement]) => {
    normalized = normalized.replace(pattern, replacement);
  });

  normalized = normalized
    .replace(/([!?.,])\1+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return normalized;
}

export function tokenizeText(text) {
  return normalizeIncidentText(text)
    .replace(/[^a-z0-9\s@._-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function collectIncidentSignals(text) {
  const lower = normalizeIncidentText(text);

  const amountMatch = lower.match(/(?:\bphp\s*|\bpesos?\s*|\b₱\s*)(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:pesos?|php)\b/);
  const productMatch = lower.match(/(?:bought|buy|purchased|ordered|purchase of)\s+(?:an?\s+)?([a-z0-9][a-z0-9\s-]{2,40})/);
  const deliveredContentMatch = lower.match(/\bfilled with\s+([a-z0-9][a-z0-9\s-]{1,28})/);
  const expectedFromDeliveryMatch = lower.match(/\binstead of\s+(?:the\s+|an?\s+)?([a-z0-9][a-z0-9\s-]{1,28})/);
  const timelineSnippetMatch = lower.match(/\b(today|yesterday|tonight|last\s+(?:night|week|month)|this\s+(?:morning|afternoon|evening)|around\s+\d{1,2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm)|\d{1,2}[/:.-]\d{1,2}(?:[/:.-]\d{2,4})?)\b/);

  const sanitize = value => (value || "")
    .trim()
    .replace(/\s+(instead|when|after|but|and)\b.*$/, "")
    .replace(/^online\s+/, "");

  return {
    lower,
    amount: (amountMatch && (amountMatch[1] || amountMatch[2] || "").replace(/,/g, "")) || "",
    purchasedItem: sanitize(productMatch ? productMatch[1] : ""),
    deliveredContent: sanitize(deliveredContentMatch ? deliveredContentMatch[1] : ""),
    expectedDeliveryItem: sanitize(expectedFromDeliveryMatch ? expectedFromDeliveryMatch[1] : ""),
    timelineSnippet: timelineSnippetMatch ? timelineSnippetMatch[0] : "",
    hasFinancial: /\b(money|loss|lost|scam|fraud|paid|sent|transfer|refund)\b/.test(lower),
    hasTransfer: /\bsent\b|\btransfer(red)?\b|\bpaid\b|\blost money\b/.test(lower),
    hasRecipientAccount: /\b(account number|account no|gcash|bank account|wallet|ewallet)\b/.test(lower),
    hasDeliveryContext: /\b(parcel|package|delivery|arrived|delivered)\b/.test(lower),
    hasDeliveryArrived: /\b(parcel|package).*(arrived|delivered)\b|\b(arrived|delivered).*(parcel|package)\b/.test(lower),
    hasDeliveryMismatch: /\b(instead of|wrong item|filled with|empty box|fake item|stones?)\b/.test(lower),
    hasUnauthorizedAccess: /\bunauthorized\b|\blogin\b|\bhacked\b|\baccess\b|\bcompromised\b|\bbreach\b|\baccount takeover\b/.test(lower),
    hasPasswordChange: /\b(password|passcode).*(changed|reset)\b|\bchanged.*password\b/.test(lower),
    hasEmailChange: /\b(email).*(changed|replaced|updated)\b|\bchanged.*email\b/.test(lower),
    hasDeception: /\bfake\b|\bpretend\b|\bdeceiv(ed|e)?\b|\bimpersonat/.test(lower),
    hasHarassment: /\bharass|harassed|harassment|threat|threatened|bully|bullied|bashing|abuse|stalk|blackmail|intimidate|humiliate|shame|mock|mocking/.test(lower),
    hasIntimate: /\bintimate|nude|private (photo|video)|without consent|leak|sex video|sex photo|explicit/.test(lower),
    hasOnlineChannel: /\b(chat|message|post|social|online|website|web|internet|app|facebook|instagram|telegram|messenger)\b/.test(lower),
    hasEvidenceHint: /\b(screenshot|screen record|screen recording|receipt|invoice|order id|order number|tracking number|reference|reference number|transaction id|transaction history|chat log|email thread|url|link|device log|audit log|bank statement)\b/.test(lower),
    hasTimelineHint: /\b(today|yesterday|tonight|last\s+(night|week|month)|this\s+(morning|afternoon|evening)|around\s+\d{1,2}|january|february|march|april|may|june|july|august|september|october|november|december|mon|tue|wed|thu|fri|sat|sun|date)\b|\b\d{1,2}[/:.-]\d{1,2}(?:[/:.-]\d{2,4})?\b/.test(lower),
    hasImpactHint: /\b(loss|lost|damage|distress|fear|threat|harm)\b/.test(lower)
  };
}

export function looksLikeIncidentNarrative(text) {
  const lower = normalizeIncidentText(text);
  const signals = collectIncidentSignals(text);
  const hasNarrativeMarkers = /\b(i|my|me|we|our|happened|was|were|got|lost|sent|paid|hacked|scammed|bullied|threatened|leaked)\b/.test(lower);

  return (
    hasNarrativeMarkers ||
    signals.hasFinancial ||
    signals.hasTransfer ||
    signals.hasRecipientAccount ||
    signals.hasDeliveryContext ||
    signals.hasUnauthorizedAccess ||
    signals.hasPasswordChange ||
    signals.hasEmailChange ||
    signals.hasDeception ||
    signals.hasHarassment ||
    signals.hasIntimate ||
    signals.hasImpactHint
  );
}
