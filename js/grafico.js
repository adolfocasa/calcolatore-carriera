// grafico.js
// Disegna il grafico della media ponderata. Qui non si calcola nessuna media:
// i valori arrivano già pronti dalla funzione "andamento" di calcoli.js.
//
// Il disegno è in SVG, cioè un'immagine fatta di elementi (cerchi, linee, testi)
// come una pagina HTML. La posizione (0, 0) è in alto a sinistra e y cresce
// verso il BASSO: per questo le medie alte hanno una y piccola.

const ALTEZZA = 240;
// Spazio intorno al disegno, per i numeri a sinistra e le date in basso.
const MARGINE = { sopra: 12, destra: 14, sotto: 28, sinistra: 30 };

// Crea un elemento SVG con i suoi attributi, per esempio
// creaSvg("circle", { cx: 10, cy: 20, r: 5 }).
function creaSvg(tag, attributi) {
  const elemento = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const nome in attributi) {
    elemento.setAttribute(nome, attributi[nome]);
  }
  return elemento;
}

function creaTesto(x, y, testo, allineamento) {
  const elemento = creaSvg("text", { x: x, y: y, "text-anchor": allineamento });
  elemento.textContent = testo;
  return elemento;
}

// "2026-01-20" diventa "gen 2026".
function meseAnno(data) {
  return new Date(`${data}T00:00:00`).toLocaleDateString("it-IT", {
    month: "short",
    year: "numeric",
  });
}

// Disegna il grafico dentro "contenitore".
//   punti: il risultato di andamento(), con almeno un elemento
//   valoreLode: serve a decidere fin dove può arrivare la scala verticale
//   quandoScelto: funzione chiamata con la posizione dell'esame toccato
function disegnaGrafico(contenitore, punti, valoreLode, quandoScelto) {
  const larghezza = contenitore.clientWidth;
  const medie = punti.map((punto) => punto.media);
  const { minimo, massimo, tacche } = scalaGrafico(medie, valoreLode);
  const fondo = ALTEZZA - MARGINE.sotto;
  const destra = larghezza - MARGINE.destra;

  // Lo spazio orizzontale è diviso in colonne uguali, una per esame,
  // e ogni punto sta al centro della sua colonna.
  const colonna = (destra - MARGINE.sinistra) / punti.length;
  const x = (i) => MARGINE.sinistra + colonna * (i + 0.5);

  // Trasforma un voto in altezza: il minimo sta sul fondo, il massimo in cima.
  const y = (voto) =>
    fondo - ((voto - minimo) / (massimo - minimo)) * (fondo - MARGINE.sopra);

  const svg = creaSvg("svg", { width: larghezza, height: ALTEZZA, "aria-hidden": "true" });

  // Linee orizzontali di riferimento con il loro numero.
  for (const voto of tacche) {
    svg.append(
      creaSvg("line", { class: "griglia", x1: MARGINE.sinistra, x2: destra, y1: y(voto), y2: y(voto) }),
      creaTesto(MARGINE.sinistra - 8, y(voto) + 4, voto, "end")
    );
  }

  // Sotto il grafico bastano la prima e l'ultima data.
  const ultimo = punti.length - 1;
  if (ultimo === 0) {
    svg.append(creaTesto(x(0), ALTEZZA - 6, meseAnno(punti[0].esame.data), "middle"));
  } else {
    svg.append(
      creaTesto(MARGINE.sinistra, ALTEZZA - 6, meseAnno(punti[0].esame.data), "start"),
      creaTesto(destra, ALTEZZA - 6, meseAnno(punti[ultimo].esame.data), "end")
    );
  }

  // Linea verticale che indica l'esame scelto: la sposta evidenziaPunto().
  svg.append(creaSvg("line", { class: "cursore", y1: MARGINE.sopra, y2: fondo }));

  // Linea della media: un elenco di coordinate "x,y" separate da spazi.
  const coordinate = punti.map((punto, i) => `${x(i)},${y(punto.media)}`).join(" ");
  svg.append(creaSvg("polyline", { class: "linea-media", points: coordinate }));

  // Un piccolo cerchio sulla linea per ogni esame: evidenziaPunto() ne decide
  // il raggio "r". Con un solo esame la linea non si vede, ma il cerchio sì.
  punti.forEach((punto, i) => {
    svg.append(creaSvg("circle", { class: "punto-media", cx: x(i), cy: y(punto.media) }));
  });

  // Sopra a tutto, colonne trasparenti: toccare una striscia intera
  // è molto più facile che centrare un cerchio piccolo.
  punti.forEach((punto, i) => {
    const area = creaSvg("rect", {
      class: "area-tocco",
      x: x(i) - colonna / 2,
      y: 0,
      width: colonna,
      height: ALTEZZA,
    });
    area.addEventListener("click", () => quandoScelto(i));
    area.addEventListener("pointerenter", () => quandoScelto(i)); // passaggio del mouse
    svg.append(area);
  });

  contenitore.replaceChildren(svg);
}

// Mette in evidenza un esame nel grafico già disegnato.
function evidenziaPunto(contenitore, posizione) {
  const cerchi = contenitore.querySelectorAll(".punto-media");
  cerchi.forEach((cerchio, i) => cerchio.setAttribute("r", i === posizione ? 6 : 3.5));

  const x = cerchi[posizione].getAttribute("cx");
  const cursore = contenitore.querySelector(".cursore");
  cursore.setAttribute("x1", x);
  cursore.setAttribute("x2", x);
}
