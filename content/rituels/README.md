# Éditer les pages rituels — guide sans code

Ce dossier contient le texte des pages de rituels (« La piste du lundi », « Le Social run du mercredi », « Les soirées Hybride ») (`/club/toulon/rituels/...`). Tu peux modifier ces fichiers directement sur github.com, dans le navigateur — pas besoin d'installer quoi que ce soit.

## Modifier un texte

1. Va sur la page du fichier concerné, par exemple :
   `github.com/hybrideappli-sport/hybride-page/blob/main/content/rituels/piste-du-lundi.md`
2. Clique sur l'icône crayon (en haut à droite du fichier) pour l'éditer.
3. Modifie le texte, puis descends en bas de page et clique sur **"Commit changes..."** (avec un message court du type "mise à jour texte piste du lundi").

Chaque fichier a deux parties :

- **En haut, entre les deux lignes `---`** : des informations courtes, une par ligne (jour, horaire, niveau, point de rendez-vous...). Ne touche pas au nom avant les deux-points (`title:`, `day:`, etc.), seulement à ce qui suit.
- **En dessous** : le texte libre de la page. Chaque paragraphe est séparé du suivant par une ligne vide — y compris un sous-titre : il doit toujours être suivi d'une ligne vide avant le texte qui vient après, sinon les deux se collent sur la page. Pour ajouter un sous-titre, écris-le en commençant par `## ` (par exemple `## L'ambiance`).

## Ajouter une photo

C'est en deux étapes, parce que GitHub sépare les fichiers de texte des fichiers d'image.

**Étape 1 — envoyer la photo :**

Les photos sont rangées par dossier dans `public/photos/` (depuis le 2026-12-25) :

| Dossier | Ce qu'il contient |
|---|---|
| `disciplines/piste/`, `disciplines/social-run/`, `disciplines/pilates/`, `disciplines/trail/`, `disciplines/velo/`, `disciplines/soirees/`, `disciplines/danse-fit-pink-rox/` | Les photos d'une fiche. `fiche.jpg` est la photo d'en-tête |
| `actus/` | Les photos des actus (colonne « Photo » du tableur) |
| `accueil/` | Le grand visuel de `/club/toulon` et les deux portes de la page d'accueil du site |
| `logos/` | Les logos Hybride |
| `shop/` | La boutique |

Les photos du stade (`disciplines/piste/stade-*.jpg`) servent aussi à la boutique : ne les renomme pas.

1. Va dans le dossier de la discipline, par exemple :
   `github.com/hybrideappli-sport/hybride-page/tree/main/public/photos/disciplines/trail`
2. Clique sur **"Add file" → "Upload files"**.
3. Glisse ta photo dans la fenêtre (idéalement déjà compressée, quelques centaines de Ko à 1-2 Mo — pas un export brut d'appareil photo, ça ralentirait le site).
4. Donne-lui un nom court, en minuscules, sans espace ni accent : `trail-1.jpg`, `trail-2.jpg`…
5. Commit.

**Étape 2 — l'ajouter à la page :**

Retourne éditer le fichier `.md` du rituel (voir ci-dessus), et ajoute une ligne comme celle-ci, sur son propre paragraphe (ligne vide avant et après) :

```
![Description courte de la photo](disciplines/trail/trail-1.jpg)
```

Le texte entre crochets est ce qu'un lecteur d'écran lira à la place de l'image — décris ce qu'on voit, pas "photo 3". Entre parenthèses : le dossier puis le nom du fichier envoyé à l'étape 1, exactement (majuscules comprises).

## La photo d'en-tête et la vignette de liste

Le champ `photo:` en haut du fichier (dans les `---`) sert à deux endroits : la miniature affichée sur `/club/toulon` et la photo en haut de la page du rituel. Mets-y le chemin du fichier dans le dossier de photos, par exemple `photo: disciplines/piste/fiche.jpg`. `photoAlt:` est sa description pour un lecteur d'écran.

## Ajouter un lien dans un texte

Dans un paragraphe, écris `[texte du lien](adresse)` — par exemple `[le planning](/club/toulon/planning)`. Ça devient un lien cliquable sur la page, avec "texte du lien" affiché et souligné.

## Le champ `activity:`

Il donne la **couleur** de la sortie sur tout le site. Une seule valeur, à choisir dans cette liste exactement : `social-run`, `piste`, `trail`, `velo`, `bivouac`, `pilates`, `danse-fit`, `pink-rox`, `communaute`, `nage`, `soirees`.

Si tu écris autre chose, la page ne s'affichera pas.

## Une page sans photo

Laisse `photo:` et `photoAlt:` vides. La page affichera une carte colorée avec le titre à la place d'une image — c'est prévu, ce n'est pas un défaut. Ajoute la photo plus tard quand tu l'as.

## Le champ `capacity:`

Optionnel — un plafond de places, s'il y en a un (par exemple `capacity: 15 personnes maximum`). Laisse-le vide s'il n'y a pas de limite fixe.

## Le champ `metaDescription:`

Optionnel. C'est la phrase affichée **sous le titre dans Google**, et dans l'aperçu quand quelqu'un colle le lien de la page dans WhatsApp.

Si tu le laisses vide, la phrase est fabriquée toute seule à partir du jour, de l'horaire, du niveau et du point de rendez-vous — par exemple : *« Lundi, 18h30 à 20h. Tous niveaux. Rendez-vous : Piste du stade Léo Lagrange, Toulon. »* C'est très bien pour un rituel à heure et lieu fixes.

Remplis-le quand cette phrase automatique sonne faux — typiquement quand plusieurs champs valent « variable », comme pour les soirées. Vise une ou deux phrases, environ 150 caractères : au-delà, Google coupe.

## Les fiches de sortie (depuis le 2026-12-23)

Deux sortes de fiches, choisies par le champ `kind:` :

- `kind: rendez-vous` — une sortie à jour et heure fixes (le social run du mercredi, la piste du lundi, les soirées).
- `kind: type` — une sortie sans horaire fixe (le trail, le vélo). La fiche décrit la sortie en général, et renvoie au planning pour les dates.

Une fiche `type` n'apparaît pas sur l'accueil (« Ce qui revient chaque semaine ») et ne remplace jamais la page d'une sortie datée. **Si le trail ou le vélo trouve un créneau fixe** : passe son fichier en `kind: rendez-vous`, remplis `day:` avec le nom du jour (« Samedi ») et `time:`. Il apparaîtra alors sur l'accueil, et chaque sortie de ce jour-là affichera sa fiche au lieu des infos du tableur — relis la fiche pour qu'elle dise tout.

`order:` donne la place dans la liste de la page « Les sorties » (1 en premier).

Champs facultatifs — un champ vide n'affiche rien, jamais un « à venir ». Un champ ou un paragraphe qui commence par `[À COMPLÉTER` ne s'affiche pas non plus : il apparaîtra une fois rempli. Une ligne qui commence par `#` dans l'en-tête est un commentaire.

| Champ | Exemple | Ce que ça affiche |
|---|---|---|
| `paces:` | `5'45 · 6'20 au kilomètre` | « Allures », à la place de « Niveau » |
| `capacity:` | `30 personnes maximum` | « Jauge » |
| `registration:` | `Le dimanche à 18h, pour la semaine suivante` | « Inscriptions » |
| `meetingPhoto:` / `meetingPhotoAlt:` | `rdv-mourillon.jpg` | La photo de l'endroit exact du rendez-vous |
| `routeImage:` / `routeAlt:` | `parcours-mourillon.jpg` | Le tracé du parcours — **une image**, jamais un lecteur Strava (il dépose des cookies tiers) |
| `distance:` | `Environ 6 km` | Avec le dénivelé, sous « Le parcours » |
| `elevation:` | `40 m de D+` | idem |
| `after:` | `Bar ou plage au Mourillon` | « L'after » |
| `afterSystematic:` | `oui` ou `non` | « À chaque sortie. » / « Pas à chaque sortie. » |
| `listed:` | `non` | Sort la fiche des listes (/rituels, accueil) ; sa page répond toujours |
| `audience:` | `Réservé aux femmes` | « Public », affiché dès la carte de la liste |
| `price:` | `15 €, pause gourmande comprise` | « Tarif » d'une séance payante, affiché dès la carte de la liste |
| `matchTitle:` | `pink rox | danse fit` | Rattache la fiche aux sorties du planning dont le titre contient l'un de ces mots (au lieu du jour de la semaine) |
| `usualPlaces:` | `Le Faron | Le mont Coudon` | Fiches « type » : lieux habituels, séparés par `|` |
| `usualDistances:` | `Autour de 10 km | 400 m de D+` | Fiches « type » : distances courantes |
| `gear:` | `Chaussures de trail | De l'eau` | Fiches « type » : matériel |

Les photos (`meetingPhoto`, `routeImage`) se déposent dans le même dossier que les autres, avec le nom exact du fichier.

La fiche affiche toute seule la **prochaine date** trouvée dans le planning, avec le bouton d'inscription Luma — et, juste avant, la mention que l'adhésion est obligatoire. Rien à saisir ici pour ça.

## Si un fichier ne s'affiche plus après une modification

Le format est volontairement simple mais strict sur un point : les champs `title`, `activity`, `day`, `time`, `level` et `meetingPoint` (en haut du fichier) doivent tous avoir une valeur, sinon la page ne s'affiche pas. Pour une fiche `kind: type`, mets `Selon le planning` dans `day` et `time`, et `Annoncé avec chaque sortie` dans `meetingPoint`. Si ça arrive, compare avec un autre fichier `.md` du dossier pour repérer ce qui manque, ou demande de l'aide.

## Les pages « Première fois ? » et « Le club » (dossier `content/pages/`)

Deux pages du site vivent dans `content/pages/`, au même format que les fiches mais **sans en-tête `---`** :

- `premiere-fois.md` → `/club/toulon/premiere-fois` : **comment on vient** (inscription, adhésion, niveau, lieu, matériel, after, mineurs) ;
- `le-club.md` → `/club/toulon/le-club` : **qui on est** (l'origine, le bureau, comment le programme se décide).

Ne mets pas la même information aux deux endroits : si elle est déjà dans l'une, fais un lien vers l'autre (`[Première fois ?](/club/toulon/premiere-fois)`).

La première ligne, `# …`, est le titre de la page. Ensuite, comme les fiches : `## ` pour un sous-titre, une ligne vide entre deux paragraphes, `[texte](adresse)` pour un lien. Un paragraphe qui commence par `[À COMPLÉTER` ne s'affiche pas.

Les mots entre accolades ne sont pas du texte, ne les modifie pas :

| Écrit dans le fichier | Ce que la page affiche |
|---|---|
| `{adhérents}` | Le nombre d'adhérents. Il se change **à un seul endroit**, `lib/club/figures.ts` (`MEMBER_COUNT`), et l'accueil comme « Le club » se mettent à jour ensemble |
| `{pastilles}` (seul sur sa ligne, `le-club.md`) | Les pastilles de toutes les activités, avec leurs couleurs |
| `{réseaux}` (seul sur sa ligne, `le-club.md`) | Les liens Instagram, Strava et HelloAsso |

Tu peux déplacer `{pastilles}` ou `{réseaux}` ailleurs dans la page, ou les retirer. Sur `le-club.md`, ne nomme aucun membre du bureau (les rôles, jamais les personnes) et ne colle jamais le lien d'invitation d'un groupe WhatsApp.
