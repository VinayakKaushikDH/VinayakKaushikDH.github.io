const headings = {
  "c21-num3": ["nur ein Subjekt", "ein Subjekt und ein Objekt", "ein Subjekt, ein Objekt und eine Person"],
  "ch27-en1": ["immer vor dem Nomen", "immer nach dem Nomen", "mal vor, mal nach dem Nomen"],
  "c62-num6": ["stehen", "liegen", "sitzen"],
  "ch45-en11": ["bis zum Ende / Tod", "falsch", "weg", "Adjektiv + machen / werden"],
  "c43-num2": ["nach oben", "oben"],
  "c48-num1": ["der", "die", "das"],
  "ch4-en1": ["temporal", "kausal", "modal", "lokal"],
  "ch24-en1": ["Anfang / Ende", "begrenzter Zeitraum", "Dauer"],
  "ch31-en1": [
    "nur mit Nominativ",
    "mit Nominativ und Akkusativ",
    "mit Nominativ, Akkusativ und Dativ",
    "mit Nominativ und Dativ",
  ],
};

function buttons(parent, options, field, multiple = false) {
  const buttons = options.map((option, i) => {
    const button = document.createElement("button");
    button.textContent = option;
    button.onclick = () => {
      const values = new Set(field.value.split(",").filter(Boolean));
      const id = String(i + 1);
      if (values.has(id)) values.delete(id);
      else {
        if (!multiple) values.clear();
        values.add(id);
      }
      field.value = [...values].sort().join(",");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      update();
    };
    parent.append(button);
    return button;
  });
  function update() {
    delete parent.dataset.result;
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(field.value.split(",").includes(String(i + 1)))),
    );
  }
  return update;
}

function controls(groups, result) {
  for (const g of groups) result.fields.push(g.field);
  result.answers = [];
  result.refresh = () => groups.forEach((g) => g.update());
  result.assess = () => {
    let score = 0,
      first;
    for (const g of groups) {
      const correct = g.field.value === g.answer;
      if (correct) score++;
      else first ??= g.parent.querySelector("button");
      if (g.field.value) g.parent.dataset.result = correct ? "right" : "wrong";
    }
    return { score, total: groups.length, first };
  };
}

function group(parent, options, answer, multiple) {
  const field = document.createElement("input");
  field.type = "hidden";
  parent.append(field);
  const update = buttons(parent, options, field, multiple);
  return { parent, field, update, answer };
}

export function sorting(root, task, result) {
  const labels = headings[task.id];
  if (!labels) return;
  const imageKey = ["c62-num6", "ch45-en11"].includes(task.id);
  const bank = root.querySelector(".box2,.box2a,.box2b");
  const source = task.key.join(" ").split(" 1b ")[0];
  const indexes = [];
  let start = 0;
  for (const label of imageKey ? [] : labels) {
    const i = source.indexOf(label + ":", start);
    if (i < 0) return;
    indexes.push(i);
    start = i + label.length + 1;
  }
  const sets = imageKey
    ? []
    : labels.map((label, i) =>
        source
          .slice(indexes[i] + label.length + 1, indexes[i + 1])
          .trim()
          .split(/, | – /)
          .map((s) => s.replace(/^(der|die|das) /, "")),
      );
  const terms = bank
    ? bank.textContent.split("•").map((s) => s.trim())
    : sets.flat().sort((a, b) => a.localeCompare(b, "de"));
  const answers = terms.map((t) => sets.flatMap((set, i) => (set.includes(t) ? [i + 1] : [])).join(","));
  if (!imageKey && (answers.includes("") || sets.flat().some((t) => !terms.includes(t)))) return;
  const list = document.createElement("div");
  list.className = "sort-list";
  const groups = terms.map((term, i) => {
    const row = document.createElement("div");
    row.className = "sort-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", term);
    const title = document.createElement("strong");
    title.textContent = term;
    row.append(title);
    list.append(row);
    const options =
      {
        "ch31-en1": ["N", "N + A", "N + A + D", "N + D"],
        "c21-num3": ["Subjekt", "+ Objekt", "+ Objekt und Person"],
        "ch27-en1": ["davor", "danach", "beides"],
      }[task.id] || labels;
    return group(row, options, answers[i], task.id === "ch4-en1");
  });
  if (task.id === "ch31-en1")
    list.insertAdjacentHTML(
      "afterbegin",
      '<div class="mark-tools">N = Nominativ · A = Akkusativ · D = Dativ</div>',
    );
  if (bank) bank.replaceWith(list);
  else root.prepend(list);
  controls(groups, result);
  if (imageKey || task.id === "ch27-en1") delete result.assess;
  if (["ch27-en1", "ch45-en11"].includes(task.id)) result.multi = true;
  return true;
}

// The original numbered fields remain accessible as an optional draft.
export function alternatives(root, task, result) {
  const numeric = task.id === "c6-num3";
  if (!numeric && !["c23-num4", "c32-num4", "c62-num4", "c77-num5"].includes(task.id)) return;
  const re = numeric ? /1\s+2\s+3/g : /\p{L}+(?:\s*[/•]\s*\p{L}+)+/gu;
  const nodes = [];
  const iter = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (iter.nextNode()) {
    const node = iter.currentNode;
    if (!node.parentElement.closest(".responses") && node.data.match(re)) nodes.push(node);
  }
  const answers = numeric
    ? task.key.join(" ").replace(/\d+\./g, "").match(/\d/g).slice(1)
    : result.answers.flatMap((s) => s.split(", "));
  const options = nodes.flatMap((node) => node.data.match(re).map((s) => s.split(/\s*[/•]\s*|\s+/)));
  if (options.length !== answers.length || options.some((opts, i) => !opts.includes(answers[i]))) return;
  const groups = [];
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of node.data.matchAll(re)) {
      fragment.append(node.data.slice(offset, match.index));
      const parent = document.createElement("span");
      parent.className = "inline-pick";
      if (!numeric) parent.classList.add(task.id === "c62-num4" ? "strike-picked" : "strike-rest");
      const i = groups.length;
      groups.push(group(parent, options[i], String(options[i].indexOf(answers[i]) + 1)));
      fragment.append(parent);
      offset = match.index + match[0].length;
    }
    fragment.append(node.data.slice(offset));
    node.replaceWith(fragment);
  }
  if (!numeric && task.id !== "c62-num4")
    root.insertAdjacentHTML(
      "afterbegin",
      '<div class="mark-tools">Richtige Form antippen. Die übrigen werden gestrichen.</div>',
    );
  controls(groups, result);
  return true;
}

const shortLists = {
  "c10-num4": ["ja", "nein", "doch"],
  "c17-num1": ["dem", "der", "den"],
  "c19-num2": ["Dieser", "Diese", "Dieses"],
  "c32-num2": ["um", "gegen", "durch"],
  "c34-num4": ["Wo?", "Wohin?"],
  "c41-num6": ["sonst", "deshalb", "danach"],
  "c42-num6": ["weil", "dass", "wenn"],
  "c60-num1": ["Prozess", "Vermutung", "Zukunft", "Passiv"],
  "c61-num6a": ["A", "B", "C"],
};

// Use the same typed value and the same grading path as the original field.
export function shortChoices(task, result) {
  const supplied = shortLists[task.id];
  if (!supplied && !result.fields.every((f) => f.matches(".responses select"))) return;
  const lists = result.fields.map((field) => supplied || [...field.options].slice(1).map((o) => o.value));
  if (lists.some((options) => options.length < 2 || options.length > 4 || options.some((s) => s.length > 12)))
    return;
  const updates = result.fields.map((field, i) => {
    const row = field.closest("label");
    const parent = document.createElement("div");
    parent.className = "quick-answer";
    parent.setAttribute("role", "group");
    parent.setAttribute("aria-label", "Antwort " + row.firstChild.textContent);
    row.replaceWith(parent);
    const number = document.createElement("b");
    number.textContent = row.firstChild.textContent;
    parent.append(number);
    for (const option of lists[i]) {
      const button = document.createElement("button");
      button.textContent = option;
      button.onclick = () => {
        field.value = button.getAttribute("aria-pressed") === "true" ? "" : option;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        update();
      };
      parent.append(button);
    }
    parent.append(field);
    function update(first) {
      const value = field.value.trim().replace(/\.$/, "");
      field.hidden = !value || lists[i].includes(value);
      for (const b of parent.querySelectorAll("button"))
        b.setAttribute("aria-pressed", String(value === b.textContent));
      delete parent.dataset.result;
      if (field.classList.contains("right")) parent.dataset.result = "right";
      if (field.classList.contains("wrong")) parent.dataset.result = "wrong";
      if (first === field) parent.querySelector("button").focus();
    }
    field.addEventListener("input", () => update());
    return update;
  });
  return (first) => updates.forEach((fn) => fn(first));
}
