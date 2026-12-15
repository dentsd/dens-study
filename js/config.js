/* Instellingen voor inloggen en synchroniseren (optioneel).
   Laat leeg om alles enkel lokaal te bewaren.
   Invullen: zie README, deel "Inloggen instellen met Supabase".
   De publishable key mag in dit bestand staan: ze is bedoeld om publiek te zijn,
   de beveiliging zit in de regels van de database (setup.sql). */
window.DSE_CONFIG={
  supabaseUrl:"https://pvvrrierqjmsnocxahsa.supabase.co",   // bv. "https://abcdefgh.supabase.co"
  supabaseKey:"sb_publishable_6I1saUQ5S3I6E0kH2nzIuw_OE_2aA42",   // de Publishable key (begint met sb_publishable_). Een oude "anon" sleutel (eyJ...) werkt ook.
  loginDomain:"dens-study.app"  // intern achter elke gebruikersnaam geplakt; laat zo staan
};
