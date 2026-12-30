// The print edition puts all numbered prompts before all lettered choices.
// Pair by position because a few printed prompt numbers repeat.
export function pairExercise(root, task) {
  const lines = [...root.querySelectorAll(".li-num-para")];
  const questions = [],
    choices = new Map();
  for (const line of lines) {
    const value = line.textContent.trim().replace(/\s+/g, " ").replace(/^○\s*/, "");
    if (/^\d/.test(value)) questions.push(value.replace(/^\d+\s*/, ""));
    else {
      // One answer in 50.6a shares a paragraph with the preceding option.
      for (const item of value.split(" o ")) choices.set(item[0], item.slice(1).trim());
    }
  }
  const numbers = task.key.join(" ").matchAll(/(?:^|\s|–)\d+\.?\s*([A-H](?:,\s*[A-H]\b)*)\b/g);
  const pairs = [...numbers].map((m) => m[1].replace(/,\s*$/, ""));
  if (pairs.length !== questions.length || !pairs.every((p) => p.split(/,\s*/).every((l) => choices.has(l))))
    return null;
  const panel = document.createElement("section");
  panel.className = "matching";
  panel.innerHTML = `<div class="match-prompts"></div><div class="match-replies"></div>`;
  lines[0].before(panel);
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
    focusLine.textContent = active + 1 + ". " + questions[active];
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
    options.forEach((button) =>
      button.setAttribute("aria-pressed", String(selection(active).includes(button.dataset.letter))),
    );
  }
  function select(index) {
    active = index;
    update();
  }
  function pick(letter) {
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
  if (task.id === "c19-num5" || task.id === "c72-num3") {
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
  } else if (/schreiben|unterstreichen/i.test(task.prompt)) {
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
      const i = fields.indexOf(first);
      if (i >= 0 && buttons[i]) {
        select(i);
        buttons[i].focus();
      } else if (!first) {
        const next = buttons.findIndex((_, j) => !full(j));
        select(next === -1 ? active : next);
      } else update();
    },
  };
}
