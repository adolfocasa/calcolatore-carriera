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

// --- Elementi della pagina usati più volte ---

const moduloEsame = trova("modulo-esame");
const campoNome = trova("nome");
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

// Crea la riga della lista per un esame, con i suoi due pulsanti.
function creaRiga(esame) {
  const riga = document.createElement("li");

  const testo = creaElemento("div", "esame-testo", "");
  testo.append(
    creaElemento("div", "esame-nome", esame.nome),
    creaElemento("div", "esame-cfu", `${esame.cfu} CFU`)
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

function mostraLista() {
  // replaceChildren toglie le righe vecchie e inserisce quelle nuove.
  trova("lista-esami").replaceChildren(...dati.esami.map(creaRiga));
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

function aggiornaPagina() {
  mostraRiepilogo();
  mostraObiettivo();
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

// --- Avvio: si esegue una volta, quando la pagina si apre ---

campoValoreLode.value = dati.impostazioni.valoreLode;
campoObiettivo.value = dati.impostazioni.obiettivoCfu;
// Se l'obiettivo non è mai stato inserito (null) i campi restano vuoti.
campoMediaVoluta.value = String(dati.obiettivo.media ?? "").replace(".", ",");
campoCfuRimasti.value = dati.obiettivo.cfu ?? "";
azzeraModulo(); // alcuni browser ricordano ciò che era scritto nei campi
aggiornaPagina();
