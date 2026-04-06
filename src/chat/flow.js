import { questions, defaultAnswers, evaluateRules, getLayer2Questions } from "../engine/rules.js";
import { extractKeyPoints } from "../engine/extractor.js";
import { looksLikeIncidentNarrative } from "../engine/parser.js";
import { authorityContactsHtml, capabilityBullets } from "../shared/constants.js";
import { buildBulletList, buildCapabilityHtml, escapeHtml, isHelpInquiry } from "../shared/helpers.js";

const PHASE_TRANSITIONS = {
  incident: ["confirm", "edit_incident", "incident"],
  confirm: ["triage", "edit_incident", "confirm"],
  edit_incident: ["confirm"],
  triage: ["drilldown", "incident"],
  drilldown: ["results", "incident"],
  results: ["incident"]
};

const CONDITION_LABELS = {
  unauthorizedAccess: "Account, device, or system access was done without permission.",
  dataManipulated: "A file, account record, or other data was modified, stolen, or deleted.",
  moneyLost: "Money was lost or sent because of the incident.",
  deception: "False identity, fake promises, or other deception was used.",
  notInvestmentRelated: "The incident was not tied to an investment offer.",
  intimateContentShared: "Intimate photos or videos were shared online.",
  withoutConsent: "The intimate content was shared without consent.",
  harassed: "Harassment, threats, or bullying were reported online.",
  onlinePlatform: "The harassment happened through a social media or chat platform.",
  repeated: "The harassment happened more than once.",
  investmentRelated: "The incident involved an investment offer such as crypto, forex, stocks, or guaranteed returns.",
  fraud: "Financial loss, deception, and an investment-related offer appeared together."
};

function describeCondition(flag, expected) {
  const label = CONDITION_LABELS[flag];
  if (!label) {
    return flag + " is " + (expected ? "true" : "false");
  }

  if (expected === false) {
    return "It was not the case that " + label.charAt(0).toLowerCase() + label.slice(1);
  }

  return label;
}

function buildMatchedConditionsHtml(conditions) {
  const items = Object.entries(conditions).map(([flag, expected]) => describeCondition(flag, expected));
  return "<strong>This is matched to the case because of the following:</strong>" + buildBulletList(items);
}

function buildConfirmationHtml(extracted) {
  const categoryHtml =
    "<ul>" + extracted.categories.map(c => "<li>" + escapeHtml(c) + "</li>").join("") + "</ul>";

  const hackingSubtypeHtml = extracted.hackingSubtypes && extracted.hackingSubtypes.length
    ? "<strong>Hacking subtype(s) noted:</strong>" +
      "<ul>" + extracted.hackingSubtypes.map(s => "<li>" + escapeHtml(s) + "</li>").join("") + "</ul>"
    : "";

  const scamSubtypeHtml = extracted.scamSubtypes && extracted.scamSubtypes.length
    ? "<strong>Scam/Estafa subtype(s) noted:</strong>" +
      "<ul>" + extracted.scamSubtypes.map(s => "<li>" + escapeHtml(s) + "</li>").join("") + "</ul>"
    : "";

  const investmentSubtypeHtml = extracted.investmentScamSubtypes && extracted.investmentScamSubtypes.length
    ? "<strong>Investment scam subtype(s) noted:</strong>" +
      "<ul>" + extracted.investmentScamSubtypes.map(s => "<li>" + escapeHtml(s) + "</li>").join("") + "</ul>"
    : "";

  const harassmentSubtypeHtml = extracted.harassmentSubtypes && extracted.harassmentSubtypes.length
    ? "<strong>Harassment subtype(s) noted:</strong>" +
      "<ul>" + extracted.harassmentSubtypes.map(s => "<li>" + escapeHtml(s) + "</li>").join("") + "</ul>"
    : "";

  const voyeurismSubtypeHtml = extracted.voyeurismSubtypes && extracted.voyeurismSubtypes.length
    ? "<strong>Voyeurism subtype(s) noted:</strong>" +
      "<ul>" + extracted.voyeurismSubtypes.map(s => "<li>" + escapeHtml(s) + "</li>").join("") + "</ul>"
    : "";

  const detailHtml = extracted.details.length
    ? "<ul>" + extracted.details.map(d => "<li>" + escapeHtml(d) + "</li>").join("") + "</ul>"
    : "<p>No specific incident details detected yet.</p>";

  const missingHtml = extracted.missingFacts && extracted.missingFacts.length
    ? "<strong>To classify accurately, please add:</strong>" +
      "<ul>" + extracted.missingFacts.slice(0, 3).map(m => "<li>" + escapeHtml(m) + "</li>").join("") + "</ul>"
    : "";

  return (
    '<div class="rule-card">' +
    "<strong>Potential classification(s):</strong>" +
    categoryHtml +
    hackingSubtypeHtml +
    scamSubtypeHtml +
    investmentSubtypeHtml +
    harassmentSubtypeHtml +
    voyeurismSubtypeHtml +
    "<strong>Incident details noted:</strong>" +
    detailHtml +
    missingHtml +
    "</div>"
  );
}

function getHelpTopicResponse(topic) {
  if (topic === "hacking") {
    return {
      title: "For hacking or unauthorized access, I can help with:",
      items: [
        "Identifying unauthorized login or account access",
        "Noting password or email changes",
        "Checking for device, file, or data manipulation",
        "Guiding you on preserving evidence for reporting (text-only chat; no file upload)"
      ]
    };
  }

  if (topic === "scam") {
    return {
      title: "For online scams or estafa, I can help with:",
      items: [
        "Identifying money sent, lost, or transferred",
        "Checking for deception, fake identities, or false promises",
        "Capturing account, wallet, or transaction details",
        "Guiding you on receipts and chat evidence"
      ]
    };
  }

  if (topic === "investment") {
    return {
      title: "For investment scams, I can help with:",
      items: [
        "Spotting crypto, forex, or guaranteed-return claims",
        "Noting transfer amounts and recipient details",
        "Separating investment fraud from ordinary estafa",
        "Guiding you on promotional claims and receipts"
      ]
    };
  }

  if (topic === "harassment") {
    return {
      title: "For online harassment or cyberbullying, I can help with:",
      items: [
        "Identifying threats, bullying, stalking, or abuse",
        "Checking the platform or app used",
        "Noting whether it happened repeatedly",
        "Guiding you on messages and timestamps to save"
      ]
    };
  }

  if (topic === "voyeurism") {
    return {
      title: "For non-consensual sharing of intimate content, I can help with:",
      items: [
        "Identifying private photos or videos shared without consent",
        "Checking whether content was leaked or reposted",
        "Noting the platform or group where it happened",
        "Guiding you on preserving screenshots and takedown records (text-only chat; no file upload)"
      ]
    };
  }

  return {
    title: "Here is what I can help with:",
    items: capabilityBullets
  };
}

export function createChatController({ state, render, hooks }) {
  let typingTaskToken = 0;

  function transitionTo(nextPhase, opts = {}) {
    const allowed = PHASE_TRANSITIONS[state.phase] || [];
    if (opts.force || allowed.includes(nextPhase)) {
      state.phase = nextPhase;
      return true;
    }
    return false;
  }

  function setTyping(on) {
    state.typing = on;
    render();
  }

  function withTyping(task, delay = 380) {
    const token = ++typingTaskToken;
    setTyping(true);
    window.setTimeout(() => {
      if (token !== typingTaskToken) {
        return;
      }
      setTyping(false);
      task();
    }, delay);
  }

  function cancelPendingTypingTask() {
    typingTaskToken += 1;
    if (state.typing) {
      setTyping(false);
    }
  }

  function scrollMessageIntoView(index) {
    window.setTimeout(() => {
      const row = document.querySelector('[data-message-index="' + index + '"]');
      if (row) {
        row.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }, 0);
  }

  function botMessage(text, options = null, html = "") {
    state.messages.push({ sender: "bot", text, options, html });
    render();
    return state.messages.length - 1;
  }

  function userMessage(text, kind = null) {
    state.messages.push({ sender: "user", text, kind });
    render();
    return state.messages.length - 1;
  }

  function findLatestIncidentMessageIndex() {
    for (let i = state.messages.length - 1; i >= 0; i--) {
      if (state.messages[i].kind === "incident") {
        return i;
      }
    }
    return -1;
  }

  function askQuestion(questionObj) {
    state.pendingQuestion = questionObj;
    const options = [
      { label: "Yes", value: true },
      { label: "No", value: false }
    ];

    const questionMessage = {
      sender: "bot",
      text: questionObj.question,
      options,
      html: ""
    };

    if (state.pendingQuestionMessageIndex >= 0 && state.pendingQuestionMessageIndex < state.messages.length) {
      state.messages[state.pendingQuestionMessageIndex] = questionMessage;
      render();
      return;
    }

    state.pendingQuestionMessageIndex = botMessage(questionObj.question, options);
  }

  function toggleAnswerFromResponse(messageIndex) {
    if (state.answerHistory.length === 0 || messageIndex < 0) {
      return;
    }

    const targetHistoryEntry = state.answerHistory.find(entry => entry.messageIndex === messageIndex);
    if (!targetHistoryEntry) {
      return;
    }

    const newValue = !targetHistoryEntry.value;
    targetHistoryEntry.value = newValue;

    if (targetHistoryEntry.question && targetHistoryEntry.question.flag) {
      state.userAnswers[targetHistoryEntry.question.flag] = newValue;
    }

    if (messageIndex >= 0 && messageIndex < state.messages.length) {
      state.messages[messageIndex].text = newValue ? "Yes" : "No";
      state.messages[messageIndex].kind = "triage_answer";
    }

    if (state.phase === "results" && state.resultStartIndex >= 0) {
      state.messages = state.messages.slice(0, state.resultStartIndex);
      showResults();
      return;
    }

    render();
  }

  function askNextLayer2() {
    if (state.layer2Index >= state.layer2Queue.length) {
      transitionTo("results");
      showResults();
      return;
    }

    const q = state.layer2Queue[state.layer2Index];
    state.layer2Index += 1;
    askQuestion(q);
  }

  function askNextLayer1() {
    if (state.layer1Index >= questions.layer1.length) {
      transitionTo("drilldown");
      state.layer2Queue = getLayer2Questions(state.userAnswers);
      state.layer2Index = 0;
      askNextLayer2();
      return;
    }

    const q = questions.layer1[state.layer1Index];
    state.layer1Index += 1;
    askQuestion(q);
  }

  function showResults() {
    state.resultStartIndex = state.messages.length;
    const evaluation = evaluateRules(state.userAnswers);
    state.userAnswers = evaluation.userAnswers;
    state.matchedRules = evaluation.matchedRules;

    if (state.matchedRules.length === 0) {
      botMessage(
        "Based on your responses, no direct match was found in the five cybercrime categories covered by this prototype. A lawyer or law enforcement officer may still identify other applicable laws."
      );
    } else {
      botMessage(
        "Thank you. I found " +
          state.matchedRules.length +
          " possible legal classification(s). I will explain each one with legal basis and next steps."
      );

      state.matchedRules.forEach(rule => {
        const html =
          '<div class="rule-card">' +
          "<strong>Diagnosis:</strong> " + escapeHtml(rule.diagnosis) + "<br>" +
          "<strong>Law:</strong> " + escapeHtml(rule.lawBasis.law) + "<br>" +
          "<strong>Section(s):</strong> " + escapeHtml(rule.lawBasis.sections.join(", ")) + "<br>" +
          buildMatchedConditionsHtml(rule.conditions) +
          "<strong>Explanation:</strong> " + escapeHtml(rule.explanation) + "<br>" +
          "<strong>Recommended action:</strong> " + escapeHtml(rule.recommendedAction) +
          "</div>";

        botMessage("Possible match: " + rule.name, null, html);
      });
    }

    botMessage(
      "Reminder: This is for academic purposes only and not legal advice. For urgent or serious incidents, use the contact channels below.",
      [
        { label: "Start Over", action: "restart" }
      ],
      authorityContactsHtml
    );

    state.inputEnabled = false;
    render();
  }

  function promptIncidentConfirmation() {
    const extracted = extractKeyPoints(state.userDescription);
    const html = buildConfirmationHtml(extracted);

    state.confirmationMessageIndex = botMessage(
      "Please review the case summary below. Does this accurately reflect your incident?",
      [{ label: "Yes, accurate", action: "confirm_yes" }],
      html
    );
  }

  function refreshIncidentConfirmation() {
    const extracted = extractKeyPoints(state.userDescription);
    const html = buildConfirmationHtml(extracted);

    const confirmationMessage = {
      sender: "bot",
      text: "Please review the case summary below. Does this accurately reflect your incident?",
      options: [{ label: "Yes, accurate", action: "confirm_yes" }],
      html
    };

    if (state.confirmationMessageIndex >= 0 && state.confirmationMessageIndex < state.messages.length) {
      state.messages[state.confirmationMessageIndex] = confirmationMessage;
      render();
      return;
    }

    state.confirmationMessageIndex = botMessage(
      confirmationMessage.text,
      confirmationMessage.options,
      confirmationMessage.html
    );
  }

  function startUserMessageEdit(index) {
    if (index < 0 || index >= state.messages.length) {
      return;
    }

    const input = hooks.inputEl;
    if (!input) {
      return;
    }

    state.editingMessageIndex = index;
    transitionTo("edit_incident");
    input.value = state.messages[index].text;
    input.focus();
    input.setSelectionRange(0, input.value.length);
    render();
  }

  function cancelUserMessageEdit() {
    if (state.phase !== "edit_incident") {
      return;
    }

    state.editingMessageIndex = -1;
    if (hooks.inputEl) {
      hooks.inputEl.value = "";
      hooks.inputEl.style.height = "auto";
    }
    transitionTo("confirm");
    render();
    refreshIncidentConfirmation();
  }

  function startConversation() {
    state.messages = [];
    state.userDescription = "";
    state.userAnswers = defaultAnswers();
    state.matchedRules = [];
    state.resultStartIndex = -1;
    state.layer1Index = 0;
    state.layer2Queue = [];
    state.layer2Index = 0;
    state.answerHistory = [];
    state.answerEditMessageIndex = -1;
    state.pendingQuestion = null;
    state.pendingQuestionMessageIndex = -1;
    transitionTo("incident", { force: true });
    state.inputEnabled = true;
    state.editingMessageIndex = -1;
    state.confirmationMessageIndex = -1;

    botMessage(
      "Good day. A.L.A.S. at your service, your cybercrime situation advisor. This chat currently supports text input only, so keep files or images in your own records. Please review what I can help with below, then describe what happened, including key actions, timeline, and any losses.",
      [
        { label: "Hacking", action: "help_hacking" },
        { label: "Scam", action: "help_scam" },
        { label: "Investment Scam", action: "help_investment" },
        { label: "Harassment", action: "help_harassment" },
        { label: "Voyeurism", action: "help_voyeurism" }
      ],
      buildCapabilityHtml()
    );
  }

  function answerPendingQuestion(value) {
    if (!state.pendingQuestion) {
      return;
    }

    if (state.pendingQuestionMessageIndex >= 0 && state.pendingQuestionMessageIndex < state.messages.length) {
      state.messages[state.pendingQuestionMessageIndex].options = null;
    }

    const choiceLabel = value ? "Yes" : "No";
    let answerMessageIndex = -1;
    if (state.answerEditMessageIndex >= 0 && state.answerEditMessageIndex < state.messages.length) {
      state.messages[state.answerEditMessageIndex].text = choiceLabel;
      state.messages[state.answerEditMessageIndex].kind = "triage_answer";
      answerMessageIndex = state.answerEditMessageIndex;
      render();
    } else {
      answerMessageIndex = userMessage(choiceLabel, "triage_answer");
    }
    state.answerHistory.push({
      phase: state.phase,
      question: state.pendingQuestion,
      value,
      messageIndex: answerMessageIndex,
      questionMessageIndex: state.pendingQuestionMessageIndex
    });
    state.userAnswers[state.pendingQuestion.flag] = value;
    state.pendingQuestion = null;
    state.answerEditMessageIndex = -1;
    state.pendingQuestionMessageIndex = -1;

    withTyping(() => {
      if (state.phase === "triage") {
        askNextLayer1();
        return;
      }
      if (state.phase === "drilldown") {
        askNextLayer2();
      }
    });
  }

  function handleFreeText(text) {
    if (!text.trim()) {
      return;
    }

    if (state.phase === "incident" && isHelpInquiry(text) && !looksLikeIncidentNarrative(text)) {
      botMessage(
        "Here is what I can help with:",
        [
          { label: "Hacking", action: "help_hacking" },
          { label: "Scam", action: "help_scam" },
          { label: "Investment Scam", action: "help_investment" },
          { label: "Harassment", action: "help_harassment" },
          { label: "Voyeurism", action: "help_voyeurism" }
        ],
        buildCapabilityHtml()
      );
      return;
    }

    if (state.phase === "edit_incident") {
      const updated = text.trim();
      const index = state.editingMessageIndex;

      if (index >= 0 && index < state.messages.length) {
        state.messages[index].text = updated;
      }

      state.userDescription = updated;
      state.editingMessageIndex = -1;
      transitionTo("confirm");
      render();
      scrollMessageIntoView(index);

      withTyping(() => {
        refreshIncidentConfirmation();
      });
      return;
    }

    if (state.phase === "incident") {
      state.userDescription = text.trim();
      userMessage(text, "incident");
      transitionTo("confirm");
      render();

      withTyping(() => {
        promptIncidentConfirmation();
      });
      return;
    }

    if (state.phase === "confirm") {
      const updated = text.trim();
      const index = findLatestIncidentMessageIndex();
      const currentText = index >= 0 && index < state.messages.length ? state.messages[index].text : "";
      const mergedText = currentText
        ? (currentText + " " + updated).trim()
        : updated;

      if (index >= 0 && index < state.messages.length) {
        state.messages[index].text = mergedText;
      } else {
        userMessage(mergedText, "incident");
      }

      state.userDescription = mergedText;
      state.editingMessageIndex = -1;
      render();
      scrollMessageIntoView(index);

      withTyping(() => {
        refreshIncidentConfirmation();
      });
      return;
    }

    if (state.pendingQuestion) {
      withTyping(() => {
        botMessage("Please answer the current question using Yes or No buttons.");
      });
      return;
    }

    if (state.phase === "results") {
      withTyping(() => {
        botMessage(
          "This consultation is complete. Use Start Over to begin another case.",
          [{ label: "Start Over", action: "restart" }]
        );
      });
    }
  }

  function handleAction(action) {
    return handleActionWithSource(action, -1);
  }

  function handleActionWithSource(action, sourceMessageIndex) {
    if (action === "change_answer_from_response") {
      toggleAnswerFromResponse(sourceMessageIndex);
      return;
    }

    if (action === "confirm_yes") {
      userMessage("Yes, accurate.");
      transitionTo("triage");
      state.confirmationMessageIndex = -1;
      withTyping(() => {
        botMessage("Thank you. I will now ask structured legal triage questions.");
        askNextLayer1();
      });
      return;
    }

    if (action === "confirm_edit") {
      const index = findLatestIncidentMessageIndex();
      if (index >= 0) {
        startUserMessageEdit(index);
      }
      return;
    }

    if (action === "cancel_edit") {
      cancelUserMessageEdit();
      return;
    }

    if (action === "restart") {
      startConversation();
      render();
      return;
    }

    if (action === "help_hacking" || action === "help_scam" || action === "help_investment" || action === "help_harassment" || action === "help_voyeurism") {
      const topic = action.replace("help_", "");
      const response = getHelpTopicResponse(topic);
      botMessage(response.title, null, buildBulletList(response.items));
    }
  }

  return {
    startConversation,
    handleFreeText,
    handleAction: handleActionWithSource,
    answerPendingQuestion,
    startUserMessageEdit,
    cancelUserMessageEdit
  };
}
