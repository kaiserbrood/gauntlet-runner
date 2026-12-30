# Gauntlet Runner

Een interactieve 3D-pagina van de Gauntlet Runner, het lopende voertuig uit mijn D&D-campagne, met A.T.O.M. als hart. De pagina begint altijd bij dat hart: druk drie keer op de blauwe bol en de machine bouwt zichzelf op in een korte film. Na een rondleiding draai je het schip zelf rond, open je de romp met een messing tandwiel, bekijk je zes kamers en laat je het lopen op muziek.

## Openen

- **Als website:** https://kaiserbrood.github.io/gauntlet-runner/
- **Zonder internet:** download `offline/Gauntlet Runner - A.T.O.M. Neural Atlas.html` en dubbelklik erop.
- **Met de losse bestanden:** draai `python3 -m http.server` in deze map en open `http://localhost:8000`. Dubbelklikken op `index.html` werkt ook, maar dan zonder geluid.

## Wat zit waar

| Bestand | Wat het doet |
| --- | --- |
| `index.html`, `style.css` | De pagina en de vormgeving |
| `main.js` | Het verloop: startscherm, film, rondleiding, bediening |
| `heart.js` | De bol, de runenband en de elektronen |
| `hall.js` | De kabels, de laadbalk en de ruimte achter de bol |
| `crawler.js` | Het schip en de kamers |
| `edition.js` | De lucht, de vloer en de banen om het schip |
| `cog.js` | Het messing tandwiel |
| `title.js` | De letters met de vallende cijfers |
| `sound.js` en de mp3's | Muziek en geluidseffecten |
| `fx.js` | Gloed, belichting en kleur van het beeld |
| `three.js` | De 3D-bibliotheek three.js, versie r128 |

## Aanpassen

De vormgeving staat in `tools/style.src.css`. Draai na een wijziging `python3 tools/build.py`. Dat maakt `style.css` en het bestand in `offline` opnieuw en geeft de bestanden in `index.html` een nieuw versienummer, zodat browsers meteen de nieuwe versie laden. Doe dat ook na een wijziging in een van de scripts.

## Werk van anderen

three.js valt onder de MIT-licentie. De lettertypen Cinzel, Cinzel Decorative en Alegreya Sans vallen onder de SIL Open Font License 1.1. De teksten staan in `licenses`.
