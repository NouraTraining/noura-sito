# Noura · sito

Proposta di nuovo sito per [noura.training](https://noura.training): personal training uno a uno in Via Torrebianca 35, Trieste.
Anteprima su GitHub Pages, fuori dai motori di ricerca (`noindex` e `robots.txt` in Disallow) finché non passa sul dominio.

## Com'è fatto

Una pagina sola, statica: `index.html`, `assets/sito.css`, `assets/sito.js`. Niente framework, niente build.

- **L'ora.** Il quadrante resta fermo mentre scorrono cinque domande della veste «Noura Intelligence» di Alex
  («Chi sono oggi?», «Come sta il mio corpo?», «Come mi sento?», «Come sto cambiando?», «Cosa faccio adesso?»).
  Nell'oblò girano spezzoni dei reel di Noura; l'arco lime segna il punto in cui sei.
- **Il checkup** in 120 minuti, con le tre fasi e i sette parametri del sito attuale.
- **Sette domande** su come stai: le risposte disegnano un cerchio, restano nel browser e, se lo chiedi, finiscono nel
  messaggio di WhatsApp.
- Servizi, studio, persone, otto reel di Instagram con l'audio, domande frequenti, prenotazione su WhatsApp.

Veste di Alex: carta `#f0f1ed`, inchiostro `#181715`, verde `#1f4a3a`, lime `#b6eb57` solo per «adesso»; Noura per i
titoli e le cifre, Hubot Sans per il testo, Newsreader corsivo quando parla una persona.

## Modificare

I testi stanno in `dati/dati.json` (copiati dal sito attuale) e in `tools/genera.mjs`. Dopo ogni modifica:

```bash
node tools/genera.mjs
```

e si pubblica con un push su `main` (GitHub Pages, cartella principale).

## Fonti

- Foto: servizio fotografico di Noura (le stesse del sito attuale).
- Video: reel del profilo Instagram [@noura_training](https://www.instagram.com/noura_training/), tagliati e ricompressi
  in `media/` (`ora/` gli spezzoni muti del quadrante, `reel/` i reel interi con l'audio).
- Testi: sito attuale di Noura e veste di Alex Morsellino.
