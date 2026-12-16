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

// Restituisce una copia degli esami dal più vecchio al più recente.
// Le date sono scritte come "2026-01-20" (anno-mese-giorno), quindi l'ordine
// alfabetico coincide con quello del calendario. A parità di data, sort lascia
// gli esami nell'ordine in cui erano. Chi non ha la data finisce all'inizio.
function ordinaPerData(esami) {
  return [...esami].sort((a, b) => {
    const dataA = a.data ?? "";
    const dataB = b.data ?? "";
    if (dataA === dataB) return 0;
    return dataA < dataB ? -1 : 1;
  });
}

// I dati del grafico: per ogni esame con voto e data, in ordine di tempo,
// la media ponderata raggiunta subito dopo quell'esame.
function andamento(esami, valoreLode) {
  const ordinati = ordinaPerData(esamiConVoto(esami).filter((esame) => esame.data));
  return ordinati.map((esame, i) => ({
    esame: esame,
    // slice(0, i + 1) prende gli esami dal primo fino a questo compreso.
    media: mediaPonderata(ordinati.slice(0, i + 1), valoreLode),
  }));
}

// Decide la scala verticale del grafico. Le medie cambiano poco: su una scala
// da 18 a 30 sembrerebbero una linea piatta. Perciò la scala va da circa un voto
// sotto la media più bassa a circa uno sopra la più alta, senza però uscire
// dai valori possibili. "tacche" sono i numeri da scrivere a lato.
function scalaGrafico(medie, valoreLode) {
  const minimo = Math.max(18, Math.floor(Math.min(...medie)) - 1);
  const massimo = Math.min(Math.max(30, valoreLode), Math.ceil(Math.max(...medie)) + 1);

  // Una tacca per ogni voto, oppure più distanziate se sarebbero troppe.
  const passo = Math.ceil((massimo - minimo) / 6);
  const tacche = [];
  for (let voto = minimo; voto <= massimo; voto += passo) {
    tacche.push(voto);
  }
  return { minimo, massimo, tacche };
}

// Divide gli esami per anno di corso e restituisce un elenco di gruppi, ognuno
// con i suoi esami in ordine di data. Gli anni senza esami non compaiono.
// Il gruppo con anno null raccoglie gli esami a cui manca la data o l'anno.
function raggruppaPerAnno(esami) {
  const gruppi = [];
  for (const anno of [null, 1, 2, 3, 4, 5, 6]) {
    const delGruppo = esami.filter((esame) => {
      const completo = esame.data && esame.anno;
      return anno === null ? !completo : completo && esame.anno === anno;
    });
    if (delGruppo.length > 0) {
      gruppi.push({ anno: anno, esami: ordinaPerData(delGruppo) });
    }
  }
  return gruppi;
}

// Controlla che il testo sia una data esistente, scritta come "2026-01-20".
// Un giorno che non esiste (30 febbraio) dà una data non valida oppure spostata
// in avanti: riscrivendola e confrontandola con l'originale ce ne accorgiamo.
function dataValida(testo) {
  if (typeof testo !== "string") return false;
  const data = new Date(`${testo}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === testo;
}

// Controlla un esame e restituisce l'elenco degli errori trovati.
// Se l'elenco è vuoto, l'esame è valido.
// "permettiMancanti" serve quando si importa un file: gli esami inseriti prima
// che esistessero data e anno non li hanno, ma vanno accettati lo stesso.
function validaEsame(esame, permettiMancanti = false) {
  const errori = [];

  const dataAssente = permettiMancanti && esame.data === null;
  if (!dataAssente && !dataValida(esame.data)) {
    errori.push("Inserisci una data valida.");
  }
  const annoAssente = permettiMancanti && esame.anno === null;
  if (!annoAssente && (!Number.isInteger(esame.anno) || esame.anno < 1 || esame.anno > 6)) {
    errori.push("Scegli l'anno di corso, da 1 a 6.");
  }

  if (typeof esame.nome !== "string" || esame.nome.trim() === "") {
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

// Controlla il contenuto di un file importato. A differenza del modulo, un file
// può contenere qualsiasi cosa: prima di usare un valore ne verifichiamo il tipo.
function validaDatiImportati(dati) {
  if (dati === null || typeof dati !== "object" || dati.versione !== 1 || !Array.isArray(dati.esami)) {
    return ["Il file non contiene una carriera esportata da questa app."];
  }

  const errori = [];
  dati.esami.forEach((esame, i) => {
    const posizione = `Esame numero ${i + 1}`;
    if (esame === null || typeof esame !== "object") {
      errori.push(`${posizione}: dati non leggibili.`);
      return;
    }
    if (esame.tipo !== "voto" && esame.tipo !== "idoneita") {
      errori.push(`${posizione}: tipo non riconosciuto.`);
    }
    if (typeof esame.lode !== "boolean") {
      errori.push(`${posizione}: lode non riconosciuta.`);
    }
    // "?? null": un campo assente viene trattato come vuoto.
    const completo = { ...esame, data: esame.data ?? null, anno: esame.anno ?? null };
    for (const errore of validaEsame(completo, true)) {
      errori.push(`${posizione}: ${errore}`);
    }
  });

  errori.push(...validaImpostazioni(dati.impostazioni ?? {}));

  // L'obiettivo può essere vuoto, ma se c'è deve essere un numero.
  const { media = null, cfu = null } = dati.obiettivo ?? {};
  for (const valore of [media, cfu]) {
    if (valore !== null && !Number.isFinite(valore)) {
      errori.push("L'obiettivo contiene un valore che non è un numero.");
    }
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
    ordinaPerData,
    andamento,
    scalaGrafico,
    raggruppaPerAnno,
    validaDatiImportati,
  };
}
