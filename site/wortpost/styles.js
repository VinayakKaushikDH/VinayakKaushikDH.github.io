// The same IDs identify the reference JPEGs, CLI instructions and saved stamp preferences.
export let styles
export async function loadStyles() {
  const res = await fetch("./styles.json")
  if (!res.ok) throw Error("Stilkatalog fehlt.")
  styles = await res.json()
}
let bag = []
export function drawStyle(previous) {
  if (!bag.length) bag = Object.keys(styles)
  const choices = bag.filter((id) => id !== previous)
  const id = choices[Math.floor(Math.random() * choices.length)] || bag[0]
  bag.splice(bag.indexOf(id), 1)
  return id
}

export const panel = (id) => "./styles/" + id + ".jpg"

export function stylePicker(d) {
  const options = Object.entries(styles).map(
    ([id, [label]]) =>
      `<option value="${id}" ${d.style === id ? "selected" : ""}><img width="48" height="48" src="${panel(id)}" alt=""><span>${id} · ${label}</span></option>`,
  )
  return `<div class="art-style">
    <label for="artStyle">Bildstil</label>
    <select id="artStyle" aria-describedby="styleStatus">
      <button><selectedcontent></selectedcontent></button>
      <option value=""><span class="dice" aria-hidden="true">⚄</span><span>Zufällig</span></option>
      ${options.join("")}
    </select>
    <small id="styleStatus" role="status"></small>
  </div>`
}
