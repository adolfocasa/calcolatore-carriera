// archivio.js
// Legge e scrive i dati nel localStorage e li converte da e verso un file.
// Il localStorage è la piccola memoria che il browser riserva a ogni sito.
// I dati restano anche dopo aver chiuso la pagina, ma solo in questo browser:
// non vengono inviati da nessuna parte.

// Il nome con cui i dati sono conservati nel localStorage.
const CHIAVE = "carriera";

// I dati di partenza, usati la prima volta che si apre l'app.
// È una funzione perché così ogni volta crea un oggetto nuovo.
function datiIniziali() {
  return {
    esami: [],
    impostazioni: { valoreLode: 30, obiettivoCfu: 180 },
    obiettivo: { media: null, cfu: null }, // null = non ancora inserito
  };
}

// Legge i dati salvati. Se mancano o sono rovinati, usa quelli iniziali.
function caricaDati() {
  const iniziali = datiIniziali();
  try {
    // Il localStorage contiene solo testo: JSON.parse lo ritrasforma in oggetto.
    const salvati = JSON.parse(localStorage.getItem(CHIAVE));
    if (salvati === null || !Array.isArray(salvati.esami)) return iniziali;

    return {
      esami: salvati.esami,
      // I "..." copiano i valori: prima quelli iniziali, poi quelli salvati,
      // che li sostituiscono quando ci sono.
      impostazioni: { ...iniziali.impostazioni, ...salvati.impostazioni },
      obiettivo: { ...iniziali.obiettivo, ...salvati.obiettivo },
    };
  } catch (errore) {
    console.warn("Dati salvati non leggibili, riparto da zero.", errore);
    return iniziali;
  }
}

// Salva i dati. Restituisce true se è andato tutto bene, false altrimenti
// (per esempio se la memoria è piena o il browser blocca il salvataggio).
function salvaDati(dati) {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(dati));
    return true;
  } catch (errore) {
    console.error("Salvataggio non riuscito.", errore);
    return false;
  }
}

// --- Esportazione e importazione ---

// Trasforma i dati nel testo da scrivere nel file. La versione permetterà di
// riconoscere i file vecchi, se un giorno il formato dovesse cambiare.
function creaTestoEsportazione(dati) {
  // null e 2 servono ad andare a capo e rientrare, così il file è leggibile.
  return JSON.stringify({ versione: 1, ...dati }, null, 2);
}

// Legge il testo di un file. Restituisce { errori, dati }: se ci sono errori
// "dati" è null, così non si può usare per sbaglio un file sbagliato.
function leggiTestoImportato(testo) {
  let contenuto;
  try {
    contenuto = JSON.parse(testo);
  } catch (errore) {
    return { errori: ["Il file non è leggibile: scegli un file .json esportato da questa app."], dati: null };
  }

  const errori = validaDatiImportati(contenuto); // questa funzione è in calcoli.js
  if (errori.length > 0) return { errori: errori, dati: null };

  // Copiamo solo i campi previsti: qualsiasi altra cosa nel file viene ignorata.
  const dati = {
    esami: contenuto.esami.map((esame, i) => ({
      id: `${Date.now()}-${i}`, // nuovo id, sicuramente diverso dagli altri
      nome: esame.nome.trim(),
      cfu: esame.cfu,
      tipo: esame.tipo,
      voto: esame.tipo === "voto" ? esame.voto : null,
      lode: esame.tipo === "voto" && esame.lode,
      data: esame.data ?? null,
      anno: esame.anno ?? null,
    })),
    impostazioni: {
      valoreLode: contenuto.impostazioni.valoreLode,
      obiettivoCfu: contenuto.impostazioni.obiettivoCfu,
    },
    obiettivo: {
      media: contenuto.obiettivo?.media ?? null,
      cfu: contenuto.obiettivo?.cfu ?? null,
    },
  };
  return { errori: [], dati: dati };
}

// Come in calcoli.js: rende le funzioni disponibili ai test di Node.
if (typeof module !== "undefined") {
  module.exports = { creaTestoEsportazione, leggiTestoImportato };
}
