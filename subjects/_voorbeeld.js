/* VOORBEELD VAN EEN VAK
   Zo voeg je een nieuw vak toe:
   1. Kopieer dit bestand en geef het een nieuwe naam, bv. subjects/linux.js
   2. Pas id, name, hue en de inhoud aan
   3. Zet in index.html een regel bij, boven js/app.js:
        <script src="subjects/linux.js"></script>
   Dit voorbeeldbestand zelf wordt niet geladen.

   Een vak heeft "delen" (bv. hoofdstukken of lessen) met een korte sleutel: H1, H2, ...
   Elk deel kan termen hebben (tab Termen) en/of lessen met kaarten (tabs Leren, Herhalen, Quiz).
   Je mag ook enkel termen of enkel lessen invullen. */
DSE_SUBJECTS.push({
id:"linux",                 // uniek, kleine letters, geen spaties (komt in de link: #linux)
name:"Linux",               // naam op de startpagina
full:"Linux Essentials",    // optioneel: volledige naam van het vak
hue:310,                    // kleurtint 0-360: de site maakt er zelf een donkere band en passende accenten van
tools:[],                   // extra tools; "subnet" = subnet-trainer (enkel voor netwerken)

/* LESSEN: per deel [naam, [hoofdstukken]]
   Een hoofdstuk = [titel, korte uitleg (2 à 4 zinnen), [kaarten]]
   Een kaart = [vraag, antwoord]. \n in een antwoord = nieuwe regel.
   Tip: begin elk deel met een hoofdstuk "Begrippen", en stel waarom- en hoe-vragen. */
lessons:{
H1:["Hoofdstuk 1 · De shell",[
 ["Begrippen","Voor je commando's leert, eerst de woorden die je overal tegenkomt.",[
  ["Wat is de shell, en waarom gebruik je die?","Het programma dat je commando's leest en uitvoert. Sneller en beter te automatiseren dan klikken."],
  ["Wat is een pad?","De plaats van een bestand of map, bv. /home/deniz/notities.txt."]]],
 ["Navigeren","Je beweegt door mappen met cd en kijkt rond met ls en pwd.",[
  ["Hoe zie je in welke map je zit?","pwd (print working directory)."],
  ["Wat is het verschil tussen een absoluut en een relatief pad?","Absoluut begint bij / (de root).\nRelatief begint vanaf de map waar je nu bent."]]]]]
},

/* TERMEN: per deel [[sectie, [[term, uitleg], ...]], ...]
   Bij oefenen zie je de uitleg en typ je de term. */
terms:{
H1:[
 ["Basis",[
  ["Shell","Programma dat commando's leest en uitvoert."],
  ["Terminal","Venster waarin je met de shell werkt."],
  ["pwd","Commando dat de huidige map toont."]]]]
}
});
