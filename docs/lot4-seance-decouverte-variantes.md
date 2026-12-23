# Lot 4 — séance découverte : deux formulations prêtes

> **DÉCIDÉ LE 2026-12-23** (réponse de l'assureur) : la première séance se fait
> **sans adhésion, mais sans la couverture de l'assurance du club**. Ni la
> variante A ni la B ci-dessous telles quelles : la promesse de découverte reste,
> et l'absence de couverture est dite partout (accueil, /le-club, /adherer,
> « Première fois ? », bloc avant chaque bouton Luma). Ce document reste pour
> l'historique.

> Préparé le 2026-12-23. **Rien n'est appliqué** : l'assureur du club est
> interrogé cette semaine, et l'accueil, /le-club et /adherer ne changent pas
> avant sa réponse. Le jour venu, appliquer UNE des deux variantes aux quatre
> endroits listés.
>
> Pendant ce temps, le bloc qui précède chaque bouton Luma (fiches de sortie)
> dit seulement : « L'adhésion au club est obligatoire pour participer. 1 €,
> ça t'assure à l'année. » — rien sur l'essai, dans un sens ni dans l'autre.

## Les quatre endroits concernés

| # | Fichier | Texte actuel |
|---|---|---|
| 1 | `app/club/[slug]/page.tsx` (section adhésion de l'accueil) | « La première séance est une découverte : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux. Ensuite, l'adhésion est de 1 € pour l'année. » |
| 2 | `app/club/[slug]/page.tsx` (description pour Google) | « … Toutes les allures. Première séance découverte, puis 1 € pour l'année. » |
| 3 | `app/club/[slug]/le-club/page.tsx` | « La première fois, tu viens en découverte : rien à payer, rien à signer. Ensuite, l'adhésion devient obligatoire — 1 € pour l'année, le temps d'être couvert par l'assurance du club. Les sorties, elles, restent gratuites. » |
| 4 | `app/club/[slug]/adherer/page.tsx` (titre, chapô, description) | « Une séance pour voir, puis 1 € pour l'année » · « La première fois, tu viens en découverte : rien à payer, rien à signer. Si tu reviens, l'adhésion devient obligatoire — 1 € pour toute l'année. » |

## Variante A — l'assureur couvre une séance d'essai

La promesse reste ; on ajoute ce qui la rend vraie.

1. Accueil : « La première séance est une découverte, couverte par l'assurance du club : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux. Ensuite, l'adhésion est de 1 € pour l'année — 1 €, ça t'assure à l'année. »
2. Google : « … Toutes les allures. Première séance découverte, puis 1 € pour l'année, assurance comprise. »
3. Le club : « La première fois, tu viens en découverte : rien à payer, rien à signer, et l'assurance du club te couvre déjà. Ensuite, l'adhésion devient obligatoire — 1 €, ça t'assure à l'année. Les sorties, elles, restent gratuites. »
4. Adhérer — titre inchangé : « Une séance pour voir, puis 1 € pour l'année ». Chapô : « La première fois, tu viens en découverte : rien à payer, rien à signer, l'assurance du club te couvre. Si tu reviens, l'adhésion devient obligatoire — 1 €, ça t'assure à l'année. »

Et le bloc des fiches devient : « L'adhésion au club est obligatoire à partir de ta deuxième sortie. 1 €, ça t'assure à l'année. » — **seulement si** l'assureur confirme la couverture de la séance d'essai **et** son périmètre (une seule séance ? toutes les activités ?).

## Variante B — l'assureur ne couvre pas d'essai

L'adhésion vient dès la première fois ; on garde l'accueil chaleureux sans la promesse.

1. Accueil : « Tu ne connais personne la première fois, c'est normal : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux. Il faut juste être adhérent — 1 €, ça t'assure à l'année. »
2. Google : « … Toutes les allures. Adhésion 1 € pour l'année, assurance comprise. »
3. Le club : « Pour venir, même la première fois, il faut être adhérent : 1 €, ça t'assure à l'année. C'est l'assurance du club qui rend l'adhésion obligatoire, pas un besoin de financement. Les sorties, elles, restent gratuites. »
4. Adhérer — titre : « 1 €, ça t'assure à l'année ». Chapô : « L'adhésion est obligatoire dès ta première sortie : c'est elle qui te couvre par l'assurance du club. 1 € pour toute l'année, sur HelloAsso. »

Le bloc des fiches ne change pas.

## À vérifier en appliquant

- Les métadonnées (`description`) des pages, reprises dans Google et dans les
  aperçus WhatsApp : elles portent aussi la promesse.
- La page « Première fois » du lot 4 : l'adhésion et l'assurance en tête,
  formulées selon la variante retenue.
