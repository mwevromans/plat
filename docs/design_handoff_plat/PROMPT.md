# Startprompt voor Claude Code

Plak dit als eerste bericht in je Claude Code-sessie (in de root van de
plat-repo, nadat `docs/design_handoff/` is gecommit):

---

Lees eerst volledig `docs/design_handoff/README.md` en bekijk
`docs/design_handoff/design-reference.html` (open in browser; het is een
klikbaar prototype van alle schermen).

Implementeer het Plat!-design in deze codebase volgens dat README:

1. Volg exact de volgorde onder "Volgorde van implementatie".
2. `docs/design_handoff/tokens.css` is de bron voor alle kleuren/typografie —
   integreer in `src/index.css` (Tailwind v4 `@theme`), voeg niets toe buiten
   deze tokens.
3. Dit is een restyling + layout-opdracht: verander géén business-logica,
   Supabase-queries, routes of auth-flows. Bestaande tests moeten groen blijven.
4. Bouw de gedeelde componenten (MaasLijn, StatusBadge, Knop, Toggle,
   Woordmerk) éérst en gebruik ze overal; geen ad-hoc kopieën.
5. Mobiel-first met tabbar onderin + safe areas (Capacitor); desktop krijgt
   topbar (publiek) en sidebar (beheer). Breakpoint 768px.
6. Genereer de app-iconen en splash programmatisch volgens sectie "Native"
   en rol ze uit met `@capacitor/assets`; sluit af met `npm run build &&
   npx cap sync`.
7. Controleer aan het eind elk acceptatiecriterium uit het README en
   rapporteer per criterium.

Werk per stap in een aparte commit met duidelijke message. Vraag alleen iets
als het README en de designreferentie elkaar tegenspreken.

---
