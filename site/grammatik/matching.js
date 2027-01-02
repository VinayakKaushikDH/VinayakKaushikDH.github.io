// The print edition puts all numbered prompts before all lettered choices.
// Pair by position because a few printed prompt numbers repeat.
export function pairExercise(root, task) {
  const spec = task.controls;
  const lines = [...root.querySelectorAll(spec ? ".li-para" : ".li-num-para")];
  const questions = [],
    choices = new Map();
  for (const line of lines) {
    const value = line.textContent.trim().replace(/\s+/g, " ").replace(/^○\s*/, "");
    if (/^\d/.test(value)) questions.push(value.replace(/^\d+\.?\s*/, ""));
    else {
      // One answer in 50.6a shares a paragraph with the preceding option.
      for (const item of value.split(" o ")) choices.set(item[0], item.slice(1).trim());
    }
  }
  if (spec?.questions) {
    questions.push(...spec.questions);
    spec.choices.forEach((value, i) => choices.set(String.fromCharCode(65 + i), value));
    // Keep the original three-column example available for reference.
    const original = document.createElement("details");
    original.innerHTML = "<summary>Abbildung im Buch</summary>";
    original.append(...root.childNodes);
    root.append(original);
  }
  const numbers = task.key.join(" ").matchAll(/(?:^|\s|–)\d+\.?\s*([A-H](?:,\s*[A-H]\b)*)\b/g);
  const pairs = spec?.pairs || [...numbers].map((m) => m[1].replace(/,\s*$/, ""));
  if (pairs.length !== questions.length || !pairs.every((p) => p.split(/,\s*/).every((l) => choices.has(l))))
    return null;
  const panel = document.createElement("section");
  panel.className = "matching";
  panel.innerHTML = `<div class="match-prompts"></div><div class="match-replies"></div>`;
  if (lines.length) lines[0].before(panel);
  else root.append(panel);
  lines.forEach((el) => el.remove());
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = pairs.some((p) => p.includes(","))
    ? "Wähle zu jedem Satz alle passenden Antworten. Ein Buchstabe kann mehrmals passen."
    : "Wähle zu jedem Satz die passende Ergänzung.";
  panel.before(hint);
  const prompts = panel.firstElementChild,
    replies = panel.lastElementChild;
  const focusLine = document.createElement("div");
  focusLine.className = "match-focus";
  focusLine.setAttribute("aria-live", "polite");
  prompts.prepend(focusLine);
  const fields = [],
    buttons = [],
    options = [];
  let active = 0;
  const capacity = (i) => pairs[i].split(",").length;
  const selection = (i) => fields[i].value.toUpperCase().match(/[A-H]/g) || [];
  const full = (i) => selection(i).length >= capacity(i);

  function update() {
    focusLine.textContent = active < 0 ? "" : active + 1 + ". " + questions[active];
    buttons.forEach((button, i) => {
      const letters = selection(i);
      button.setAttribute("aria-pressed", String(i === active));
      button.classList.toggle("filled", letters.length > 0);
      button.classList.toggle("correct", fields[i].classList.contains("right"));
      button.classList.toggle("incorrect", fields[i].classList.contains("wrong"));
      button.querySelector(".slots").textContent = letters
        .concat(Array(Math.max(0, capacity(i) - letters.length)).fill("·"))
        .join(" ");
    });
    options.forEach((button, i) => {
      button.hidden = !!spec?.blocks && Math.floor(i / 2) !== Math.floor(active / spec.blocks);
      button.setAttribute(
        "aria-pressed",
        String(active >= 0 && selection(active).includes(button.dataset.letter)),
      );
    });
  }
  function select(index) {
    active = index;
    update();
  }
  function pick(letter) {
    if (active < 0) return;
    let list = selection(active);
    if (list.includes(letter)) list = list.filter((l) => l !== letter);
    else if (capacity(active) === 1) list = [letter];
    else if (!full(active)) list.push(letter);
    else {
      // Remove a previous choice before adding another one to a full set.
      buttons[active].querySelector(".slots").animate([{ opacity: 0.2 }, { opacity: 1 }], 250);
      return;
    }
    const field = fields[active];
    field.value = list.sort().join(", ");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    if (full(active)) {
      const next = questions.findIndex((_, i) => i > active && !full(i));
      if (next !== -1) active = next;
    }
    update();
  }
  questions.forEach((question, i) => {
    const row = document.createElement("div");
    const button = document.createElement("button");
    button.innerHTML = '<b></b><span></span><strong class="slots"></strong>';
    button.querySelector("b").textContent = i + 1;
    button.querySelector("span").textContent = question;
    button.setAttribute("aria-label", i + 1 + ". " + question);
    button.onclick = () => select(i);
    const field = document.createElement("input");
    field.type = "hidden";
    fields.push(field);
    buttons.push(button);
    row.append(button, field);
    prompts.append(row);
  });
  for (const [letter, option] of choices) {
    const button = document.createElement("button");
    const label = document.createElement("b");
    label.textContent = letter;
    button.append(label, option);
    button.dataset.letter = letter;
    button.onclick = () => pick(letter);
    replies.append(button);
    options.push(button);
  }

  // In mixed exercises keep the second part separately editable.
  const answers = [...pairs];
  if (spec?.middle) {
    const group = document.createElement("div");
    group.className = "responses";
    questions.forEach((question, i) => {
      const label = document.createElement("label");
      const select = document.createElement("select");
      select.add(new Option(question, ""));
      for (const value of spec.middle) select.add(new Option(question + " " + value + " …", value));
      select.setAttribute("aria-label", question);
      label.append(String(i + 1), select);
      group.append(label);
      fields.push(select);
      answers.push(spec.middle[spec.forms[i]]);
    });
    root.append(group);
  } else if (task.id === "c19-num5" || task.id === "c72-num3") {
    const dativ = task.id === "c19-num5";
    const extra = dativ
      ? [...task.key.join(" ").matchAll(/\b[Ww]elch\w+/g)].map((m) => m[0])
      : [...task.key.join(" ").matchAll(/\b(wenn|als)\b/g)].map((m) => m[0]);
    const section = document.createElement("div");
    section.className = "supplement";
    questions.forEach((text, i) => {
      const field = document.createElement("input");
      field.className = "gap";
      field.setAttribute("aria-label", "Lücke " + (i + 1));
      const p = document.createElement("p");
      p.append(i + 1 + ". ");
      if (dativ) {
        const [start, end] = text.split(/_+/);
        field.dataset.stem = start.slice(-5);
        p.append(start, field, end);
      } else p.append(text + " ", field, " …");
      section.append(p);
      fields.push(field);
    });
    answers.push(...extra);
    root.append(section);
  } else if (spec?.write || /schreiben|unterstreichen/i.test(task.prompt)) {
    const notes = document.createElement("textarea");
    notes.rows = 5;
    notes.placeholder = task.id === "c50-num2" ? "Verben im Plusquamperfekt" : "Deine Sätze";
    root.append(notes);
    fields.push(notes);
    answers.length = 0;
  }
  return {
    fields,
    answers,
    refresh(first) {
      const wrong = fields.indexOf(first);
      active = wrong >= 0 && wrong < questions.length ? wrong : questions.findIndex((_, i) => !full(i));
      if (active < 0) active = 0;
      update();
    },
  };
}
