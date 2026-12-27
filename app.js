"use strict";

/* ============================================================
   Persoonlijk dashboard - fase 1
   Alles wat je invult blijft op dit toestel (localStorage).
   ============================================================ */

const el = (id) => document.getElementById(id);
const SLEUTEL = "dashboard.gegevens";
const WEERSLEUTEL = "dashboard.weer";
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli",
  "augustus", "september", "oktober", "november", "december"];
const DAG_MS = 24 * 60 * 60 * 1000;

/* ---------- Hulpjes ---------- */

const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Datum als tekst, bijvoorbeeld "2026-12-26", volgens de klok van het toestel.
function dagSleutel(d = new Date()) {
  const twee = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
}

const dagenInMaand = (jaar, maand) => new Date(jaar, maand, 0).getDate();

// Maakt een stukje scherm. Tekst gaat altijd via textContent, dus nooit als code.
function maak(soort, klasse, tekst) {
  const e = document.createElement(soort);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
}

let berichtTimer;
function toonBericht(tekst, zetTerug) {
  clearTimeout(berichtTimer);
  el("bericht-tekst").textContent = tekst;
  el("bericht-knop").hidden = !zetTerug;
  el("bericht-knop").onclick = () => { el("bericht").hidden = true; zetTerug(); };
  el("bericht").hidden = false;
  berichtTimer = setTimeout(() => { el("bericht").hidden = true; }, zetTerug ? 7000 : 4000);
}

/* ---------- Bewaren en laden ---------- */

const leeg = () => ({ versie: 1, vast: [], eenmalig: [], afgevinkt: { datum: dagSleutel(), ids: [] }, momenten: [], trainingen: [], sauna: [] });

// Staat het woord "verjaardag" in de soort, dan komt het elk jaar terug en tonen we de leeftijd.
const isVerjaardag = (soort) => /\bverjaardag\b/i.test(soort);

function geldigMoment(m) {
  if (!m || typeof m.naam !== "string" || !m.naam.trim()) return false;
  if (typeof m.soort !== "string") return false;
  if (!Number.isInteger(m.maand) || m.maand < 1 || m.maand > 12) return false;
  if (m.jaar !== null && (!Number.isInteger(m.jaar) || m.jaar < 1900 || m.jaar > 2200)) return false;
  if (!m.jaarlijks && m.jaar === null) return false;
  // Zonder jaar is 29 februari toegestaan (2024 is een schrikkeljaar).
  return Number.isInteger(m.dag) && m.dag >= 1 && m.dag <= dagenInMaand(m.jaar ?? 2024, m.maand);
}

// Per spiergroep de korte naam voor in de weekkalender en de volledige naam.
const SPIEREN = {
  borst: ["Borst", "Borst"], rug: ["Rug", "Rug"], schouders: ["Schou", "Schouders"], biceps: ["Bi", "Biceps"],
  triceps: ["Tri", "Triceps"], benen: ["Benen", "Benen"], buik: ["Buik", "Buik"],
};

const geldigeDag = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

function geldigeTraining(t) {
  if (!t || !geldigeDag(t.datum) || !Array.isArray(t.spieren)) return false;
  if (t.soort === "fitness") return t.spieren.length > 0 && t.spieren.every((s) => Object.hasOwn(SPIEREN, s));
  return t.soort === "lopen"
    && (t.afstand === null || (Number.isFinite(t.afstand) && t.afstand > 0))
    && (t.tijd === null || (Number.isInteger(t.tijd) && t.tijd > 0));
}

// Controleert gegevens uit de opslag of een reservekopie en houdt alleen over wat klopt.
function opgeschoond(ruw) {
  if (!ruw || ruw.versie !== 1 || !["vast", "eenmalig", "momenten"].every((k) => Array.isArray(ruw[k]))) {
    throw new Error("Onbekend formaat");
  }
  const id = (x) => (typeof x.id === "string" && x.id ? x.id : nieuwId());
  const metTekst = (x) => x && typeof x.tekst === "string" && x.tekst.trim();
  const uit = leeg();
  uit.vast = ruw.vast.filter(metTekst).map((x) => ({ id: id(x), tekst: x.tekst }));
  uit.eenmalig = ruw.eenmalig.filter(metTekst)
    .map((x) => ({ id: id(x), tekst: x.tekst, datum: String(x.datum), klaar: x.klaar === true }));
  uit.momenten = ruw.momenten.filter(geldigMoment).map((m) => ({
    id: id(m), naam: m.naam, soort: m.soort, dag: m.dag, maand: m.maand, jaar: m.jaar, jaarlijks: m.jaarlijks === true,
  }));
  // Gegevens en kopieën van voor het Sport-scherm hebben deze twee lijsten nog niet.
  if (Array.isArray(ruw.trainingen)) {
    uit.trainingen = ruw.trainingen.filter(geldigeTraining).map((t) => ({
      id: id(t), datum: t.datum, soort: t.soort, spieren: t.spieren, afstand: t.afstand, tijd: t.tijd,
    }));
  }
  if (Array.isArray(ruw.sauna)) uit.sauna = [...new Set(ruw.sauna.filter(geldigeDag))];
  if (ruw.afgevinkt && Array.isArray(ruw.afgevinkt.ids)) {
    uit.afgevinkt = { datum: String(ruw.afgevinkt.datum), ids: ruw.afgevinkt.ids.filter((x) => typeof x === "string") };
  }
  return uit;
}

function laad() {
  let tekst = null;
  try {
    tekst = localStorage.getItem(SLEUTEL);
    return tekst ? opgeschoond(JSON.parse(tekst)) : leeg();
  } catch (fout) {
    // Onleesbare gegevens gooien we niet weg: we zetten ze apart.
    try { if (tekst) localStorage.setItem(SLEUTEL + ".beschadigd", tekst); } catch { /* opslag niet beschikbaar */ }
    setTimeout(() => toonBericht("Je gegevens konden niet gelezen worden. Zet een reservekopie terug."), 0);
    return leeg();
  }
}

function bewaar() {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(gegevens));
  } catch {
    toonBericht("Bewaren is niet gelukt. Maak ruimte vrij op je toestel.");
  }
}

let gegevens = laad();

/* ---------- Tabbladen ---------- */

function toonTab(naam) {
  document.querySelectorAll(".tab").forEach((t) => { t.hidden = t.id !== `tab-${naam}`; });
  document.querySelectorAll(".tabbalk button").forEach((k) => {
    if (k.dataset.tab === naam) k.setAttribute("aria-current", "page");
    else k.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}

document.querySelectorAll(".tabbalk button").forEach((k) => {
  k.addEventListener("click", () => toonTab(k.dataset.tab));
});

/* ---------- Uur, datum en jaarbalk ---------- */

function toonKlok(nu) {
  el("uur").textContent = nu.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
  el("datum").textContent = nu.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function deelVanJaar(d) {
  const begin = new Date(d.getFullYear(), 0, 1);
  const einde = new Date(d.getFullYear() + 1, 0, 1);
  return (d - begin) / (einde - begin);
}

function toonJaar(nu) {
  const jaar = nu.getFullYear();
  // Naar beneden afronden, zodat er pas in het nieuwe jaar 100% voorbij is.
  const procent = (Math.floor(deelVanJaar(nu) * 1000) / 10).toLocaleString("nl-BE", { minimumFractionDigits: 1 });
  el("jaar-titel").textContent = `${jaar} is voorbij voor`;
  el("jaar-procent").textContent = `${procent}%`;

  const vulling = maak("span", "jaar-vulling");
  vulling.style.width = `${deelVanJaar(nu) * 100}%`;
  el("jaarbalk").replaceChildren(vulling);

  const eerste = komende(nu)[0];
  el("jaar-volgend").hidden = !eerste;
  el("jaar-volgend").textContent = eerste ? `${eerste.moment.naam}: ${nogTekst(eerste.dagen)}` : "";
}

/* ---------- Momenten ---------- */

// 29 februari valt in een gewoon jaar op 28 februari.
function datumInJaar(m, jaar) {
  return new Date(jaar, m.maand - 1, Math.min(m.dag, dagenInMaand(jaar, m.maand)));
}

function dagenTot(datum, nu) {
  const vandaag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate());
  return Math.round((datum - vandaag) / DAG_MS); // afronden vangt zomer- en winteruur op
}

function volgendeKeer(m, nu) {
  if (!m.jaarlijks) return datumInJaar(m, m.jaar);
  const ditJaar = datumInJaar(m, nu.getFullYear());
  return dagenTot(ditJaar, nu) >= 0 ? ditJaar : datumInJaar(m, nu.getFullYear() + 1);
}

function metDagen(nu) {
  return gegevens.momenten.map((moment) => {
    const datum = volgendeKeer(moment, nu);
    return { moment, datum, dagen: dagenTot(datum, nu) };
  });
}

const komende = (nu) => metDagen(nu).filter((x) => x.dagen >= 0).sort((a, b) => a.dagen - b.dagen);
const voorbij = (nu) => metDagen(nu).filter((x) => x.dagen < 0).sort((a, b) => b.dagen - a.dagen);

function nogTekst(dagen) {
  if (dagen === 0) return "vandaag";
  if (dagen === 1) return "morgen";
  return `over ${dagen} dagen`;
}

function momentRegel({ moment, datum, dagen }) {
  const li = maak("li");
  const knop = maak("button", "moment");
  knop.type = "button";
  knop.append(maak("b", "", moment.naam));
  let uitleg = datum.toLocaleDateString("nl-BE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  if (isVerjaardag(moment.soort) && moment.jaar !== null) {
    const leeftijd = datum.getFullYear() - moment.jaar;
    if (leeftijd > 0) uitleg += `, wordt ${leeftijd}`;
  }
  if (moment.soort) uitleg = `${moment.soort}, ${uitleg}`;
  knop.append(maak("small", "", uitleg));
  knop.setAttribute("aria-label", `${moment.naam}, ${uitleg}. Aanpassen`);
  knop.addEventListener("click", () => openMomentFormulier(moment));
  li.append(knop);
  if (dagen >= 0) li.append(maak("span", dagen === 0 ? "nog vandaag" : "nog", nogTekst(dagen)));
  li.append(wisKnop(moment.naam, () => wis("momenten", moment.id)));
  return li;
}

let gekozenDag = new Date(); // de kalender toont de maand van deze dag

// De momenten die op één bepaalde dag vallen.
function opDag(datum, nu) {
  return gegevens.momenten
    .filter((m) => (m.jaarlijks || m.jaar === datum.getFullYear())
      && dagSleutel(datumInJaar(m, datum.getFullYear())) === dagSleutel(datum))
    .map((moment) => ({ moment, datum, dagen: dagenTot(datum, nu) }));
}

function toonKalender(nu) {
  const jaar = gekozenDag.getFullYear();
  const maand = gekozenDag.getMonth();
  el("maand-titel").textContent = `${MAANDEN[maand]} ${jaar}`;

  const dagen = [];
  for (let d = 1; d <= dagenInMaand(jaar, maand + 1); d++) {
    const datum = new Date(jaar, maand, d);
    const aantal = opDag(datum, nu).length;
    const knop = maak("button", "dag", d);
    knop.type = "button";
    // De week begint op maandag.
    if (d === 1) knop.style.gridColumnStart = (datum.getDay() + 6) % 7 + 1;
    knop.classList.toggle("heeft-moment", aantal > 0);
    if (dagSleutel(datum) === dagSleutel(nu)) knop.setAttribute("aria-current", "date");
    knop.setAttribute("aria-pressed", String(d === gekozenDag.getDate()));
    knop.setAttribute("aria-label", `${d} ${MAANDEN[maand]}${aantal ? `, ${aantal} ${aantal === 1 ? "moment" : "momenten"}` : ""}`);
    knop.addEventListener("click", () => {
      gekozenDag = datum;
      toonMomenten();
      el("kalender-rooster").children[d - 1].focus({ preventScroll: true });
    });
    dagen.push(knop);
  }
  el("kalender-rooster").replaceChildren(...dagen);

  el("dag-titel").textContent = gekozenDag.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" });
  const regels = opDag(gekozenDag, nu).map(momentRegel);
  el("lijst-dag").replaceChildren(...(regels.length ? regels : [maak("li", "leeg", "Niets op deze dag.")]));
}

// Naar een andere maand: vandaag kiezen als die erin valt, anders de eerste dag.
function bladerMaand(stap) {
  const nu = new Date();
  const eerste = new Date(gekozenDag.getFullYear(), gekozenDag.getMonth() + stap, 1);
  gekozenDag = dagSleutel(eerste).slice(0, 7) === dagSleutel(nu).slice(0, 7) ? nu : eerste;
  toonMomenten();
}

el("maand-vorige").addEventListener("click", () => bladerMaand(-1));
el("maand-volgende").addEventListener("click", () => bladerMaand(1));

function toonMomenten(nu = new Date()) {
  toonKalender(nu);
  const lijst = komende(nu).map(momentRegel);
  const oud = voorbij(nu).map(momentRegel);
  el("lijst-momenten").replaceChildren(...(lijst.length ? lijst
    : [maak("li", "leeg", "Nog geen komende momenten.")]));
  el("lijst-voorbij").replaceChildren(...oud);
  el("voorbij-vak").hidden = oud.length === 0;
}

let momentInBewerking = null;

MAANDEN.forEach((naam, i) => el("moment-maand").append(new Option(naam, i + 1)));

function pasFormulierAan() {
  const verjaardag = isVerjaardag(el("moment-soort").value);
  const jaarlijks = el("moment-jaarlijks").checked;
  el("moment-jaarlijks-vak").hidden = verjaardag;
  el("moment-jaar-vak").hidden = !verjaardag && jaarlijks;
  el("moment-hulp").textContent = verjaardag ? "Vul het geboortejaar in om de leeftijd te zien. Het mag ook leeg blijven." : "";
}

// Vanuit de kalender geven we de gekozen dag mee, zodat de datum al ingevuld is.
function openMomentFormulier(moment = null, datum = null) {
  momentInBewerking = moment ? moment.id : null;
  const nu = new Date();
  el("moment-form-titel").textContent = moment ? "Moment aanpassen" : "Nieuw moment";
  el("moment-soort").value = moment ? moment.soort : "";
  el("moment-naam").value = moment ? moment.naam : "";
  el("moment-dag").value = moment ? moment.dag : datum ? datum.getDate() : "";
  el("moment-maand").value = moment ? moment.maand : (datum || nu).getMonth() + 1;
  el("moment-jaar").value = moment ? moment.jaar ?? "" : datum ? datum.getFullYear() : "";
  el("moment-jaarlijks").checked = Boolean(moment && moment.jaarlijks && !isVerjaardag(moment.soort));
  el("moment-fout").textContent = "";
  pasFormulierAan();
  el("moment-formulier").hidden = false;
  el("moment-nieuw").hidden = true;
  window.scrollTo(0, 0);
  el("moment-naam").focus();
}

function sluitMomentFormulier() {
  momentInBewerking = null;
  el("moment-formulier").hidden = true;
  el("moment-nieuw").hidden = false;
}

el("moment-soort").addEventListener("input", () => {
  // Het vooraf ingevulde kalenderjaar is geen geboortejaar.
  if (!momentInBewerking && isVerjaardag(el("moment-soort").value)
    && el("moment-jaar").value === String(gekozenDag.getFullYear())) el("moment-jaar").value = "";
  pasFormulierAan();
});
el("moment-jaarlijks").addEventListener("change", pasFormulierAan);
el("moment-nieuw").addEventListener("click", () => openMomentFormulier(null, gekozenDag));
el("moment-annuleer").addEventListener("click", sluitMomentFormulier);

el("moment-formulier").addEventListener("submit", (e) => {
  e.preventDefault();
  const getal = (id) => (/^\d+$/.test(el(id).value.trim()) ? Number(el(id).value.trim()) : NaN);
  const soort = el("moment-soort").value.trim();
  const jaarlijks = isVerjaardag(soort) || el("moment-jaarlijks").checked;
  const jaarLeeg = el("moment-jaar").value.trim() === "";
  const moment = {
    id: momentInBewerking || nieuwId(),
    naam: el("moment-naam").value.trim(),
    soort,
    dag: getal("moment-dag"),
    maand: Number(el("moment-maand").value),
    jaar: el("moment-jaar-vak").hidden || jaarLeeg ? null : getal("moment-jaar"),
    jaarlijks,
  };

  let fout = "";
  if (!moment.naam) fout = "Vul een naam in.";
  else if (!jaarlijks && jaarLeeg) fout = "Vul het jaar in, of kies dat het elk jaar terugkomt.";
  else if (moment.jaar !== null && !(moment.jaar >= 1900 && moment.jaar <= 2200)) fout = "Vul het jaar in met vier cijfers.";
  else if (isVerjaardag(soort) && moment.jaar > new Date().getFullYear()) fout = "Het geboortejaar ligt in de toekomst.";
  else if (!geldigMoment(moment)) fout = "Deze dag bestaat niet. Kijk de dag en de maand na.";
  el("moment-fout").textContent = fout;
  if (fout) return;

  const plek = gegevens.momenten.findIndex((m) => m.id === moment.id);
  if (plek >= 0) gegevens.momenten[plek] = moment;
  else gegevens.momenten.push(moment);
  gekozenDag = volgendeKeer(moment, new Date());
  bewaar();
  sluitMomentFormulier();
  toonAlles();
  toonBericht("Bewaard");
});

el("jaar-knop").addEventListener("click", () => {
  sluitMomentFormulier();
  toonTab("kalender");
  el("kalender-titel").focus({ preventScroll: true });
});
el("jaar-toevoegen").addEventListener("click", () => {
  toonTab("kalender");
  openMomentFormulier();
});

/* ---------- Checklist ---------- */

let bewerken = false;

// Nieuwe dag: vinkjes van vaste punten weg, eenmalige taken van gisteren weg.
function controleerNieuweDag() {
  const vandaag = dagSleutel();
  const over = gegevens.eenmalig.filter((t) => t.datum === vandaag);
  if (gegevens.afgevinkt.datum === vandaag && over.length === gegevens.eenmalig.length) return;
  if (gegevens.afgevinkt.datum !== vandaag) gegevens.afgevinkt = { datum: vandaag, ids: [] };
  gegevens.eenmalig = over;
  bewaar();
}

function wisKnop(naam, actie) {
  const knop = maak("button", "wisknop", "Wis");
  knop.type = "button";
  knop.setAttribute("aria-label", `Wis ${naam}`);
  knop.addEventListener("click", actie);
  return knop;
}

// Wissen kan je enkele seconden ongedaan maken.
function wis(lijst, id) {
  const plek = gegevens[lijst].findIndex((x) => x.id === id);
  if (plek < 0) return;
  const [weg] = gegevens[lijst].splice(plek, 1);
  if (momentInBewerking === id) sluitMomentFormulier();
  if (sportFormulier && sportFormulier.id === id) sluitSportFormulier();
  bewaar();
  toonAlles();
  toonBericht("Gewist", () => {
    gegevens[lijst].splice(plek, 0, weg);
    bewaar();
    toonAlles();
  });
}

function taakRegel(lijst, taak) {
  const li = maak("li");
  if (bewerken) {
    const veld = maak("input");
    veld.type = "text";
    veld.maxLength = 120;
    veld.value = taak.tekst;
    veld.setAttribute("aria-label", "Taak aanpassen");
    veld.addEventListener("input", () => {
      if (!veld.value.trim()) return; // een lege naam bewaren we niet
      taak.tekst = veld.value.trim();
      bewaar();
    });
    veld.addEventListener("blur", () => { veld.value = taak.tekst; });
    veld.addEventListener("keydown", (e) => { if (e.key === "Enter") veld.blur(); });
    li.append(veld, wisKnop(taak.tekst, () => wis(lijst, taak.id)));
    return li;
  }
  const label = maak("label", "taak");
  const vink = maak("input");
  vink.type = "checkbox";
  vink.checked = lijst === "vast" ? gegevens.afgevinkt.ids.includes(taak.id) : taak.klaar;
  vink.addEventListener("change", () => {
    if (lijst === "vast") {
      const ids = gegevens.afgevinkt.ids.filter((x) => x !== taak.id);
      if (vink.checked) ids.push(taak.id);
      gegevens.afgevinkt.ids = ids;
    } else {
      taak.klaar = vink.checked;
    }
    bewaar();
    toonTeller();
  });
  label.append(vink, maak("span", "", taak.tekst));
  li.append(label);
  return li;
}

function toonTeller() {
  const totaal = gegevens.vast.length + gegevens.eenmalig.length;
  const klaar = gegevens.vast.filter((t) => gegevens.afgevinkt.ids.includes(t.id)).length
    + gegevens.eenmalig.filter((t) => t.klaar).length;
  el("checklist-teller").textContent = totaal ? `${klaar} van ${totaal} klaar` : "";
  el("takenbalk").hidden = totaal === 0;
  el("taken-vulling").style.width = totaal ? `${(klaar / totaal) * 100}%` : "0";
}

function toonChecklist() {
  // Een id begint met het tijdstip van toevoegen, dus zo staan de taken in die volgorde.
  const regels = ["vast", "eenmalig"]
    .flatMap((lijst) => gegevens[lijst].map((taak) => ({ lijst, taak })))
    .sort((a, b) => (a.taak.id < b.taak.id ? -1 : 1))
    .map(({ lijst, taak }) => taakRegel(lijst, taak));
  el("lijst-taken").replaceChildren(...(regels.length ? regels : [maak("li", "leeg", "Nog geen taken.")]));
  if (gegevens.vast.length + gegevens.eenmalig.length === 0) bewerken = false;
  el("bewerk-knop").hidden = gegevens.vast.length + gegevens.eenmalig.length === 0;
  el("bewerk-knop").textContent = bewerken ? "Klaar" : "Bewerk";
  el("bewerk-knop").setAttribute("aria-pressed", String(bewerken));
  toonTeller();
}

el("bewerk-knop").addEventListener("click", () => { bewerken = !bewerken; toonChecklist(); });

function toonTaakFormulier(open) {
  el("taak-formulier").reset();
  el("taak-formulier").hidden = !open;
  el("taak-nieuw").hidden = open;
  el(open ? "taak-tekst" : "taak-nieuw").focus();
}

el("taak-nieuw").addEventListener("click", () => toonTaakFormulier(true));
el("taak-annuleer").addEventListener("click", () => toonTaakFormulier(false));

el("taak-formulier").addEventListener("submit", (e) => {
  e.preventDefault();
  const tekst = el("taak-tekst").value.trim();
  if (!tekst) { el("taak-tekst").focus(); return; }
  controleerNieuweDag();
  if (document.querySelector('input[name="taak-soort"]:checked').value === "vast") {
    gegevens.vast.push({ id: nieuwId(), tekst });
  } else {
    gegevens.eenmalig.push({ id: nieuwId(), tekst, datum: dagSleutel(), klaar: false });
  }
  bewaar();
  toonChecklist();
  toonTaakFormulier(false);
});

/* ---------- Sport ---------- */

let sportDag = new Date(); // de kalender toont de week van deze dag
let sportFormulier = null; // open formulier: { id, datum }, met id null bij toevoegen

const trainingenOp = (sleutel) => gegevens.trainingen.filter((t) => t.datum === sleutel);
const plusDagen = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const maandagVan = (d) => plusDagen(d, -((d.getDay() + 6) % 7));

function klok(seconden) {
  const twee = (n) => String(n).padStart(2, "0");
  const uren = Math.floor(seconden / 3600);
  const minuten = Math.floor(seconden / 60) % 60;
  return `${uren ? `${uren}:${twee(minuten)}` : minuten}:${twee(seconden % 60)}`;
}

function loopTekst({ afstand, tijd }) {
  const km = afstand && `${afstand.toLocaleString("nl-BE")} km`;
  if (km && tijd) return `${km} in ${klok(tijd)}, ${klok(Math.round(tijd / afstand))}/km`;
  return km || (tijd ? `Tijd ${klok(tijd)}` : "");
}

const spierNamen = (training, kort) => Object.keys(SPIEREN)
  .filter((s) => training.spieren.includes(s)).map((s) => SPIEREN[s][kort ? 0 : 1]);

function dagVak(datum, nu) {
  const sleutel = dagSleutel(datum);
  const trainingen = trainingenOp(sleutel);
  const fitness = trainingen.filter((t) => t.soort === "fitness");
  // Twee keer fitness op één dag: elke spiergroep één keer tonen.
  const spieren = spierNamen({ spieren: fitness.flatMap((t) => t.spieren) }, true);
  const gelopen = trainingen.some((t) => t.soort === "lopen");
  const sauna = gegevens.sauna.includes(sleutel);

  const knop = maak("button", "sportdag");
  knop.type = "button";
  knop.append(maak("span", "sportdag-naam", datum.toLocaleDateString("nl-BE", { weekday: "short" }).slice(0, 2)),
    maak("span", "sportdag-nummer", datum.getDate()));
  if (spieren.length) {
    const vak = maak("span", "vak-fitness");
    spieren.forEach((s) => vak.append(maak("span", "", s)));
    knop.append(vak);
  }
  if (gelopen) knop.append(maak("span", "vak-lopen", "Loop"));
  if (sauna) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const gebruik = document.createElementNS("http://www.w3.org/2000/svg", "use");
    gebruik.setAttribute("href", "#sauna-icoon");
    svg.setAttribute("class", "sauna");
    svg.append(gebruik);
    knop.append(svg);
  }
  if (sleutel === dagSleutel(nu)) knop.setAttribute("aria-current", "date");
  knop.setAttribute("aria-pressed", String(sleutel === dagSleutel(sportDag)));
  knop.setAttribute("aria-label", [datum.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" }),
    ...spieren, ...(gelopen ? ["Loop"] : []), ...(sauna ? ["Sauna"] : [])].join(", "));
  knop.addEventListener("click", () => {
    kiesSportDag(datum);
    el("week-rooster").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  return knop;
}

function sportRegel(naam, uitleg, knoppen) {
  const li = maak("li");
  const tekst = maak("div", "moment");
  tekst.append(maak("b", "", naam));
  if (uitleg) tekst.append(maak("small", "", uitleg));
  li.append(tekst, ...knoppen);
  return li;
}

function trainingRegel(t) {
  const naam = t.soort === "fitness" ? "Fitness" : "Lopen";
  const pasAan = maak("button", "wisknop", "Pas aan");
  pasAan.type = "button";
  pasAan.setAttribute("aria-label", `Pas ${naam} aan`);
  pasAan.addEventListener("click", () => openSportFormulier(t));
  return sportRegel(naam, t.soort === "fitness" ? spierNamen(t).join(", ") : loopTekst(t),
    [pasAan, wisKnop(naam, () => wis("trainingen", t.id))]);
}

function zetSauna(sleutel, aan) {
  gegevens.sauna = gegevens.sauna.filter((d) => d !== sleutel);
  if (aan) gegevens.sauna.push(sleutel);
}

function wisSauna(sleutel) {
  const zet = (aan) => { zetSauna(sleutel, aan); bewaar(); toonSport(); };
  sluitSportFormulier(); // de schakelaar in een open formulier zou anders niet meer kloppen
  zet(false);
  toonBericht("Gewist", () => zet(true));
}

function toonSport(nu = new Date()) {
  const maandag = maandagVan(sportDag);
  const week = [0, 1, 2, 3, 4, 5, 6].map((n) => plusDagen(maandag, n));
  const sleutels = week.map(dagSleutel);

  el("week-titel").textContent = new Intl.DateTimeFormat("nl-BE", {
    day: "numeric", month: "long",
    year: maandag.getFullYear() === nu.getFullYear() ? undefined : "numeric",
  }).formatRange(week[0], week[6]);
  const aantal = (soort) => gegevens.trainingen.filter((t) => t.soort === soort && sleutels.includes(t.datum)).length;
  el("week-fitness").textContent = `${aantal("fitness")}×`;
  el("week-lopen").textContent = `${aantal("lopen")}×`;
  el("week-sauna").textContent = `${gegevens.sauna.filter((d) => sleutels.includes(d)).length}×`;
  el("week-rooster").replaceChildren(...week.map((d) => dagVak(d, nu)));

  const vandaag = dagSleutel(nu);
  const sinds = (begin) => gegevens.trainingen.filter((t) => t.datum.startsWith(begin)).length;
  el("sport-totaal").textContent = `Trainingen: ${sinds(vandaag.slice(0, 7))} deze maand, ${sinds(vandaag.slice(0, 4))} dit jaar`;

  const sleutel = dagSleutel(sportDag);
  const toekomst = sleutel > vandaag;
  el("sportdag-titel").textContent = sportDag.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" });
  const regels = trainingenOp(sleutel).map(trainingRegel);
  if (gegevens.sauna.includes(sleutel)) regels.push(sportRegel("Sauna", "", [wisKnop("Sauna", () => wisSauna(sleutel))]));
  el("lijst-sport").replaceChildren(...(regels.length ? regels
    : [maak("li", "leeg", toekomst ? "Deze dag moet nog komen." : "Niets op deze dag.")]));
  el("sport-nieuw").hidden = toekomst || sportFormulier !== null;
}

function kiesSportDag(datum) {
  sportDag = datum;
  sluitSportFormulier();
}

// Naar een andere week: vandaag kiezen als die erin valt, anders de maandag.
function bladerWeek(stap) {
  const nu = new Date();
  const maandag = plusDagen(maandagVan(sportDag), stap * 7);
  kiesSportDag(dagSleutel(maandag) === dagSleutel(maandagVan(nu)) ? nu : maandag);
}

el("week-vorige").addEventListener("click", () => bladerWeek(-1));
el("week-volgende").addEventListener("click", () => bladerWeek(1));

Object.entries(SPIEREN).forEach(([waarde, [, naam]]) => {
  const label = maak("label");
  const vink = maak("input");
  vink.type = "checkbox";
  vink.value = waarde;
  label.append(vink, maak("span", "", naam));
  el("sport-spieren").append(label);
});

const gekozenSoort = () => document.querySelector('input[name="sport-soort"]:checked').value;

// Leest de loopvelden. Een leeg veld wordt null, een ongeldig veld NaN.
function leesLoop() {
  const getal = (id, vorm) => {
    const tekst = el(id).value.trim().replace(",", ".");
    if (!tekst) return null;
    return vorm.test(tekst) ? Number(tekst) : NaN;
  };
  const afstand = getal("loop-afstand", /^\d+(\.\d+)?$/);
  const minuten = getal("loop-minuten", /^\d+$/);
  const seconden = getal("loop-seconden", /^[0-5]?\d$/);
  const tijd = minuten === null && seconden === null ? null : minuten * 60 + seconden;
  return { afstand, tijd };
}

function pasSportFormulierAan() {
  const soort = gekozenSoort();
  el("sport-spieren").hidden = soort !== "fitness";
  el("sport-lopen").hidden = soort !== "lopen";
  el("sport-sauna-vak").hidden = soort === "sauna";
  el("sport-fout").textContent = "";
  const { afstand, tijd } = leesLoop();
  el("loop-tempo").textContent = afstand > 0 && tijd > 0
    ? `Tempo: ${klok(Math.round(tijd / afstand))}/km` : "Afstand en tijd mogen leeg blijven.";
}

function openSportFormulier(training = null) {
  const datum = dagSleutel(sportDag);
  const heeftSauna = gegevens.sauna.includes(datum);
  sportFormulier = { id: training ? training.id : null, datum };
  el("sport-formulier").reset();
  el("sport-form-titel").textContent = !training ? "Toevoegen" : training.soort === "fitness" ? "Fitness aanpassen" : "Lopen aanpassen";
  el("sport-soorten").hidden = Boolean(training);
  el("sport-soort-sauna").hidden = heeftSauna; // maximaal één keer per dag
  el("sport-sauna").checked = heeftSauna;
  if (training) {
    document.querySelector(`input[name="sport-soort"][value="${training.soort}"]`).checked = true;
    el("sport-spieren").querySelectorAll("input").forEach((v) => { v.checked = training.spieren.includes(v.value); });
    el("loop-afstand").value = training.afstand === null ? "" : String(training.afstand).replace(".", ",");
    el("loop-minuten").value = training.tijd === null ? "" : Math.floor(training.tijd / 60);
    el("loop-seconden").value = training.tijd === null ? "" : training.tijd % 60;
  }
  pasSportFormulierAan();
  el("sport-formulier").hidden = false;
  el("sport-nieuw").hidden = true;
  el("sport-formulier").scrollIntoView({ block: "nearest" });
}

function sluitSportFormulier() {
  sportFormulier = null;
  el("sport-formulier").hidden = true;
  toonSport();
}

el("sport-nieuw").addEventListener("click", () => openSportFormulier());
el("sport-annuleer").addEventListener("click", sluitSportFormulier);
el("sport-formulier").addEventListener("input", pasSportFormulierAan);

el("sport-formulier").addEventListener("submit", (e) => {
  e.preventDefault();
  const { id, datum } = sportFormulier;
  const soort = gekozenSoort();
  if (soort === "sauna") {
    zetSauna(datum, true);
  } else {
    const fitness = soort === "fitness";
    const training = {
      id: id || nieuwId(),
      datum,
      soort,
      spieren: fitness ? [...el("sport-spieren").querySelectorAll("input:checked")].map((v) => v.value) : [],
      ...(fitness ? { afstand: null, tijd: null } : leesLoop()),
    };
    if (!geldigeTraining(training)) {
      el("sport-fout").textContent = fitness ? "Kies minstens één spiergroep."
        : "Kijk de afstand en de tijd na. Seconden gaan van 0 tot 59.";
      return;
    }
    const plek = gegevens.trainingen.findIndex((t) => t.id === training.id);
    if (plek >= 0) gegevens.trainingen[plek] = training;
    else gegevens.trainingen.push(training);
    zetSauna(datum, el("sport-sauna").checked);
  }
  bewaar();
  sluitSportFormulier();
  toonBericht("Bewaard");
});

/* ---------- Weer (Open-Meteo) ---------- */

const MINUUT_MS = 60 * 1000;
const WEER_OUD_MS = 30 * MINUUT_MS; // vanaf dan tonen we erbij hoe oud het weer is
let weerBezig = false;
let laatstePoging = 0;

// Vertaalt de weercode naar woorden en naar de onderdelen van het icoon.
function weerBeeld(code, overdag, wind) {
  const groot = overdag ? "zon" : "maan";
  const klein = `${groot}-klein`;
  let tekst = "bewolkt";
  let delen = ["wolk"];
  let droog = false;
  if (code <= 1) { tekst = overdag ? "zonnig" : "helder"; delen = [groot]; droog = true; }
  else if (code === 2) { tekst = "half bewolkt"; delen = [klein, "wolk"]; droog = true; }
  else if (code === 3) droog = true;
  else if (code === 45 || code === 48) { tekst = "mist"; delen = ["wolk", "strepen"]; }
  else if (code >= 51 && code <= 55) { tekst = "motregen"; delen = ["wolk", "regen"]; }
  else if (code === 56 || code === 57 || code === 66 || code === 67) { tekst = "ijzel"; delen = ["wolk", "regen"]; }
  else if (code >= 61 && code <= 65) { tekst = "regen"; delen = ["wolk", "regen"]; }
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86) { tekst = "sneeuw"; delen = ["wolk", "sneeuw"]; }
  else if (code >= 80 && code <= 82) { tekst = "buien"; delen = [klein, "wolk", "regen"]; }
  else if (code >= 95) { tekst = "onweer"; delen = ["wolk", "bliksem"]; }

  // Vanaf 29 km/u is het 5 Beaufort, vanaf 50 km/u 7 Beaufort.
  if (wind >= 29) {
    tekst += wind >= 50 ? ", harde wind" : ", veel wind";
    // Bij droog weer is er onder de wolk plaats voor windstrepen.
    if (droog) delen = code <= 1 ? [klein, "wind"] : [...delen, "wind"];
  }
  return { tekst, delen };
}

function leesWeer() {
  try {
    const w = JSON.parse(localStorage.getItem(WEERSLEUTEL));
    return w && Number.isFinite(w.temp) && Number.isFinite(w.tijd) ? w : null;
  } catch { return null; }
}

function toonWeer(melding = "") {
  const w = leesWeer();
  el("weer-gegevens").hidden = !w;
  el("weer-knop").hidden = Boolean(w);
  if (w) {
    const beeld = weerBeeld(w.code, w.overdag !== false, w.wind);
    el("weer-temp").textContent = `${Math.round(w.temp) || 0}°`;
    el("weer-soort").textContent = beeld.tekst;
    el("weer-icoon").querySelectorAll("[data-deel]").forEach((deel) => {
      deel.toggleAttribute("hidden", !beeld.delen.includes(deel.dataset.deel));
    });
    if (Date.now() - w.tijd > WEER_OUD_MS) {
      const tijd = new Date(w.tijd);
      const uur = tijd.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
      const dag = dagSleutel(tijd) === dagSleutel() ? "" : `${tijd.toLocaleDateString("nl-BE", { day: "numeric", month: "long" })}, `;
      melding = `${melding} Laatst bekend: ${dag}${uur}.`.trim();
    }
  }
  el("weer-melding").textContent = melding;
}

const vraagLocatie = () => new Promise((goed, slecht) => {
  if (!navigator.geolocation) { slecht({ code: 2 }); return; }
  // Een plaats van meer dan een minuut oud gebruiken we niet opnieuw.
  navigator.geolocation.getCurrentPosition(goed, slecht, { timeout: 15000, maximumAge: MINUUT_MS });
});

async function haalWeer() {
  if (weerBezig) return;
  weerBezig = true;
  laatstePoging = Date.now();
  if (!leesWeer()) toonWeer("Weer ophalen…");
  el("weer-gegevens").setAttribute("aria-busy", "true");
  let melding = "";
  try {
    const plek = await vraagLocatie();
    const vraag = new URLSearchParams({
      // Twee cijfers na de komma: ongeveer een kilometer nauwkeurig.
      latitude: plek.coords.latitude.toFixed(2),
      longitude: plek.coords.longitude.toFixed(2),
      current: "temperature_2m,weather_code,wind_speed_10m,is_day",
    });
    const stop = new AbortController();
    const wekker = setTimeout(() => stop.abort(), 12000);
    try {
      const antwoord = await fetch(`https://api.open-meteo.com/v1/forecast?${vraag}`, { signal: stop.signal, cache: "no-store" });
      if (!antwoord.ok) throw new Error(`Open-Meteo: ${antwoord.status}`);
      const { current } = await antwoord.json();
      localStorage.setItem(WEERSLEUTEL, JSON.stringify({
        tijd: Date.now(),
        temp: current.temperature_2m,
        code: current.weather_code,
        wind: current.wind_speed_10m,
        overdag: current.is_day === 1,
      }));
    } finally { clearTimeout(wekker); }
  } catch (fout) {
    if (fout.code === 1) melding = "Geen toegang tot je locatie. Sta die toe bij Instellingen, Privacy en beveiliging, Locatievoorzieningen, Safari-websites.";
    else if (!navigator.onLine) melding = "Geen internet. Het weer kan nu niet vernieuwd worden.";
    else if (fout.code === 2 || fout.code === 3) melding = "Je locatie is niet gevonden. Tik op het weer om opnieuw te proberen.";
    else melding = "Het weer kon niet opgehaald worden. Probeer het later opnieuw.";
  }
  weerBezig = false;
  el("weer-gegevens").removeAttribute("aria-busy");
  toonWeer(melding);
}

// Automatisch vernieuwen, maar pas nadat je zelf een eerste keer op de knop tikte.
function vernieuwWeerAlsOud(minuten) {
  const w = leesWeer();
  const grens = minuten * MINUUT_MS;
  if (w && navigator.onLine && Date.now() - w.tijd > grens && Date.now() - laatstePoging > grens) haalWeer();
}

el("weer-knop").addEventListener("click", haalWeer);
el("weer-gegevens").addEventListener("click", haalWeer);

/* ---------- Reservekopie ---------- */

el("kopie-maken").addEventListener("click", async () => {
  const naam = `dashboard-kopie-${dagSleutel()}.json`;
  const bestand = new File([JSON.stringify(gegevens, null, 2)], naam, { type: "application/json" });
  // Op de iPhone opent dit het deelmenu, met "Bewaar in Bestanden".
  if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files: [bestand] })) {
    try {
      await navigator.share({ files: [bestand] });
      return;
    } catch (fout) {
      if (fout.name === "AbortError") return; // zelf geannuleerd
    }
  }
  const link = maak("a");
  link.href = URL.createObjectURL(bestand);
  link.download = naam;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
});

el("kopie-terug").addEventListener("click", () => el("kopie-bestand").click());

el("kopie-bestand").addEventListener("change", async () => {
  const bestand = el("kopie-bestand").files[0];
  el("kopie-bestand").value = "";
  if (!bestand) return;
  let nieuw;
  try {
    nieuw = opgeschoond(JSON.parse(await bestand.text()));
  } catch {
    toonBericht("Dit is geen geldige reservekopie. Er is niets veranderd.");
    return;
  }
  const aantal = `${nieuw.vast.length} vaste punten, ${nieuw.momenten.length} momenten en ${nieuw.trainingen.length} trainingen`;
  if (!confirm(`Deze kopie bevat ${aantal}. Ze vervangt alles wat nu in de app staat. Doorgaan?`)) return;
  const vorige = gegevens;
  gegevens = nieuw;
  controleerNieuweDag();
  bewaar();
  toonAlles();
  toonBericht("Kopie teruggezet", () => { gegevens = vorige; bewaar(); toonAlles(); });
});

/* ---------- Alles tonen en bijhouden ---------- */

function toonAlles() {
  const nu = new Date();
  toonKlok(nu);
  toonJaar(nu);
  toonMomenten(nu);
  toonChecklist();
  toonSport(nu);
}

let getoondeDag = "";
let getoondeMinuut = -1;

function tik() {
  const nu = new Date();
  if (dagSleutel(nu) !== getoondeDag) {
    getoondeDag = dagSleutel(nu);
    gekozenDag = nu;
    if (!sportFormulier) sportDag = nu;
    getoondeMinuut = nu.getMinutes();
    controleerNieuweDag();
    toonAlles();
    if (!weerBezig) toonWeer();
  } else if (nu.getMinutes() !== getoondeMinuut) {
    getoondeMinuut = nu.getMinutes();
    toonKlok(nu);
    toonJaar(nu);
    vernieuwWeerAlsOud(15);
  }
}

tik();
vernieuwWeerAlsOud(5);
setInterval(tik, 1000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { tik(); vernieuwWeerAlsOud(5); }
});

// Vraag het toestel om de gegevens niet zomaar op te ruimen.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// Zorgt dat de app ook zonder internet opent.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
