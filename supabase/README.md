# Database van Nestje

## Waar staat wat

- **`schema.sql`**: de actuele structuur van de database (stand 7 december 2026). Dit is de bron.
  Tabellen, constraints, indexen, functies, views, triggers, RLS-policies en buckets.
- **`migrations/`**: losse wijzigingen, in volgorde van datum. De bestanden van vóór 7 december zijn
  **niet compleet** (een deel is ooit direct in de SQL Editor gedraaid) en zijn alleen nog
  geschiedenis. Draai ze nooit opnieuw: dan kan een oude versie van een view over de huidige heen gaan.
- **`schema-export-query.sql`**: de query waarmee `schema.sql` is gemaakt. Alleen lezen, verandert niets.

## Een wijziging maken

1. Begin vanuit `schema.sql`, niet vanuit een oude migratie. Wijzig je een view, neem dan de hele
   definitie uit `schema.sql` over en pas alleen aan wat nodig is (`create or replace view` moet de
   kolommen in dezelfde volgorde houden; nieuwe kolommen achteraan).
2. Zet de wijziging in een nieuw bestand in `migrations/`, met een datum in de naam
   (`JJJJMMDDHHMMSS_korte_omschrijving.sql`).
3. Draai het in de Supabase SQL Editor.
4. Werk `schema.sql` bij: draai `schema-export-query.sql`, download het resultaat als CSV en zet dat om
   (of pas het gewijzigde stuk in `schema.sql` met de hand aan).

## De regel "nestje is compleet"

Staat op één plek: de functies `nestje_vrijgegeven` en `nestje_kittens_compleet` (zie `schema.sql`).
`openbare_nesten` en `openbare_overzicht` gebruiken die allebei. `src/lib/controle.ts` is een spiegel
voor de live checklist in beheer: pas die mee aan als je de regel verandert.

## Gebruik geen `supabase db push`

Supabase weet niet welke oude migraties al gedraaid zijn (ze gingen via de SQL Editor), dus
`supabase db push` zou alles vanaf oktober opnieuw proberen te draaien.
