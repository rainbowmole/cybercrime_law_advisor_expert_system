import { createInitialState } from "./core/state.js";
import { renderMessages } from "./ui/renderMessages.js";
import { renderComposer } from "./ui/renderComposer.js";
import { createChatController } from "./chat/flow.js";

const state = createInitialState();
let scrollTimer = null;

function autoResizeComposer(inputEl) {
  if (!inputEl) {
    return;
  }
  inputEl.style.height = "auto";
  inputEl.style.height = `${Math.min(inputEl.scrollHeight, 180)}px`;
}

document.addEventListener("DOMContentLoaded", () => {
  const hooks = {
    formEl: document.getElementById("composerForm"),
    inputEl: document.getElementById("composerInput"),
    sendBtnEl: document.getElementById("sendBtn"),
    cancelBtnEl: document.getElementById("cancelEditBtn"),
    restartBtnEl: document.getElementById("restartBtn"),
    messagesEl: document.getElementById("messages")
  };

  const render = () => {
    renderMessages(state, {
      messagesEl: hooks.messagesEl,
      onBooleanAnswer: value => controller.answerPendingQuestion(value),
      onAction: (action, sourceMessageIndex) => controller.handleAction(action, sourceMessageIndex),
      onEdit: index => controller.startUserMessageEdit(index)
    });
    renderComposer(state, {
      inputEl: hooks.inputEl,
      sendBtnEl: hooks.sendBtnEl,
      cancelBtnEl: hooks.cancelBtnEl
    });
  };

  const controller = createChatController({ state, render, hooks });

  hooks.inputEl.addEventListener("input", () => {
    autoResizeComposer(hooks.inputEl);
  });

  hooks.messagesEl.addEventListener("scroll", () => {
    hooks.messagesEl.classList.add("scrolling");
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      hooks.messagesEl.classList.remove("scrolling");
    }, 1500);
  });

  hooks.inputEl.addEventListener("keydown", evt => {
    if (evt.key === "Enter" && !evt.shiftKey) {
      evt.preventDefault();
      hooks.formEl.requestSubmit();
    }
  });

  hooks.formEl.addEventListener("submit", evt => {
    evt.preventDefault();
    if (!state.inputEnabled) {
      return;
    }
    const value = hooks.inputEl.value;
    hooks.inputEl.value = "";
    autoResizeComposer(hooks.inputEl);
    controller.handleFreeText(value);
  });

  hooks.cancelBtnEl.addEventListener("click", evt => {
    evt.preventDefault();
    controller.cancelUserMessageEdit();
  });

  hooks.restartBtnEl.addEventListener("click", () => {
    controller.handleAction("restart");
  });

  controller.startConversation();
  render();
  autoResizeComposer(hooks.inputEl);
});
