# Beeldmaker Wijs & Geletterd

Editor waarmee de faculteit Letteren en Wijsbegeerte (UGent) zelf de beelden voor elke podcastaflevering maakt.
Ontwerp: Stijn Anseel, STANS.

## Wat kan je ermee

- Een foto kiezen. Ze wordt vanzelf zwart-wit, met een vaste helderheid. Uitsnijden hoeft niet: slepen en zoomen volstaat.
- Voornaam, achternaam en onderwerp typen. De tekst past zich aan de ruimte aan.
- Kiezen in welk gaatje van het patchboard de kabel vertrekt (25 posities).
- Onderaan de ampersand of een van de 15 iconen zetten.
- Bewaren als PNG: vierkant 3000 x 3000, story 1080 x 1920, liggend 1200 x 627. Of als SVG voor Illustrator.

Alles gebeurt in de browser. Foto's worden nergens naartoe gestuurd.

## Gebruiken

Open `index.html` in een browser. Er is geen installatie of bouwstap nodig.
Online zetten kan op elke gewone webserver, of met GitHub Pages.

## Bestanden

| Bestand | Inhoud |
| --- | --- |
| `index.html` | Pagina en opmaak |
| `editor.js` | Tekenen, foto verwerken en bewaren |
| `data/iconen.js` | De illustraties en de ampersand |
| `data/letters.js` | Lettervormen van UGent Panno Text, enkel voor UGent |
| `data/voorbeelden.js` | Twee fictieve gasten als voorbeeld |

## Iets aanpassen

- Formaten en exportgrootte: `FORMATEN` en `MAAT` in `editor.js`.
- Plaats van de teksten: de functie `teken`.
- Een icoon toevoegen: een regel in `data/iconen.js`, getekend op 544 x 544.
