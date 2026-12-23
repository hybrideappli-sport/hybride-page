# Agendas de test

Faux agendas, au format d'un onglet du tableur, pour vérifier en local les
trois états du bouton d'inscription d'une fiche — sans toucher au tableur de
production. Aucune donnée personnelle, URL Luma fictive.

```
AGENDA_FIXTURE=fixtures/agenda/luma-ouvert.csv pnpm dev
```

| Fichier | Sortie | État attendu sur /club/toulon/rituels/run-chill-du-mercredi |
|---|---|---|
| `compte-a-rebours.csv` | mer. 30 déc. 2026, 19h — ouverture dim. 27 déc. 18h | « Ouvre dans … » |
| `luma-ouvert.csv` | même sortie, ouverture passée, URL Luma | « S'inscrire sur Luma » |
| `url-manquante.csv` | même sortie, ouverture passée, pas d'URL | « Inscriptions bientôt disponibles » |

Les dates sont fixes : à décaler quand elles seront passées.

Ignoré en production (`NODE_ENV=production`, donc `next build`, `next start`
et tous les déploiements Vercel) : voir `readFixture` dans
lib/agenda/source.ts.
