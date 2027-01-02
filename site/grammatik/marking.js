const pens = {
  "c21-num2": [
    ["Nominativ", "black"],
    ["Akkusativ", "blue"],
    ["Dativ", "red"],
  ],
  "c51-num4a": [
    ["Dativ", "red"],
    ["Akkusativ", "blue"],
  ],
  "c60-num3a": [
    ["Prozess", "green"],
    ["Passiv", "red"],
  ],
  "c71-num5a": [
    ["Bezugswort", "blue"],
    ["Verb", "red"],
  ],
  "ch83-en1": [
    ["Nomen", "black"],
    ["Linksattribut", "blue"],
    ["Rechtsattribut", "red"],
  ],
};
const letters = (s) => s.toLowerCase().match(/[\p{L}]+(?:-[\p{L}]+)*/gu) || [];

// Use the actual underlined fragments, with no answers stored in the script.
// A shortened answer can omit any number of intervening words.
function answerRows(root, task) {
  const rows = [...root.querySelectorAll("p:has(.li-num)")];
  const result = [];
  let solutions;
  if (task.id === "ch5-en6" || task.id === "ch72-en2") {
    solutions = Array.from(rows, () => []);
    let row;
    for (const line of task.printed.children) {
      for (const node of line.childNodes) {
        if (node.nodeType === 3) {
          const n = [...node.data.matchAll(/(?:^|\s)(\d+)\./g)].at(-1);
          if (n) row = solutions[Number(n[1]) - 1];
        } else if (node.matches(".un-line")) row?.push(...letters(node.textContent));
      }
    }
  } else if (["c51-num3", "c64-num3", "c74-num3a"].includes(task.id)) {
    solutions = task.markup.map((parts) => parts.filter((p) => p.underline).flatMap((p) => letters(p.value)));
  } else return;
  for (const [i, row] of rows.entries()) {
    if (!solutions[i]?.length || row.querySelector(".ul1")) continue;
    const tokens = [...row.querySelectorAll(".word")];
    const expected = new Set();
    let start = 0;
    for (const value of solutions[i]) {
      const index = tokens.findIndex(
        (token, j) =>
          j >= start &&
          letters(token.textContent).join(" ") === value &&
          (task.id !== "c64-num3" ||
            start ||
            letters(tokens[j + 1]?.textContent || "")[0] === solutions[i][1]),
      );
      if (index === -1) return;
      expected.add(tokens[index]);
      start = index + 1;
    }
    result.push({ row, tokens, expected });
  }
  if (result.length) return result;
}

// Some keys list the wrong choice. Others list the word left after crossing
// out its neighbour. Only grade the editions whose convention is known.
function optionRows(root, task, words) {
  const key = task.key.join(" ");
  let expected;
  if (task.id === "ch36-en3") expected = key.match(/\b(?:ist|hat|sind|haben)\b/g);
  else if (
    ["ch8-en1", "ch23-en4", "ch25-en2", "ch34-en7", "ch72-en3", "ch76-en4", "ch85-en1"].includes(task.id)
  )
    expected = letters(key.replaceAll("-", " "));
  else return;
  const rows = [];
  for (const row of root.querySelectorAll("i")) {
    if (!row.textContent.includes("/")) continue;
    const groups = [[]];
    for (const n of row.childNodes) {
      if (n.textContent === "/") groups.push([]);
      else if (n.nodeType === 1 && n.matches(".word")) groups.at(-1).push(n);
    }
    const tokens = groups.flat();
    const solution = expected?.[rows.length]?.toLowerCase();
    const correct = groups.find((g) => letters(g.map((t) => t.textContent).join(" ")).join(" ") === solution);
    if (!correct || groups.some((g) => !g.length)) return;
    const target = ["ch8-en1", "ch36-en3"].includes(task.id)
      ? tokens.filter((t) => !correct.includes(t))
      : correct;
    rows.push({ row, tokens, expected: new Set(target), groups });
  }
  if (!rows.length || rows.length !== expected.length) return;
  const choices = new Set(rows.flatMap((r) => r.tokens));
  for (const w of words) if (!choices.has(w)) w.disabled = true;
  root.classList.add("alternatives");
  return rows;
}

function read(value) {
  const map = new Map();
  for (const item of value.split(",")) {
    if (!/^\d+(:[123])?$/.test(item)) continue;
    const [i, pen = 1] = item.split(":").map(Number);
    map.set(i, pen);
  }
  return map;
}

export function markings(root, task) {
  const field = document.createElement("input");
  field.type = "hidden";
  const strike = /streichen sie/i.test(task.prompt) && !/unterstreichen/i.test(task.prompt);
  const palette = pens[task.id];
  const words = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (
      !node.parentElement.closest("button,.li-num,a,.list-para4,.line,.responses,textarea,select") &&
      /\p{L}/u.test(node.data)
    )
      nodes.push(node);
  }
  // Preserve the published B2–C1 word indices, including the worked example.
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const token of node.data.split(/(\s+|\/)/)) {
      if (!/\p{L}/u.test(token)) {
        fragment.append(token);
        continue;
      }
      const word = document.createElement("button");
      word.className = strike ? "word strike" : "word";
      word.textContent = token;
      word.tabIndex = -1;
      words.push(word);
      fragment.append(word);
    }
    node.replaceWith(fragment);
  }
  if (!words.length) return;
  const options = optionRows(root, task, words);
  const rows = options || answerRows(root, task);
  if (["ch5-en6", "c64-num3"].includes(task.id)) {
    const sample = words[0].closest("p");
    sample.classList.add("worked");
    for (const word of sample.querySelectorAll(".word")) word.disabled = true;
  }
  const enabled = words.filter((w) => !w.disabled);
  const bar = document.createElement("div");
  bar.className = "mark-tools";
  const tip = document.createElement("span");
  tip.textContent = strike ? "Zum Streichen tippen oder ziehen." : "Zum Markieren tippen oder ziehen.";
  if (options) tip.textContent = strike ? "Falsche Form antippen." : "Passende Form antippen.";
  if (task.id === "ch72-en2") tip.textContent += " Die Buchlösung beginnt bei Satz 2.";
  bar.append(tip);
  let pen = 1,
    selected = new Map(),
    gesture,
    anchor;
  const history = [];
  const undo = document.createElement("button");
  undo.textContent = "↶ Rückgängig";
  undo.disabled = true;
  bar.append(undo);
  if (palette) {
    const group = document.createElement("div");
    for (const [i, [name, color]] of palette.entries()) {
      const button = document.createElement("button");
      button.textContent = name;
      button.dataset.ink = color;
      button.setAttribute("aria-pressed", String(i === 0));
      button.onclick = () => {
        pen = i + 1;
        for (const b of group.children) b.setAttribute("aria-pressed", String(b === button));
      };
      group.append(button);
    }
    bar.append(group);
  }
  root.prepend(bar);
  root.append(field);
  root.classList.add("markable");
  function paint(state) {
    words.forEach((word, i) => {
      const ink = state.get(i);
      word.setAttribute("aria-pressed", String(!!ink));
      word.dataset.ink = palette?.[ink - 1]?.[1] || "accent";
      if (palette)
        word.setAttribute("aria-label", word.textContent + (ink ? ", " + palette[ink - 1][0] : ""));
    });
    undo.disabled = !history.length;
  }
  function matches({ tokens, expected }, state) {
    return tokens.every((w) => expected.has(w) === state.has(words.indexOf(w)));
  }
  function commit(next, remember = true) {
    if (remember) {
      history.push(selected);
      if (history.length > 50) history.shift();
    }
    for (const entry of rows || []) {
      const { row, tokens } = entry;
      if (
        row.dataset.result &&
        tokens.some((w) => selected.get(words.indexOf(w)) !== next.get(words.indexOf(w)))
      ) {
        if (matches(entry, next)) row.dataset.result = "right";
        else delete row.dataset.result;
      }
    }
    selected = next;
    paint(selected);

    field.value = [...selected]
      .sort(([a], [b]) => a - b)
      .map(([i, v]) => (v === 1 ? String(i) : i + ":" + v))
      .join(",");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  undo.onclick = () => {
    if (history.length) commit(history.pop(), false);
  };
  function range(a, b, base = selected) {
    if (options) {
      const row = options.find((r) => r.tokens.includes(words[a]));
      const next = new Map(selected);
      for (const token of row.tokens) next.delete(words.indexOf(token));
      if (!selected.has(a)) {
        for (const token of row.groups.find((g) => g.includes(words[a]))) next.set(words.indexOf(token), 1);
      }
      return next;
    }
    const next = new Map(base);
    const erase = base.get(a) === pen;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      if (words[i].disabled) continue;
      if (erase) next.delete(i);
      else next.set(i, pen);
    }
    return next;
  }
  let focus = enabled[0];
  focus.tabIndex = 0;
  function cursor(word) {
    focus.tabIndex = -1;
    focus = word;
    focus.tabIndex = 0;
  }
  for (const [i, word] of words.entries()) {
    if (word.disabled) continue;
    word.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || word.disabled) return;
      anchorKey = null;
      cursor(word);
      const start = !options && e.shiftKey && anchor != null ? anchor : i;
      gesture = { start, end: i, pointer: e.pointerId };
      word.setPointerCapture(e.pointerId);
      paint(range(start, i));
    };
    word.onpointermove = (e) => {
      if (gesture?.pointer !== e.pointerId) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest(".word");
      const end = words.indexOf(hit);
      if (end < 0 || hit.disabled || end === gesture.end) return;
      gesture.end = end;
      paint(range(gesture.start, end));
    };
    word.onpointerup = (e) => {
      if (gesture?.pointer !== e.pointerId) return;
      const { start, end } = gesture;
      gesture = null;
      anchor = start;
      commit(range(start, end));
    };
    word.onlostpointercapture = word.onpointercancel = (e) => {
      if (gesture?.pointer === e.pointerId) {
        gesture = null;
        paint(selected);
      }
    };
    word.onclick = (e) => {
      if (e.detail !== 0) return;
      cursor(word);
      anchor = i;
      commit(range(i, i));
    };
    word.onkeydown = (e) => {
      if (e.key === "Escape" && gesture) {
        gesture = null;
        paint(selected);
      }
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const next = enabled[enabled.indexOf(word) + (e.key === "ArrowLeft" ? -1 : 1)];
      if (!next || next.disabled) return;
      if (e.shiftKey && !options) {
        if (!anchorKey) {
          anchorKey = { index: i, original: selected };
          history.push(selected);
          if (history.length > 50) history.shift();
        }
        commit(range(anchorKey.index, words.indexOf(next), anchorKey.original), false);
      } else anchorKey = null;
      cursor(next);
      next.focus();
    };
  }
  let anchorKey;
  root.addEventListener("keyup", (e) => {
    if (e.key === "Shift") anchorKey = null;
  });
  return {
    field,
    refresh() {
      selected = read(field.value);
      for (const index of selected.keys()) if (!words[index] || words[index].disabled) selected.delete(index);
      paint(selected);
    },
    assess:
      rows &&
      (() => {
        let score = 0,
          first;
        for (const entry of rows) {
          const { row, tokens } = entry;
          const correct = matches(entry, selected);
          if (tokens.some((w) => w.getAttribute("aria-pressed") === "true"))
            row.dataset.result = correct ? "right" : "wrong";
          else delete row.dataset.result;
          if (correct) score++;
          else first ??= tokens[0];
        }
        return { score, total: rows.length, first };
      }),
  };
}
