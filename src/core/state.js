import { defaultAnswers } from "../engine/rules.js";

export function createInitialState() {
  return {
    phase: "incident",
    messages: [],
    userDescription: "",
    userAnswers: defaultAnswers(),
    matchedRules: [],
    resultStartIndex: -1,
    layer1Index: 0,
    layer2Queue: [],
    layer2Index: 0,
    answerHistory: [],
    answerEditMessageIndex: -1,
    pendingQuestion: null,
    pendingQuestionMessageIndex: -1,
    typing: false,
    inputEnabled: true,
    editingMessageIndex: -1,
    confirmationMessageIndex: -1
  };
}
