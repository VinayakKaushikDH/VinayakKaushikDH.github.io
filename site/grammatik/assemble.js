// Keep the original text boxes as the saved answers. A learner can mix
// tapping and typing, including after importing an older backup.
const clean = (s) => s.trim().replace(/\s+/g, " ");
const bag = (s) =>
  s
    .toLowerCase()
    .match(/[\p{L}\d]+/gu)
    ?.sort()
    .join(" ");
function change(field, value) {
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
function tip(root, text) {
  const help = document.createElement("div");
  help.className = "mark-tools";
  help.textContent = text;
  root.prepend(help);
}

export function assemble(root, { fields, answers }) {
  if (!answers.length || !fields[0].closest(".responses") || fields[0].tagName === "SELECT") return;
  const lines = [...root.querySelectorAll("p:has(.li-num)")];
  const updates = [];
  for (const [i, field] of fields.entries()) {
    const label = field.closest("label");
    if (!label) continue;
    const number = label.firstChild.textContent.trim().replace(/\.$/, "");
    const line = lines.find((p) => p.querySelector(".li-num")?.textContent.trim() === number + ".");
    if (!line || line.querySelector("img,br") || !line.textContent.includes("•")) continue;
    const source = clean(line.textContent).replace(/^\d+\.\s*/, "");
    if (!answers[i].split(/\s+\/\s+/).some((s) => bag(s) === bag(source))) continue;
    const pieces = source.split("•").map(clean);
    const stop = /^[.?!]$/.test(pieces.at(-1)) ? pieces.pop() : "";
    if (pieces.length < 2 || pieces.some((s) => !s || /[◖◗]/.test(s))) continue;
    const bank = document.createElement("div");
    bank.className = "phrase-bank";
    bank.append(line.querySelector(".li-num"));
    const buttons = pieces.map((piece) => {
      const button = document.createElement("button");
      button.textContent = piece;
      button.draggable = true;
      button.ondragstart = (e) => e.dataTransfer.setData("text/plain", piece);
      bank.append(button);
      return button;
    });
    if (stop) bank.append(stop);
    const box = document.createElement("div");
    box.className = "responses assembly";
    box.append(bank, field);
    label.remove();
    line.replaceWith(box);
    // Match whole phrases, longest first, so repeated words remain usable.
    function update() {
      let remaining = field.value.toLowerCase();
      for (const b of [...buttons].sort((a, b) => b.textContent.length - a.textContent.length)) {
        const part = b.textContent.toLowerCase();
        let pos = remaining.indexOf(part);
        while (pos >= 0 && /\p{L}/u.test((remaining[pos - 1] || "") + (remaining[pos + part.length] || "")))
          pos = remaining.indexOf(part, pos + 1);
        const used = pos >= 0;
        if (used)
          remaining = remaining.slice(0, pos) + " ".repeat(part.length) + remaining.slice(pos + part.length);
        b.setAttribute("aria-pressed", String(used));
        b.onclick = () => {
          let text = field.value.trim();
          if (used) text = clean(text.slice(0, pos) + " " + text.slice(pos + part.length));
          else {
            const piece = b.textContent;
            if (stop && text.endsWith(stop)) text = text.slice(0, -1);
            text = text ? text + " " + piece : piece[0].toUpperCase() + piece.slice(1);
            if (stop && buttons.every((x) => x === b || x.getAttribute("aria-pressed") === "true"))
              text += stop;
          }
          change(field, text.replace(/\s+([,.!?])/g, "$1").replace(/^[.?!]$/, ""));
        };
      }
    }
    field.addEventListener("input", update);
    updates.push(update);
  }
  if (!updates.length) return;
  root.querySelector(".responses:empty")?.remove();
  tip(
    root,
    "Satzteile der Reihe nach antippen. Erneut tippen zum Entfernen. Du kannst im Feld weiterschreiben.",
  );
  return () => updates.forEach((update) => update());
}

export function commas(root, task, result) {
  if (!/^ch87-en[1456]$/.test(task.id)) return;
  const paragraphs = [...root.querySelectorAll("p")].filter((p) => p.textContent.trim());
  const single = result.fields.length === 1;
  const lines = paragraphs.map((p) => {
    const copy = p.cloneNode(true);
    copy.querySelectorAll("sup,.li-num").forEach((el) => el.remove());
    return clean(copy.textContent);
  });
  const originals = single ? [lines.join(" ")] : lines;
  const keys = single ? [task.key.join(" ")] : result.answers;
  // Some printed answers lose a space at a line break. Transfer only
  // comma positions, and only when every other character agrees.
  const strip = (s) => s.replace(/[\s,]/g, "");
  if (
    originals.length !== result.fields.length ||
    originals.some((s, i) => strip(s) !== strip(keys[i] || ""))
  )
    return;
  const updates = [];
  const answers = [];
  for (const [i, original] of originals.entries()) {
    const field = result.fields[i];
    const parts = original.split(" ");
    const positions = new Set();
    let count = 0;
    for (const c of keys[i].replace(/\s/g, "")) {
      if (c === ",") positions.add(count);
      else count += c.length;
    }
    count = 0;
    const target = parts
      .map((part) => {
        const base = part.replace(/,$/, "");
        count += base.length;
        return base + (positions.has(count) ? "," : "");
      })
      .join(" ");
    if (target.replace(/\s/g, "") !== keys[i].replace(/\s/g, "")) return;
    answers.push(target);
    const buttons = [];
    let j = 0;
    for (const p of single ? paragraphs : [paragraphs[i]]) {
      const num = p.querySelector(".li-num");
      p.replaceChildren();
      if (num) p.append(num);
      p.classList.add("punctuation");
      for (const token of lines[paragraphs.indexOf(p)].split(" ")) {
        const index = j++;
        const button = document.createElement("button");
        button.onclick = () => {
          const values = (field.value || original).split(" ");
          values[index] = values[index].endsWith(",") ? values[index].slice(0, -1) : values[index] + ",";
          change(field, values.join(" "));
        };
        button.dataset.base = token.replace(/,$/, "");
        if (/[.?!]$/.test(token)) button.disabled = true;
        buttons.push(button);
        p.append(button, " ");
      }
    }
    function update() {
      const value = clean(field.value) || original;
      const compatible = value.replace(/,/g, "") === original.replace(/,/g, "");
      const values = (compatible ? value : original).split(" ");
      for (const [n, b] of buttons.entries()) {
        b.textContent = values[n];
        b.setAttribute("aria-pressed", String(values[n].endsWith(",")));
        b.disabled = !compatible || /[.?!]$/.test(b.dataset.base);
        const line = b.parentElement;
        if (!field.hasAttribute("aria-invalid")) delete line.dataset.result;
        else line.dataset.result = field.classList.contains("right") ? "right" : "wrong";
      }
      if (!compatible) field.closest("details").open = true;
    }
    field.addEventListener("input", update);
    updates.push(update);
  }
  result.answers = answers;
  tip(
    root,
    "Wort antippen, um dahinter ein Komma zu setzen oder zu entfernen. Für eigene Formulierungen das Textfeld öffnen.",
  );
  return (first) => {
    updates.forEach((fn) => fn());
    if (first) paragraphs[single ? 0 : result.fields.indexOf(first)].querySelector("button:enabled")?.focus();
  };
}
