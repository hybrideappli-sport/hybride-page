# Inscrits Luma et adhérents HelloAsso — procédure

> Créée le 2026-12-23. Luma ne sait pas qui est adhérent : quelqu'un peut
> s'inscrire, venir, se blesser, et ne pas être couvert par l'assurance du
> club. Cette procédure ferme le trou sans abonnement ni développement : une
> question dans Luma, et un rapprochement manuel de cinq minutes avant chaque
> sortie.

## 1. La question à ajouter dans chaque événement Luma

Luma → l'événement → **Registration** (Inscription) → **Registration Questions** →
**Add Question**.

| Réglage | Valeur |
|---|---|
| Type | Texte court (ou « Email » si Luma le propose) |
| Libellé | `Adresse mail de ton adhésion HelloAsso (ou « première séance »)` |
| Aide (facultative) | `Ta première séance est possible sans adhésion, mais l'assurance du club ne te couvre pas. Ensuite, l'adhésion est obligatoire : 1 €, ça t'assure à l'année. hybride-club.fr/club/toulon/adherer` |
| Obligatoire | Oui |

**Depuis le 2026-12-23**, la première séance se fait sans adhésion, mais sans
la couverture de l'assurance du club. D'où « ou première séance » dans le
libellé : un nouveau venu n'a pas d'adresse d'adhésion à donner.

**Pourquoi l'adresse et pas une case « je suis adhérent ».** Une case se coche
sans y penser. L'adresse oblige à se souvenir de l'adhésion, et surtout elle
donne la clé de comparaison : beaucoup s'inscrivent sur Luma avec une autre
adresse que celle de HelloAsso.

**Le libellé doit contenir « HelloAsso » ou « adhésion »** : c'est ainsi que le
script reconnaît la colonne de la réponse dans l'export Luma.

Astuce : régler la question une fois sur un événement, puis **dupliquer**
cet événement pour les suivants — les questions suivent.

## 2. Le rapprochement, avant chaque sortie (5 minutes)

1. **Luma** → l'événement → **Guests** → **Download CSV**.
2. **HelloAsso** → le formulaire d'adhésion de la saison → **Exporter** la
   liste des adhérents (Excel ou CSV).
3. Dans le dossier du site, sur l'ordinateur :

   ```
   node scripts/rapprocher-luma-helloasso.mjs ~/Downloads/<export-luma>.csv ~/Downloads/<export-helloasso>.xlsx
   ```

4. Le terminal affiche trois catégories :
   - **adhérent (adresse mail)** — rien à faire ;
   - **à vérifier — même nom, adresse différente** — souvent une adhésion
     payée par quelqu'un d'autre (un parent) : vérifier à l'œil ;
   - **NON TROUVÉ parmi les adhérents** — regarder sa réponse à la question :
     - « première séance » : c'est permis, mais lui écrire avant la sortie
       pour qu'il sache que l'assurance du club ne le couvre pas ;
     - sinon (deuxième sortie ou plus) : l'adhésion est obligatoire, lui
       écrire avant la sortie avec le lien d'adhésion.

   Un fichier détaillé est aussi écrit dans `prive/rapprochement-<date>.csv`.

5. **Supprimer les deux exports** de Téléchargements une fois la vérification
   faite.

## 3. Données personnelles — à ne pas transgresser

- Les exports et le résultat contiennent des **noms et des adresses mail**.
  Ils restent sur l'ordinateur. Le dossier `prive/` est ignoré par git : il
  n'est jamais versionné, jamais déployé.
- Le script ne fait **aucune requête réseau**.
- **Jamais dans le tableur public du site** : il est publié sur le web, lisible
  par n'importe qui (ADR-010 §5). Ni dans un onglet caché, ni dans une colonne
  « notes ».
- Si un jour le rapprochement devait passer dans un Google Sheet partagé entre
  bénévoles : un fichier **séparé, privé, partagé nommément**, jamais le
  tableur de l'agenda — et une mise à jour de la politique de confidentialité
  du club.

## 4. Ce que cette procédure ne fait pas

Elle ne bloque pas une inscription : elle la repère. Bloquer vraiment
demanderait soit la validation manuelle de chaque inscription dans Luma
(lourd pour 30 personnes par semaine), soit une automatisation par les API —
celle de Luma demande l'abonnement payant Luma Plus (d'après des sources
tierces, non vérifié dans la doc officielle).
