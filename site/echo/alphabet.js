const topic = "German alphabet"
const base = "https://commons.wikimedia.org/wiki/File:"

const files = [
  ["A", "De-A.ogg", 522], ["B", "De-B.ogg", 549], ["C", "De-C.ogg", 549], ["D", "De-D.ogg", 627],
  ["E", "De-E.ogg", 731], ["F", "De-F.ogg", 496], ["G", "De-G2.ogg", 1590], ["H", "De-h.ogg", 1380],
  ["I", "De-i.ogg", 1550], ["J", "De-Jota.ogg", 1850], ["K", "De-K.ogg", 758], ["L", "De-L.ogg", 627],
  ["M", "De-M.ogg", 575], ["N", "De-N.ogg", 1390], ["O", "De-O.ogg", 392], ["P", "Buchstabe P.ogg", 476],
  ["Q", "Buchstabe Q.ogg", 441], ["R", "De-R.ogg", 601], ["S", "De-S.ogg", 575], ["T", "De-T.ogg", 1440],
  ["U", "De-U.ogg", 601], ["V", "De-V.ogg", 653], ["W", "De-W.ogg", 1520], ["X", "De-X.ogg", 1320],
  ["Y", "Buchstabe Y.ogg", 894], ["Z", "De-Z.ogg", 601], ["Ä", "De-Ä.ogg", 1450],
  ["Ö", "De-Ö.ogg", 1490], ["Ü", "De-Ü.ogg", 1450, "mp3"], ["ß", "De-Eszett.ogg", 1730],
]

export const alphabet = files.map(([letter, file, ms, extension = "ogg"], i) => ({
  id: "alphabet-" + letter,
  topic,
  de: letter,
  en: "German letter name · " + (letter === "ß" ? "Eszett" : letter),
  ms,
  times: [0, ms],
  speaker: "Commons",
  audioUrl: "./alphabet/" + encodeURIComponent(letter) + "." + extension,
  sourceUrl: base + encodeURIComponent(file).replaceAll("%20", "_"),
  sourceFile: file,
  alphabetOrder: i,
}))
