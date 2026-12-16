// Test delle funzioni di calcolo. Si eseguono dal terminale con: node --test
// Ogni test confronta il risultato di una funzione con un valore calcolato a mano.

const test = require("node:test");
const assert = require("node:assert/strict");
const calcoli = require("../js/calcoli.js");

// Esami di esempio, usati in più test.
const analisi = { nome: "Analisi 1", cfu: 9, tipo: "voto", voto: 30, lode: true, data: "2026-06-20", anno: 1 };
const fisica = { nome: "Fisica", cfu: 6, tipo: "voto", voto: 24, lode: false, data: "2026-01-20", anno: 2 };
const inglese = { nome: "Inglese", cfu: 3, tipo: "idoneita", voto: null, lode: false, data: "2026-02-10", anno: 1 };
const esami = [analisi, fisica, inglese];

// I computer rappresentano i decimali con piccolissimi errori (0.1 + 0.2 non fa
// esattamente 0.3), quindi controlliamo che i numeri siano "quasi" uguali.
function quasiUguale(ottenuto, atteso) {
  assert.ok(
    Math.abs(ottenuto - atteso) < 0.000001,
    `atteso ${atteso}, ottenuto ${ottenuto}`
  );
}

test("la lode vale quanto indicato nelle impostazioni", () => {
  assert.equal(calcoli.valoreVoto(analisi, 32), 32);
  assert.equal(calcoli.valoreVoto(fisica, 32), 24);
});

test("medie e base di laurea con lode = 30", () => {
  quasiUguale(calcoli.mediaAritmetica(esami, 30), 27);
  const ponderata = calcoli.mediaPonderata(esami, 30); // (30×9 + 24×6) / 15
  quasiUguale(ponderata, 27.6);
  quasiUguale(calcoli.baseLaurea(ponderata), 101.2);
});

test("medie e base di laurea con lode = 32", () => {
  quasiUguale(calcoli.mediaAritmetica(esami, 32), 28);
  const ponderata = calcoli.mediaPonderata(esami, 32); // (32×9 + 24×6) / 15
  quasiUguale(ponderata, 28.8);
  quasiUguale(calcoli.baseLaurea(ponderata), 105.6);
});

test("la base può superare 110 se la lode vale più di 30", () => {
  quasiUguale(calcoli.baseLaurea(calcoli.mediaPonderata([analisi], 33)), 121);
});

test("le idoneità contano per i CFU", () => {
  assert.equal(calcoli.cfuTotali(esami), 18);
  assert.equal(calcoli.cfuMancanti(18, 180), 162);
});

test("i CFU mancanti non diventano negativi", () => {
  assert.equal(calcoli.cfuMancanti(186, 180), 0);
});

test("senza voti le medie e la base sono null", () => {
  for (const lista of [[], [inglese]]) {
    assert.equal(calcoli.mediaAritmetica(lista, 30), null);
    assert.equal(calcoli.mediaPonderata(lista, 30), null);
  }
  assert.equal(calcoli.baseLaurea(null), null);
  assert.equal(calcoli.cfuTotali([]), 0);
});

test("gli esami corretti superano il controllo", () => {
  for (const esame of esami) {
    assert.deepEqual(calcoli.validaEsame(esame), []);
  }
  assert.deepEqual(calcoli.validaEsame({ ...fisica, voto: 18 }), []);
});

test("gli esami sbagliati vengono rifiutati", () => {
  // { ...fisica, voto: 17 } significa: copia di fisica, ma con voto 17.
  const sbagliati = [
    { ...fisica, nome: "   " },
    { ...fisica, cfu: 0 },
    { ...fisica, cfu: 6.5 },
    { ...fisica, cfu: NaN },
    { ...fisica, voto: 17 },
    { ...fisica, voto: 31 },
    { ...fisica, voto: 24.5 },
    { ...fisica, voto: 29, lode: true },
    { ...fisica, nome: 42 },
    { ...fisica, data: "" },
    { ...fisica, data: null },
    { ...fisica, data: "2026-02-30" }, // il 30 febbraio non esiste
    { ...fisica, data: "20/01/2026" },
    { ...fisica, anno: 0 },
    { ...fisica, anno: 7 },
    { ...fisica, anno: null },
  ];
  for (const esame of sbagliati) {
    assert.equal(calcoli.validaEsame(esame).length, 1);
  }
});

test("controllo delle impostazioni", () => {
  assert.deepEqual(calcoli.validaImpostazioni({ valoreLode: 31, obiettivoCfu: 180 }), []);
  assert.equal(calcoli.validaImpostazioni({ valoreLode: 29, obiettivoCfu: 180 }).length, 1);
  assert.equal(calcoli.validaImpostazioni({ valoreLode: 30, obiettivoCfu: 0 }).length, 1);
  assert.equal(calcoli.validaImpostazioni({ valoreLode: NaN, obiettivoCfu: NaN }).length, 2);
});

// --- Obiettivo ---

test("voto necessario per raggiungere la media voluta", () => {
  assert.equal(calcoli.votoNecessario(esami, 30, 28, 30), 28.2); // (28×45 − 414) / 30
  assert.equal(calcoli.votoNecessario(esami, 32, 28, 30), 27.6); // (28×45 − 432) / 30
});

test("voto necessario oltre 30 o sotto 18", () => {
  assert.equal(calcoli.votoNecessario(esami, 30, 29, 15), 30.4);
  assert.equal(calcoli.votoNecessario(esami, 30, 20, 15), 12.4);
});

test("se serve esattamente 30 il risultato non supera 30", () => {
  assert.equal(calcoli.votoNecessario(esami, 30, 28.8, 15), 30);
});

test("senza voti serve proprio la media voluta", () => {
  assert.equal(calcoli.votoNecessario([], 30, 27.6, 60), 27.6);
  assert.equal(calcoli.votoNecessario([inglese], 30, 27.6, 60), 27.6);
});

test("il voto necessario è arrotondato per eccesso", () => {
  // (28×22 − 414) / 7 = 28,857142... che diventa 28,86
  assert.equal(calcoli.votoNecessario(esami, 30, 28, 7), 28.86);
  // (27×24 − 414) / 9 = 26 esatto: resta 26
  assert.equal(calcoli.votoNecessario(esami, 30, 27, 9), 26);
  // (27×22 − 414) / 7 = 25,714285... : l'arrotondamento normale darebbe 25,71
  assert.equal(calcoli.votoNecessario(esami, 30, 27, 7), 25.72);
});

test("media finale con un certo voto nei CFU rimasti", () => {
  quasiUguale(calcoli.mediaFinale(esami, 30, 15, 30), 28.8);
  quasiUguale(calcoli.mediaFinale(esami, 30, 15, 18), 22.8);
  quasiUguale(calcoli.mediaFinale([], 30, 15, 25), 25);
});

test("controllo dell'obiettivo", () => {
  assert.deepEqual(calcoli.validaObiettivo({ media: 27.5, cfu: 30 }, 30), []);
  assert.deepEqual(calcoli.validaObiettivo({ media: 31, cfu: 30 }, 32), []);
  assert.equal(calcoli.validaObiettivo({ media: 31, cfu: 30 }, 30).length, 1);
  assert.equal(calcoli.validaObiettivo({ media: 17, cfu: 30 }, 30).length, 1);
  assert.equal(calcoli.validaObiettivo({ media: 28, cfu: 0 }, 30).length, 1);
  assert.equal(calcoli.validaObiettivo({ media: NaN, cfu: 1.5 }, 30).length, 2);
});

// --- Andamento e anni di corso ---

test("l'andamento segue le date, non l'ordine di inserimento", () => {
  const punti = calcoli.andamento(esami, 30); // Fisica è di gennaio, Analisi di giugno
  assert.deepEqual(punti.map((punto) => punto.esame.nome), ["Fisica", "Analisi 1"]);
  quasiUguale(punti[0].media, 24);
  quasiUguale(punti[1].media, 27.6);
});

test("l'andamento usa il valore della lode", () => {
  quasiUguale(calcoli.andamento(esami, 32)[1].media, 28.8);
});

test("la scala del grafico si adatta alle medie", () => {
  assert.deepEqual(calcoli.scalaGrafico([25, 25, 25.2, 25.6], 30), {
    minimo: 24,
    massimo: 27,
    tacche: [24, 25, 26, 27],
  });
  // Con una scala ampia le tacche sono più distanziate.
  assert.deepEqual(calcoli.scalaGrafico([18, 30], 30).tacche, [18, 20, 22, 24, 26, 28, 30]);
});

test("la scala del grafico non esce dai valori possibili", () => {
  assert.deepEqual(calcoli.scalaGrafico([18], 30).tacche, [18, 19]);
  assert.deepEqual(calcoli.scalaGrafico([30], 30).tacche, [29, 30]);
  assert.equal(calcoli.scalaGrafico([32], 32).massimo, 32);
});

test("l'andamento esclude idoneità ed esami senza data", () => {
  const { data, ...senzaData } = fisica; // copia di fisica senza il campo data
  assert.deepEqual(calcoli.andamento([inglese, senzaData], 30), []);
});

test("con la stessa data resta l'ordine di inserimento", () => {
  const altro = { ...analisi, nome: "Altro", data: fisica.data };
  const nomi = (lista) => calcoli.ordinaPerData(lista).map((esame) => esame.nome);
  assert.deepEqual(nomi([fisica, altro]), ["Fisica", "Altro"]);
  assert.deepEqual(nomi([altro, fisica]), ["Altro", "Fisica"]);
});

test("gli esami sono divisi per anno e ordinati per data", () => {
  const { anno, ...senzaAnno } = { ...fisica, nome: "Vecchio" };
  const gruppi = calcoli.raggruppaPerAnno([...esami, senzaAnno]);
  assert.deepEqual(
    gruppi.map((gruppo) => [gruppo.anno, gruppo.esami.map((esame) => esame.nome)]),
    [[null, ["Vecchio"]], [1, ["Inglese", "Analisi 1"]], [2, ["Fisica"]]]
  );
  assert.deepEqual(calcoli.raggruppaPerAnno([]), []);
});
