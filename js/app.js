// app.js
// Collega la pagina ai calcoli e al salvataggio. Il ciclo è sempre lo stesso:
//   1. l'utente fa qualcosa (aggiunge, modifica, elimina...)
//   2. si aggiorna l'oggetto "dati"
//   3. si salva e si ridisegna la pagina a partire da "dati"

// Scorciatoia per trovare un elemento della pagina dal suo id.
function trova(id) {
  return document.getElementById(id);
}

// --- Stato dell'app ---

const dati = caricaDati();

// L'id dell'esame che si sta modificando, oppure null se si sta aggiungendo.
let idInModifica = null;

// L'ultimo anno di corso usato: il modulo lo ripropone per l'esame successivo.
let ultimoAnno = "";

// I punti del grafico e la posizione di quello scelto.
let puntiGrafico = [];
let puntoScelto = 0;

// --- Elementi della pagina usati più volte ---

const moduloEsame = trova("modulo-esame");
const campoNome = trova("nome");
const campoData = trova("data");
const campoAnno = trova("anno");
const campoCfu = trova("cfu");
const campoVoto = trova("voto");
const casellaIdoneita = trova("idoneita");
const casellaLode = trova("lode");
const campoValoreLode = trova("valore-lode");
const campoObiettivo = trova("obiettivo-cfu");
const campoMediaVoluta = trova("media-voluta");
const campoCfuRimasti = trova("cfu-rimasti");

// --- Mostrare i dati ---

// Scrive un numero all'italiana (27,6) con al massimo 2 decimali.
// null significa "non calcolabile" e diventa un trattino.
function formatta(numero) {
  if (numero === null) return "–";
  return numero.toLocaleString("it-IT", { maximumFractionDigits: 2 });
}

// "2026-01-20" diventa "20 gen 2026".
function formattaData(data) {
  return new Date(`${data}T00:00:00`).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mostraRiepilogo() {
  const { valoreLode, obiettivoCfu } = dati.impostazioni;
  const ponderata = mediaPonderata(dati.esami, valoreLode);
  const totali = cfuTotali(dati.esami);

  trova("media-ponderata").textContent = formatta(ponderata);
  trova("media-aritmetica").textContent = formatta(mediaAritmetica(dati.esami, valoreLode));
  trova("base-laurea").textContent = formatta(baseLaurea(ponderata));
  trova("cfu-totali").textContent = formatta(totali);
  trova("cfu-mancanti").textContent = formatta(cfuMancanti(totali, obiettivoCfu));
}

// Crea un elemento HTML con una classe e un testo.
// textContent inserisce il testo così com'è: anche se il nome di un esame
// contenesse del codice HTML, verrebbe mostrato e non eseguito.
function creaElemento(tag, classe, testo) {
  const elemento = document.createElement(tag);
  elemento.className = classe;
  elemento.textContent = testo;
  return elemento;
}

function testoVoto(esame) {
  if (esame.tipo === "idoneita") return "Idoneo";
  return esame.lode ? "30 e lode" : String(esame.voto);
}

// La seconda riga di ogni esame: CFU, data e ciò che resta da completare.
function descrizioneEsame(esame) {
  const parti = [`${esame.cfu} CFU`];
  parti.push(esame.data ? formattaData(esame.data) : "data mancante");
  if (!esame.anno) parti.push("anno mancante");
  return parti.join(", ");
}

// Crea la riga della lista per un esame, con i suoi due pulsanti.
function creaRiga(esame) {
  const riga = document.createElement("li");

  const testo = creaElemento("div", "esame-testo", "");
  testo.append(
    creaElemento("div", "esame-nome", esame.nome),
    creaElemento("div", "esame-cfu", descrizioneEsame(esame))
  );

  // aria-label dice ai lettori di schermo a quale esame si riferisce il pulsante.
  const modifica = creaElemento("button", "", "Modifica");
  modifica.type = "button";
  modifica.setAttribute("aria-label", `Modifica ${esame.nome}`);
  modifica.addEventListener("click", () => iniziaModifica(esame));

  const elimina = creaElemento("button", "elimina", "Elimina");
  elimina.type = "button";
  elimina.setAttribute("aria-label", `Elimina ${esame.nome}`);
  elimina.addEventListener("click", () => eliminaEsame(esame));

  const pulsanti = creaElemento("div", "pulsanti", "");
  pulsanti.append(modifica, elimina);

  riga.append(testo, creaElemento("div", "esame-voto", testoVoto(esame)), pulsanti);
  return riga;
}

// Crea un gruppo della lista: il titolo con CFU e media, e sotto gli esami.
function creaGruppo(gruppo) {
  const sezione = document.createElement("section");

  const nome = gruppo.anno === null ? "Da completare" : `${gruppo.anno}° anno`;
  const media = mediaPonderata(gruppo.esami, dati.impostazioni.valoreLode);
  const riassunto = `${cfuTotali(gruppo.esami)} CFU, media ${formatta(media)}`;

  const titolo = creaElemento("h3", "titolo-anno", nome);
  titolo.append(" ", creaElemento("span", "", riassunto));

  const elenco = document.createElement("ul");
  elenco.append(...gruppo.esami.map(creaRiga));

  sezione.append(titolo, elenco);
  return sezione;
}

function mostraLista() {
  // replaceChildren toglie i gruppi vecchi e inserisce quelli nuovi.
  trova("lista-esami").replaceChildren(...raggruppaPerAnno(dati.esami).map(creaGruppo));
  trova("lista-vuota").hidden = dati.esami.length > 0;
}

// Mostra un elenco di errori, oppure lo nasconde se è vuoto.
function mostraErrori(idElenco, errori) {
  const elenco = trova(idElenco);
  elenco.replaceChildren(...errori.map((errore) => creaElemento("li", "", errore)));
  elenco.hidden = errori.length === 0;
}

// Sceglie la frase da mostrare in base al voto medio necessario.
function messaggioObiettivo(necessario) {
  const { valoreLode } = dati.impostazioni;
  const { cfu } = dati.obiettivo;

  if (necessario > 30) {
    const massima = mediaFinale(dati.esami, valoreLode, cfu, 30);
    let messaggio =
      `Obiettivo impossibile: servirebbe una media di ${formatta(necessario)}. ` +
      `Con tutti 30 arriveresti a ${formatta(massima)}.`;
    // Se la lode vale più di 30, con le lodi si potrebbe ancora farcela.
    if (necessario <= valoreLode) {
      messaggio += " Ci riusciresti solo prendendo delle lodi.";
    }
    return messaggio;
  }

  if (necessario <= 18) {
    const minima = mediaFinale(dati.esami, valoreLode, cfu, 18);
    return `Ti basta superare gli esami: anche con tutti 18 arriveresti a ${formatta(minima)}.`;
  }

  return `Devi prendere in media ${formatta(necessario)} nei prossimi ${cfu} CFU.`;
}

// Mostra il risultato dell'obiettivo. Con "conErrori" uguale a false gli errori
// restano nascosti: serve mentre si sta ancora scrivendo.
function mostraObiettivo(conErrori = true) {
  const { valoreLode, obiettivoCfu } = dati.impostazioni;
  const { media, cfu } = dati.obiettivo;
  const risultato = trova("risultato-obiettivo");

  const mancanti = cfuMancanti(cfuTotali(dati.esami), obiettivoCfu);
  trova("nota-obiettivo").textContent =
    `Non contare le idoneità. Per l'obiettivo di ${obiettivoCfu} CFU te ne mancano ${mancanti}.`;

  const incompleto = media === null || cfu === null;
  const errori = incompleto ? [] : validaObiettivo(dati.obiettivo, valoreLode);
  mostraErrori("errori-obiettivo", conErrori ? errori : []);
  risultato.classList.remove("impossibile");

  if (incompleto || errori.length > 0) {
    risultato.textContent = "Compila i due campi per sapere che voto medio ti serve.";
    risultato.hidden = conErrori && errori.length > 0; // basta già l'errore
    return;
  }

  const necessario = votoNecessario(dati.esami, valoreLode, media, cfu);
  risultato.textContent = messaggioObiettivo(necessario);
  risultato.classList.toggle("impossibile", necessario > 30);
  risultato.hidden = false;
}

// Sceglie un esame del grafico e ne scrive i dettagli sotto.
function scegliPunto(posizione) {
  puntoScelto = posizione;
  evidenziaPunto(trova("grafico"), posizione);

  const { esame, media } = puntiGrafico[posizione];
  trova("dettaglio-esame").replaceChildren(
    creaElemento("strong", "", esame.nome),
    document.createElement("br"), // va a capo dopo il nome
    `Media ${formatta(media)} (voto: ${testoVoto(esame)}), ${formattaData(esame.data)}`
  );

  // Agli estremi non si può andare oltre.
  trova("esame-precedente").disabled = posizione === 0;
  trova("esame-successivo").disabled = posizione === puntiGrafico.length - 1;
}

function mostraGrafico() {
  const { valoreLode } = dati.impostazioni;
  puntiGrafico = andamento(dati.esami, valoreLode);

  // Quanti esami con voto restano fuori dal grafico perché non hanno la data.
  const senzaData = dati.esami.filter((esame) => esame.tipo === "voto" && !esame.data).length;
  const avviso = trova("avviso-grafico");
  if (senzaData > 0) {
    avviso.textContent = `Esami non presenti nel grafico perché senza data: ${senzaData}. Aggiungila con "Modifica".`;
  } else {
    avviso.textContent = "Il grafico apparirà quando avrai inserito un esame con voto.";
  }
  avviso.hidden = senzaData === 0 && puntiGrafico.length > 0;

  trova("riquadro-grafico").hidden = puntiGrafico.length === 0;
  if (puntiGrafico.length === 0) return;

  disegnaGrafico(trova("grafico"), puntiGrafico, valoreLode, scegliPunto);
  scegliPunto(puntiGrafico.length - 1); // all'inizio mostra l'esame più recente
}

trova("esame-precedente").addEventListener("click", () => scegliPunto(puntoScelto - 1));
trova("esame-successivo").addEventListener("click", () => scegliPunto(puntoScelto + 1));

// Il grafico è disegnato su misura: se la larghezza cambia (per esempio
// ruotando il telefono) va ridisegnato, mantenendo l'esame scelto.
window.addEventListener("resize", () => {
  if (puntiGrafico.length === 0) return;
  disegnaGrafico(trova("grafico"), puntiGrafico, dati.impostazioni.valoreLode, scegliPunto);
  scegliPunto(puntoScelto);
});

function aggiornaPagina() {
  mostraRiepilogo();
  mostraObiettivo();
  mostraGrafico();
  mostraLista();
}

// Salva i dati e, se non ci riesce, avvisa l'utente.
function salva() {
  trova("avviso-salvataggio").hidden = salvaDati(dati);
}

// Da chiamare dopo ogni cambiamento degli esami o delle impostazioni.
function salvaEAggiorna() {
  salva();
  aggiornaPagina();
}

// --- Modulo dell'esame ---

// Nasconde voto e lode per le idoneità e permette la lode solo con 30.
function aggiornaCampiVoto() {
  trova("campo-voto").hidden = casellaIdoneita.checked;
  trova("campo-lode").hidden = casellaIdoneita.checked;

  const lodePossibile = Number(campoVoto.value) === 30;
  casellaLode.disabled = !lodePossibile;
  if (!lodePossibile) casellaLode.checked = false;
}

// Costruisce un esame da quello che c'è scritto nel modulo.
function leggiModulo() {
  const conVoto = !casellaIdoneita.checked;
  return {
    nome: campoNome.value.trim(),
    data: campoData.value, // già nel formato "2026-01-20"
    anno: Number(campoAnno.value),
    cfu: Number(campoCfu.value), // i campi danno testo: Number lo converte
    tipo: conVoto ? "voto" : "idoneita",
    voto: conVoto ? Number(campoVoto.value) : null,
    lode: conVoto && casellaLode.checked,
  };
}

// Riporta il modulo vuoto, pronto per aggiungere un nuovo esame.
function azzeraModulo() {
  idInModifica = null;
  moduloEsame.reset();
  campoAnno.value = ultimoAnno;
  aggiornaCampiVoto();
  mostraErrori("errori-esame", []);
  trova("titolo-modulo").textContent = "Aggiungi un esame";
  trova("pulsante-salva").textContent = "Aggiungi esame";
  trova("pulsante-annulla").hidden = true;
}

// Copia un esame nel modulo per poterlo modificare.
function iniziaModifica(esame) {
  azzeraModulo();
  idInModifica = esame.id;

  campoNome.value = esame.nome;
  campoData.value = esame.data ?? "";
  campoAnno.value = esame.anno ?? "";
  campoCfu.value = esame.cfu;
  casellaIdoneita.checked = esame.tipo === "idoneita";
  campoVoto.value = esame.voto ?? ""; // "??": se voto è null usa il testo vuoto
  aggiornaCampiVoto();
  casellaLode.checked = esame.lode;

  trova("titolo-modulo").textContent = "Modifica esame";
  trova("pulsante-salva").textContent = "Salva modifiche";
  trova("pulsante-annulla").hidden = false;

  // Porta l'utente al modulo, che sul telefono può essere fuori schermo.
  trova("titolo-modulo").scrollIntoView();
  campoNome.focus({ preventScroll: true });
}

function eliminaEsame(esame) {
  if (!confirm(`Eliminare "${esame.nome}"?`)) return;

  dati.esami = dati.esami.filter((altro) => altro.id !== esame.id);
  // Se era proprio l'esame aperto nel modulo, il modulo va svuotato.
  if (idInModifica === esame.id) azzeraModulo();
  salvaEAggiorna();
}

moduloEsame.addEventListener("submit", (evento) => {
  // Di solito l'invio di un modulo ricarica la pagina: qui lo impediamo.
  evento.preventDefault();

  const esame = leggiModulo();
  const errori = validaEsame(esame);
  mostraErrori("errori-esame", errori);
  if (errori.length > 0) return;

  if (idInModifica === null) {
    // Nuovo esame: l'ora in millisecondi fa da id, diverso per ogni esame.
    esame.id = String(Date.now());
    dati.esami.push(esame);
  } else {
    // Modifica: sostituisce l'esame con lo stesso id, gli altri restano uguali.
    esame.id = idInModifica;
    dati.esami = dati.esami.map((altro) => (altro.id === esame.id ? esame : altro));
  }

  ultimoAnno = String(esame.anno);
  azzeraModulo();
  salvaEAggiorna();
  campoNome.focus({ preventScroll: true });
});

trova("pulsante-annulla").addEventListener("click", azzeraModulo);
casellaIdoneita.addEventListener("change", aggiornaCampiVoto);
campoVoto.addEventListener("input", aggiornaCampiVoto);

// --- Obiettivo ---

// Legge un numero da un campo: null se è vuoto. Accetta anche la virgola,
// che JavaScript non riconosce: per lui i decimali si scrivono col punto.
function leggiNumero(campo) {
  const testo = campo.value.trim();
  return testo === "" ? null : Number(testo.replace(",", "."));
}

function leggiObiettivo() {
  dati.obiettivo = {
    media: leggiNumero(campoMediaVoluta),
    cfu: leggiNumero(campoCfuRimasti),
  };
}

for (const campo of [campoMediaVoluta, campoCfuRimasti]) {
  // "input" scatta a ogni tasto: aggiorna il risultato senza mostrare errori,
  // altrimenti scrivendo "28" apparirebbe un errore già dopo il "2".
  campo.addEventListener("input", () => {
    leggiObiettivo();
    salva();
    mostraObiettivo(false);
  });
  // "change" scatta quando si esce dal campo: ora gli errori si possono mostrare.
  campo.addEventListener("change", () => mostraObiettivo());
}

// Premendo Invio la pagina non deve ricaricarsi.
trova("modulo-obiettivo").addEventListener("submit", (evento) => {
  evento.preventDefault();
});

// --- Impostazioni ---

function cambiaImpostazioni() {
  const nuove = {
    valoreLode: Number(campoValoreLode.value),
    obiettivoCfu: Number(campoObiettivo.value),
  };
  const errori = validaImpostazioni(nuove);
  mostraErrori("errori-impostazioni", errori);
  if (errori.length > 0) return; // restano valide le impostazioni di prima

  dati.impostazioni = nuove;
  salvaEAggiorna();
}

campoValoreLode.addEventListener("change", cambiaImpostazioni);
campoObiettivo.addEventListener("change", cambiaImpostazioni);

// Premendo Invio nelle impostazioni la pagina non deve ricaricarsi.
trova("modulo-impostazioni").addEventListener("submit", (evento) => {
  evento.preventDefault();
});

// Scrive nei campi di obiettivo e impostazioni i valori contenuti in "dati".
function riempiCampi() {
  campoValoreLode.value = dati.impostazioni.valoreLode;
  campoObiettivo.value = dati.impostazioni.obiettivoCfu;
  mostraErrori("errori-impostazioni", []);
  // Se l'obiettivo non è mai stato inserito (null) i campi restano vuoti.
  campoMediaVoluta.value = String(dati.obiettivo.media ?? "").replace(".", ",");
  campoCfuRimasti.value = dati.obiettivo.cfu ?? "";
}

// --- Esporta e importa ---

// Il nome del file contiene la data di oggi: carriera-2026-01-20.json
function nomeFile() {
  const oggi = new Date();
  // I mesi partono da 0, quindi +1. padStart aggiunge lo zero: "1" diventa "01".
  const mese = String(oggi.getMonth() + 1).padStart(2, "0");
  const giorno = String(oggi.getDate()).padStart(2, "0");
  return `carriera-${oggi.getFullYear()}-${mese}-${giorno}.json`;
}

function esporta() {
  // Un Blob è un file che esiste solo in memoria. Per scaricarlo si crea un
  // link temporaneo che punta al Blob e lo si "clicca" dal codice.
  const file = new Blob([creaTestoEsportazione(dati)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = nomeFile();
  link.click();
  // Dopo un minuto il download è partito di sicuro: si libera la memoria.
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

// "async" permette di usare "await", cioè di aspettare che il file sia letto.
async function importa(file) {
  const esito = trova("esito-importazione");
  esito.hidden = true;

  let risultato;
  try {
    risultato = leggiTestoImportato(await file.text());
  } catch (errore) {
    risultato = { errori: ["Non riesco ad aprire il file."], dati: null };
  }

  // Con molti errori bastano i primi 5 per capire il problema.
  const errori = risultato.errori.slice(0, 5);
  const altri = risultato.errori.length - errori.length;
  if (altri > 0) errori.push(`Altri errori: ${altri}.`);
  mostraErrori("errori-importazione", errori);
  if (errori.length > 0) return; // i dati attuali restano come sono

  const nuovi = risultato.dati;
  const domanda =
    `Sostituire gli esami attuali (${dati.esami.length}) con quelli del file (${nuovi.esami.length})? ` +
    "Cambieranno anche obiettivo e impostazioni. L'operazione non si può annullare.";
  if (!confirm(domanda)) return;

  Object.assign(dati, nuovi); // copia i nuovi valori dentro "dati"
  ultimoAnno = "";
  azzeraModulo();
  riempiCampi();
  salvaEAggiorna();
  esito.textContent = `Importazione completata. Esami: ${dati.esami.length}.`;
  esito.hidden = false;
}

const campoFile = trova("file-importato");
trova("pulsante-esporta").addEventListener("click", esporta);
trova("pulsante-importa").addEventListener("click", () => campoFile.click());
campoFile.addEventListener("change", async () => {
  if (campoFile.files.length === 0) return;
  await importa(campoFile.files[0]);
  campoFile.value = ""; // così si può scegliere di nuovo lo stesso file
});

// --- Avvio: si esegue una volta, quando la pagina si apre ---

riempiCampi();
azzeraModulo(); // alcuni browser ricordano ciò che era scritto nei campi
aggiornaPagina();
