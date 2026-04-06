export function renderComposer(state, hooks) {
  const input = hooks.inputEl;
  const send = hooks.sendBtnEl;
  if (!input || !send) {
    return;
  }

  input.disabled = !state.inputEnabled;
  send.disabled = !state.inputEnabled;

  if (state.phase === "incident") {
    input.placeholder = "Describe what happened...";
  } else if (state.phase === "confirm") {
    input.placeholder = "Click Edit to revise your message...";
  } else if (state.phase === "edit_incident") {
    input.placeholder = "Edit your previous description, then send...";
  } else if (state.pendingQuestion) {
    input.placeholder = "Use Yes or No buttons above...";
  } else if (!state.inputEnabled) {
    input.placeholder = "Consultation complete. Start over for a new case.";
  } else {
    input.placeholder = "Type your response...";
  }
}
