function reference(root) {
  const picture = root.querySelector(".fig,.fig4");
  if (!picture) return;
  const details = document.createElement("details");
  details.className = "optional-notes";
  details.innerHTML = "<summary>Tabelle im Buch</summary>";
  picture.replaceWith(details);
  details.append(picture);
}

// Each source token keeps one slot. Old left/right answers have no column
// information, so leave those chips on the selected side for refinement.
export function positionTable(root, table) {
  const { pivot, split, columns, labels, example } = table;
  const source = root.querySelector(".box2,.box2a");
  const terms = source.textContent.split("•").map((s) => s.trim());
  if (terms.length !== columns.length) throw Error("Ungültige Tabelle");
  const board = document.createElement("div");
  board.className = "position-table";
  const bank = document.createElement("div");
  bank.className = "phrase-bank";
  const hint = document.createElement("div");
  hint.className = "mark-tools";
  hint.setAttribute("aria-live", "polite");
  const sides = document.createElement("div");
  sides.className = "sides";
  board.append(hint, bank, sides);
  const fields = terms.map(() => {
    const input = document.createElement("input");
    input.type = "hidden";
    board.append(input);
    return input;
  });
  let active, dragging;
  const undo = [];
  const revert = document.createElement("button");
  revert.textContent = "↶ Rückgängig";
  revert.onclick = () => {
    if (!undo.length) return;
    const [i, value] = undo.pop();
    set(i, value, false);
  };
  function set(i, value, remember = true) {
    if (i === example || i == null || fields[i].value === value) return;
    if (remember) undo.push([i, fields[i].value]);
    fields[i].value = value;
    fields[i].dispatchEvent(new Event("input", { bubbles: true }));
    chips[i].removeAttribute("data-result");
    active = null;
    refresh();
  }
  function target(node, value) {
    node.ondragover = (e) => {
      if (dragging == null) return;
      e.preventDefault();
      node.classList.add("over");
    };
    node.ondragleave = () => node.classList.remove("over");
    node.ondrop = (e) => {
      e.preventDefault();
      node.classList.remove("over");
      set(dragging, value);
      dragging = null;
    };
  }
  target(bank, "");
  const legacy = [];
  const cells = [];
  for (const [side, names] of [labels.slice(0, split), labels.slice(split)].entries()) {
    const section = document.createElement("section");
    const title = document.createElement("strong");
    title.textContent = (side ? "Rechts" : "Links") + " von „" + pivot + "“";
    const pending = document.createElement("div");
    pending.className = "pending";
    legacy.push(pending);
    section.append(title, pending);
    for (const name of names) {
      const value = String(cells.length + 1);
      const cell = document.createElement("div");
      const button = document.createElement("button");
      button.className = "destination";
      button.textContent = name;
      button.onclick = () => set(active, value);
      cell.append(button);
      target(cell, value);
      cells.push(cell);
      section.append(cell);
    }
    sides.append(section);
  }
  const chips = terms.map((term, i) => {
    const chip = document.createElement("button");
    chip.className = "term";
    chip.textContent = term;
    if (i === example) {
      chip.disabled = true;
      chip.title = "Beispiel";
      return chip;
    }
    chip.draggable = true;
    chip.ondragstart = (e) => {
      dragging = i;
      e.dataTransfer.setData("text/plain", term);
      e.dataTransfer.effectAllowed = "move";
    };
    chip.ondragend = () => {
      dragging = null;
      board.querySelectorAll(".over").forEach((el) => el.classList.remove("over"));
    };
    chip.onclick = () => {
      if (fields[i].value) set(i, "");
      active = i;
      indicate();
    };
    return chip;
  });
  function indicate() {
    chips.forEach((b, i) => b.setAttribute("aria-pressed", String(i === active)));
    hint.replaceChildren(
      active == null
        ? legacy.some((el) => el.childElementCount)
          ? "Wörter ohne Kategorie erneut antippen."
          : "Alle Wörter eingeordnet."
        : "„" + terms[active] + "“ ziehen oder eine Kategorie antippen.",
      revert,
    );
    revert.disabled = !undo.length;
    for (const cell of cells) cell.firstChild.disabled = active == null;
  }
  function refresh() {
    fields[example].value = String(columns[example]);
    for (const [i, f] of fields.entries()) {
      const container =
        cells[Number(f.value) - 1] ||
        (f.value.startsWith("←") ? legacy[0] : f.value.endsWith("→") ? legacy[1] : bank);
      container.append(chips[i]);
    }
    if (active == null) active = chips.findIndex((b) => b.parentElement === bank);
    if (active === -1) active = null;
    indicate();
  }
  source.replaceWith(board);
  reference(root);
  return {
    fields,
    answers: [],
    refresh,
    assess() {
      let first,
        score = 0;
      for (const [i, f] of fields.entries()) {
        if (i === example) continue;
        const correct = Number(f.value) === columns[i];
        if (correct) score++;
        else first ??= chips[i];
        if (f.value) chips[i].dataset.result = correct ? "right" : "wrong";
      }
      return { score, total: fields.length - 1, first };
    },
  };
}

// The answer key groups numbers by category. Leave each number in context.
export function numberedTable(root, task, result) {
  if (!["ch29-en1", "ch30-en1", "ch40-en2", "ch48-en3"].includes(task.id)) return;
  const entries = [...task.key.join(" ").matchAll(/([^:]+):\s*([\d, ]+)/g)];
  const labels = entries.map((m) => m[1].trim());
  const byNumber = new Map();
  entries.forEach((m, i) => {
    for (const n of m[2].split(",")) byNumber.set(Number(n), String(i + 1));
  });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const points = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const match = node.data.match(task.id === "ch48-en3" ? /^(\d+)$/ : /\((\d+)\)/);
    if (match && byNumber.has(+match[1])) points.push({ node, match });
  }
  if (points.length !== byNumber.size || points.some(({ match }, i) => Number(match[1]) !== i + 1)) return;
  const selects = points.map(({ node, match }, i) => {
    const field = document.createElement("select");
    field.setAttribute("aria-label", "Kategorie " + (i + 1));
    field.add(new Option(String(i + 1), ""));
    labels.forEach((name, j) => field.add(new Option(i + 1 + " · " + name, String(j + 1))));
    field.className = "number-pick";
    field.addEventListener("input", () => field.classList.toggle("filled", !!field.value));
    const sup = node.parentElement.closest("sup");
    if (sup) sup.replaceWith(field);
    else
      node.replaceWith(
        node.data.slice(0, match.index),
        field,
        node.data.slice(match.index + match[0].length),
      );
    return field;
  });
  result.fields.push(...selects);
  result.refresh = () => selects.forEach((f) => f.classList.toggle("filled", !!f.value));
  result.assess = () => {
    let first,
      score = 0;
    for (const [i, field] of selects.entries()) {
      const ok = field.value === byNumber.get(i + 1);
      field.classList.toggle("right", ok);
      field.classList.toggle("wrong", !ok && !!field.value);
      if (ok) score++;
      else first ??= field;
    }
    return { score, total: selects.length, first };
  };
  reference(root);
  root.insertAdjacentHTML(
    "afterbegin",
    '<div class="mark-tools">Bei jeder Zahl die passende Kategorie auswählen.</div>',
  );
  return true;
}

// A category takes one preposition but may share several nouns or verbs
// with other categories. Validate the entire vocabulary before replacing it.
export function prepositionTable(root, task, result) {
  if (!["ch34-en1", "ch35-en1"].includes(task.id)) return;
  const labels =
    task.id === "ch34-en1"
      ? [
          "Thema (emotional)",
          "Zielobjekt",
          "Ablehnung",
          "Kontakt",
          "Objekt mit Intensität",
          "Fokus",
          "Zukunft",
        ]
      : [
          "Gefahr",
          "Beginn / Ende",
          "Partner",
          "Person / Institution",
          "Thema / woher",
          "Anlass / Kombination",
          "Herkunft",
          "Basis",
          "Sinne",
          "Suche",
        ];
  const key = task.key.join(" ");
  const starts = labels.map((s) => key.indexOf(s + ":"));
  if (starts.includes(-1)) return;
  const bank = root.querySelector(".box2a");
  const words = bank.textContent.split("•").map((s) => s.trim());
  const rows = labels.map((s, i) =>
    key
      .slice(starts[i] + s.length + 1, starts[i + 1])
      .trim()
      .replace(/,$/, "")
      .split(", "),
  );
  const canonical = (s) => s.replace(/^sich\s*/, "");
  const options = task.prompt.match(/haben (.*)\?/)[1].split(", ");
  if (words.some((word) => !rows.some((r) => r.slice(1).some((item) => canonical(item) === canonical(word)))))
    return;
  if (
    rows.some(
      ([prep, ...items]) =>
        !options.includes(prep) || items.some((s) => !words.some((w) => canonical(w) === canonical(s))),
    )
  )
    return;
  const controls = [];
  const boards = labels.map((label, i) => {
    const row = document.createElement("div");
    row.className = "sort-row";
    const title = document.createElement("strong");
    title.textContent = label;
    const prep = document.createElement("select");
    prep.setAttribute("aria-label", label);
    prep.add(new Option("Präposition …", ""));
    options.forEach((s) => prep.add(new Option(s, s)));
    row.append(title, prep);
    controls.push([prep, rows[i][0]]);
    return row;
  });
  const illustration = root.querySelector(".fig4");
  illustration.after(...boards);
  reference(root);
  const items = words.map((word) => {
    const row = document.createElement("div");
    row.className = "sort-row";
    const title = document.createElement("strong");
    title.textContent = word;
    row.append(title);
    for (let i = 0; i < 2; i++) {
      const field = document.createElement("select");
      field.setAttribute("aria-label", word + " · " + (i + 1));
      field.add(new Option(i ? "Weitere Kategorie …" : "Kategorie …", ""));
      labels.forEach((label) => field.add(new Option(label, label)));
      row.append(field);
    }
    const correct = labels.filter((_, i) => rows[i].slice(1).some((s) => canonical(s) === canonical(word)));
    controls.push([[...row.querySelectorAll("select")], correct]);
    return row;
  });
  bank.replaceWith(...items);
  for (const [field] of controls) {
    const pair = [field].flat();
    result.fields.push(...pair);
    for (const f of pair) f.addEventListener("input", () => delete f.parentElement.dataset.result);
  }
  result.assess = () => {
    let score = 0,
      first;
    for (const [field, expected] of controls) {
      const pair = [field].flat();
      const actual = pair
        .map((f) => f.value)
        .filter(Boolean)
        .sort()
        .join("|");
      const ok = actual === [expected].flat().sort().join("|");
      if (ok) score++;
      else first ??= pair[0];
      if (actual) pair[0].parentElement.dataset.result = ok ? "right" : "wrong";
    }
    return { score, total: controls.length, first };
  };
  return true;
}

export function verbTable(root, task, result) {
  if (task.id !== "ch36-en1") return;
  const rows = task.key.join(" ").replace("gdacht", "gedacht").split("; ");
  const entries = [];
  const grid = document.createElement("div");
  grid.className = "verb-table";
  for (const line of rows) {
    const [verb, solutions] = line.split(": ");
    const answers = solutions.split(", ");
    const row = document.createElement("div");
    row.className = "sort-row";
    const name = document.createElement("strong");
    name.textContent = verb;
    row.append(name);
    ["Präteritum", "Perfekt", "Plusquamperfekt"].forEach((tense, i) => {
      const input = document.createElement("input");
      input.className = "gap";
      input.placeholder = tense;
      input.setAttribute("aria-label", verb + " · " + tense);
      entries.push([input, answers[i]]);
      row.append(input);
    });
    grid.append(row);
  }
  result.fields.push(...entries.map(([f]) => f));
  result.assess = () => {
    let score = 0,
      first;
    for (const [f, answer] of entries) {
      const ok = f.value.trim() === answer;
      f.classList.toggle("right", ok);
      f.classList.toggle("wrong", !ok && !!f.value);
      if (ok) score++;
      else first ??= f;
    }
    return { score, total: entries.length, first };
  };
  reference(root);
  root.prepend(grid);
  return true;
}
