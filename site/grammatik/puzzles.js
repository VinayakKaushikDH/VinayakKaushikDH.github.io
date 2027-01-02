// The book supplies empty grids as illustrations. Positions are column, row,
// direction (1 = down) and length. Keep one saved word per clue.
const puzzles = {
  "ch78-en5": [
    [0, 11, 0, 6],
    [5, 12, 0, 5],
    [2, 0, 1, 9],
    [5, 9, 1, 8],
    [4, 3, 1, 7],
    [1, 5, 0, 5],
    [0, 7, 0, 7],
    [8, 7, 1, 7],
    [1, 16, 1, 4],
    [0, 16, 0, 6],
    [4, 9, 0, 6],
    [0, 1, 0, 6],
  ],
  "ch79-en8": [
    [1, 4, 0, 6],
    [1, 10, 1, 7],
    [8, 5, 1, 6],
    [6, 1, 0, 6],
    [3, 10, 0, 9],
    [11, 5, 1, 6],
    [4, 9, 1, 7],
    [4, 7, 0, 6],
    [3, 0, 1, 6],
    [0, 12, 0, 6],
    [9, 10, 1, 7],
    [6, 1, 1, 7],
  ],
};

export function crossword(root, id) {
  const grid = document.createElement("div");
  grid.className = "crossword";
  grid.style.gridTemplateColumns = "repeat(" + (id === "ch78-en5" ? 10 : 12) + ",1fr)";
  const fields = [],
    cells = new Map();
  const lines = root.querySelectorAll("p:has(.li-num)");
  const second = root.querySelector(".list-para4");
  second.before(grid);
  const original = root.querySelector(".fig4");
  const reference = document.createElement("details");
  reference.innerHTML = "<summary>Vorlage im Buch</summary>";
  original.before(reference);
  reference.append(original);
  for (const [i, [x, y, down, length]] of puzzles[id].entries()) {
    const field = document.createElement("input");
    field.className = "gap";
    field.style.width = length + 3 + "ch";
    field.maxLength = length;
    field.setAttribute("aria-label", "Wort " + (i + 1));
    lines[i].append(field);
    fields.push(field);
    for (let j = 0; j < length; j++) {
      const position = y + 1 + down * j + " / " + (x + 1 + (1 - down) * j);
      if (!cells.has(position)) {
        const box = document.createElement("button");
        box.style.gridArea = position;
        const letter = document.createElement("span");
        box.append(letter);
        grid.append(box);
        cells.set(position, { box, letter, parts: [] });
      }
      const { box, parts } = cells.get(position);
      parts.push({ field, j });
      if (!j) box.dataset.number = box.dataset.number ? box.dataset.number + "/" + (i + 1) : i + 1;
      box.setAttribute("aria-label", "Wort " + (i + 1));
      box.onclick = () => field.focus();
    }
  }
  function refresh() {
    for (const { box, letter, parts } of cells.values()) {
      const letters = new Set(parts.map(({ field, j }) => field.value[j]?.toLowerCase()).filter(Boolean));
      letter.textContent = [...letters].join("/");
      box.classList.toggle("conflict", letters.size > 1);
    }
  }
  grid.before("Bei unterschiedlichen Buchstaben färbt sich die Kreuzung rot.");
  root.addEventListener("input", refresh);
  const notes = document.createElement("textarea");
  notes.rows = 6;
  notes.placeholder = "b) Deine Sätze";
  second.after(notes);
  fields.push(notes);
  return { fields, answers: [], refresh };
}

// The numbers are printed inside irregular shapes. Tint the paper around
// each selected number, leaving the illustration and its labels readable.
export function colorPuzzle(root) {
  const img = root.querySelector("img");
  const fields = [];
  const canvas = document.createElement("canvas");
  canvas.className = "coloring";
  img.closest(".zoom").before(canvas);
  const ctx = canvas.getContext("2d");
  const points = [
    [40, 20],
    [134, 13],
    [219, 20],
    [305, 24],
    [400, 16],
    [39, 49],
    [135, 43],
    [219, 43],
    [261, 57],
    [375, 37],
    [40, 75],
    [136, 74],
    [219, 63],
    [304, 82],
    [400, 53],
    [42, 105],
    [133, 102],
    [220, 87],
    [400, 78],
    [40, 131],
    [97, 121],
    [220, 118],
    [304, 120],
    [373, 104],
    [42, 157],
    [135, 135],
    [134, 160],
    [220, 155],
    [301, 152],
    [398, 126],
    [398, 151],
    [40, 186],
    [135, 185],
    [220, 185],
    [303, 181],
    [373, 179],
    [40, 209],
    [133, 209],
    [219, 209],
    [305, 206],
    [399, 201],
    [17, 232],
    [102, 232],
    [197, 233],
    [273, 231],
    [396, 229],
    [70, 251],
    [102, 251],
    [205, 251],
    [274, 252],
    [372, 252],
    [28, 264],
    [90, 269],
    [134, 264],
    [190, 269],
    [247, 264],
    [304, 265],
    [351, 269],
    [408, 264],
    [28, 288],
    [81, 288],
    [135, 288],
    [191, 288],
    [245, 288],
    [303, 288],
    [356, 288],
    [409, 288],
  ];
  function refresh() {
    if (!img.naturalWidth) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#e46a4f";
    const numbers = [];
    for (const field of fields) {
      const n = Number(field.value.match(/\((\d+)\)/)?.[1]);
      if (!points[n - 1]) continue;
      numbers.push(n);
      const [x, y] = points[n - 1];
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    canvas.setAttribute("aria-label", "Markierte Felder: " + numbers.join(", "));
  }
  for (const part of root.querySelectorAll(".li-para2 i")) {
    const field = document.createElement("select");
    field.add(new Option("…", ""));
    for (const value of part.textContent.split("/")) field.add(new Option(value.trim(), value.trim()));
    field.setAttribute("aria-label", part.parentElement.textContent);
    part.replaceWith(field);
    fields.push(field);
  }
  img.addEventListener("load", refresh);
  root.addEventListener("input", refresh);
  return { fields, answers: [], refresh };
}
