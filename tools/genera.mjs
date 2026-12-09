#!/usr/bin/env node
// Genera index.html da dati/dati.json (i testi del sito attuale, copiati da noura-site-hf) e da dati/misure.json
// (larghezza e altezza delle foto). Uso: node tools/genera.mjs
import { readFileSync, writeFileSync } from "node:fs";

const radice = new URL("../", import.meta.url);
const leggi = (p) => readFileSync(new URL(p, radice), "utf8");
const d = JSON.parse(leggi("dati/dati.json"));
const misure = JSON.parse(leggi("dati/misure.json"));

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rel = (s) => s.replace(/(^|, )\//g, "$1");
const dim = (file) => {
  const m = misure[file.split("/").pop()];
  return m ? ` width="${m[0]}" height="${m[1]}"` : "";
};
const C = d.CONTATTI;
const voce = (nome) => d.UNO_A_UNO.find((v) => v.voce === nome).testo;
const risposta = (inizio) => d.DOMANDE.find((q) => q.d.startsWith(inizio)).r;
const WA = `https://wa.me/${C.whatsapp}`;
const MESSAGGIO_BASE = "Buongiorno. Vorrei prenotare il checkup da Noura.";

const marchio = leggi("assets/img/logo.svg")
  .replace(/<\?xml[^>]*>\s*/, "")
  .replace(/fill="#B6EB57"/gi, 'fill="currentColor"')
  .replace("<svg ", '<svg aria-hidden="true" focusable="false" ')
  .trim();

// Logo Technogym (Wikimedia Commons, «Technogym Logo.svg»), a un colore: il fondo giallo prende il colore della carta.
const technogym = leggi("assets/img/technogym.svg")
  .replace(/<!--[\s\S]*?-->\s*/, "")
  .replace(/fill="#F4E116"/gi, 'class="tg-fondo"')
  .replace("<svg ", '<svg role="img" aria-label="Technogym" focusable="false" ')
  .trim();

// Le foto dello studio del 09/12/2026, ritoccate con Seedream e tagliate qui (tools/foto-studio.py):
// q-<nome> quadrate per l'oblò, s-<nome> 3:2 per lo studio.
const tonda = (nome, pos = "50% 50%") => ({
  img: `assets/img/q-${nome}-1000.webp`,
  srcset: [640, 1000, 1400].map((w) => `assets/img/q-${nome}-${w}.webp ${w}w`).join(", "),
  pos,
});
const larga = (nome) => ({
  img: rel(`/assets/img/s-${nome}-1400.webp`),
  srcSet: [800, 1400].map((w) => `assets/img/s-${nome}-${w}.webp ${w}w`).join(", "),
});

const NAV = [
  ["#ora", "Un'ora"],
  ["#checkup", "Checkup"],
  ["#sette", "Sette domande"],
  ["#servizi", "Servizi"],
  ["#studio", "Studio"],
  ["#persone", "Persone"],
  ["#domande", "Domande"],
];
const navLista = NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("");

// 1. L'ora: cinque domande della veste di Alex, con i testi del sito attuale. Nell'oblò, l'ora attraversa lo studio:
// dall'ingresso al tavolo, alla parete col goniometro, alla sala, alla lavagna dei test, e di nuovo fuori.
const ORA = [
  { media: tonda("ingresso") },
  { q: "Chi sono oggi?", voce: "La cartella", testo: voce("La cartella"), media: tonda("tavolo") },
  { q: "Come sta il mio corpo?", voce: "Il programma", testo: voce("Il programma"), media: tonda("goniometro") },
  { q: "Come mi sento?", voce: "La sessione", testo: voce("La sessione"), media: tonda("volta") },
  { q: "Come sto cambiando?", voce: "Il metodo", metodo: d.METODO, media: tonda("lavagna") },
  {
    q: "Cosa faccio adesso?",
    voce: "Fuori dallo studio",
    testo: `${voce("La frequenza")} ${risposta("Posso allenarmi anche fuori")}`,
    media: tonda("uscita"),
  },
];

const figura = (m, i) =>
  `<figure${i === 0 ? ' class="attivo"' : ""}><img src="${m.img}" srcset="${m.srcset}" sizes="(min-width: 900px) min(44vw, 82svh), 40svh" alt=""${dim(m.img)}${i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'} style="object-position:${m.pos}"></figure>`;

const R_ARCO = 96;
const C_ARCO = 2 * Math.PI * R_ARCO;
const tacche = (r, n, lung) => {
  const c = 2 * Math.PI * r;
  return `stroke-dasharray="${lung} ${(c / n - lung).toFixed(3)}"`;
};
const ghiera = `<svg class="ghiera" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
<g transform="rotate(-90 100 100)">
<circle cx="100" cy="100" r="90" class="tacche" ${tacche(90, 60, 0.6)}/>
<circle cx="100" cy="100" r="89" class="tacche-5" ${tacche(89, 12, 0.9)}/>
<circle cx="100" cy="100" r="${R_ARCO}" class="arco-fondo"/>
<circle cx="100" cy="100" r="${R_ARCO}" class="arco-bordo" stroke-dasharray="0 ${C_ARCO.toFixed(2)}"/>
<circle cx="100" cy="100" r="${R_ARCO}" class="arco" stroke-dasharray="0 ${C_ARCO.toFixed(2)}"/>
</g>
<circle class="adesso" cx="100" cy="${100 - R_ARCO}" r="3.4"/>
</svg>`;

const capitoli = ORA.slice(1)
  .map(
    (c, i) => `<article class="capitolo" data-capitolo>
<p class="cap-n">${i + 1} di ${ORA.length - 1}</p>
<h3>${esc(c.q)}</h3>
<p class="voce">${esc(c.voce)}</p>
${
  c.metodo
    ? `<ol class="metodo">${c.metodo.map((m) => `<li><b>${esc(m.nome)}.</b> ${esc(m.chiusa)}</li>`).join("")}</ol>`
    : `<p>${esc(c.testo)}</p>`
}
</article>`,
  )
  .join("\n");

const sezOra = `<section class="ora" id="ora" aria-labelledby="ora-t" data-ora>
<div class="ora-corpo">
<div class="ora-palco">
<div class="quadrante" aria-hidden="true">${ghiera}<div class="oblo">${ORA.map((c, i) => figura(c.media, i)).join("")}</div></div>
</div>
<div class="ora-testi">
<div class="capitolo apertura attivo" data-capitolo>
<h1>Personal training uno a uno, in Via Torrebianca 35 a Trieste.</h1>
<p class="t-lead">Un trainer segue una persona alla volta. Si comincia con un checkup di due ore e si continua con una, due o tre sessioni a settimana, calibrate sul tempo che hai davvero.</p>
<p class="azioni"><a class="btn btn-solid" href="#prenota">Prenota il checkup</a><a class="btn btn-line" href="#checkup">Com'è fatto il checkup</a></p>
<h2 id="ora-t" class="ora-titolo">Un'ora, una persona</h2>
<p>Un'ora da Noura, in cinque domande.</p>
</div>
${capitoli}
</div>
</div>
</section>`;

// 2. Il checkup: 120 minuti, tre fasi.
const R_CK = 84;
const C_CK = 2 * Math.PI * R_CK;
const pt = (minuti, r) => {
  const a = ((minuti / 120) * 360 - 90) * (Math.PI / 180);
  return [110 + r * Math.cos(a), 110 + r * Math.sin(a)].map((v) => v.toFixed(1));
};
const archiCheckup = d.CHECKUP_FASI.map((f, i) => {
  const gap = 2.5;
  const inizio = (f.da / 120) * C_CK + gap;
  const lung = ((f.a - f.da) / 120) * C_CK - 2 * gap;
  const [x, y] = pt((f.da + f.a) / 2, 62);
  return `<circle cx="110" cy="110" r="${R_CK}" class="ck-arco ck-${i + 1}" stroke-dasharray="${lung.toFixed(2)} ${C_CK.toFixed(2)}" stroke-dashoffset="${(-inizio).toFixed(2)}" transform="rotate(-90 110 110)"/><text x="${x}" y="${y}" class="ck-n" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`;
}).join("");
const etichetteCheckup = [
  [0, "0", "middle"],
  [30, "30", "start"],
  [60, "60", "middle"],
]
  .map(([m, t, a]) => {
    const [x, y] = pt(m, 101);
    return `<text x="${x}" y="${y}" class="ck-min" text-anchor="${a}" dominant-baseline="central">${t}</text>`;
  })
  .join("");
const orologio = `<svg viewBox="-6 -6 232 232" aria-hidden="true" focusable="false">${archiCheckup}${etichetteCheckup}<text x="110" y="104" class="ck-tot" text-anchor="middle">120</text><text x="110" y="128" class="ck-unita" text-anchor="middle">minuti</text></svg>`;

const sezTesta = (n, id, titolo) =>
  `<header class="sez-testa"><span class="t-num">${n}</span><h2 id="${id}-t">${titolo}</h2></header>`;

const sezCheckup = `<section class="sezione" id="checkup" aria-labelledby="checkup-t">
${sezTesta(1, "checkup", "Il checkup")}
<div class="checkup">
<figure class="orologio">${orologio}<figcaption class="vh">Il checkup dura 120 minuti: da 0 a 30 l'anamnesi, da 30 a 60 i test funzionali, da 60 a 120 nutrizionista e osteopata.</figcaption></figure>
<div>
<p class="t-lead">Due ore, prima di cominciare. ${esc(risposta("Come capisco").replace(/^Con il checkup iniziale: u/, "U"))}</p>
<ol class="fasi">${d.CHECKUP_FASI.map(
  (f, i) =>
    `<li><p class="fase-tempo"><span class="fase-n">${i + 1}</span> ${f.da}–${f.a} min</p><h3>${esc(f.nome)}</h3><p>${esc(f.testo)}</p></li>`,
).join("")}</ol>
<h3 class="sotto">Cosa si valuta</h3>
<ul class="parametri">${d.CHECKUP_PARAMETRI.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
<p class="azioni"><a class="btn btn-solid" href="#prenota">Prenota il checkup</a></p>
</div>
</div>
</section>`;

// 3. Sette domande: le domande percepite della veste di Alex, con un cerchio che prende forma.
const SETTE = [
  { d: "Quanta energia hai avuto in questi giorni?", breve: "Energia", basso: "poca", alto: "molta" },
  { d: "Quanto ti riposa il sonno?", breve: "Sonno", basso: "poco", alto: "molto" },
  { d: "Quanto ti senti sotto pressione?", breve: "Pressione", basso: "poco", alto: "molto" },
  { d: "Quanto ti senti forte?", breve: "Forza", basso: "poco", alto: "molto" },
  { d: "Quanto ti muovi senza pensarci?", breve: "Movimento", basso: "poco", alto: "molto" },
  { d: "Come va il fiato, sulle scale o in salita?", breve: "Fiato", basso: "male", alto: "bene" },
  { d: "Quanto sei in pace con come mangi?", breve: "Alimentazione", basso: "poco", alto: "molto" },
];
const RC = [160, 150];
const angolo = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / SETTE.length;
const radar = (() => {
  const anelli = [1, 2, 3, 4, 5]
    .map((v) => `<circle cx="${RC[0]}" cy="${RC[1]}" r="${v * 20}" class="anello"/>`)
    .join("");
  const raggi = SETTE.map((_, i) => {
    const x = RC[0] + 100 * Math.cos(angolo(i));
    const y = RC[1] + 100 * Math.sin(angolo(i));
    return `<line x1="${RC[0]}" y1="${RC[1]}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="raggio"/>`;
  }).join("");
  const etichette = SETTE.map((q, i) => {
    const c = Math.cos(angolo(i));
    const x = RC[0] + 116 * c;
    const y = RC[1] + 116 * Math.sin(angolo(i));
    const a = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" dominant-baseline="central" class="etichetta">${q.breve}</text>`;
  }).join("");
  return `<svg class="radar" viewBox="-60 0 440 300" role="img" aria-labelledby="radar-t"><title id="radar-t">Il cerchio delle tue risposte</title>${anelli}${raggi}<polygon class="risposte" points=""/>${etichette}</svg>`;
})();

const sezSette = `<section class="sezione" id="sette" aria-labelledby="sette-t" data-sette data-brevi="${esc(SETTE.map((q) => q.breve).join("|"))}">
${sezTesta(2, "sette", "Sette domande")}
<p class="t-lead">Sette domande su come stai in questi giorni. Rispondi da 1 a 5: il cerchio prende la forma delle tue risposte. Restano su questo dispositivo; se vuoi, le aggiungi al messaggio per prenotare.</p>
<div class="sette">
<div class="radar-box">${radar}
<p class="riepilogo" data-riepilogo>Nessuna risposta per ora.</p>
<button type="button" class="btn btn-line btn-piccolo" data-azzera>Cancella le risposte</button>
</div>
<div class="domande7">${SETTE.map(
  (q, i) => `<fieldset class="d7">
<legend><span class="d7-n">${i + 1}</span> ${esc(q.d)}</legend>
<div class="scala">${[1, 2, 3, 4, 5]
    .map(
      (v) =>
        `<label><input type="radio" name="d${i}" value="${v}"><span>${v}${v === 1 ? `<span class="vh"> (${q.basso})</span>` : v === 5 ? `<span class="vh"> (${q.alto})</span>` : ""}</span></label>`,
    )
    .join("")}</div>
<p class="estremi" aria-hidden="true"><span>${q.basso}</span><span>${q.alto}</span></p>
</fieldset>`,
).join("\n")}</div>
</div>
</section>`;

// 4. Servizi.
const sezServizi = `<section class="sezione" id="servizi" aria-labelledby="servizi-t">
${sezTesta(3, "servizi", "Servizi")}
<p class="t-lead">${esc(risposta("Posso usare un solo servizio").replace(/^Sì\. /, ""))}</p>
<ol class="servizi">${d.SERVIZI.map(
  (s) => `<li class="servizio"><span class="t-num">${s.n}</span><div><h3>${esc(s.nome)}</h3><p class="voce">${esc(s.chi)}</p><p>${esc(s.testo)}</p></div><img src="${rel(s.img)}" srcset="${rel(s.srcSet)}" sizes="(min-width: 900px) 320px, 90vw" alt=""${dim(s.img)} loading="lazy"></li>`,
).join("")}</ol>
</section>`;

// 5. Lo studio: gli spazi (con le foto nuove dove ci sono) e l'attrezzatura.
const stanza = (nome) => d.STANZE.find((s) => s.nome === nome);
const SPAZI = [
  { nome: "La sala grande", testo: stanza("La palestra").testo, ...larga("sala") },
  {
    nome: "La sala con la volta",
    testo: "Rack, una colonna ai cavi, manubri e la parete degli attrezzi piccoli. Sul muro, il goniometro.",
    ...larga("volta"),
  },
  { nome: "L'ingresso", testo: "Il banco dell'accoglienza, sotto l'insegna. Da qui si va al foyer e alle sale.", ...larga("corridoio") },
  { nome: "Il foyer", testo: stanza("Il foyer").testo, ...larga("foyer") },
  stanza("Gli studi"),
  stanza("Gli spogliatoi"),
  stanza("La sauna"),
];
// Contati dalle foto del 09/12/2026 (i tapis roulant dalla foto del sito attuale): da confermare con lo studio.
const ATTREZZI = [
  [6, "rack con bilanciere e dischi"],
  [2, "stazioni ai cavi, una doppia regolabile"],
  [3, "macchine isotoniche Selection"],
  [3, "tapis roulant Skillmill"],
  [3, "rastrelliere di manubri"],
  [6, "panche regolabili"],
  [2, "panche per la schiena"],
];
const sezStudio = `<section class="sezione" id="studio" aria-labelledby="studio-t">
${sezTesta(4, "studio", "Lo studio")}
<dl class="numeri">${d.STUDIO_NUMERI.map(
  (n) =>
    `<div><dt><span class="cifra">${n.cifra}</span>${n.unita ? ` <span class="unita">${n.unita}</span>` : ""}</dt><dd>${esc(n.testo)}</dd></div>`,
).join("")}</dl>
<div class="stanze">${SPAZI.map(
  (s, i) =>
    `<article class="stanza${s.img ? "" : " senza-foto"}${i === 0 ? " larga" : ""}">${
      s.img
        ? `<img src="${rel(s.img)}" srcset="${rel(s.srcSet)}" sizes="${i === 0 ? "(min-width: 1280px) 790px, (min-width: 900px) 62vw, 92vw" : "(min-width: 1280px) 390px, (min-width: 900px) 30vw, 92vw"}" alt=""${dim(s.img)} loading="lazy">`
        : ""
    }<h3>${esc(s.nome)}</h3><p>${esc(s.testo)}</p></article>`,
).join("")}</div>
<div class="attrezzi">
<header class="attrezzi-testa"><h3>L'attrezzatura</h3>${technogym}</header>
<ul class="attrezzi-lista">${ATTREZZI.map(([n, t]) => `<li><span class="cifra">${n}</span> ${esc(t)}</li>`).join("")}</ul>
<p>E poi kettlebell, un sacco da boxe, elastici, palle mediche e gli attrezzi piccoli sugli scaffali.</p>
</div>
</section>`;

// 6. Le persone.
const GRUPPI = [
  ["founder", "Fondatori"],
  ["trainer", "Trainer"],
  ["specialisti", "Specialisti"],
];
const persona = (p) => {
  const foto = p.foto
    ? `<img src="assets/img/${p.foto}-360.webp" srcset="assets/img/${p.foto}-360.webp 360w, assets/img/${p.foto}-640.webp 640w" sizes="(min-width: 1100px) 220px, (min-width: 600px) 30vw, 45vw" alt=""${dim(`${p.foto}-360.webp`)} loading="lazy">`
    : `<div class="ritratto-vuoto" aria-hidden="true"></div>`;
  return `<li class="persona">${foto}<h4>${esc(p.nome)}</h4><p class="ruolo">${esc(p.ruolo)}</p><details><summary>Chi è<span class="vh">: ${esc(p.nome)}</span></summary>${p.bio.map((b) => `<p>${esc(b)}</p>`).join("")}</details></li>`;
};
const sezPersone = `<section class="sezione" id="persone" aria-labelledby="persone-t">
${sezTesta(5, "persone", "Le persone")}
<figure class="citazione"><blockquote><p>«Il corpo non mente: ciò che alleni diventa identità.»</p></blockquote><figcaption>Federico Conforti, co-founder</figcaption></figure>
<img class="foto-team" src="assets/img/team-1600.webp" srcset="assets/img/team-900.webp 900w, assets/img/team-1600.webp 1600w" sizes="(min-width: 1280px) 1200px, 92vw" alt="Il team di Noura in palestra"${dim("team-1600.webp")} loading="lazy">
<p class="t-lead">${esc(voce("Il trainer"))}</p>
${GRUPPI.map(
  ([g, titolo]) =>
    `<div class="gruppo"><h3>${titolo}</h3><ul class="persone">${d.PERSONE.filter((p) => p.gruppo === g)
      .map(persona)
      .join("")}</ul></div>`,
).join("\n")}
</section>`;

// 7. Instagram: quattro reel del profilo, con l'audio e con la copertina scelta da Noura.
const REEL = [
  ["DfPJl06NjnT", "Piedi che collassano verso l'interno"],
  ["DTiiC0TiAd6", "Stabilità e controllo sugli sci"],
  ["DaTThVMxwAr", "Le anche dopo i trent'anni"],
  ["DfVPR_LtwC6", "Stacchi e mal di schiena"],
];
const sezInstagram = `<section class="sezione" id="instagram" aria-labelledby="instagram-t">
${sezTesta(6, "instagram", "Su Instagram")}
<p class="t-lead">Sul profilo <a href="${C.instagram}" rel="noopener">@noura_training</a> i trainer spiegano esercizi ed errori comuni. Eccone quattro, con l'audio.</p>
<ul class="reel-lista">${REEL.map(
  ([c, t]) =>
    `<li class="reel"><video controls preload="none" playsinline poster="media/reel/${c}.jpg" width="480" height="854" aria-label="${esc(t)}"><source src="media/reel/${c}.mp4" type="video/mp4"></video><p class="reel-t">${esc(t)}</p><a href="https://www.instagram.com/reel/${c}/" rel="noopener">Apri su Instagram<span class="vh">: ${esc(t)}</span></a></li>`,
).join("")}</ul>
</section>`;

// 8. Domande.
const sezDomande = `<section class="sezione" id="domande" aria-labelledby="domande-t">
${sezTesta(7, "domande", "Domande")}
<div class="faq">${d.DOMANDE.map((q) => `<details><summary>${esc(q.d)}</summary><p>${esc(q.r)}</p></details>`).join("")}</div>
</section>`;

// 9. Prenota.
const sezPrenota = `<section class="sezione" id="prenota" aria-labelledby="prenota-t">
${sezTesta(8, "prenota", "Prenota")}
<div class="prenota">
<form class="modulo" data-prenota data-numero="${C.whatsapp}">
<p class="t-lead">Scrivici su WhatsApp: il messaggio lo prepariamo qui, tu lo controlli e lo mandi.</p>
<label class="campo"><span>Il tuo nome</span><input type="text" name="nome" autocomplete="given-name" maxlength="60"></label>
<fieldset class="scelte"><legend>Cosa ti porta da noi?</legend>${d.MOTIVI.map(
  (m) => `<label><input type="radio" name="motivo" value="${esc(m)}"> ${esc(m)}</label>`,
).join("")}</fieldset>
<fieldset class="scelte"><legend>Quando preferisci venire?</legend>${d.QUANDO.map(
  (q) => `<label><input type="checkbox" name="quando" value="${esc(q)}"> ${esc(q)}</label>`,
).join("")}</fieldset>
<label class="spunta"><input type="checkbox" name="sette" disabled> Aggiungi le mie risposte alle sette domande</label>
<p class="anteprima-t">Il messaggio</p>
<div class="anteprima" data-anteprima>${MESSAGGIO_BASE}</div>
<p class="azioni"><a class="btn btn-solid" data-wa href="${WA}?text=${encodeURIComponent(MESSAGGIO_BASE)}" target="_blank" rel="noopener">Apri WhatsApp</a></p>
<p class="nota">Si apre WhatsApp con il messaggio già scritto: non parte niente finché non lo invii tu.</p>
</form>
<div class="contatti">
<h3>Dove siamo</h3>
<p>${esc(C.indirizzo)}<br>${esc(C.cap)}<br><a href="${C.mappa}" rel="noopener">Apri la mappa</a></p>
<h3>Orari</h3>
<table class="orari"><tbody>${d.ORARI.map((o) => `<tr><th scope="row">${esc(o.giorni)}</th><td>${esc(o.ore)}</td></tr>`).join("")}</tbody></table>
<h3>Contatti</h3>
<ul class="lista-contatti"><li><a href="${C.telefonoHref}">${esc(C.telefono)}</a></li><li><a href="mailto:${C.email}">${esc(C.email)}</a></li><li><a href="${C.instagram}" rel="noopener">Instagram</a></li><li><a href="${C.facebook}" rel="noopener">Facebook</a></li></ul>
</div>
</div>
</section>`;

const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Noura · Personal training uno a uno a Trieste</title>
<meta name="description" content="Personal training uno a uno in Via Torrebianca 35 a Trieste: checkup di due ore, trainer, nutrizionista e osteopata.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f0f1ed">
<meta property="og:title" content="Noura · Personal training uno a uno a Trieste">
<meta property="og:description" content="Un trainer, una persona, un'ora. Checkup di due ore e sessioni individuali in Via Torrebianca 35.">
<meta property="og:image" content="assets/img/og.jpg">
<meta property="og:locale" content="it_IT">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/Noura-Book.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="assets/fonts/hubot-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/sito.css">
<script src="assets/sito.js" defer></script>
</head>
<body>
<a class="salta" href="#contenuto">Vai al contenuto</a>
<header class="testa">
<div class="testa-dentro">
<a class="marchio" href="#contenuto" aria-label="Noura, torna all'inizio">${marchio}</a>
<nav class="nav" aria-label="Sezioni"><ul>${navLista}</ul></nav>
<details class="menu"><summary>Menu</summary><nav aria-label="Sezioni"><ul>${navLista}</ul></nav></details>
<a class="btn btn-solid btn-piccolo" href="#prenota">Prenota</a>
</div>
</header>
<main id="contenuto">
${sezOra}
${sezCheckup}
${sezSette}
${sezServizi}
${sezStudio}
${sezPersone}
${sezInstagram}
${sezDomande}
${sezPrenota}
</main>
<footer class="piede">
<div class="piede-dentro">
<a class="marchio" href="#contenuto" aria-label="Noura, torna all'inizio">${marchio}</a>
<p>Noura · ${esc(C.indirizzo)}, ${esc(C.cap)} · <a href="${C.telefonoHref}">${esc(C.telefono)}</a></p>
<p><a href="${C.privacy}" rel="noopener">Privacy</a> · <a href="${C.cookie}" rel="noopener">Cookie</a></p>
<p class="nota">Anteprima del nuovo sito, non ancora pubblicata su noura.training. Foto e video sono di Noura.</p>
</div>
</footer>
</body>
</html>
`;

// Apostrofo tipografico nel testo visibile (gli attributi restano come sono).
const pagina = html.replace(/>([^<]*)</g, (_, t) => `>${t.replace(/'/g, "\u2019")}<`);
writeFileSync(new URL("index.html", radice), pagina);
console.log(`index.html: ${(pagina.length / 1024).toFixed(1)} KB`);
