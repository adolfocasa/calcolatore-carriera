// archivio.js
// Legge e scrive i dati nel localStorage, la piccola memoria che il browser
// riserva a ogni sito. I dati restano anche dopo aver chiuso la pagina, ma solo
// in questo browser: non vengono inviati da nessuna parte.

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
