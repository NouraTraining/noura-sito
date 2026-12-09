// Noura · sito. Tre cose sole: il quadrante dell'ora, il cerchio delle sette domande, il messaggio per WhatsApp.
(() => {
  const ridotto = matchMedia("(prefers-reduced-motion: reduce)");
  const largo = matchMedia("(min-width: 900px)");
  const risposte = [];

  // 1. L'ora: il capitolo che si sta leggendo decide il video nell'oblò; l'arco lime segna «adesso».
  const ora = document.querySelector("[data-ora]");
  if (ora) {
    const capitoli = [...ora.querySelectorAll("[data-capitolo]")];
    const figure = [...ora.querySelectorAll(".oblo figure")];
    const palco = ora.querySelector(".ora-palco");
    const archi = [...ora.querySelectorAll(".arco, .arco-bordo")];
    const punto = ora.querySelector(".adesso");
    const ferma = ora.querySelector(".ferma");
    const R = 96;
    const CIRC = 2 * Math.PI * R;
    let attivo = 0;
    let inVista = false;
    let fermo = ridotto.matches;
    let inAttesa = false;

    const video = (i) => figure[i] && figure[i].querySelector("video");
    const suona = () => {
      figure.forEach((_, i) => {
        const v = video(i);
        if (!v) return;
        if (i === attivo && inVista && !fermo) {
          v.muted = true;
          const p = v.play();
          if (p) p.catch(() => {});
        } else if (!v.paused) v.pause();
      });
    };
    const aggiornaFerma = () => {
      ferma.dataset.fermo = fermo ? "1" : "0";
      ferma.setAttribute("aria-label", fermo ? "Avvia i video" : "Ferma i video");
    };
    const lineaLettura = () => {
      if (largo.matches) return innerHeight * 0.5;
      const fondo = palco.getBoundingClientRect().bottom;
      return fondo + (innerHeight - fondo) * 0.4;
    };
    const calcola = () => {
      inAttesa = false;
      const y = lineaLettura();
      let i = 0;
      capitoli.forEach((c, k) => {
        if (c.getBoundingClientRect().top <= y) i = k;
      });
      const a = capitoli[1].getBoundingClientRect().top;
      const b = capitoli[capitoli.length - 1].getBoundingClientRect().bottom;
      const p = Math.min(1, Math.max(0, (y - a) / (b - a)));
      archi.forEach((c) => c.setAttribute("stroke-dasharray", `${(p * CIRC).toFixed(2)} ${CIRC.toFixed(2)}`));
      const ang = p * 2 * Math.PI - Math.PI / 2;
      punto.setAttribute("cx", (100 + R * Math.cos(ang)).toFixed(2));
      punto.setAttribute("cy", (100 + R * Math.sin(ang)).toFixed(2));
      punto.style.opacity = p > 0 ? "1" : "0";
      if (i !== attivo) {
        attivo = i;
        figure.forEach((f, k) => f.classList.toggle("attivo", k === i));
        capitoli.forEach((c, k) => c.classList.toggle("attivo", k === i));
        suona();
      }
    };
    const chiedi = () => {
      if (!inAttesa) {
        inAttesa = true;
        requestAnimationFrame(calcola);
      }
    };
    addEventListener("scroll", chiedi, { passive: true });
    addEventListener("resize", chiedi);
    new IntersectionObserver(([e]) => {
      inVista = e.isIntersecting;
      suona();
    }).observe(palco);
    ferma.addEventListener("click", () => {
      fermo = !fermo;
      aggiornaFerma();
      suona();
    });
    ridotto.addEventListener("change", () => {
      fermo = ridotto.matches;
      aggiornaFerma();
      suona();
    });
    aggiornaFerma();
    calcola();
  }

  // 2. Sette domande: le risposte disegnano il poligono. Restano in memoria, non si salvano da nessuna parte.
  const sette = document.querySelector("[data-sette]");
  const brevi = sette ? sette.dataset.brevi.split("|") : [];
  if (sette) {
    const insiemi = [...sette.querySelectorAll(".d7")];
    const poligono = sette.querySelector(".risposte");
    const riepilogo = sette.querySelector("[data-riepilogo]");
    const n = insiemi.length;
    const aggiorna = () => {
      insiemi.forEach((fs, i) => {
        const s = fs.querySelector("input:checked");
        risposte[i] = s ? Number(s.value) : 0;
      });
      poligono.setAttribute(
        "points",
        risposte
          .map((v, i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
            return `${(160 + v * 20 * Math.cos(a)).toFixed(1)},${(150 + v * 20 * Math.sin(a)).toFixed(1)}`;
          })
          .join(" "),
      );
      const fatte = risposte.filter(Boolean).length;
      riepilogo.textContent =
        fatte === 0
          ? "Nessuna risposta per ora."
          : fatte === n
            ? "Hai risposto a tutte e sette le domande."
            : fatte === 1
              ? "Hai risposto a una domanda su sette."
              : `Hai risposto a ${fatte} domande su sette.`;
      document.dispatchEvent(new CustomEvent("sette"));
    };
    sette.addEventListener("change", aggiorna);
    sette.querySelector("[data-azzera]").addEventListener("click", () => {
      sette.querySelectorAll("input:checked").forEach((i) => (i.checked = false));
      aggiorna();
    });
    aggiorna();
  }

  // 3. Prenota: il messaggio si compone qui e parte solo da WhatsApp, quando lo invia la persona.
  const modulo = document.querySelector("[data-prenota]");
  if (modulo) {
    const link = modulo.querySelector("[data-wa]");
    const anteprima = modulo.querySelector("[data-anteprima]");
    const aggiungi = modulo.querySelector('[name="sette"]');
    const testo = () => {
      const f = new FormData(modulo);
      const nome = String(f.get("nome") || "").trim();
      const motivo = f.get("motivo");
      const quando = f.getAll("quando");
      let t = nome ? `Buongiorno, sono ${nome}.` : "Buongiorno.";
      t += " Vorrei prenotare il checkup da Noura.";
      if (motivo) t += `\nMotivo: ${motivo}.`;
      if (quando.length) t += `\nMomento preferito: ${quando.join(", ")}.`;
      if (aggiungi.checked && risposte.some(Boolean)) {
        const r = risposte.map((v, i) => (v ? `${brevi[i]} ${v}` : null)).filter(Boolean);
        t += `\nLe mie risposte alle sette domande, da 1 a 5: ${r.join(", ")}.`;
      }
      return t;
    };
    const aggiorna = () => {
      const t = testo();
      anteprima.textContent = t;
      link.href = `https://wa.me/${modulo.dataset.numero}?text=${encodeURIComponent(t)}`;
    };
    const statoSette = () => {
      const ci = risposte.some(Boolean);
      aggiungi.disabled = !ci;
      if (!ci) aggiungi.checked = false;
      aggiorna();
    };
    modulo.addEventListener("input", aggiorna);
    modulo.addEventListener("change", aggiorna);
    modulo.addEventListener("submit", (e) => {
      e.preventDefault();
      window.open(link.href, "_blank", "noopener");
    });
    document.addEventListener("sette", statoSette);
    statoSette();
  }

  // Un reel alla volta.
  const reel = [...document.querySelectorAll(".reel video")];
  reel.forEach((v) =>
    v.addEventListener("play", () => reel.forEach((o) => o !== v && !o.paused && o.pause())),
  );

  // Il menu si chiude dopo la scelta.
  const menu = document.querySelector(".menu");
  if (menu) menu.addEventListener("click", (e) => e.target.closest("a") && (menu.open = false));
})();
