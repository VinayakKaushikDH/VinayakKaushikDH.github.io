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

function written(root, answers, labels) {
  const group = document.createElement("div");
  group.className = "responses";
  const fields = [];
  for (const [i, answer] of answers.entries()) {
    const row = document.createElement("label");
    row.append(labels?.[i] || String(i + 1));
    const field = document.createElement(answer.length > 35 ? "textarea" : "input");
    field.rows = 2;
    field.placeholder = letters(answer) ? "Buchstaben" : "Antwort";
    row.append(field);
    fields.push(field);
    group.append(row);
  }
  if (answers.every((a) => a.length < 17)) group.classList.add("short");
  root.append(group);
  return fields;
}

export function prepare(root, task) {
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
  return { fields, answers };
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
