/* Testvragen uit de Web Essentials-cursus (pagina's 'Test' per hoofdstuk) + Git-labs.
   Vorm van een vraag: [vraag, aantal juiste, [opties: eerst de juiste], uitleg]. */
(function(){
const s=(window.DSE_SUBJECTS||[]).find(x=>x.id==='webessentials');if(!s)return;
s.ex={
"pass": 70,
"label": "Testvragen",
"unit": "",
"note":"Kies hierboven één of meer hoofdstukken of Git-labs. Studeren = de testvragen uit de cursus met uitleg na elke vraag. Examen = de uitslag pas op het einde. Een lab start je met de knop in de lijst.","prompt_": "De testvragen uit de cursus per hoofdstuk, plus Git-labs waarin je de commando's typt. Geslaagd vanaf 70%.",
"labTitle": "Git-labs",
"labNote": "Typ de Git-commando's. Bij tekst tussen aanhalingstekens mag je \" of ' gebruiken.",
"quiz": {
"HTML": [
[
"Wat is de correcte structuur van de volgende HTML-elementen?",
1,
[
"<div>\n  <p>\n    <span></span>\n  </p>\n</div>",
"<div>\n  <span>\n    <p></p>\n  </span>\n</div>",
"<p>\n  <div>\n     <span></span>\n  </div>\n</p>",
"<span>\n  <div>\n    <p></p>\n  </div>\n</span>"
],
"Een <div>-element is een block-element en kan een <p>-element bevatten. <p>-element mag een <span>-element bevatten (inline in een inline)."
],
[
"Waarvoor dient de <head>-tag in HTML?",
1,
[
"Om de metadata van de webpagina te definiëren.",
"Om de inhoud van de webpagina te tonen.",
"Om de structuur van de webpagina te bepalen.",
"Om de stijl van de webpagina te bepalen."
],
"De <head>-tag bevat metadata zoals de titel van de webpagina, links naar externe CSS-bestanden, links naar externe JavaScript-bestanden, ..."
],
[
"Het HTTP-protocol zorgt voor:",
1,
[
"De communicatie tussen de webserver en de webbrowser.",
"De communicatie tussen de webserver en de database.",
"De communicatie tussen de webserver en de gebruiker.",
"De communicatie tussen de webserver en de webpagina."
],
"Het HTTP-protocol zorgt voor de communicatie tussen de webserver en de webbrowser (client). De webpagina wordt opgevraagd door de webbrowser en de webserver stuurt de webpagina terug naar de webbrowser."
],
[
"Wat is het verschil tussen een block-element en een inline-element in HTML?",
1,
[
"Een block-element neemt altijd een nieuwe regel in beslag en een inline-element niet.",
"Een block-element is altijd breder dan een inline-element.",
"Een block-element kan geen andere elementen bevatten en een inline-element wel.",
"Een block-element kan geen tekst bevatten en een inline-element wel."
],
"block-elementen nemen altijd een nieuwe regel in beslag en maken gebruik van de volledige breedte van het scherm. inline-elementen worden in de huidige regel getoond en zijn even breed als de inhoud van het element."
],
[
"Wat is de correcte manier om een hyperlink te maken in HTML?",
1,
[
"<a href=\"http://www.example.com\">Link</a>",
"<a link=\"http://www.example.com\">Link</a>",
"<a src=\"http://www.example.com\">Link</a>",
"<a url=\"http://www.example.com\">Link</a>"
],
"De <a>-tag wordt gebruikt om hyperlinks te maken in HTML. Het href-attribuut bevat de URL van de hyperlink."
],
[
"We gaan ervan uit dat er een element met id deel2 bestaat in het huidige document about.html. Wat is de correcte manier om een interne koppeling te maken in HTML?",
1,
[
"<a href=\"#deel2\">deel 2</a>",
"<a href=\"index.html#deel2\">deel 2</a>",
"<a href=\"index.html\" id=\"deel2\">deel 2</a>",
"<a href=\"about.html\">deel 2</a>"
],
"Een interne koppeling wordt gebruikt om naar een specifieke positie te gaan binnen eenzelfde of een ander document. Een interne koppeling bestaat altijd uit twee delen: een anker (id) die de positie binnen het document aangeeft en een hyperlink die verwijst naar het anker."
],
[
"Wat is de correcte manier om een titel van een webpagina te definiëren in HTML? Dit is de titel die in het tabblad van de browser wordt weergegeven.",
1,
[
"<title>Dit is de titel van de webpagina</title>",
"<h1>Dit is de titel van de webpagina</h1>",
"<h2>Dit is de titel van de webpagina</h2>",
"<meta name=\"title\" content=\"Dit is de titel van de webpagina\">"
],
"De <title>-tag wordt gebruikt om de titel van de webpagina te definiëren."
],
[
"Wat is de correcte manier om een alinea / paragraaf te definiëren in HTML?",
1,
[
"<p>Dit is een paragraaf</p>",
"<paragraph>Dit is een paragraaf</paragraph>",
"<a>Dit is een paragraaf</a>",
"<alinea>Dit is een paragraaf</alinea>"
],
"De <p>-tag wordt gebruikt om een alinea te definiëren in HTML. De <a>-tag wordt gebruikt om hyperlinks te maken in HTML. De andere tags bestaan niet in HTML."
],
[
"Wat is de correcte manier om een afbeelding in te voegen in HTML zodat ook schermlezers weten waar de afbeelding over gaat?",
1,
[
"<img src=\"foto.gif\" alt=\"een foto van een kat\" />",
"<img src=\"foto.gif\" title=\"een foto van een kat\" />",
"<image src=\"foto.gif\" alt=\"een foto van een kat\" />",
"<image src=\"foto.gif\" title=\"een foto van een kat\" />"
],
"De <img>-tag wordt gebruikt om een afbeelding in te voegen in HTML. Het src-attribuut bevat de URL van de afbeelding en het alt-attribuut bevat de alternatieve tekst van de afbeelding en zijn verplicht. Het title-attribuut wordt gebruikt om een titel toe te voegen aan de afbeelding, maar is niet verplicht. De <image>-tag bestaat niet in HTML."
],
[
"Hoe kan men correct een attribute een waarde geven in HTML? attribute en value zijn geen geldige attributen of waarden, maar dienen als voorbeeld.",
1,
[
"<p attribute=\"value\">paragraaf</p>",
"<p attribute:\"value\">paragraaf</p>",
"<p \"attribute\"=\"value\">paragraaf</p>",
"<p attribute:value >paragraaf</p>"
],
"De naam van het attribuut wordt gevolgd door een =-teken en de waarde van het attribuut wordt tussen dubbele aanhalingstekens geplaatst."
],
[
"Wat is de correcte manier om een commentaar toe te voegen in HTML?",
1,
[
"<!-- Dit is een stukje commentaar -->",
"/* Dit is een stukje commentaar */",
"<!- Dit is een stukje commentaar ->",
"// Dit is een stukje commentaar"
],
"Commentaar in HTML wordt toegevoegd met <!-- en -->. Commentaar in CSS wordt toegevoegd met /* en */. Commentaar in JavaScript wordt toegevoegd met // en /* */."
],
[
"Welk structuurelement wordt gebruikt om de navigatielinken van een webpagina te definiëren?",
1,
[
"<nav>",
"<header>",
"<main>",
"<footer>"
],
"De <nav>-tag wordt gebruikt om de navigatielinken van een webpagina te definiëren."
],
[
"Welk structuurelement wordt gebruikt om een advertentiebanner van een webpagina te plaatsen aan de zijkant van een pagina?",
1,
[
"<aside>",
"<header>",
"<nav>",
"<footer>"
],
"De <aside>-tag wordt gebruikt om inhoud toe te voegen aan de zijkant van een webpagina, zoals een advertentiebanner."
],
[
"Ik heb de volgende mappenstructuur in mijn project en wil graag een link maken van index.html naar formulier.html. Welke van de volgende antwoorden is correct?\nproject/\n│\n├── index.html\n│\n└── html/\n    │\n    └── formulier.html",
1,
[
"<a href=\"./html/formulier.html\">Formulier</a>",
"<a href=\"./formulier.html\">Formulier</a>",
"<a href=\"../html/formulier.html\">Formulier</a>",
"<a href=\"../formulier.html\">Formulier</a>"
],
"De link naar formulier.html is correct omdat het bestand formulier.html zich in de map html bevindt."
],
[
"Moet ik steeds een <meta charset=\"utf-8\">-element toevoegen in elk HTML-document?",
1,
[
"Ja, dit is verplicht.",
"Nee, dit is niet verplicht.",
"Dit is enkel verplicht als je speciale karakters gebruikt in je HTML-document."
],
"Het <meta charset=\"utf-8\">-element is verplicht in elk HTML-document om de tekenset van het document te definiëren. Als je dit element niet toevoegt, kan dit leiden tot problemen met speciale karakters zoals eurotekens, accenten, ..."
]
],
"CSS": [
[
"Welke van de volgende tags heb je nodig om een ongeordende lijst te maken?",
1,
[
"<ul>",
"<ol>",
"<list>",
"<unordered>"
],
"<ul> is de tag voor een ongeordende lijst.\n<ol> is de tag voor een geordende lijst.\n<list> en <unordered> bestaan niet."
],
[
"Welke van de volgende manieren om een geneste lijst te maken is correct?",
1,
[
"<ul>\n  <li>\n    Item 1\n    <ul>\n      <li>Subitem 1</li>\n    </ul>\n  </li>\n</ul>",
"<ul>\n  <li>Item 1</li>\n  <ul>\n    <li>Subitem 1</li>\n  </ul>\n</ul>",
"<ul>\n  <li>Item 1</li>\n  <li>Subitem 1</li>\n</ul>",
"<ul>\n  <li>Item 1</li>\n  <ul>\n    <li>Subitem 1</li>\n  </ul>\n</ul>"
],
"Een geneste lijst maak je door de <ul>-tag binnen een <li>-tag te plaatsen.\nDe <ul>-tag kan niet rechtstreeks in een <ul>-tag geplaatst worden."
],
[
"Welke van de volgende tags gebruik je om een afbeelding in te voegen?",
1,
[
"<img>",
"<image>",
"<picture>",
"<figure>"
],
"De <img>-tag wordt gebruikt om een afbeelding in te voegen.\nDe <image>-tag, <picture>-tag en <figure>-tag worden niet gebruikt om afbeeldingen in te voegen."
],
[
"Welke attributen zijn verplicht bij de <img>-tag?",
1,
[
"src",
"src en alt",
"alt en title",
"src, alt en title"
],
"Het src-attribuut is verplicht om de bron van de afbeelding aan te geven.\nHet alt-attribuut is aanbevolen voor toegankelijkheid, maar niet verplicht.\nHet title-attribuut is optioneel."
],
[
"Welk bestandsformaat gebruik je nooit voor een logo?",
1,
[
".jpg",
".png",
".gif",
".svg"
],
".jpg is een bestandsformaat dat verliesgevoelige compressie gebruikt (lossy compression).\n.png, .gif en .svg zijn bestandsformaten die geen verliesgevoelige compressie gebruiken (lossless compression)."
],
[
"Wat is de juiste manier om een YouTube-video in te voegen?",
1,
[
"<iframe src=\"https://www.youtube.com/embed/video_id\"></iframe>",
"<iframe src=\"https://www.youtube.com/watch?v=video_id\"></iframe>",
"<video src=\"https://www.youtube.com/watch?v=video_id\"></video>",
"<video src=\"https://www.youtube.com/embed/video_id\"></video>"
],
"De juiste manier om een YouTube-video in te voegen is met een <iframe>-tag.\nHet src-attribuut moet de link bevatten naar de video met /embed/ in plaats van /watch?v= (dit is de gewone link naar de video, niet de embed-link).\nDe <video>-tag werkt alleen voor directe videobestanden (.mp4, .webm, etc.) en niet voor YouTube-links."
],
[
"Wat is de juiste manier om de twee elementen in de onderstaande code rood te maken?\n<p class=\"rood\">Deze tekst moet rood zijn.</p>\n<p>Deze tekst heeft geen speciale kleur.</p>\n<h2 class=\"rood\">Deze hoofding moet ook rood zijn.</h2>",
1,
[
".rood {\n  color: red;\n}",
"p.rood {\n  color: red;\n}",
"p {\n  color: red;\n}",
"rood {\n  color: red;\n}"
],
"De juiste manier om een class te stijlen is met een . voor de class-naam."
],
[
"Wat is de correcte manier om een commentaar toe te voegen in CSS?",
1,
[
"/* Dit is een commentaar */",
"// Dit is een commentaar",
"<!-- Dit is een commentaar -->",
"# Dit is een commentaar"
],
"In CSS voeg je een commentaar toe met /* en */.\nIn HTML voeg je een commentaar toe met <!-- en -->."
],
[
"Wat is de correcte manier om te linken naar een extern CSS-bestand?",
1,
[
"<link href=\"style.css\" rel=\"stylesheet\">",
"<style src=\"style.css\"></style>",
"<link src=\"style.css\" rel=\"stylesheet\">",
"<style href=\"style.css\"></style>"
],
"De juiste manier om te linken naar een extern CSS-bestand is met de <link>-tag.\nHet href-attribuut bevat de link naar het CSS-bestand."
],
[
"Hoe kan je een stijl vastleggen voor alle <h1>-elementen op de pagina?",
1,
[
"h1 { color: red; }",
"<h1> { color: red; }",
".h1 { color: red; }",
"#h1 { color: red; }"
],
"De juiste manier om een stijl vast te leggen voor alle <h1>-elementen is met de tag-selector h1."
],
[
"Hoe wijs je een ID rood toe aan een HTML-element?",
1,
[
"<p id=\"rood\">Deze tekst moet rood zijn.</p>",
"<p id:rood>Deze tekst moet rood zijn.</p>",
"<rood>Deze tekst moet rood zijn.</rood>",
"<p id=\"rood\">Deze tekst moet rood zijn.</p id=\"rood\">"
],
"De juiste manier om een ID toe te wijzen aan een HTML-element is met het id-attribuut.\nDe waarde van het id-attribuut moet tussen aanhalingstekens staan."
],
[
"Wat doet de volgende CSS-code?\n* {\n  font-family: Arial, sans-serif;\n  box-sizing: border-box;\n}",
1,
[
"Alle elementen krijgen een lettertype Arial en een fallback naar sans-serif en een border-box als box-sizing.",
"Alle elementen krijgen het lettertype Arial en een fallback naar sans-serif.",
"Alle elementen krijgen een border-box als box-sizing.",
"Alle elementen krijgen een lettertype Arial en een fallback naar sans-serif en een border-box als box-sizing, behalve de <body>-tag."
],
"De *-selector selecteert alle elementen op de pagina.\nAlle elementen krijgen het lettertype Arial en een fallback naar sans-serif en een box-sizing van border-box."
],
[
"Ik wil enkel de <strong>-elementen in een <p>-element selecteren die zich in een <header>-element bevinden. Hoe doe ik dit?",
1,
[
"header p strong { color: blue; }",
"p header strong { color: blue; }",
"header strong p { color: blue; }",
"header.p.strong { color: blue; }"
],
"De juiste manier om enkel de <strong>-elementen in een <p>-element te selecteren die zich in een <header>-element bevinden is met de contextuele selector header p strong."
],
[
"Ik wil alle <p>, alle <h1> en alle elementen met de class small-text selecteren. Hoe doe ik dit?",
1,
[
"p, h1, .small-text { color: green; }",
"p h1 .small-text { color: green; }",
"p & h1 & .small-text { color: green; }",
"p + h1 + .small-text { color: green; }"
],
"De juiste manier om alle <p>, alle <h1> en alle elementen met de class small-text te selecteren is met de komma , tussen de selectors.\nHet +-teken selecteert de volgende sibling.\nHet &-teken bestaat niet in CSS."
],
[
"Wanneer wordt de volgende CSS-selector toegepast?\nimg[alt] {\n  /* CSS-stijlen */\n}",
1,
[
"Op alle <img>-elementen met een alt-attribuut.",
"Op alle <img>-elementen zonder een alt-attribuut.",
"Op alle elementen met een alt-attribuut.",
"Op alle elementen zonder een alt-attribuut."
],
"De juiste manier om een stijl toe te passen op alle <img>-elementen met een alt-attribuut is met de attribuutselector img[alt]."
],
[
"Wanneer wordt de volgende CSS-selectie toegepast?\na:hover {\n  color: #0000ff;\n  text-decoration: none;\n}",
1,
[
"Wanneer de muis over een hyperlink beweegt.",
"Wanneer de hyperlink bezocht is.",
"Wanneer de hyperlink actief is.",
"Wanneer de hyperlink niet actief is."
],
"De juiste manier om een stijl toe te passen wanneer de muis over een hyperlink beweegt is met de pseudo-class :hover."
],
[
"Welke eenheden kan je beter niet gebruiken voor de grootte van een afbeelding?",
1,
[
"pt",
"px",
"%",
"em"
],
"pt is een eenheid die gebruikt wordt voor de grootte van tekst.\npx, % en em zijn eenheden die gebruikt worden voor onder andere de grootte van afbeeldingen."
],
[
"Hoe kan je een element een doorzichtige rode achtergrond geven?",
1,
[
"background-color: rgba(255, 0, 0, 0.5);",
"background-color: rgb(255, 0, 0, 0.5);",
"background-color: red-transparent;"
],
"De juiste manier om een element een doorzichtige rode achtergrond te geven is met de rgba()-functie.\nDe rgb()-functie heeft geen vierde parameter.\nDe red-transparent-waarde bestaat niet."
],
[
"Welke eigenschap is correct om tekst vetgedrukt te maken?",
1,
[
"font-weight: bold;",
"text-weight: bold;",
"font-style: bold;",
"text-style: bold;"
],
"De juiste manier om tekst vetgedrukt te maken is met de font-weight-eigenschap.\nDe font-style-eigenschap is voor de stijl van de tekst."
],
[
"Hoe kan je een lettertype vastleggen voor alle <p>-elementen op de pagina?",
1,
[
"p { font-family: Arial, sans-serif; }",
"p { text-family: Arial, sans-serif; }",
"p.font-family { Arial, sans-serif; }",
"p { font: Arial, sans-serif; }"
],
"De juiste manier om een lettertype vast te leggen voor alle <p>-elementen op de pagina is met de font-family-eigenschap."
],
[
"Een margin is de witruimte ...",
1,
[
"buiten een HTML-element.",
"binnen een HTML-element.",
"tussen de padding en de border van een HTML-element.",
"tussen de border en de margin van een HTML-element."
],
"Een margin is de witruimte buiten een HTML-element."
],
[
"Een padding is de witruimte ...",
1,
[
"binnen een HTML-element.",
"buiten een HTML-element.",
"tussen de padding en de border van een HTML-element.",
"tussen de border en de margin van een HTML-element."
],
"Een padding is de witruimte binnen een HTML-element."
],
[
"Hoe stel je een achtergrondafbeelding in voor de body van de pagina?",
1,
[
"body { background-image: url(\"achtergrond.jpg\"); }",
"body { background: url(\"achtergrond.jpg\"); }",
"body { background-image: achtergrond.jpg; }",
"body { background: achtergrond.jpg; }"
],
"Ook correct, maar minder specifiek - de background-eigenschap kan meerdere waarden bevatten, waaronder background-image."
],
[
"Hoe zorg je ervoor dat een achtergrondafbeelding niet herhaald wordt?",
1,
[
"background-repeat: no-repeat;",
"background-repeat: repeat;",
"background-repeat: repeat-x;",
"background-repeat: repeat-y;"
],
"De juiste manier om een achtergrondafbeelding niet te herhalen is met de waarde no-repeat.\nDe waarden repeat, repeat-x en repeat-y zorgen ervoor dat de achtergrondafbeelding respectievelijk horizontaal én verticaal, horizontaal of verticaal herhaald wordt."
],
[
"Hoe kan je een achtergrondafbeelding de volledige grootte van een element laten innemen?",
1,
[
"background-size: cover;",
"background-size: contain;",
"background-size: 100%;",
"background-size: auto;"
],
"De juiste manier om een achtergrondafbeelding de volledige grootte van een element te laten innemen is met de waarde cover.\nDe waarden contain, 100% en auto zorgen ervoor dat de achtergrondafbeelding respectievelijk volledig zichtbaar is, 100% van de grootte inneemt of de originele grootte behoudt."
]
],
"TAB": [
[
"Een tabel in HTML wordt gemaakt met:",
1,
[
"<table>",
"<tabel>",
"<tab>",
"<tbl>"
],
""
],
[
"Hoe kan je ervoor zorgen dat de randen van je tabel niet samenvallen?",
1,
[
"border-collapse: separate;",
"border-collapse: collapse;",
"border-collapse: none;",
"border-collapse: hidden;"
],
"Met de border-collapse: separate;-property zorg je ervoor dat de randen van je tabel niet samenvallen. Dit is de standaardinstelling voor tabellen in HTML."
],
[
"Als je een tabel maakt, welk element gebruik je dan om een rij te maken?",
1,
[
"<tr>",
"<row>",
"<table-row>",
"<th>",
"<td>"
],
"Voor elke rij in een tabel gebruik je het <tr>-element. <tr> staat voor Table Row."
],
[
"Waarvoor gebruik je het scope-attribuut in een <th>-element?",
1,
[
"Om aan te geven dat het om een kolomkop of rijkop gaat, wat belangrijk is voor schermlezers.",
"Om de breedte van de kolom aan te geven.",
"Om de stijl van de cel te bepalen.",
"Om de hoogte van de rij aan te geven."
],
""
],
[
"Waar en hoe voeg je een titel toe aan je tabel?",
1,
[
"Met het <caption>-element in de <table>-tag.",
"Met het <title>-element in de <table>-tag.",
"Met het <caption>-element in de <tr>-tag.",
"Met het <title>-element in de <tr>-tag."
],
""
],
[
"Kan ik een <th>-element rechtstreeks in een <tbody>-element plaatsen?",
1,
[
"Nee, dit moet altijd in een <tr>-element.",
"Ja, geen probleem.",
"Ja, maar alleen als het de eerste rij is."
],
""
],
[
"Is het gebruik van <thead>, <tbody> en <tfoot> verplicht in een tabel?",
1,
[
"Nee, maar het helpt om structuur te brengen in de tabel.",
"Ja, het is verplicht."
],
""
],
[
"Hoe kan je de stijl van een kolom bepalen in een tabel?",
2,
[
"Met het <colgroup>-element.",
"Met het <col>-element.",
"Met het colspan-attribuut.",
"Met het rowspan-attribuut."
],
"Met het <colgroup>- en <col>-element kan je de stijl van een groep of individuele kolommen bepalen door deze te stylen met CSS."
],
[
"Hoe kan je een cel over meerdere kolommen laten lopen?",
1,
[
"Met het colspan-attribuut.",
"Met het rowspan-attribuut.",
"Met het scope-attribuut.",
"Met het colgroup-element."
],
""
],
[
"Hoe stel je de breedte van een tabel in?",
1,
[
"Met de width-property in de CSS.",
"Met de height-property in de CSS.",
"Met de table-layout-property in de CSS.",
"Met de table-width-property in de CSS."
],
""
],
[
"Welke CSS-eigenschap pas je toe om tekst af te kappen met ... als deze te lang is?",
1,
[
"text-overflow: ellipsis;",
"text-overflow: hidden;",
"text-overflow: clip;",
"text-overflow: visible;"
],
"Let op dat je ook overflow: hidden; en white-space: nowrap; moet gebruiken om dit effect te bereiken."
],
[
"Waarvoor dient de :nth-child-selector?",
1,
[
"Om elementen te selecteren op basis van hun positie binnen de parent.",
"Om elementen te selecteren op basis van hun inhoud.",
"Om elementen te selecteren op basis van hun grootte.",
"Om elementen te selecteren op basis van hun kleur."
],
""
]
],
"GIT": [
[
"Wat is een Git-repository?",
1,
[
"Een plaats waar alle wijzigingen bewaard worden",
"Een plaats waar je code bewerkt",
"Een plaats waar je bestanden kan opslaan",
"Een plaats waar je bestanden kan delen"
],
"Een Git-repository is een plaats waar alle wijzigingen bewaard worden. Dit is een directory met een .git-map waarin alle informatie over je repository bewaard wordt."
],
[
"Wat is een Git-commit?",
1,
[
"Een snapshot waarin de wijzigingen aan bestanden in de repository vastgelegd worden.",
"De belofte om een bepaalde wijziging (commitment) aan een bestand te doen.",
"Een opdracht om je project definitief naar de GitHub-server te sturen.",
"Een tijdelijke kopie die automatisch na 24 uur verdwijnt."
],
"Een git-commit is een snapshot van de repository op een bepaald moment. Een commit bestaat uit de volgende onderdelen:\nBeschrijving van de wijzigingen ten opzichte van de vorige commit. Deze wijzigingen kunnen bestaan uit toegevoegde, gewijzigde of verwijderde bestanden.\nEen commit message waarin de auteur van de commit in mensentaal kan beschrijven wat er veranderd is en waarom.\nEen verwijzing naar de hash van de vorige commit."
],
[
"Waarom kan je best geen Git-folders in OneDrive, Dropbox, ... bewaren?",
1,
[
"Deze services kunnen de Git-folders verkeerd synchroniseren en dit kan leiden tot dataverlies",
"Dit is niet nodig aangezien je een back-up hebt op GitHub, GitLab, Bitbucket, ...",
"Dit is niet mogelijk"
],
""
],
[
"Is het mogelijk om Git offline te gebruiken?",
1,
[
"Ja, maar meestal wil je de code ook online bewaren",
"Nee, Git heeft altijd een internetverbinding nodig",
"Ja, maar je kan dan geen gebruik maken van de meeste commando's"
],
"Je kan Git ook offline gebruiken zonder internetverbinding, maar meestal wil je toch je code online ergens bewaren (bv. GitHub, GitLab, Bitbucket, ...).\nHet maken van commits met git add en git commit gebeurt op je lokale machine en kan je dus offline doen. Er zijn enkele commando's waarvoor wel een internetverbinding nodig is, zoals git push en git pull."
],
[
"Wat zijn de correcte stappen in de essentiële Git-werkwijze?",
1,
[
"Modified -> Staged -> Committed -> Pushed",
"Commit -> Staged -> Modified -> Pushed",
"Modified -> Committed -> Staged -> Pushed"
],
"Als je werkt met Git doorloopt een wijziging steeds 3 (of 4 als je online werkt) stappen:\nModified: De data is aangepast in de working directory op je lokale machine\nStaged (git add .): De data staat klaar voor de volgende commit\nCommitted (git commit): Aanpassingen zijn opgeslagen in een commit in de lokale repository op je machine\nPushed (git push): De (nieuwe) lokale commits zijn doorgevoerd naar de online repository"
],
[
"Welk commando gebruik je om een commit te maken in Git?",
1,
[
"git commit",
"git add",
"git push"
],
"Om een commit te maken in Git gebruik je het commando git commit."
],
[
"Wat is een .gitignore-bestand?",
1,
[
"Een bestand waarin je aangeeft welke bestanden Git moet negeren",
"Een bestand waarin je uitlegt wat het project doet",
"Een bestand waarin je een SSH-key bewaart"
],
""
],
[
"Kan je een Git-repository in een andere Git-repository plaatsen?",
1,
[
"Ja, maar dit is niet aanbevolen",
"Ja, er is geen probleem",
"Nee, dit is niet mogelijk"
],
"Het is wel mogelijk, maar niet aanbevolen om een Git-repository in een andere Git-repository te plaatsen aangezien dit kan leiden tot onvoorspelbaar gedrag van Git."
]
],
"POS": [
[
"Kan ik met een float-property een element in het midden laten zweven?",
1,
[
"Nee",
"Ja"
],
"Met de float-property kan je een element links of rechts laten zweven, maar niet in het midden."
],
[
"Wat is de standaardwaarde van de position-property?",
1,
[
"static",
"relative",
"absolute",
"fixed"
],
""
],
[
"Waarom gebruik je box-sizing: border-box; in je CSS-bestanden?",
1,
[
"Om de breedte en hoogte van een element op een andere manier te berekenen.",
"Om de padding en border van een element te verbergen.",
"Om de margin van een element te verbergen."
],
"Zonder border-box worden de breedte en hoogte van een element berekend op basis van de inhoud, exclusief padding en border. Met box-sizing: border-box; worden de breedte en hoogte van een element berekend inclusief padding en border."
],
[
"Wat is het verschil tussen position: relative; en position: absolute;?",
1,
[
"Bij relative blijft het element op zijn normale positie staan en verplaatst het enkel visueel, bij absolute wordt het element uit de normale flow gehaald en effectief verplaatst.",
"Bij absolute blijft het element op zijn normale positie staan en verplaatst het enkel visueel, bij relative wordt het element uit de normale flow gehaald en effectief verplaatst."
],
""
],
[
"Wat is het verschil tussen position: fixed; en position: sticky;?",
1,
[
"position: fixed blijft altijd op dezelfde plek in beeld, terwijl position: sticky pas vastplakt als je naar een bepaalde positie scrolt.",
"position: sticky blijft altijd bovenaan het scherm, terwijl position: fixed meebeweegt met de pagina.",
"position: fixed werkt alleen binnen een container, terwijl position: sticky altijd relatief is aan het hele scherm."
],
""
],
[
"Wat is de standaardwaarde van de z-index-property?",
1,
[
"auto",
"0",
"1",
"100"
],
"Wanneer je geen z-index opgeeft, is de standaardwaarde auto. Dit betekent dat het element wordt gestapeld volgens de volgorde waarin het in de HTML staat, zonder expliciete prioriteit."
],
[
"Wat doet de eigenschap display: flex;?",
1,
[
"Maakt van een element een flexcontainer voor zijn directe kinderen.",
"Zorgt dat tekst cursief en vetgedrukt wordt.",
"Centreert automatisch alle inhoud in het element.",
"Maakt van een element een inline-element als het in een p-tag staat. Anders gedraagt het element zich als een block-element."
],
"Het element wordt de container voor zijn directe kinderen (de flex-items). De flexcontainer bepaalt hoe die items zich gedragen: of ze naast elkaar komen te staan, hoe ze uitlijnen, hoe ze de beschikbare ruimte verdelen, enz."
],
[
"Wat doet de eigenschap justify-content in een flex-container?",
1,
[
"Het bepaalt de uitlijning van items langs de hoofdas (main axis).",
"Het bepaalt de uitlijning van items langs de kruisas (cross axis).",
"Het bepaalt de richting van de flex-items.",
"Het bepaalt of items kunnen doorlopen naar de volgende rij."
],
"Volgende waarden zijn mogelijk voor justify-content:\nAfbeelding door CSS Tricks"
],
[
"Wat doet flex-wrap: wrap;?",
1,
[
"Het laat flex-items op een nieuwe regel springen als er geen plaats meer is.",
"Het zorgt dat flex-items altijd op één lijn blijven.",
"Het centreert de flex-items.",
"Het verandert de volgorde van de flex-items."
],
"Er zijn 3 mogelijke waarden voor flex-wrap:\nnowrap (default): alle flex-items staan op 1 lijn.\nwrap: flex-items springen naar een nieuwe regel in de richting van de kruisas (= meestal van boven naar onder).\nwrap-reverse: flex-items springen naar een nieuwe regel in de omgekeerde richting van de kruisas (= meestal van onder naar boven)."
]
]
},
"labs": [
{
"id": "gitsetup",
"t": "Git instellen en clonen",
"i": "Je installeert Git op een nieuwe laptop en haalt je Web Essentials-repository binnen.",
"d": "PS",
"prompt": "PS C:\\WebEssentials>",
"start": "pc",
"s": [
[
"pc",
"Controleer welke versie van Git geïnstalleerd is.",
[
"git --version"
],
"Zo weet je of Git goed geïnstalleerd is."
],
[
"pc",
"Stel je naam globaal in op Sam Peeters.",
[
"git config --global user.name {\"Sam Peeters\"}",
"git config --global user.name {'Sam Peeters'}"
],
"Deze naam komt bij elke commit."
],
[
"pc",
"Stel je e-mailadres globaal in op sam.peeters@student.pxl.be.",
[
"git config --global user.email {\"sam.peeters@student.pxl.be\"}",
"git config --global user.email {sam.peeters@student.pxl.be}"
],
"Gebruik het e-mailadres van je GitHub-account."
],
[
"pc",
"Zorg dat de standaardbranch voortaan main heet.",
[
"git config --global init.defaultBranch {main}"
],
""
],
[
"pc",
"Clone de repository https://github.com/sampeeters/WebEssentials.git via HTTPS.",
[
"git clone {https://github.com/sampeeters/WebEssentials.git}"
],
"Via SSH zou het git@github.com:sampeeters/WebEssentials.git zijn."
]
]
},
{
"id": "gitcyclus",
"t": "De ontwikkelcyclus",
"i": "Je hebt index.html aangepast en wilt dit online bewaren.",
"d": "PS",
"prompt": "PS C:\\WebEssentials>",
"start": "pc",
"s": [
[
"pc",
"Bekijk welke bestanden gewijzigd zijn.",
[
"git status"
],
"Rood = nog niet gestaged, groen = gestaged."
],
[
"pc",
"Zet alle wijzigingen in de staging area.",
[
"git add {.}",
"git add {-A}",
"git add {--all}"
],
"Met git add index.html zet je enkel dat bestand klaar."
],
[
"pc",
"Maak een commit met de boodschap Add homepage.",
[
"git commit -m {\"Add homepage\"}",
"git commit -m {'Add homepage'}"
],
"Schrijf een korte, duidelijke boodschap."
],
[
"pc",
"Stuur je commits naar GitHub.",
[
"git push"
],
"Zonder push staat je werk enkel lokaal."
],
[
"pc",
"Bekijk de geschiedenis, één regel per commit.",
[
"git log --oneline"
],
"Zo zie je de hash en boodschap van elke commit."
]
]
},
{
"id": "gitterug",
"t": "Teruggaan in de tijd",
"i": "Er is iets misgegaan. Commit eb1861d was de laatste goede versie.",
"d": "PS",
"prompt": "PS C:\\WebEssentials>",
"start": "pc",
"s": [
[
"pc",
"Bekijk de volledige commitgeschiedenis.",
[
"git log"
],
""
],
[
"pc",
"Bekijk hoe het project eruitzag bij commit eb1861d.",
[
"git checkout {eb1861d}"
],
"Je kijkt nu naar een oudere versie (detached HEAD)."
],
[
"pc",
"Ga terug naar de laatste versie op main.",
[
"git checkout {main}"
],
""
],
[
"pc",
"Je hebt al gepusht en werkt in een team. Maak commit a1b2c3d veilig ongedaan.",
[
"git revert {a1b2c3d}"
],
"revert maakt een nieuwe commit en herschrijft de geschiedenis niet."
],
[
"pc",
"Je hebt nog niet gepusht. Ga lokaal terug naar eb1861d en gooi alles erna weg.",
[
"git reset --hard {eb1861d}"
],
"Met --soft zouden de wijzigingen in de staging area blijven."
]
]
},
{
"id": "gitignore",
"t": ".gitignore en de eerste commit",
"i": "Je wilt de instellingen van je editor niet mee in je repository.",
"d": "PS",
"prompt": "PS C:\\WebEssentials>",
"start": "pc",
"s": [
[
"pc",
"Bekijk de status van je repository.",
[
"git status"
],
"Je ziet de map .vscode of .idea staan."
],
[
"pc",
"Zet het bestand .gitignore in de staging area.",
[
"git add {.gitignore}"
],
"In .gitignore zet je bv. .vscode/ en .idea/."
],
[
"pc",
"Commit het met de boodschap Add .gitignore.",
[
"git commit -m {\"Add .gitignore\"}",
"git commit -m {'Add .gitignore'}"
],
""
],
[
"pc",
"Stuur het naar GitHub.",
[
"git push"
],
""
]
]
}
]
};
})();
