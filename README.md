# Gauntlet Runner

Een interactieve 3D-blauwdruk van de Gauntlet Runner, het lopende voertuig uit mijn D&D-campagne. De pagina begint bij het hart: druk drie keer op de blauwe bol en de tekening bouwt zichzelf op, plaat voor plaat. Daarna loopt ze op muziek en is ze van jou.

## Openen

- **Als website:** https://kaiserbrood.github.io/gauntlet-runner/
- **Zonder internet:** download `offline/Gauntlet Runner.html` en dubbelklik erop.
- **Met de losse bestanden:** draai `python3 -m http.server` in deze map en open `http://localhost:8000`. Dubbelklikken op `index.html` werkt ook, maar dan zonder geluid.

## Bediening

- **Dial:** draai aan de ring of tik op een naam om een kamer te bekijken.
- **Schip:** slepen om eromheen te lopen, scrollen of knijpen om dichterbij te komen.
- **Walk, Open, View en Heart:** laten lopen, uit elkaar halen, als plattegrond bekijken en terug naar het begin.

## Wat zit waar

| Bestand | Wat het doet |
| --- | --- |
| `index.html`, `style.css` | De pagina en de vormgeving |
| `main.js` | Het verloop: hart, film, bediening |
| `heart.js`, `hall.js` | De bol, de kabels en de laadbalk |
| `title.js` | De stroom letters en cijfers |
| `model.js` | Het schip: alle platen, lijnen en klinknagels |
| `holo.js` | De tekenmachine die er een blauwdruk van licht van maakt |
| `plates.js` | Hoe de platen in elkaar klikken en weer uit elkaar gaan |
| `field.js` | De vloer, de lucht, het zoeklicht en de maten |
| `dial.js` | De draaischijf en de knoppen |
| `sound.js` en de mp3's | Muziek en geluidseffecten |
| `fx.js` | Gloed, belichting en kleur van het beeld |
| `three.js` | De 3D-bibliotheek three.js, versie r128 |

## Aanpassen

Draai na elke wijziging `python3 tools/build.py`. Dat maakt het bestand in `offline` opnieuw en geeft de bestanden in `index.html` een nieuw versienummer, zodat browsers meteen de nieuwe versie laden.

## Werk van anderen

three.js valt onder de MIT-licentie. De lettertypen Besley en Encode Sans Expanded vallen onder de SIL Open Font License 1.1. De teksten staan in `licenses`.
