export function renderMessages(state, hooks) {
  const box = hooks.messagesEl;
  if (!box) {
    return;
  }

  box.innerHTML = "";

  state.messages.forEach((msg, index) => {
    const row = document.createElement("div");
    row.className = "message-row " + msg.sender;
    row.setAttribute("data-message-index", index);

    const bubble = document.createElement("div");
    bubble.className = "message-bubble " + msg.sender;

    const meta = document.createElement("div");
    meta.className = "message-meta";
    meta.textContent = msg.sender === "bot" ? "ALAS" : "You";

    const body = document.createElement("div");
    body.textContent = msg.text;

    if (
      msg.sender === "user" &&
      msg.kind === "triage_answer" &&
      (state.phase === "triage" || state.phase === "drilldown" || state.phase === "results")
    ) {
      body.style.cursor = "pointer";
      body.setAttribute("title", "Click to change this answer");
      body.addEventListener("click", () => hooks.onAction("change_answer_from_response", index));
    }

    bubble.appendChild(meta);
    bubble.appendChild(body);

    if (msg.html) {
      const htmlNode = document.createElement("div");
      htmlNode.innerHTML = msg.html;
      bubble.appendChild(htmlNode);
    }

    if (msg.options && msg.options.length) {
      const optionRow = document.createElement("div");
      optionRow.className = "option-row";

      msg.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-btn";
        btn.textContent = opt.label;

        btn.addEventListener("click", () => {
          if (typeof opt.value === "boolean") {
            hooks.onBooleanAnswer(opt.value);
            return;
          }
          if (opt.action) {
            hooks.onAction(opt.action, index);
          }
        });

        optionRow.appendChild(btn);
      });

      bubble.appendChild(optionRow);
    }

    if (msg.sender === "user" && msg.kind === "incident" && state.phase === "confirm") {
      const actions = document.createElement("div");
      actions.className = "message-edit-icon";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "edit-icon-btn";
      editBtn.textContent = "✎";
      editBtn.setAttribute("title", "Edit message");
      editBtn.addEventListener("click", () => hooks.onEdit(index));

      actions.appendChild(editBtn);
      row.appendChild(actions);
    }

    row.appendChild(bubble);
    box.appendChild(row);
  });

  if (state.typing) {
    const row = document.createElement("div");
    row.className = "message-row bot";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble bot";

    const meta = document.createElement("div");
    meta.className = "message-meta";
    meta.textContent = "ALAS";

    const indicator = document.createElement("div");
    indicator.className = "typing";
    indicator.innerHTML = "<span></span><span></span><span></span>";

    bubble.appendChild(meta);
    bubble.appendChild(indicator);
    row.appendChild(bubble);
    box.appendChild(row);
  }

  window.requestAnimationFrame(() => {
    box.scrollTop = box.scrollHeight;
  });
}
