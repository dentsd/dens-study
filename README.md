# Den's study environment

Een studieomgeving met meerdere vakken. Per vak:

- **Termen**: de termenlijst lezen, zoeken, en oefenen door de term te typen bij de uitleg (zoals Quizlet).
- **Leren**: hoofdstuk per hoofdstuk, eerst een korte uitleg, dan de kaarten lezen, dan oefenen.
- **Herhalen**: flitskaarten van alles wat je al gelezen hebt; wat je niet kent komt vaker terug.
- **Quiz**: meerkeuzevragen over wat je al gelezen hebt.
- Extra tools per vak, zoals de **Subnet-trainer** bij Netwerken.

Alles werkt zonder internet. Je voortgang wordt bewaard in de browser waarin je studeert.

## Mappen

```
index.html             de app (hier staan de vakken die geladen worden)
css/style.css          opmaak
js/app.js              de werking
js/sync.js             inloggen en synchroniseren
js/config.js           jouw Supabase-gegevens (leeg = alles lokaal)
setup.sql              tabel voor Supabase
subjects/              één bestand per vak
  netwerken.js
  _voorbeeld.js        voorbeeld om een nieuw vak te maken (wordt niet geladen)
fonts/                 lettertypes, lokaal zodat alles offline werkt
icons/                 app-icoon
manifest.webmanifest   maakt de site installeerbaar als app
sw.js                  offline-cache
```

## Een vak toevoegen

1. Kopieer `subjects/_voorbeeld.js` naar bv. `subjects/linux.js`.
2. Vul `id`, `name`, `color`, de lessen en de termen in. Het voorbeeld legt het formaat uit.
3. Zet in `index.html` een regel bij, net boven `js/app.js`:
   ```html
   <script src="subjects/linux.js"></script>
   ```
4. Open `index.html` en controleer of het vak op de startpagina staat.

Let op de komma's en aanhalingstekens: één fout en het vak (of de hele pagina) laadt niet. Opent de pagina leeg, druk dan F12 → Console om de fout te zien.

## Gratis online zetten met GitHub Pages

1. Maak een gratis account op github.com en klik op **New repository**, bv. `dens-study`, zet hem op **Public**.
2. Klik op **uploading an existing file** en sleep de **inhoud** van deze map erin (index.html moet bovenaan staan, niet in een submap). Klik **Commit changes**.
3. Ga naar **Settings → Pages**. Kies bij Source: **Deploy from a branch**, branch **main**, map **/ (root)**, en klik **Save**.
4. Na een minuutje staat je site op `https://<jouw-gebruikersnaam>.github.io/dens-study/`.

Een vak aanpassen of toevoegen: upload het nieuwe bestand opnieuw in de repository (Add file → Upload files). Na een minuut is de site bijgewerkt.

Andere gratis opties: **Netlify Drop** (app.netlify.com/drop: sleep de map erop) of **Cloudflare Pages**.

## Offline gebruiken

- **Via de website:** open de site één keer met internet. Daarna werkt ze ook zonder internet, in dezelfde browser.
- **Als app:** op je gsm in Chrome: menu → *Toevoegen aan startscherm* / *App installeren*. Op iPhone in Safari: Deel → *Zet op beginscherm*. Op je laptop in Chrome of Edge: het installeer-icoon in de adresbalk.
- **Zonder website:** dubbelklik op `index.html`. Alles werkt, alleen de app-installatie niet.

Na een update van de site kan het één extra keer herladen vragen voor je de nieuwe versie ziet. Verander je veel aan de bestanden, verhoog dan in `sw.js` het nummer in `dse-v3` (bv. naar `dse-v4`), zodat alle oude bestanden zeker vervangen worden.

## Voortgang

Je voortgang wordt altijd eerst in de browser bewaard, per vak. Om ze op al je toestellen te hebben, zijn er twee manieren:

- **Inloggen** met gebruikersnaam en wachtwoord (aanbevolen): je voortgang staat in de database en is overal dezelfde. Zie hieronder.
- **Voortgangscode**, zonder account: op de startpagina → *Voortgang overzetten met een code*. Kopieer de code op het ene toestel en plak ze op het andere. Ook handig om je voortgang van de Claude-link naar je eigen site te verhuizen.

In beide gevallen wordt voortgang samengevoegd: per kaart blijft het beste resultaat, er gaat niets verloren.

## Inloggen met gebruikersnaam en wachtwoord (Supabase, gratis, eenmalig ±10 minuten)

Je logt in met een **gebruikersnaam en wachtwoord**, geen e-mail nodig. Je voortgang staat in een kleine online database (Supabase) en is op je gsm, pc en Mac dezelfde.

1. Maak een gratis account op **supabase.com** en klik op **New project**. Kies een naam (bv. `dens-study`), een databasewachtwoord en de regio **Europe**. Wacht tot het project klaar is.
2. Ga naar **SQL Editor → New query**, plak de inhoud van `setup.sql` en klik **Run**. Dit maakt de tabel en zorgt dat elke gebruiker enkel zijn eigen voortgang kan zien.
3. Ga naar **Authentication → Sign In / Providers → Email** en zet **Confirm email** **uit**. Dit is nodig: je gebruikt geen echt e-mailadres.
4. Klik bovenaan je project op **Connect** (of ga naar **Project Settings → API Keys**) en kopieer:
   - de **Project URL** (bv. `https://abcdefgh.supabase.co`)
   - de **Publishable key** (begint met `sb_publishable_`). Zie je een knop *Create new API keys*, klik er eerst op.
5. Plak beide in `js/config.js` tussen de aanhalingstekens en upload dat bestand opnieuw naar GitHub.
6. Open je site en klik rechtsboven op **Inloggen**. De eerste keer: kies een gebruikersnaam en wachtwoord en klik **Nieuw account**. Daarna gewoon **Inloggen**, op elk toestel.

Goed om te weten:
- Achter de schermen maakt de site van je gebruikersnaam een adres zoals `deniz@dens-study.app`, omdat Supabase dat zo vraagt. Er wordt nooit gemaild. In Supabase zie je je gebruikers onder **Authentication → Users** met dat adres.
- Wachtwoord vergeten? Dan kan het niet via mail. Ga in Supabase naar **Authentication → Users**, kies de gebruiker en stel een nieuw wachtwoord in (of verwijder de gebruiker en maak opnieuw een account).
- Zegt de site bij een nieuw account dat Supabase het domein weigert: zet in `js/config.js` bij `loginDomain` een ander domein, bv. `jouwnaam.github.io`. Doe dat vóór je accounts maakt; daarna niet meer veranderen, anders vindt de site je account niet terug.
- De publishable key mag publiek zijn; de beveiliging zit in de regels uit `setup.sql`. Zet nooit een **secret key** (`sb_secret_`) of **service_role** sleutel in je site.
- Wil je niet dat anderen een account maken: zet na het maken van je eigen account in Supabase **Authentication → Sign In / Providers → Allow new users to sign up** uit.
- Een gratis Supabase-project wordt gepauzeerd na een week zonder gebruik. Studeren werkt dan gewoon verder (lokaal); klik in het Supabase-dashboard op **Restore** om de sync weer aan te zetten.
- Inloggen werkt niet op de Claude-link, enkel op je eigen site of als lokaal bestand.
