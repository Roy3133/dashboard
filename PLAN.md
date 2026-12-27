# Bouwplan persoonlijk dashboard

## Doel
Eén persoonlijk dashboard op mijn iPhone, ook elders te bekijken, waarin ik alles over mezelf bijhoud en terugvind. Webapp (PWA), code op GitHub, via Safari op mijn beginscherm.

Vaste regel: elk onderwerp blijft volledig in zijn eigen tabblad.

## Tabbladen

### Start
- Uur, datum en weer
- Jaarbalk met het percentage van het jaar dat voorbij is
- Tik op de balk om de kalender te openen
- Dagelijkse checklist om af te vinken, met vaste punten en eenmalige taken
- Geen sportgegevens, outfits of werkafspraken

### Kalender
- Maandoverzicht met verjaardagen, familiefeesten en andere algemene momenten

### Sport
Alles op één scherm:
- Weekkalender van maandag tot zondag, 7 dagen naast elkaar, past op een iPhone zonder opzij te scrollen
- In elke dag de getrainde spiergroepen kort onder elkaar: Borst, Rug, Schou, Bi, Tri, Benen, Buik. Bij lopen staat er "Loop"
- Trainingsdagen krijgen een gekleurd vakje, lopen een andere kleur. Bij sauna een klein icoon onderaan de dag. Vandaag is gemarkeerd
- Boven de kalender hoe vaak ik die week ging fitnessen, lopen en naar de sauna ging, met pijltjes naar andere weken
- Onderaan klein het totaal aantal trainingen van deze maand en dit jaar
- Tik op een dag om eronder te zien wat ik deed, en om iets toe te voegen, aan te passen of te verwijderen. Vandaag staat standaard open

Loggen:
- Fitness: één of meer spiergroepen aantikken
- Lopen: afstand en tijd, niet verplicht. Zijn beide ingevuld, dan staat het tempo erbij
- Sauna: alleen wel of niet, maximaal één keer per dag. Telt niet mee als training. Aan te zetten bij Fitness of Lopen (standaard uit), of apart op dagen zonder training
- Werkt ook zonder internet, later wordt alles gesynchroniseerd met Supabase

Niet: weekdoel, hoelang iets geleden is of trainingsadvies

### Kledingkast
Overzicht:
- Foto's per kledingstuk, met filters op soort, kleur, seizoen en pasvorm
- Gegevens: naam, soort, kleur, maat, merk, pasvorm, warmte, regenbestendig
- Accessoires: horloge, ring, ketting, pet, riem, tas
- Toevoegen en verwijderen, status: in gebruik, te klein, kapot, weg
- Potloodje om foto's, notities en staat (vlek, gat, slijtage) te bewerken

Outfit vragen:
- Gelegenheid, hoe chic, stijl, pasvorm, weer, accessoires en een vrij veld
- Stijl kan ook op basis van Pinterest-screenshots
- Weer via Open-Meteo, met advies wat ik wel en niet aandoe
- Beschadigde stukken nooit voorstellen voor chique of formele momenten
- Recent gedragen en favoriete outfits terugvinden, zonder AI-kosten

Voor jou:
- Ongevraagde voorstellen, met duim omhoog of omlaag en een reden
- Feedback wordt bewaard als stijlregels die ik zelf kan aanpassen

Verlanglijst:
- Ontbrekende stukken in mijn kast, met een voorstel om ze aan te vullen

### Werk
- Info over mijn werk en projecten
- Afspraken en meetings met datum, uur en notitie, plus een archief
- Geen vertrouwelijke bedrijfsinformatie

### Notities
- Notities over eender welk onderwerp, met labels en een zoekfunctie

## Techniek
- App: PWA (HTML, CSS, JavaScript)
- Code: GitHub-repository, gepubliceerd met GitHub Pages
- Data en foto's: Supabase met login vanaf fase 2, trainingen ook offline
- Foto's: in de app verkleinen voor ze worden opgeslagen
- Weer: Open-Meteo, gratis voor privégebruik, met bronvermelding
- AI voor outfits: Claude API, apart te betalen

De repository is publiek: geen persoonlijke gegevens of geheime sleutels in de code. De AI-sleutel hoort op de server (Supabase), met een uitgavenlimiet.

## Bouwvolgorde
Eén fase per keer. Testen op mijn iPhone, committen en dan pas de volgende.

1. Start en tabbalk. Klaar als de app op mijn beginscherm staat en uur, weer, jaarbalk en checklist werken.
2. Sport, met Supabase en login. Klaar als ik zonder internet een training kan loggen en die later op mijn laptop zie.
3. Kledingkast zonder AI. Klaar als ik stukken met foto kan toevoegen, bewerken en filteren.
4. Kledingkast met AI. Klaar als ik een bruikbaar outfitvoorstel krijg, met feedback en verlanglijst.
5. Werk en Notities. Klaar als notities en afspraken bewaard blijven en doorzoekbaar zijn.