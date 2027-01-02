import { positionTable, numberedTable, prepositionTable, verbTable } from "./tables.js";
import { sorting, alternatives, shortChoices } from "./sorting.js";
import { assemble, commas } from "./assemble.js";
import { markings } from "./marking.js";
import { crossword, colorPuzzle } from "./puzzles.js";
import { pairExercise } from "./matching.js";

// The key switches between numbered items, dialogues and runs of short forms.
// Only attach automatic checks when the number of fields and forms agrees.
function numbered(lines) {
  const key = lines
    .join(" ")
    .replace(/^(\d+) /, "$1. ")
    .replace(/(– )(\d+) (?=\p{L})/gu, "$1$2. ")
    .replace(/\s+–\s+(?=\d+\.?\s*\p{L})/gu, " ");
  const marks = [...key.matchAll(/(?:^|\s)(\d{1,2})(?:\s*\.\s*|\s*(?=[A-Z](?:,|\s|$)))/g)];
  if (marks.length < 2 || marks[0].index || marks.some((m, i) => +m[1] !== i + 1)) return [];
  return marks.map((m, i) =>
    key
      .slice(m.index + m[0].length, marks[i + 1]?.index)
      .trim()
      .replace(/,\s*$/, ""),
  );
}
const split = (s) => s.split(/\s*–\s*|\s*,\s*|\s*…\s*/).filter(Boolean);
const groups = (s) => s.split(/\s+–\s+/).filter(Boolean);
const normalize = (s) =>
  s
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "")
    .replace(/\s*,\s*/g, ",")
    .replace(/^[–—]$/, "-");
const letters = (s) => /^[A-Z](?:,\s*[A-Z])*$/.test(s);
function correct(field, answer) {
  const value = normalize(field.value);
  if (!value) return false;
  if (letters(answer))
    return (
      value.toUpperCase().replace(/[, +]/g, "").split("").sort().join("") ===
      answer.replace(/[, ]/g, "").split("").sort().join("")
    );
  if (value === normalize(answer)) return true;
  return answer.split(/\s*\/\s*/).some((option) => {
    const goal = normalize(option);
    if (goal === value || goal.replace(/\s*…\s*/g, ",") === value || goal.replace(/\s*…\s*/g, " ") === value)
      return true;
    const prefix = field.dataset.stem;
    if (prefix && goal.toLowerCase().startsWith(prefix.toLowerCase())) {
      return (goal.slice(prefix.length) || "-") === value;
    }
    return false;
  });
}

function inline(root) {
  const iter = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (iter.nextNode()) if (iter.currentNode.data.includes("_")) nodes.push(iter.currentNode);
  const fields = [];
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    node.data.split(/_+/).forEach((part, i, pieces) => {
      fragment.append(part);
      if (i === pieces.length - 1) return;
      const field = document.createElement("input");
      field.dataset.stem = part.match(/(\p{L}+)$/u)?.[1] || part.match(/\b([Dd]|mein|welch)\s+$/)?.[1] || "";
      field.className = "gap";
      fields.push(field);
      fragment.append(field);
    });
    node.replaceWith(fragment);
  }
  return fields;
}

function written(root, answers, labels, long = false) {
  const group = document.createElement("div");
  group.className = "responses";
  const fields = [];
  for (const [i, answer] of answers.entries()) {
    const row = document.createElement("label");
    row.append(labels?.[i] || String(i + 1));
    const field = document.createElement(long || answer.length > 35 ? "textarea" : "input");
    field.rows = 2;
    field.placeholder = letters(answer) ? "Buchstaben" : "Antwort";
    row.append(field);
    fields.push(field);
    group.append(row);
  }
  if (!long && answers.every((a) => a.length < 17)) group.classList.add("short");
  root.append(group);
  return fields;
}

function foldNotes(root) {
  const notes = [...root.querySelectorAll(":scope > textarea, :scope > .responses")];
  if (!notes.length) return;
  const optional = document.createElement("details");
  optional.className = "optional-notes";
  optional.innerHTML = "<summary>Notizen und eigene Antworten</summary>";
  optional.append(...notes);
  root.append(optional);
}

export function prepare(root, task) {
  if (task.table) return positionTable(root, task.table);
  const result = task.printed ? advanced(root, task) : basic(root, task);
  if (
    verbTable(root, task, result) ||
    prepositionTable(root, task, result) ||
    numberedTable(root, task, result) ||
    sorting(root, task, result) ||
    alternatives(root, task, result)
  ) {
    if (!result.multi || result.assess) foldNotes(root);
  } else if (task.id.startsWith("ch87-")) {
    const refresh = commas(root, task, result);
    if (refresh) {
      foldNotes(root);
      root.querySelector(".optional-notes summary").textContent = "Text selbst bearbeiten";
      result.refresh = refresh;
    }
  } else if (result.mark) {
    const marks = markings(root, task);
    if (marks) {
      // A1–B1 adds the selection after existing drafts. B2–C1 already
      // stored it between the gaps and the note.
      if (task.printed) result.fields.splice(result.fields.length - 1, 0, marks.field);
      else result.fields.push(marks.field);
      result.refresh = marks.refresh;
      result.assess = marks.assess;
      if (!result.multi) foldNotes(root);
    }
  } else if (!result.refresh) {
    result.refresh = shortChoices(task, result) || assemble(root, result);
  }
  return result;
}

function basic(root, task) {
  const { id, key, prompt } = task;

  if (root.querySelector(".li-num-para")) {
    const pairing = pairExercise(root, task);
    if (pairing) return pairing;
  }
  let fields = inline(root);
  let rows = numbered(key);
  let answers = [];
  const compact = key.flatMap((line) => split(line.replace(/^\d+\.\s*/, "")));
  if (fields.length) {
    let forms = rows.length ? rows.flatMap(split) : compact;
    if (id === "c5-num1") forms = split(rows.join(", ").replace("könnt können", "könnt, können"));
    if (["c32-num3", "c36-num4", "c37-num2"].includes(id)) forms = forms.flatMap((v) => v.split(" "));
    if (id === "c55-num1") forms = forms.flatMap((v) => v.split(" / "));
    if (id === "c72-num5") forms = forms.flatMap((v) => v.split(" - "));
    answers = [forms, rows, compact].find((a) => a.length === fields.length) || [];
    fields.forEach((f, i) => {
      const len = (answers[i] || "").split("/")[0].length;
      f.style.width = Math.max(4, Math.min(18, len + 2)) + "ch";
    });
  } else {
    if (id === "c6-num2") {
      const [verbs, pairs] = key[0].split(/ (?=1 [A-Z] –)/);
      const matches = numbered([pairs]);
      rows = numbered([verbs]).map((v, i) => v + ", " + matches[i]);
    }
    if (id === "c2-num3a") {
      rows = [...numbered([key[0]]), ...key[1].split(" – ").map((s) => s.slice(2).replace("/", ", "))];
    }
    if (id === "c62-num4")
      rows = ["gelegen", "gehangen", "gestellt", "gesessen", "gesetzt", "gelegt", "gehängt"];
    if (rows.length) answers = rows;
    else if (key.length && !key.some((s) => s.includes(":"))) {
      const parts = key.flatMap(groups);
      if (parts.length > 1) answers = parts;
    }
    if (
      [
        "c3-num2",
        "c10-num1",
        "c23-num2",
        "c25-num2",
        "c35-num5",
        "c53-num5",
        "c55-num6",
        "c58-num1a",
      ].includes(id)
    )
      answers = [];
    answers = answers.map((s) => s.replace(/^\d+\.\s+/, ""));
    if (id === "c2-num3a") {
      fields = written(root, answers, ["1", "2", "3", "4", "5", "A", "B", "C", "D", "E"]);
    } else if (answers.length) fields = written(root, answers);
  }
  if (!fields.length || /unterstreichen|markieren|und kombinieren/i.test(prompt)) {
    const notes = document.createElement("textarea");
    notes.rows = 5;
    notes.placeholder = fields.length
      ? "Weitere Antworten oder Markierungen"
      : "Deine Antworten oder Notizen";
    notes.setAttribute("aria-label", notes.placeholder);
    root.append(notes);
    fields.push(notes);
  }
  if (
    answers.length !== fields.length ||
    /[():]|Beispiel/.test(answers.join(" ")) ||
    /eigene|mehrere|markieren|unterstreichen|Beispiel[e]? für/i.test(prompt)
  )
    answers = [];
  for (const [i, field] of fields.entries()) {
    field.autocomplete = "off";
    field.spellcheck = false;
    field.setAttribute("autocapitalize", "off");
    field.setAttribute("aria-label", "Antwort " + (i + 1));
  }
  const mark = /unterstreichen|markieren/i.test(prompt) && !answers.length;
  return { fields, answers, mark };
}

export function check(fields, answers) {
  let score = 0;
  fields.forEach((field, i) => {
    const ok = correct(field, answers[i]);
    field.classList.toggle("right", ok);
    field.classList.toggle("wrong", !ok && !!field.value.trim());
    field.setAttribute("aria-invalid", String(!ok));
    if (ok) score++;
  });
  return score;
}

// B2–C1 often starts the key at 2 because the first row is a worked example.
function rowsFromKey(lines) {
  const text = lines.join(" ");
  const marks = [...text.matchAll(/(?:^|\s)(\d{1,2})\.(?!\d)\s*/g)];
  const first = Number(marks[0]?.[1]);
  if (marks.length < 2 || marks[0].index || first > 3 || marks.some((m, i) => Number(m[1]) !== i + first))
    return [];
  return marks.map((m, i) => ({
    label: m[1],
    value: text
      .slice(m.index + m[0].length, marks[i + 1]?.index)
      .trim()
      .replace(/\s*–$/, ""),
  }));
}

function choices(root, options, answers = [], count = answers.length, labels = []) {
  const group = document.createElement("div");
  group.className = "responses";
  const fields = [];
  for (let i = 0; i < count; i++) {
    const label = document.createElement("label");
    const select = document.createElement("select");
    select.add(new Option("Auswählen …", ""));
    const items = Array.isArray(options[0]) ? options[i] : options;
    for (const item of items) select.add(new Option(item, item));
    label.append(labels[i] || String(i + 1), select);
    fields.push(select);
    group.append(label);
  }
  root.append(group);
  return { fields, answers: answers.map((a, i) => (Array.isArray(options[0]) ? options[i] : options)[a]) };
}

function advanced(root, task) {
  const { id, controls, key, prompt } = task;
  if (id === "ch78-en5" || id === "ch79-en8") return crossword(root, id);
  if (id === "ch34-en6") {
    const exercise = colorPuzzle(root);
    exercise.fields.push(...inline(root));
    return exercise;
  }
  // Fallback for an older, locally restored archive without the two table keys.
  if (id === "ch6-en1" || id === "ch7-en1") {
    const words = root.querySelector(".box2,.box2a").textContent.split("•");
    const result = choices(
      root,
      words.map((word) => ["← " + word.trim(), word.trim() + " →"]),
      [],
      words.length,
    );
    result.fields.forEach((f, i) => (f.options[0].textContent = words[i].trim()));
    return result;
  }
  if (controls?.pairs) return pairExercise(root, task);
  if (controls?.options) return choices(root, controls.options, controls.answers, controls.count);
  if (id === "ch20-en1") {
    const options = root
      .querySelector(".box2")
      .textContent.split("•")
      .map((v) => v.trim());
    const matches = [...key.join(" ").matchAll(/(\d[ab])\s+([^.]+\.)/g)];
    const answers = matches.map((m) => options.indexOf(m[2]));
    if (matches.length === options.length && !answers.includes(-1))
      return choices(
        root,
        options,
        answers,
        answers.length,
        matches.map((m) => m[1]),
      );
  }
  if (id === "ch14-en1") {
    const options = ["a", "b"];
    const answers = [...key[0].matchAll(/\d+\.([ab])/g)].map((m) => options.indexOf(m[1]));
    return choices(root, options, answers);
  }
  if (id === "ch19-en1" || id === "ch19-en2") {
    const fields = [],
      answers = [];
    const verbs = key[0].split(": ").at(-1).split(", ");
    for (const row of root.querySelectorAll("tr")) {
      const cell = row.lastElementChild;
      if (!cell.textContent.includes("□")) continue;
      const select = document.createElement("select");
      for (const item of ["", "Ja", "Nein"]) select.add(new Option(item || "–", item));
      select.setAttribute("aria-label", "Passiv möglich? " + row.textContent);
      answers.push(verbs.includes(cell.previousElementSibling.textContent.trim()) ? "Ja" : "Nein");
      cell.replaceChildren(select);
      fields.push(select);
    }
    if (id === "ch19-en1") return { fields, answers };
    fields.push(...written(root, [""], ["b"], true));
    return { fields, answers: [] };
  }
  const rows = rowsFromKey(key);
  const labels = rows.map((r) => r.label);
  const values = rows.map((r) => r.value);
  const marking = /markieren|unterstreichen|streichen sie/i.test(prompt) && !!root.textContent.trim();
  const multi =
    root.querySelector(".list-para4,.dlist-para4") || task.printed.querySelectorAll(".end-num").length > 1;
  const manual =
    multi ||
    marking ||
    /musterlösung|zum beispiel|mehrere lösungen|möglich[e]? lösung|\(|\)/i.test(key.join(" ")) ||
    task.printed.querySelector("img,table");
  let fields = inline(root),
    answers = [];
  if (fields.length) {
    const parts = values.length ? values : key;
    const splits = [parts, parts.flatMap((s) => s.split(/\s+–\s+|\s*…\s*/)), parts.flatMap(split)];
    if (id === "ch3-en6") splits.push(parts.flatMap((s) => s.split(" ")));
    if (id === "ch12-en5") splits.unshift(parts.map((s) => s.replace(/^(Selbst|Auch) wenn /, "")));
    if (!manual) answers = splits.find((a) => a.length === fields.length && a.every((v) => v.trim())) || [];
    fields.forEach((field, i) => {
      const before =
        field.previousSibling?.textContent || field.parentElement.previousSibling?.textContent || "";
      field.dataset.stem = before.match(/(\p{L}+)$/u)?.[1] || "";
      field.style.width = Math.max(5, Math.min(32, (answers[i]?.length || 10) + 3)) + "ch";
    });
  } else if (!multi && values.length && !marking) {
    fields = written(root, values, labels);
    if (!manual) answers = values;
  }
  if (!fields.length && !marking && !multi && root.querySelectorAll(".li-num").length > 1) {
    const numbers = [...root.querySelectorAll(".li-num")].map((el) => el.textContent.trim());
    fields = written(
      root,
      numbers.map(() => ""),
      numbers,
      true,
    );
  }
  if (
    !fields.length ||
    marking ||
    multi ||
    (root.querySelector(".gap") && !answers.length && !values.length)
  ) {
    const notes = document.createElement("textarea");
    notes.rows = 5;
    notes.placeholder = fields.length ? "Weitere Antworten oder Notizen" : "Deine Antworten";
    fields.push(notes);
    root.append(notes);
    answers = [];
  }
  fields.forEach((field, i) => {
    field.autocomplete = "off";
    field.spellcheck = false;
    field.setAttribute("aria-label", "Antwort " + (labels[i] || i + 1));
  });
  return { fields, answers, mark: marking, multi };
}
