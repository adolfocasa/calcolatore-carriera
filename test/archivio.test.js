// Test di esportazione e importazione. Si eseguono con: node --test

const test = require("node:test");
const assert = require("node:assert/strict");

// Nel browser archivio.js trova già pronte le funzioni di calcoli.js.
// In Node dobbiamo renderle visibili noi, prima di caricarlo.
Object.assign(globalThis, require("../js/calcoli.js"));
const archivio = require("../js/archivio.js");

// Crea ogni volta dati nuovi, così un test non può rovinare quelli di un altro.
function datiDiProva() {
  return {
    esami: [
      { id: "1", nome: "Analisi 1", cfu: 9, tipo: "voto", voto: 30, lode: true, data: "2026-06-20", anno: 1 },
      { id: "2", nome: "Inglese", cfu: 3, tipo: "idoneita", voto: null, lode: false, data: "2026-02-10", anno: 1 },
    ],
    impostazioni: { valoreLode: 31, obiettivoCfu: 180 },
    obiettivo: { media: 28.5, cfu: 30 },
  };
}

function senzaId(dati) {
  return { ...dati, esami: dati.esami.map(({ id, ...resto }) => resto) };
}

// Esporta i dati e li importa di nuovo.
function andataERitorno(dati) {
  return archivio.leggiTestoImportato(archivio.creaTestoEsportazione(dati));
}

test("i dati esportati e reimportati sono identici, id a parte", () => {
  const { errori, dati } = andataERitorno(datiDiProva());
  assert.deepEqual(errori, []);
  assert.deepEqual(senzaId(dati), senzaId(datiDiProva()));
  assert.notEqual(dati.esami[0].id, dati.esami[1].id);
});

test("gli esami senza data e anno e l'obiettivo vuoto sono accettati", () => {
  const vecchi = datiDiProva();
  delete vecchi.esami[0].data;
  delete vecchi.esami[0].anno;
  vecchi.obiettivo = { media: null, cfu: null };
  const { errori, dati } = andataERitorno(vecchi);
  assert.deepEqual(errori, []);
  assert.equal(dati.esami[0].data, null);
  assert.equal(dati.esami[0].anno, null);
});

test("i campi non previsti vengono ignorati", () => {
  const strani = datiDiProva();
  strani.esami[0].extra = "ciao";
  strani.altro = 1;
  const { dati } = andataERitorno(strani);
  assert.deepEqual(senzaId(dati), senzaId(datiDiProva()));
});

test("i file che non sono una carriera vengono rifiutati", () => {
  for (const testo of ["", "ciao", "null", "3", "[]", "{}", '{"versione":1}', '{"versione":2,"esami":[]}']) {
    const { errori, dati } = archivio.leggiTestoImportato(testo);
    assert.equal(errori.length, 1);
    assert.equal(dati, null);
  }
});

test("basta un valore sbagliato per rifiutare tutto il file", () => {
  // Ogni funzione rovina i dati in un modo diverso.
  const modifiche = [
    (dati) => { dati.esami[0].voto = 35; },
    (dati) => { dati.esami[0].voto = 29; }, // ha la lode
    (dati) => { dati.esami[0].cfu = "9"; },
    (dati) => { dati.esami[0].nome = { testo: "Analisi" }; },
    (dati) => { dati.esami[0].tipo = "altro"; },
    (dati) => { dati.esami[0].lode = "no"; },
    (dati) => { dati.esami[0].data = "2026-02-30"; },
    (dati) => { dati.esami[0].anno = 9; },
    (dati) => { dati.esami[0] = null; },
    (dati) => { delete dati.impostazioni; },
    (dati) => { dati.impostazioni.valoreLode = "31"; },
    (dati) => { dati.obiettivo.media = "28"; },
  ];
  for (const modifica of modifiche) {
    const rovinati = datiDiProva();
    modifica(rovinati);
    const { errori, dati } = andataERitorno(rovinati);
    assert.ok(errori.length > 0, modifica.toString());
    assert.equal(dati, null);
  }
});
