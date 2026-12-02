---
name: Dreadcast Simulator
description: Atelier de build pour Dreadcast, un banc d'essai sombre où l'on teste un personnage avant de dépenser.
colors:
  canvas: '#080b0d'
  surface-base: '#0d1216'
  surface-raised: '#12191e'
  surface-sunken: '#080c0f'
  surface-interactive: '#172129'
  border-subtle: '#1e2b33'
  border-strong: '#2e414b'
  text-primary: '#ecf8fa'
  text-secondary: '#93a8b1'
  text-disabled: '#63747c'
  action-primary: '#20c9e8'
  action-primary-strong: '#53e4fc'
  action-primary-muted: 'rgb(32 201 232 / 16%)'
  status-info: '#61a9ff'
  status-success: '#36d796'
  status-warning: '#ffbf52'
  status-danger: '#ff6b75'
  focus-ring: '#8eeeff'
  canvas-light: '#edf4f5'
  surface-base-light: '#f8fcfc'
  surface-raised-light: '#ffffff'
  surface-sunken-light: '#e3edef'
  surface-interactive-light: '#d9eef2'
  border-subtle-light: '#c6d6da'
  border-strong-light: '#91adb4'
  text-primary-light: '#102126'
  text-secondary-light: '#506970'
  text-disabled-light: '#778e94'
  action-primary-light: '#007f96'
  action-primary-strong-light: '#00687c'
  action-primary-muted-light: 'rgb(0 127 150 / 12%)'
  status-info-light: '#1469bd'
  status-success-light: '#087a52'
  status-warning-light: '#a75a00'
  status-danger-light: '#bf3040'
  focus-ring-light: '#005f74'
typography:
  display:
    fontFamily: 'Chakra Petch, Segoe UI, sans-serif'
    fontSize: '30px'
    fontWeight: 700
    lineHeight: 1.05
  headline:
    fontFamily: 'Chakra Petch, Segoe UI, sans-serif'
    fontSize: '22px'
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: 'Chakra Petch, Segoe UI, sans-serif'
    fontSize: '18px'
    fontWeight: 700
    lineHeight: 1.2
  body-lead:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '13px'
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 600
    lineHeight: 1
  label-control:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 600
    lineHeight: 1
    letterSpacing: '0.08em'
  label:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: '0.08em'
  data:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 600
    lineHeight: 1.2
  data-micro:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '12px'
    fontWeight: 600
    lineHeight: 1.1
    fontFeature: 'tnum'
rounded:
  none: '0px'
  sm: '4px'
  md: '8px'
  pill: '999px'
spacing:
  space-1: '4px'
  space-2: '8px'
  space-3: '12px'
  space-4: '16px'
  space-5: '24px'
  space-6: '32px'
components:
  button-primary:
    backgroundColor: '{colors.action-primary}'
    textColor: '{colors.canvas}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    height: '40px'
  button-primary-hover:
    backgroundColor: '{colors.action-primary-strong}'
  button-secondary:
    backgroundColor: '{colors.surface-base}'
    textColor: '{colors.text-primary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 14px'
    height: '40px'
  button-secondary-hover:
    backgroundColor: '{colors.surface-interactive}'
  button-icon:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    rounded: '{rounded.sm}'
    size: '40px'
  button-icon-primary:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
    rounded: '{rounded.sm}'
    size: '40px'
  input:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-primary}'
    typography: '{typography.body-lead}'
    rounded: '{rounded.sm}'
    padding: '0 8px'
    height: '40px'
  tab:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.data}'
    rounded: '{rounded.sm}'
    height: '32px'
  tab-active:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
  chip:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.data}'
    rounded: '{rounded.sm}'
    padding: '0 6px'
    height: '24px'
  chip-active:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
  nav-link:
    textColor: '{colors.text-secondary}'
    typography: '{typography.label-control}'
    rounded: '{rounded.sm}'
    padding: '6px 12px'
  nav-link-active:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
  panel:
    backgroundColor: '{colors.surface-base}'
    rounded: '{rounded.none}'
    padding: '12px'
  card:
    backgroundColor: '{colors.surface-raised}'
    rounded: '{rounded.sm}'
    padding: '12px'
  badge:
    textColor: '{colors.text-secondary}'
    typography: '{typography.data}'
    rounded: '{rounded.pill}'
    padding: '3px 8px'
  stat-effect-positive:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.status-success}'
    typography: '{typography.data-micro}'
    rounded: '{rounded.sm}'
    padding: '2px 4px'
  stat-effect-negative:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.status-danger}'
    typography: '{typography.data-micro}'
    rounded: '{rounded.sm}'
    padding: '2px 4px'
---

# Design System: Dreadcast Simulator

## Overview

**Creative North Star: "Le Banc d'essai"**

L'interface est un banc de test d'ingénieur, posé dans la nuit cyberpunk de Dreadcast. Le fond est un plan quadrillé (lignes cyan à 3 % tous les 32px sur la Nuit carbone), les panneaux sont des plateaux d'instrument aux bords francs, et chaque chiffre s'affiche en police mono, comme sur un relevé de mesure. On y pose un équipement, on lit le résultat, on recommence : le décor sert la mesure, il ne la concurrence pas.

L'ambiance est technique et précise, nocturne et cyberpunk, sobre et retenue. Le néon existe, mais il est rare : le Cyan néon marque ce qui agit ou ce qui est actif, et rien d'autre. Les couleurs de statut portent un sens (gain, perte, alerte, information) et ne servent jamais d'ornement. Le thème clair reprend exactement les mêmes rôles sur un papier bleuté ; il suit la préférence du système et se bascule à la main.

Les commandes sont tactiles : elles répondent nettement au survol et au clic, par une bordure qui passe au cyan, une lueur, parfois un léger soulèvement. Au repos, tout reste calme et plat.

**Key Characteristics:**

- Fond quadrillé façon plan, panneaux carrés bordés d'un trait de 1px.
- Deux voix typographiques : Chakra Petch pour les titres, IBM Plex Mono pour tout le reste, données comprises.
- Un seul accent, le Cyan néon, réservé à l'action et à l'état actif.
- La lueur signale un état, jamais une décoration permanente.
- Libellés courts en capitales espacées pour nommer les zones et les emplacements.
- Deux thèmes, sombre et clair, aux rôles identiques.

## Colors

Une palette de nuit bleutée, presque monochrome, traversée par un seul néon cyan et quatre couleurs de statut au sens strict.

### Primary

- **Cyan néon** (#20c9e8 en sombre, #007f96 en clair) : boutons principaux, bordure et texte des éléments actifs (onglet, filtre, emplacement sélectionné, lien de navigation courant), sur-titres des panneaux, marque « DS ». Sa version renforcée (#53e4fc, #00687c en clair) colore le texte sur fond cyan atténué et le survol du bouton principal ; sa version atténuée (cyan à 16 %, 12 % en clair) remplit le fond des éléments actifs.

### Secondary

- **Bleu information** (#61a9ff, #1469bd en clair) : messages d'information, badges des spécialisations à distance (tireur, furtif).
- **Vert gain** (#36d796, #087a52 en clair) : bonus de statistique, succès, badges des spécialisations de soin (médecin, soutien).
- **Ambre alerte** (#ffbf52, #a75a00 en clair) : avertissements, accès réservé, prérequis à surveiller.
- **Rouge perte** (#ff6b75, #bf3040 en clair) : malus de statistique, erreurs, suppression, prérequis non remplis, badges des spécialisations de mêlée (combattant au corps à corps, tank).

### Neutral

- **Nuit carbone** (#080b0d, #edf4f5 en clair) : fond de l'application, sous la grille.
- **Plateau** (#0d1216) : fond des grands panneaux (catalogue, poste d'équipement, inspecteur), mêlé à 92 % au fond pour laisser deviner la grille.
- **Plateau surélevé** (#12191e) : cartes, en-têtes de panneau, menus, info-bulles.
- **Creux** (#080c0f) : intérieur des champs, onglets, filtres, emplacements et pastilles de statistique : tout ce qu'on remplit ou qu'on choisit.
- **Plateau actif** (#172129) : fond de survol des liens et des éléments de menu.
- **Trait discret** (#1e2b33) et **Trait marqué** (#2e414b) : bordures des panneaux et séparateurs pour le premier, bordures des champs et des boutons pour le second.
- **Texte clair** (#ecf8fa), **Texte secondaire** (#93a8b1), **Texte éteint** (#63747c) : contenu, libellés et métadonnées, éléments désactivés.
- **Anneau de focus** (#8eeeff, #005f74 en clair) : contour de 2px autour de l'élément focalisé au clavier.

### Named Rules

**La Règle du néon unique.** Le Cyan néon est le seul accent. Il désigne ce qui agit ou ce qui est actif ; un élément cyan qui ne réagit pas au clic est une erreur.

**La Règle du statut qui veut dire quelque chose.** Vert, rouge, ambre et bleu ne servent qu'à porter un sens : gain, perte, alerte, information, ou la famille d'une spécialisation. Jamais pour décorer ni pour distinguer deux éléments neutres.

**La Règle des deux thèmes.** Toute couleur passe par un rôle (`--surface-raised`, `--status-danger`…) défini pour le sombre et pour le clair. Une valeur codée en dur casse le thème clair.

## Typography

**Display Font:** Chakra Petch 600 et 700 (repli Segoe UI, sans-serif)
**Body Font:** IBM Plex Mono 400 et 600 (repli Consolas, monospace)
**Label/Mono Font:** IBM Plex Mono, la même police pour le texte et les données

**Character:** Chakra Petch, aux angles coupés, donne aux titres leur côté machine. IBM Plex Mono porte tout le reste, même les paragraphes : l'interface se lit comme un relevé où chaque chiffre tombe à sa place.

### Hierarchy

- **Display** (700, 30px, 1.05) : titre d'une page entière (Communauté ; 28px pour la connexion, la fiche d'un build et les pages d'erreur, 34px pour l'abonnement). Sur téléphone, il descend d'un cran : 22px (30px pour l'abonnement).
- **Headline** (700, 22px, 1) : titre des grands panneaux de l'atelier (« Catalogue », « Poste d'équipement »).
- **Title** (700, 18px, 1.2) : titres de section, nom de la marque dans l'en-tête, titres des cartes de build (17px).
- **Body lead** (400, 13px, 1.5) : sous-titres et paragraphes d'introduction, limités à 72 caractères par ligne ; c'est aussi la taille du texte saisi dans les champs.
- **Body** (400, 12px, 1.5) : messages, états vides, erreurs, texte courant des panneaux.
- **Button** (600, 12px, 1) : libellés des boutons ; 700 sur le bouton principal.
- **Label control** (600, 12px, 0.08em, capitales) : liens de navigation, statut de l'en-tête.
- **Label** (600, 12px, 0.08em, capitales) : sur-titres en cyan au-dessus des titres (« INVENTAIRE DISPONIBLE », « BUILD ACTIF »), noms des emplacements (« TÊTE », « MAIN GAUCHE »), légendes de filtres.
- **Data** (600, 12px, 1.2) : filtres, onglets, compteurs, badges, métadonnées compactes.
- **Data micro** (600, 12px, chiffres tabulaires) : pastilles d'effets de statistique (« FOR +8 », « RES -5 »).

### Named Rules

**La Règle des deux voix.** Chakra Petch ne sert qu'aux titres et à la marque, toujours en 700. Tout le reste, paragraphes compris, est en IBM Plex Mono.

**La Règle du chiffre aligné.** Une valeur qui se compare à une autre (statistiques, effets, compteurs) s'écrit en chiffres tabulaires.

**La Règle de l'étiquette.** Une zone ou un emplacement se nomme par un libellé court en capitales espacées, en cyan quand il surmonte un titre, en gris secondaire sinon.

## Layout

L'application tient dans la hauteur de l'écran (`100dvh`) : un en-tête, une zone de contenu qui défile, un pied de page. Le contenu est limité à 1800px de large et centré, avec une marge intérieure fluide (de 12px à 24px selon la largeur). Le fond quadrillé occupe toute la fenêtre.

**L'atelier** est une table à trois colonnes séparées de 16px : le catalogue (248 à 300px), le poste d'équipement (le reste), l'inspecteur avec profil et statistiques (280 à 320px). Sous 1280px, l'inspecteur passe sous les deux autres colonnes ; sous 900px, tout s'empile en une colonne et les panneaux reprennent leur hauteur naturelle. Les emplacements d'équipement s'adaptent aussi à la **hauteur** de l'écran : sous 900px, puis 800px et 740px de haut, l'image rétrécit (40, 32, puis 24px), les marges se resserrent et les effets cèdent la place avant le nom de l'objet.

**La Communauté** est limitée à 1400px : une colonne de filtres (240 à 300px) et une grille de cartes de 260px minimum, qui passe en une colonne sur mobile.

**Rythme :** une échelle de 4px (4, 8, 12, 16, 24, 32px). Les écarts internes des commandes et des pastilles descendent à 3 à 6px ; l'espacement entre panneaux reste 16px.

**Points de rupture :** 640px (l'en-tête passe sur deux lignes, la navigation au centre), 768px (fenêtres modales en plein écran), 900px (l'atelier s'empile), 1199px et 1280px (tablette).

## Elevation & Depth

Le système est plat au repos, avec un relief tonal et une lueur d'état. La profondeur vient d'abord de l'empilement des fonds (Nuit carbone, Plateau, Plateau surélevé, Creux) et des traits de 1px. Deux ombres ambiantes très douces décollent les panneaux et les surfaces flottantes ; la lueur cyan, elle, ne paraît que pour signaler un état.

### Shadow Vocabulary

- **Ambiante basse** (`box-shadow: 0 8px 24px rgb(0 0 0 / 22%)`) : grands panneaux de l'atelier et du catalogue.
- **Ambiante haute** (`box-shadow: 0 18px 48px rgb(0 0 0 / 38%)`) : surfaces flottantes : menus, info-bulles, panneau de connexion.
- **Lueur cyan** (`box-shadow: 0 0 0 1px rgb(32 201 232 / 28%), 0 0 24px rgb(32 201 232 / 14%)`) : élément actif ou survolé : onglet de navigation courant, emplacement sélectionné, zone de dépôt survolée, objet en cours de glisser, bouton au survol, carte de build au survol, marque « DS ».
- **En-tête vitré** (`box-shadow: 0 8px 30px rgb(0 0 0 / 18%)` avec un flou d'arrière-plan de 12px) : l'en-tête, seule surface translucide.

### Named Rules

**La Règle lueur = état.** La lueur cyan signale un état (actif, survol, dépôt possible), jamais une décoration permanente. La marque « DS » est la seule exception.

**La Règle du repos plat.** Au repos, une surface ne se distingue que par son fond et son trait. Le soulèvement (-2px) est une réponse au survol, réservé aux cartes et aux boutons secondaires.

## Shapes

Les formes sont des instruments : des rectangles nets, aux coins à peine adoucis. Les grands panneaux sont parfaitement carrés (0px) et bordés d'un trait de 1px ; les commandes, les cartes et les pastilles prennent un coin de 4px ; seules les fenêtres modales et l'écran d'erreur montent à 8px. La pilule (999px) est réservée aux badges de la Communauté (spécialisation, « Mon build », favoris) et à l'interrupteur de thème.

Le trait pointillé dit « vide » : emplacement sans équipement, seconde main occupée par une arme à deux mains (en plus grisée et estompée), bouton d'ajout d'un nouveau build. Un trait vertical de 2px sur le bord gauche marque les bandeaux d'en-tête de page (Communauté, fiche d'un build, abonnement) et les messages (cyan pour l'introduction, ambre pour un accès réservé, rouge pour une erreur, vert pour un abonnement actif, gris marqué pour les notes listées).

**La Règle du pointillé.** Un trait pointillé signifie un emplacement vide ou indisponible. Il ne sert jamais d'ornement.

## Components

### Buttons

Des commandes tactiles : bord net, réponse franche au survol.

- **Shape:** coins de 4px, hauteur de 40px (32px pour les petits, 48px pour les grands).
- **Primary:** fond Cyan néon plein, texte Nuit carbone en 700, 12px. Utilisé pour l'action décisive d'un formulaire (se connecter).
- **Hover / Focus:** le principal passe au cyan renforcé ; le secondaire prend un trait cyan, le fond Plateau actif, se soulève de 2px et s'entoure de la lueur. Le focus clavier dessine l'anneau de 2px, décalé de 2px.
- **Secondary:** fond Plateau, trait marqué, texte clair (« Connexion », « Compte »), avec un menu déroulant sur Plateau surélevé et ombre ambiante haute.
- **Icon:** carré de 40px, fond Creux, trait marqué, icône de 18px en gris secondaire, cyan au survol. Variante principale sur fond cyan atténué ; variante « muted » en pointillé ; variante alerte en ambre avec un curseur d'aide. Désactivé : opacité 40 %.

### Chips

- **Style:** fond Creux, trait discret, texte gris en Data (10px), coins de 4px, 24 à 28px de haut. Servent de filtres (emplacement, spécialisation, statistique, race, arme).
- **State:** survol = trait cyan et texte clair ; sélectionné (`aria-pressed`) = trait cyan, fond cyan atténué, texte cyan renforcé ; désactivé = opacité 45 %.

### Cards / Containers

- **Corner Style:** 0px pour les panneaux, 4px pour les cartes.
- **Background:** Plateau pour les panneaux (mêlé à 92 % au fond), Plateau surélevé pour les cartes et les en-têtes de panneau.
- **Shadow Strategy:** ambiante basse pour les panneaux ; lueur cyan au survol des cartes (voir Elevation & Depth).
- **Border:** trait discret de 1px, cyan au survol ou au focus.
- **Internal Padding:** 12px (en-tête de panneau 12px × 16px, panneau de connexion 24px).

### Inputs / Fields

- **Style:** fond Creux, trait marqué de 1px, coins de 4px, 40px de haut, 8px de marge horizontale, texte de 13px. Libellé au-dessus en capitales de 11px gris.
- **Focus:** anneau de focus de 2px (cyan clair en sombre, pétrole foncé en clair).
- **Error / Disabled:** message d'erreur en Rouge perte de 12px sous le champ ; désactivé à 55 % d'opacité.

### Navigation

Un sélecteur segmenté au centre de l'en-tête : un rail sur fond Creux bordé d'un trait discret, deux liens en Label control (« ATELIER », « COMMUNAUTÉ »). Survol : texte clair sur Plateau actif. Lien courant : texte cyan renforcé, fond cyan atténué, lueur. Sous 640px, la navigation passe sur sa propre ligne, centrée.

### Emplacement d'équipement (signature)

L'unité de base de l'atelier. Un libellé en capitales (« TÊTE ») surmonte une fiche en Creux : image de l'objet (40px), nom en 600 13px, technologie et intégrité en 10px, puis la ligne des kits avec sa jauge et le bouton de retrait, et les pastilles d'effets. États : sélectionné = trait cyan, fond cyan à 7 %, lueur et libellé cyan ; zone de dépôt valide = trait cyan, et fond cyan à 16 % avec lueur au survol ; dépôt impossible pendant un glisser = opacité 38 % en niveaux de gris ; prérequis non remplis = trait Rouge perte ; vide = fiche en pointillé.

### Pastilles d'effets (signature)

La lecture rapide d'un objet : une rangée de micro-pastilles (« FOR +8 », « AGI +7 », « RES -5 ») en Data micro à chiffres tabulaires, fond Creux, coins de 4px. Un gain prend le texte Vert gain et un trait vert à 40 % ; une perte, le Rouge perte. Les effets en surplus passent dans l'info-bulle plutôt que sur une ligne de plus.

## Do's and Don'ts

### Do:

- **Do** réserver le Cyan néon (#20c9e8) à ce qui agit ou est actif : bouton, onglet, filtre ou emplacement sélectionné, lien courant.
- **Do** passer par les rôles de `src/styles/theme.css` (`--surface-raised`, `--status-success`…) pour que le thème clair suive sans retouche.
- **Do** écrire les titres en Chakra Petch 700 et tout le reste en IBM Plex Mono, chiffres tabulaires pour les valeurs comparables.
- **Do** nommer les zones et les emplacements par un libellé court en capitales espacées (10px, 0.1em).
- **Do** signaler un état par la lueur cyan (`--glow-primary`) et le trait cyan, et le retirer au retour au repos.
- **Do** garder les grands panneaux carrés et bordés de 1px, les commandes à 4px de coin.
- **Do** dessiner en pointillé ce qui est vide ou indisponible.
- **Do** laisser les effets et les détails céder la place avant le nom de l'objet quand l'écran manque de hauteur.

### Don't:

- **Don't** utiliser le cyan ou une couleur de statut comme décoration, fond de section ou couleur de distinction neutre.
- **Don't** laisser une lueur permanente sur un élément qui n'est ni actif ni survolé (seule la marque « DS » en a une).
- **Don't** mettre Chakra Petch dans un paragraphe, un libellé ou une donnée.
- **Don't** coder une couleur en dur dans un module CSS : elle casserait le thème clair.
- **Don't** arrondir un grand panneau ou donner une forme de pilule à une commande de l'atelier : la pilule reste aux badges de la Communauté et à l'interrupteur de thème.
- **Don't** utiliser le pointillé comme ornement.
