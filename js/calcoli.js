// calcoli.js
// Qui c'è solo la matematica dell'app. Queste funzioni ricevono dei dati e
// restituiscono un risultato: non leggono la pagina e non salvano nulla.
// Per questo si possono testare senza aprire il browser.

// Restituisce solo gli esami che hanno un voto (cioè esclude le idoneità).
function esamiConVoto(esami) {
  return esami.filter((esame) => esame.tipo === "voto");
}

// Il voto da usare nei calcoli: se c'è la lode vale "valoreLode" (30, 31, 32...).
function valoreVoto(esame, valoreLode) {
  return esame.lode ? valoreLode : esame.voto;
}

// Media aritmetica: somma dei voti divisa per il numero di esami con voto.
// Restituisce null se non c'è nessun voto, perché non si può dividere per zero.
function mediaAritmetica(esami, valoreLode) {
  const conVoto = esamiConVoto(esami);
  if (conVoto.length === 0) return null;

  let somma = 0;
  for (const esame of conVoto) {
    somma += valoreVoto(esame, valoreLode);
  }
  return somma / conVoto.length;
}

// Media ponderata: ogni voto "pesa" quanto i suoi CFU.
// Si sommano i prodotti voto × CFU e si divide per i CFU degli esami con voto.
function mediaPonderata(esami, valoreLode) {
  const conVoto = esamiConVoto(esami);
  if (conVoto.length === 0) return null;

  let sommaPesata = 0;
  for (const esame of conVoto) {
    sommaPesata += valoreVoto(esame, valoreLode) * esame.cfu;
  }
  return sommaPesata / cfuTotali(conVoto);
}

// Base di laurea: trasforma la media da trentesimi a centodecimi.
// Con una lode che vale più di 30 il risultato può superare 110.
function baseLaurea(media) {
  if (media === null) return null;
  return (media * 110) / 30;
}

// Somma dei CFU di tutti gli esami ricevuti, idoneità comprese.
function cfuTotali(esami) {
  let totale = 0;
  for (const esame of esami) {
    totale += esame.cfu;
  }
  return totale;
}

// CFU che mancano all'obiettivo. Math.max evita un numero negativo
// quando l'obiettivo è già stato superato.
function cfuMancanti(totali, obiettivo) {
  return Math.max(0, obiettivo - totali);
}

// La media ponderata a cui si arriva prendendo "votoMedio" in tutti i CFU rimasti.
function mediaFinale(esami, valoreLode, cfuRimasti, votoMedio) {
  const cfuConVoto = cfuTotali(esamiConVoto(esami));
  // "?? 0": se non c'è ancora nessun voto la media è null, e qui vale 0.
  const sommaAttuale = (mediaPonderata(esami, valoreLode) ?? 0) * cfuConVoto;
  return (sommaAttuale + votoMedio * cfuRimasti) / (cfuConVoto + cfuRimasti);
}

// Il voto medio da prendere nei CFU rimasti per arrivare a "mediaVoluta".
// È la formula della media ponderata, risolta rispetto al voto che non conosciamo.
// Il risultato può essere più di 30 (impossibile) o meno di 18 (basta il minimo):
// sta a chi usa la funzione decidere cosa dire.
function votoNecessario(esami, valoreLode, mediaVoluta, cfuRimasti) {
  const cfuConVoto = cfuTotali(esamiConVoto(esami));
  const sommaAttuale = (mediaPonderata(esami, valoreLode) ?? 0) * cfuConVoto;
  const sommaVoluta = mediaVoluta * (cfuConVoto + cfuRimasti);
  const voto = (sommaVoluta - sommaAttuale) / cfuRimasti;

  // Arrotonda per eccesso a 2 decimali: per difetto si potrebbe mancare
  // l'obiettivo di poco. Togliere 0.000001 elimina i piccolissimi errori dei
  // decimali, che altrimenti trasformerebbero per esempio 27,6 in 27,61.
  return Math.ceil(voto * 100 - 0.000001) / 100;
}

// Controlla un esame e restituisce l'elenco degli errori trovati.
// Se l'elenco è vuoto, l'esame è valido.
function validaEsame(esame) {
  const errori = [];

  if (esame.nome.trim() === "") {
    errori.push("Scrivi il nome dell'esame.");
  }
  if (!Number.isInteger(esame.cfu) || esame.cfu <= 0) {
    errori.push("I CFU devono essere un numero intero maggiore di 0.");
  }

  // Voto e lode si controllano solo se l'esame prevede un voto.
  if (esame.tipo === "voto") {
    if (!Number.isInteger(esame.voto) || esame.voto < 18 || esame.voto > 30) {
      errori.push("Il voto deve essere un numero intero da 18 a 30.");
    }
    if (esame.lode && esame.voto !== 30) {
      errori.push("La lode è possibile solo con 30.");
    }
  }

  return errori;
}

// Controlla le impostazioni, con la stessa logica di validaEsame.
function validaImpostazioni(impostazioni) {
  const errori = [];

  if (!Number.isFinite(impostazioni.valoreLode) || impostazioni.valoreLode < 30) {
    errori.push("La lode deve valere almeno 30.");
  }
  if (!Number.isInteger(impostazioni.obiettivoCfu) || impostazioni.obiettivoCfu <= 0) {
    errori.push("L'obiettivo CFU deve essere un numero intero maggiore di 0.");
  }

  return errori;
}

// Controlla la media da raggiungere e i CFU rimasti, come le funzioni precedenti.
function validaObiettivo(obiettivo, valoreLode) {
  const errori = [];

  if (!Number.isFinite(obiettivo.media) || obiettivo.media < 18 || obiettivo.media > valoreLode) {
    errori.push(`La media da raggiungere deve essere un numero da 18 a ${valoreLode}.`);
  }
  if (!Number.isInteger(obiettivo.cfu) || obiettivo.cfu <= 0) {
    errori.push("I CFU da sostenere devono essere un numero intero maggiore di 0.");
  }

  return errori;
}

// Nel browser le funzioni qui sopra sono già visibili agli altri script.
// Node.js (che usiamo per i test) vuole invece un elenco di ciò che il file
// mette a disposizione. "module" esiste solo in Node, quindi prima controlliamo.
if (typeof module !== "undefined") {
  module.exports = {
    valoreVoto,
    mediaAritmetica,
    mediaPonderata,
    baseLaurea,
    cfuTotali,
    cfuMancanti,
    validaEsame,
    validaImpostazioni,
    mediaFinale,
    votoNecessario,
    validaObiettivo,
  };
}
