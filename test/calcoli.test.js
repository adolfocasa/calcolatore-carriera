// Test delle funzioni di calcolo. Si eseguono dal terminale con: node --test
// Ogni test confronta il risultato di una funzione con un valore calcolato a mano.

const test = require("node:test");
const assert = require("node:assert/strict");
const calcoli = require("../js/calcoli.js");

// Esami di esempio, usati in più test.
const analisi = { nome: "Analisi 1", cfu: 9, tipo: "voto", voto: 30, lode: true };
const fisica = { nome: "Fisica", cfu: 6, tipo: "voto", voto: 24, lode: false };
const inglese = { nome: "Inglese", cfu: 3, tipo: "idoneita", voto: null, lode: false };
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
