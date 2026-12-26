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
  text-disabled: '#7a8b93'
  action-primary: '#20c9e8'
  action-primary-strong: '#53e4fc'
  action-primary-muted: 'rgb(32 201 232 / 16%)'
  status-info: '#61a9ff'
  status-success: '#36d796'
  status-warning: '#ffbf52'
  status-danger: '#ff6b75'
  focus-ring: '#8eeeff'
  silhouette: 'oklch(64.9% 0.1677 255.26)'
  canvas-light: '#edf4f5'
  surface-base-light: '#f8fcfc'
  surface-raised-light: '#ffffff'
  surface-sunken-light: '#e3edef'
  surface-interactive-light: '#d9eef2'
  border-subtle-light: '#c6d6da'
  border-strong-light: '#91adb4'
  text-primary-light: '#102126'
  text-secondary-light: '#506970'
  text-disabled-light: '#566b71'
  action-primary-light: '#007084'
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
  subhead:
    fontFamily: 'Chakra Petch, Segoe UI, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.8125rem'
    fontWeight: 400
    lineHeight: 1.5
  ui-strong:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.8125rem'
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: 'tnum'
  button:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.75rem'
    fontWeight: 600
    lineHeight: 1
  label:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.75rem'
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: '0.08em'
  caption:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.5
  data:
    fontFamily: 'IBM Plex Mono, Consolas, monospace'
    fontSize: '0.75rem'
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
    padding: '0 12px'
    height: '40px'
  button-primary-soft:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '32px'
  button-secondary:
    backgroundColor: '{colors.surface-base}'
    textColor: '{colors.text-primary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 14px'
    height: '40px'
  button-secondary-hover:
    backgroundColor: '{colors.surface-interactive}'
  button-compact:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-primary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '32px'
  button-compact-hover:
    backgroundColor: '{colors.surface-interactive}'
  button-danger:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.status-danger}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '32px'
  button-danger-solid:
    backgroundColor: '{colors.status-danger}'
    textColor: '{colors.surface-base}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '40px'
  button-action:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '40px'
  button-action-primary:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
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
    typography: '{typography.ui}'
    rounded: '{rounded.sm}'
    padding: '0 8px'
    height: '40px'
  input-compact:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-primary}'
    typography: '{typography.caption}'
    rounded: '{rounded.sm}'
    padding: '0 8px'
    height: '32px'
  select-sort:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 8px'
    height: '28px'
  tab:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    height: '32px'
  tab-active:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
  chip:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '0 6px'
    height: '24px'
  chip-active:
    backgroundColor: '{colors.action-primary-muted}'
    textColor: '{colors.action-primary-strong}'
  chip-community:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.pill}'
    padding: '4px 8px'
  nav-link:
    textColor: '{colors.text-secondary}'
    typography: '{typography.label}'
    rounded: '{rounded.sm}'
    padding: '0 12px'
    height: '32px'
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
  modal:
    backgroundColor: '{colors.surface-raised}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.md}'
    width: '640px'
  popover:
    backgroundColor: '{colors.surface-raised}'
    textColor: '{colors.text-primary}'
    typography: '{typography.body}'
    rounded: '{rounded.sm}'
    padding: '12px'
    width: '22rem'
  badge-equipped:
    backgroundColor: '{colors.action-primary}'
    textColor: '{colors.surface-base}'
    typography: '{typography.button}'
    rounded: '{rounded.sm}'
    padding: '2px 4px'
  badge:
    textColor: '{colors.text-secondary}'
    typography: '{typography.button}'
    rounded: '{rounded.pill}'
    padding: '3px 8px'
  stat-effect-positive:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.status-success}'
    typography: '{typography.data}'
    rounded: '{rounded.sm}'
    padding: '2px 3px'
  stat-effect-negative:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.status-danger}'
    typography: '{typography.data}'
    rounded: '{rounded.sm}'
    padding: '2px 3px'
---

# Design System: Dreadcast Simulator

## Overview

**Creative North Star: "Le Banc d'essai"**

L'interface est un banc de test d'ingénieur, posé dans la nuit cyberpunk de Dreadcast. Le fond est un plan quadrillé (lignes cyan à 3 % tous les 32px sur la Nuit carbone), les panneaux sont des plateaux d'instrument aux bords francs, et chaque chiffre s'affiche en police mono, comme sur un relevé de mesure. On y pose un équipement, on lit le résultat, on recommence : le décor sert la mesure, il ne la concurrence pas.

L'ambiance est technique et précise, nocturne et cyberpunk, sobre et retenue. Le néon existe, mais il est rare : le Cyan néon marque ce qui agit ou ce qui est actif, et rien d'autre. Les couleurs de statut portent un sens (gain, perte, alerte, information) et ne servent jamais d'ornement. Le thème clair reprend exactement les mêmes rôles sur un papier bleuté ; il suit la préférence du système et se bascule à la main.

Les commandes sont tactiles : elles répondent nettement au survol et au clic, par une bordure qui passe au cyan, une lueur, parfois un léger soulèvement. Au repos, tout reste calme et plat. Le mouvement est bref (0,12s pour les états, 150ms pour les fenêtres et les bulles) ; seules les valeurs de statistique qui changent ont droit à un battement plus long, et toute animation tombe à 1ms quand le système demande moins de mouvement.

**Key Characteristics:**

- Fond quadrillé façon plan, panneaux carrés bordés d'un trait de 1px.
- Deux voix typographiques : Chakra Petch pour les titres, IBM Plex Mono pour tout le reste, données comprises.
- Une interface dense mais lisible : rien ne descend sous 12px.
- Un seul accent, le Cyan néon, réservé à l'action et à l'état actif.
- La lueur signale un état, jamais une décoration permanente.
- Libellés courts en capitales espacées pour nommer les zones et les emplacements.
- Deux thèmes, sombre et clair, aux rôles identiques.

## Colors

Une palette de nuit bleutée, presque monochrome, traversée par un seul néon cyan et quatre couleurs de statut au sens strict.

### Primary

- **Cyan néon** (#20c9e8 en sombre, #007084 en clair, assombri pour tenir 4,5:1 en texte de 12px) : bouton principal plein, bordure et texte des éléments actifs (onglet, filtre, emplacement sélectionné, lien de navigation courant), sur-titres des panneaux et des groupes de statistiques, trait gauche des en-têtes de page, marque « DS ». Sa version renforcée (#53e4fc, #00687c en clair) colore le texte sur fond cyan atténué ; sa version atténuée (cyan à 16 %, 12 % en clair) remplit le fond des éléments actifs et des boutons principaux discrets.

### Secondary

- **Bleu information** (#61a9ff, #1469bd en clair) : messages d'information, badges des spécialisations à distance (tireur, furtif).
- **Vert gain** (#36d796, #087a52 en clair) : bonus de statistique et hausse d'une valeur (y compris l'aperçu de comparaison d'une carte du catalogue), succès, abonnement actif, offre la plus avantageuse, badges des spécialisations de soin (médecin, soutien).
- **Ambre alerte** (#ffbf52, #a75a00 en clair) : avertissements, accès réservé (cadre pointillé ambre), prérequis à surveiller, version de build dépassée, publication impossible. Jamais pour la tech libre d'un équipement : au-delà de 40 points, elle reste neutre et se dit « tech inutilisée ».
- **Rouge perte** (#ff6b75, #bf3040 en clair) : malus de statistique et baisse d'une valeur, erreurs, suppression (bouton rouge plein pour confirmer une révocation), prérequis non remplis, badges des spécialisations de mêlée (combattant au corps à corps, tank).

### Tertiary

- **Bleu silhouette** (oklch 64.9 % 0.1677 255.26, environ #3e8ff2) : remplissage et lueur de la silhouette du personnage dans l'inspecteur, identique dans les deux thèmes. Une illustration, pas un accent : il ne colore aucune commande.

### Neutral

- **Nuit carbone** (#080b0d, #edf4f5 en clair) : fond de l'application, sous la grille.
- **Plateau** (#0d1216) : fond des grands panneaux (catalogue, poste d'équipement, inspecteur), mêlé à 92 % au fond pour laisser deviner la grille.
- **Plateau surélevé** (#12191e) : cartes, panneaux de la Communauté et de l'administration, en-têtes de page, fenêtres, menus, info-bulles.
- **Creux** (#080c0f) : intérieur des champs, onglets, filtres, emplacements et pastilles de statistique : tout ce qu'on remplit ou qu'on choisit.
- **Plateau actif** (#172129) : fond de survol des boutons, des liens et des éléments de menu.
- **Trait discret** (#1e2b33) et **Trait marqué** (#2e414b) : bordures des panneaux, des filtres et des champs compacts pour le premier ; bordures des champs, des boutons et des fenêtres pour le second.
- **Texte clair** (#ecf8fa), **Texte secondaire** (#93a8b1), **Texte éteint** (#7a8b93, #566b71 en clair) : contenu ; libellés et métadonnées ; dates, états vides, textes indicatifs des champs. Même le texte éteint garde un contraste de 4,5:1 sur chaque surface.
- **Anneau de focus** (#8eeeff, #005f74 en clair) : contour de 2px autour de l'élément focalisé au clavier.

### Named Rules

**La Règle du néon unique.** Le Cyan néon est le seul accent. Il désigne ce qui agit ou ce qui est actif ; un élément cyan qui ne réagit pas au clic est une erreur. Les sur-titres en cyan sont la seule exception : ils nomment la zone que l'on manipule.

**La Règle du statut qui veut dire quelque chose.** Vert, rouge, ambre et bleu ne servent qu'à porter un sens : gain, perte, alerte, information, ou la famille d'une spécialisation. Jamais pour décorer ni pour distinguer deux éléments neutres.

**La Règle des deux thèmes.** Toute couleur passe par un rôle (`--surface-raised`, `--status-danger`…) défini pour le sombre et pour le clair. Une valeur codée en dur casse le thème clair.

## Typography

**Display Font:** Chakra Petch 600 et 700 (repli Segoe UI, sans-serif)
**Body Font:** IBM Plex Mono 400 et 600 (repli Consolas, monospace)
**Label/Mono Font:** IBM Plex Mono, la même police pour le texte et les données

**Character:** Chakra Petch, aux angles coupés, donne aux titres leur côté machine. IBM Plex Mono porte tout le reste, même les paragraphes : l'interface se lit comme un relevé où chaque chiffre tombe à sa place.

### Hierarchy

Trois tailles de texte (`--type-caption`, `--type-ui`, `--type-body`) et quelques tailles de titre en pixels.

- **Display** (700, 30px, 1.05) : titre d'une page entière (Communauté ; 28px pour la fiche d'un build et les pages d'erreur, 34px pour l'abonnement et l'administration). Sur téléphone, il descend d'un cran : 22px (30px pour l'abonnement).
- **Headline** (700, 22px, 1) : titre des grands panneaux de l'atelier (« Catalogue », « Poste d'équipement »).
- **Title** (700, 18px, 1.2) : titres de section et de fenêtre, nom de la marque dans l'en-tête, encadré « après l'achat » de l'abonnement. Variantes proches : 20px pour l'offre d'abonnement, 17px pour les cartes de build, 16px dans la fiche d'un build.
- **Subhead** (700, 14px, 1.3) : titre d'une bulle (Popover), intertitres de l'aide (étapes, glossaire) et des sections de la comparaison de builds. Seul le titre des filtres avancés de la Communauté descend à 13px.
- **Body** (400, 14px, 1.5) : texte courant des fenêtres et des pages d'erreur.
- **UI** (400, 13px, 1.5) : sous-titres et paragraphes d'introduction, limités à 70-72 caractères par ligne ; texte saisi dans les champs pleine taille.
- **UI strong** (600, 13px, 1.2, chiffres tabulaires) : nom d'un objet dans un emplacement, valeur d'une statistique, titre d'un panneau d'administration.
- **Button** (600, 12px, 1) : boutons, onglets, filtres, badges ; 700 sur les liens d'évitement.
- **Label** (600, 12px, 0.08em, capitales) : sur-titres (« INVENTAIRE DISPONIBLE », « BUILD ACTIF »), noms des emplacements (« TÊTE », « MAIN GAUCHE »), groupes de statistiques, légendes de filtres, liens de navigation, statut de l'en-tête. Les badges et compteurs se contentent de 0.04em, le rappel « IMPLANTS / TITRES » sous le poste de 0.06em. Après le nom d'une main, le côté (« · sa gauche ») repasse en minuscules 400 sans espacement.
- **Caption** (400, 12px, 1.5) : métadonnées, messages, états vides, erreurs, indications sous les champs, effet d'un implant sous son nom, raccourci « Ctrl+Z » du toast, traits d'une race sous son nom (« +5 FOR · −3 AGI », gains en vert, pertes en rouge, comparés à l'humain).
- **Data** (600, 12px, 1.1, chiffres tabulaires) : pastilles d'effets de statistique (« FOR +8 », « RES -5 »), écarts de valeur, compteur de builds (« 3/5 »), info-bulles.

### Named Rules

**La Règle des deux voix.** Chakra Petch ne sert qu'aux titres et à la marque, toujours en 700. Tout le reste, paragraphes compris, est en IBM Plex Mono.

**La Règle du plancher à 12px.** Aucun texte ne descend sous 12px (`--type-caption`). Quand la place manque, les capitales gardent leur espacement, et c'est la graisse et la couleur qui hiérarchisent, pas une taille plus petite.

**La Règle du chiffre aligné.** Une valeur qui se compare à une autre (statistiques, effets, compteurs) s'écrit en chiffres tabulaires.

**La Règle de l'étiquette.** Une zone ou un emplacement se nomme par un libellé court en capitales espacées, en cyan quand il surmonte un titre ou un groupe, en gris secondaire sinon.

## Layout

L'application tient dans la hauteur de l'écran (`100dvh`) sur ordinateur : un en-tête (marque, navigation, interrupteur de thème, bouton d'aide, compte), une zone de contenu qui défile, un pied de page avec les onglets de builds et les logos. Le contenu est limité à 1800px de large et centré, avec une marge intérieure fluide (de 12px à 24px selon la largeur). Le fond quadrillé occupe toute la fenêtre. Sous 900px, c'est la page entière qui défile, en-tête compris ; seul le pied de page reste en bas. Sur téléphone, ce pied collant ne garde que les onglets de builds (il disparaît sur les pages qui n'en ont pas) ; les logos attendent en fin de page, sous un trait discret. Sous 420px, la marque « DS » reste seule et le nom du compte est coupé à 16 caractères, pour que l'en-tête tienne sur une ligne.

**L'atelier** est une table à trois colonnes séparées de 16px : le catalogue (260 à 340px, assez large pour ses quatre onglets sur une ligne et deux colonnes de cartes), le poste d'équipement (le reste), l'inspecteur avec profil et statistiques (280 à 320px). Sous 1280px, l'inspecteur passe sous les deux autres colonnes (catalogue de 240 à 300px) ; sous 900px, l'atelier montre un panneau à la fois : une barre de trois vues (Catalogue, Poste avec le compte des emplacements équipés, Stats), segments de 44px en Chakra Petch capitales, se tient dans le pied collant au-dessus des onglets de builds, à portée du pouce. Toucher un emplacement ou ses kits ramène au catalogue. Sur téléphone, le catalogue n'affiche ni sur-titre ni titre (gardé pour les lecteurs d'écran), et le libellé « Emplacement » est porté par la liste déroulante : le premier écran va aux objets. La liste coule dans la page, sous une barre collante qui rappelle l'emplacement visé et le nombre d'objets (« TÊTE · 58 »), ou le dernier changement, avec le choix cartes/liste à droite (masquée pour les implants et les titres). En mode kits, la vue Poste de la barre du bas se nomme « Poste Kits ». Au premier passage, un bandeau de profil (genre et race) et l'aide de démarrage précèdent la liste ; le profil reste ensuite en tête de la vue Stats. Le catalogue se lit en cartes ou en liste (une ligne par objet, image de 40px à gauche, environ trois fois plus d'objets à l'écran) ; sa barre de filtres aligne « Filtres » (chevron dessiné qui pivote à l'ouverture), le tri et « Réinitialiser » sur une ligne, ce dernier seulement quand il y a quelque chose à réinitialiser ; les filtres ouverts ne prennent jamais plus d'un tiers de l'écran ; et le tri passe sur sa propre ligne quand le catalogue fait moins de 320px (requête de conteneur). La recherche ignore les accents et la casse (« epee » trouve « Épée ») et place d'abord les noms dont un mot commence par la saisie ; quand le même mot trouve aussi des objets sur d'autres emplacements, une ligne « Aussi sur Main gauche 9 · Secondaire 1 » en tête de grille y mène d'un clic. Le tri « bilan des points » classe les objets par la somme de leurs bonus et malus de statistiques, hors pourcentages. Sous le poste d'équipement, une ligne rappelle les implants et les titres installés, qui n'ont pas de place sur le poste, et ouvre l'onglet correspondant. Sur le poste, un emplacement équipé prend deux parts de hauteur, un vide une seule, et aucun n'est plus court que son contenu : sur un écran bas, le poste défile plutôt que de rogner la ligne des kits ou la corbeille. Les emplacements d'équipement s'adaptent aussi à la **hauteur** de l'écran : au-delà de 980px de haut, une seconde ligne d'effets ; sous 900px, puis 800px et 740px, l'image rétrécit (40, 32, puis 24px), les marges se resserrent et les détails puis les effets cèdent la place avant le nom de l'objet.

**La Communauté** est limitée à 1400px : une colonne de filtres (240 à 300px) et une grille de cartes de 260px minimum, qui passe en une colonne sur mobile. Un visiteur sans compte voit l'invitation à se connecter, puis « Les mieux notés » : le nombre de builds, de joueurs et de publications de la semaine, et les trois builds les mieux notés (version du jeu en cours d'abord), en cartes de la liste sans le nom de l'auteur ; une carte ouvre l'aperçu verrouillé d'un lien partagé. **L'administration des abonnements** tient en une colonne de 1180px de panneaux empilés, avec des champs en grille de 190px minimum.

**Rythme :** une échelle de 4px (4, 8, 12, 16, 24, 32px). Les écarts internes des commandes et des pastilles descendent à 2 à 6px ; l'espacement entre panneaux reste 16px, et 24px entre les blocs d'une page.

**Points de rupture :** 420px (la marque se réduit à « DS »), 560px (le glossaire de l'aide passe en une colonne), 640px (l'en-tête passe sur deux lignes avec la navigation au centre, les fenêtres en plein écran, les onglets de builds à 14 caractères, le pied de page réduit aux onglets), 768px (téléphone), 900px (l'atelier s'empile, la page défile), 1100px (poste d'équipement et râtelier de kits se resserrent), 1280px (l'inspecteur passe dessous).

## Elevation & Depth

Le système est plat au repos, avec un relief tonal et une lueur d'état. La profondeur vient d'abord de l'empilement des fonds (Nuit carbone, Plateau, Plateau surélevé, Creux) et des traits de 1px. Deux ombres ambiantes très douces décollent les panneaux et les surfaces flottantes ; la lueur cyan, elle, ne paraît que pour signaler un état. Le thème clair reprend les mêmes rôles avec des ombres teintées de pétrole, plus courtes et plus légères.

### Shadow Vocabulary

- **Ambiante basse** (`box-shadow: 0 8px 24px rgb(0 0 0 / 22%)`) : grands panneaux de l'atelier et du catalogue, bulles et info-bulles (Popover, Popin), toast d'annulation.
- **Ambiante haute** (`box-shadow: 0 18px 48px rgb(0 0 0 / 38%)`) : surfaces flottantes qui couvrent la page : fenêtres, menu du compte, page d'erreur, objet en cours de glisser.
- **Lueur cyan** (`box-shadow: 0 0 0 1px rgb(32 201 232 / 28%), 0 0 24px rgb(32 201 232 / 14%)`) : élément actif ou survolé : onglet de navigation courant, emplacement sélectionné, zone de dépôt survolée, carte du catalogue ou de build au survol, bouton au survol, marque « DS ».
- **En-tête vitré** (`box-shadow: 0 8px 30px rgb(0 0 0 / 18%)` avec un flou d'arrière-plan de 12px) : l'en-tête, seule surface translucide.

### Named Rules

**La Règle lueur = état.** La lueur cyan signale un état (actif, survol, dépôt possible), jamais une décoration permanente. La marque « DS » est la seule exception.

**La Règle du repos plat.** Au repos, une surface ne se distingue que par son fond et son trait. Le soulèvement (-2px) est une réponse au survol, réservé au bouton secondaire de l'en-tête.

## Shapes

Les formes sont des instruments : des rectangles nets, aux coins à peine adoucis. Les grands panneaux de l'atelier sont parfaitement carrés (0px) et bordés d'un trait de 1px ; les commandes, les cartes, les panneaux de la Communauté et de l'administration prennent un coin de 4px ; seules les fenêtres et l'écran d'erreur montent à 8px (et redeviennent carrées en plein écran sur téléphone). La pilule (999px) appartient à la Communauté (filtres, badges de spécialisation et de version, favoris, étiquettes des avis), au badge « meilleure offre » de l'abonnement, à l'interrupteur de thème et à la jauge du budget de kits.

Le trait pointillé dit « vide » ou « indisponible » : emplacement sans équipement, seconde main occupée par une arme à deux mains (en plus grisée et estompée), objet du catalogue indisponible pour une raison affichée, bouton d'ajout d'un nouveau build, bouton icône en retrait. Un trait vertical cyan de 2px sur le bord gauche marque les bandeaux d'en-tête de page (Communauté, fiche d'un build, abonnement, administration), et eux seuls. Les messages portent un cadre complet de 1px aux coins de 4px, teinté par leur sens : cyan à 40 % sur fond cyan atténué pour l'aide de démarrage, rouge à 50 % sur fond rouge à 8 % pour une erreur, vert à 50 % pour un abonnement actif, trait discret pour les avis listés, pointillé ambre pour un accès réservé (indisponible, donc pointillé).

**La Règle du pointillé.** Un trait pointillé signifie un emplacement vide ou indisponible (y compris une action verrouillée pour un non-abonné). Il ne sert jamais d'ornement.

**La Règle du cadre entier.** Un message se signale par un cadre complet teinté, jamais par un liseré coloré sur un seul côté. Le trait gauche de 2px reste propre aux bandeaux d'en-tête de page.

## Components

### Buttons

Des commandes tactiles : bord net, réponse franche au survol.

- **Shape:** coins de 4px, hauteur de 40px dans l'en-tête et l'administration, 32px dans la Communauté et les barres d'outils (48px pour les grands).
- **Primary:** fond Cyan néon plein, texte Nuit carbone en 600, 12px. Réservé à l'action décisive d'une page : accorder un abonnement, revenir à l'accueil depuis une page d'erreur, liens d'évitement au clavier.
- **Primary soft:** trait cyan, fond cyan atténué, texte cyan renforcé ; la lueur au survol. L'action principale d'une fenêtre ou d'un panneau de la Communauté (publier, envoyer un avis, appliquer les filtres avancés, s'abonner depuis un accès réservé), ainsi qu'« Annuler » après un retrait et le retour aux équipements depuis les kits d'un emplacement.
- **Hover / Focus:** les boutons prennent un trait cyan et le fond Plateau actif ; le secondaire de l'en-tête se soulève en plus de 2px et s'entoure de la lueur. Le focus clavier dessine l'anneau de 2px, décalé de 2px.
- **Secondary:** fond Plateau, trait marqué, texte clair (« Connexion », puis le nom du compte connecté, coupé à 16 caractères), avec un menu déroulant sur Plateau surélevé et ombre ambiante haute. Sur les pages du compte (abonnement, administration), le bouton prend l'état actif (trait cyan, fond cyan atténué, texte cyan renforcé) et l'entrée de menu courante passe en cyan renforcé. Le bouton d'aide « ? » est son jumeau carré de 40px. La connexion elle-même se passe sur dc-auth : l'application n'a plus de formulaire de connexion.
- **Action:** fond Creux, trait marqué, texte gris secondaire en 700, 40px, icône de 16px (publier, voir les builds proches). Survol et focus : trait cyan, texte cyan renforcé. Variante principale en cyan atténué avec lueur au survol ; variante verrouillée en pointillé ; variante alerte en ambre avec un curseur d'aide.
- **Compact:** fond Creux, trait marqué, texte clair, 32px. **Danger :** même forme, texte et trait Rouge perte (trait à 60 %), fond rouge à 12 % au survol. **Danger plein :** fond Rouge perte, texte Plateau, 40px, réservé à la confirmation d'une révocation dans l'administration.
- **Icon:** carré de 40px, fond Creux, trait marqué, icône de 18px en gris secondaire, cyan au survol. Variante principale sur fond cyan atténué ; variante en retrait en pointillé ; variante alerte en ambre avec un curseur d'aide. À côté du nom du build, « Dupliquer » est le jumeau neutre de « Supprimer » (trait et icône cyan au survol, là où la suppression vire au rouge). Désactivé : opacité 40 %.

### Chips

- **Atelier :** fond Creux, trait discret, texte gris en 12px, coins de 4px, 24px de haut (28px pour les bascules de filtres). Servent de filtres (statistique, race, arme). L'emplacement visé se choisit dans une liste déroulante unique de 32px, toujours en cyan atténué puisqu'elle désigne la cible active.
- **Bascule d'affichage :** un petit rail en Creux (boutons de 28 × 24px) pour passer le catalogue en cartes ou en liste ; le choix actif prend le fond cyan atténué. **Tri :** une liste déroulante de 28px (« Tri : nom »), fond Creux, trait discret, texte gris en 600 12px ; trait cyan et texte clair au survol. Les filtres secondaires de la Communauté se replient derrière un bouton compact de 32px qui passe au trait cyan une fois ouvert.
- **Communauté :** même couleurs en pilule, 4px × 8px de marge.
- **State:** survol = trait cyan et texte clair ; sélectionné (`aria-pressed`) = trait cyan, fond cyan atténué, texte cyan renforcé ; désactivé = opacité 45 %.

### Cards / Containers

- **Corner Style:** 0px pour les panneaux de l'atelier, 4px pour les cartes et les panneaux de page, 8px pour les fenêtres.
- **Background:** Plateau pour les panneaux de l'atelier (mêlé à 92 % au fond), Plateau surélevé pour les cartes, les panneaux de page et les fenêtres ; bandeaux d'en-tête de page en Plateau surélevé à 80 %.
- **Shadow Strategy:** ambiante basse pour les panneaux de l'atelier, ambiante haute pour les fenêtres, posées sur un voile sombre à 72 % identique dans les deux thèmes ; lueur cyan au survol des cartes (voir Elevation & Depth).
- **Border:** trait discret de 1px, cyan au survol ou au focus ; trait marqué pour le contour des fenêtres.
- **Internal Padding:** 12px pour les panneaux de l'atelier, 16px pour les panneaux de page, 16px × 24px pour les bandeaux d'en-tête ; fenêtres en 12px × 16px pour l'en-tête et le pied.

### Inputs / Fields

- **Style:** fond Creux, trait marqué de 1px, coins de 4px, 40px de haut, 8px de marge horizontale, texte de 13px. Version compacte de la Communauté : 32px, trait discret, texte de 12px. Libellé au-dessus en 12px.
- **Focus:** anneau de focus de 2px (cyan clair en sombre, pétrole foncé en clair) ; les champs compacts passent aussi leur trait au cyan.
- **Error / Disabled:** trait Rouge perte sur le champ invalide (`aria-invalid`), message d'erreur en Rouge perte de 12px dessous ; désactivé à 55 % d'opacité.

### Bulles (Popover)

L'information qu'un pouce doit pouvoir atteindre : elle s'ouvre au tap, au clic et au clavier, et aussi au survol quand le composant le demande (prérequis manquants). Plateau surélevé, contour de 1px en trait marqué, coins de 4px, 12px de marge, 22rem au plus, ombre ambiante basse, texte en Body. Un titre en Subhead, puis éventuellement deux boutons de 40px alignés à droite (principal cyan plein, secondaire en Creux). Elle s'ouvre en 150ms depuis son point d'attache (échelle 0,96 vers 1, courbe `cubic-bezier(0.16, 1, 0.3, 1)`), en fondu seul quand le système demande moins de mouvement. La bulle des prérequis manquants passe son contour au Rouge perte. Une info-bulle au seul survol (Popin) reste pour les compléments que l'on peut manquer sans perdre d'information.

### Navigation

Un sélecteur segmenté au centre de l'en-tête : un rail sur fond Creux bordé d'un trait discret, deux liens de 32px en Label (« ATELIER », « COMMUNAUTÉ »). Survol : texte clair sur Plateau actif. Lien courant : texte cyan renforcé, fond cyan atténué, lueur. Sous 640px, la navigation passe sur sa propre ligne, centrée, et le statut de l'en-tête disparaît.

### Carte du catalogue

Plateau surélevé, trait discret, coins de 4px : image de l'objet, nom en UI strong, technologie, intégrité et nombre de mains en Caption, puis les pastilles d'effets et, si besoin, les prérequis manquants en version courte avec la base actuelle (« AGI 32/50 (base) », « titre Libérateur ») en Rouge perte. L'objet déjà porté par l'emplacement visé prend un trait cyan et une étiquette « Équipé » en cyan plein, sur l'image d'une carte, après le nom d'une ligne de liste. Sur les autres cartes, sous les effets, une ligne dit toujours ce qui changerait face à l'objet porté : « Au lieu de … », puis les écarts en vert et rouge, sous un trait discret ; rien ne se cache au survol, rien ne recouvre les effets. L'avertissement des prérequis reste hors de l'ordre de tabulation : la carte écrit déjà ce qui manque. Les kits nommés comme un suffixe du jeu (« des Bas-fonds ») s'affichent « Kit des Bas-fonds ».

### Emplacement d'équipement (signature)

L'unité de base de l'atelier. Un libellé en capitales (« TÊTE », « MAIN GAUCHE · sa gauche ») surmonte une fiche en Creux : image de l'objet (40px), nom en UI strong, technologie et intégrité en Caption, puis la ligne des kits avec sa jauge et le bouton de retrait, et les pastilles d'effets. États : sélectionné = trait cyan, fond cyan à 7 %, lueur et libellé cyan ; zone de dépôt valide = trait cyan, et fond cyan à 16 % avec lueur au survol ; dépôt impossible pendant un glisser = opacité 38 % en niveaux de gris ; prérequis non remplis = trait Rouge perte ; vide = fiche en pointillé.

Chaque emplacement équipé est relié à la partie du corps qu'il habille : un trait fin (1,25px) mène à un réticule sur la silhouette. Cyan pour un emplacement équipé, cyan renforcé et trait de 2px pour celui que vise le catalogue, Rouge perte quand les prérequis manquent. Ces tracés passent au-dessus du poste sans jamais intercepter un clic.

### Annulation (toast)

Après un retrait ou un remplacement (objet, kit ou drogue), ou quand une zone refuse un dépôt (« Bandana Bleu se porte sur Tête. », bouton « OK »), une bande flotte au-dessus du pied de page, centrée à sa largeur naturelle, 480px au plus, posée sur la hauteur réelle du pied (variable `--app-footer-height`) : sur téléphone, elle ne couvre ni la barre des vues ni les onglets de builds. Quand les panneaux sont côte à côte (dès 901px), elle descend dans la partie droite du pied de page, sur les liens du projet, pour ne pas couvrir la dernière ligne du poste ni les logos partenaires : Plateau surélevé, trait marqué, coins de 4px, ombre ambiante basse, message en UI (13px) et bouton principal discret « Annuler » de 32px, suivi du raccourci « Ctrl+Z » en Caption grise (masqué sur écran tactile). Elle entre en 200ms en montant de 8px, sans animation quand le système demande moins de mouvement. Le toast ne fait que signaler les modifications coûteuses : toute modification du build (objets, kits, implants, profil, drogue, titres) s'annule et se rétablit ensuite, pas à pas, par Ctrl+Z et Ctrl+Maj+Z (ou Ctrl+Y) et par deux boutons-icônes de 40px (44px au toucher) à gauche du nom du build, grisés quand il n'y a rien à annuler ou à rétablir. Changer de build ou le recharger repart d'un historique vide.

### Pastilles d'effets (signature)

La lecture rapide d'un objet : une rangée de micro-pastilles (« FOR +8 », « AGI +7 », « RES -5 ») en Data à chiffres tabulaires, fond Creux, coins de 4px, 3px d'écart. Un gain prend le texte Vert gain et un trait vert à 40 % ; une perte, le Rouge perte. Les effets en surplus passent dans l'info-bulle plutôt que sur une ligne de plus.

### Bande de statistiques (signature)

Les statistiques du build restent sous les yeux : des groupes nommés par un libellé cyan, chacun une grille de cellules de 76px minimum (abréviation en Caption grise, valeur en UI strong tabulaire). Quand une valeur change, elle bat une fois (900ms) et son écart flotte à côté, en vert ou en rouge sur un fond teinté à 16 %, pendant 1,8s avant de s'effacer. Les lignes à zéro, et celles qui comptent peu pour la spécialisation détectée (la plongée d'un tireur, le CaC d'un informaticien), se replient derrière une seule ligne discrète de 24px par groupe (« 2 autres à 0 », « 2 lignes peu utiles à ce build ») qui les déplie ; un groupe entièrement à zéro le dit en une phrase. La bande compacte ne montre la plongée qu'aux builds concernés. Sur téléphone, la barre collante du catalogue reprend le dernier changement : nom de l'objet en UI strong, puis ses plus grands écarts en vert et rouge.

### Onglets de builds

Dans le pied de page : un onglet de 32px par build (20 caractères au plus, 14 sur téléphone), l'actif en cyan atténué ; puis le bouton « + » (icône de 14px) et le compteur « 3/5 » en Data gris, lu avant que le « + » ne refuse. L'état d'enregistrement suit, raccourci sur téléphone (« Enregistré 23:24 »).

### Aide

Le bouton « ? » ouvre une fenêtre : les étapes de l'atelier en liste numérotée, puis un glossaire dont chaque terme (en cyan renforcé, 600) fait face à sa définition, sur deux colonnes qui s'empilent sous 560px (dont « Tech inutilisée »), puis les abréviations des statistiques (« FOR », « SANT », « CRIT CAC »…, toutes tirées du nom français) et les raccourcis clavier (1 à 7 pour les emplacements, 8 pour la drogue, « / » pour la recherche, Ctrl+Z et Ctrl+Maj+Z) ; pendant la navigation au clavier, chaque emplacement montre sa touche dans une petite pastille bordée avant son nom en grille de deux ou trois colonnes, en Caption. Les bonus de combat sont des taux et se lisent en pourcentages (« +0,5 % »). Intertitres en Subhead, texte en Body.

### Comparaison de builds

Une fenêtre en sections (intertitre en Subhead et compteur gris). Les colonnes de valeurs s'alignent à droite en chiffres tabulaires ; ce que les deux builds partagent passe en gris secondaire, ce qui diffère reste en texte clair et en 600.

### Écran de connexion (signature)

À l'ouverture du site, une fois par onglet, un terminal façon Avalon × Matrix (`src/boot/`). C'est le seul endroit qui garde sa propre palette dans les deux thèmes : un noir de pellicule et une encre sépia (`--boot-*`, définis dans `boot.css`) ; tout texte à lire, même discret comme les adresses (`--boot-ink-quiet`), tient 4,5:1, l'encre la plus pâle (`--boot-ink-faint`) étant réservée aux ornements. Derrière, une pluie clairsemée tombe sur trois plans, à 24 images par seconde : la matière même de l'atelier, abréviations de stats (FOR, AGI, CRIT…), chiffres et modificateurs, lus de haut en bas, et çà et là un à trois katakana demi-chasse en miroir glissés entre eux pour le mystère (ils changent au passage de la lumière, comme les chiffres ; sans police japonaise sur le système, la pluie s'en tient aux stats plutôt que de tomber en carrés vides), la traînée en sépia et la tête seule en vert phosphore, le champ plafonné à 1600px aux bords fondus ; par-dessus, le grain et des lignes de balayage. Un viseur à repères d'angle encadre le relevé. En tête, le nom « Dreadcast » en Chakra Petch 700 suivi de « Simulator » en capitales, et un timecode de film ; puis quatre lignes en IBM Plex Mono qui se déchiffrent l'une après l'autre : OK en phosphore à chaque ligne, et un pourcentage de chargement qui ne ment pas : il plafonne à 60 % tant que le code de l'app n'est pas arrivé, à 90 % tant qu'elle n'est pas affichée, et rattrape son retard en douceur. Sous la jauge, après une seconde, « Clic ou touche : passer » (« Toucher pour passer » sur écran tactile) en capitales et encre atténuée, absent de la reconnexion courte. En sortie, les phases s'enchaînent sans jamais superposer deux images : la jauge se ferme et la dernière ligne reçoit son OK, le relevé tient un instant puis s'efface, la pellicule se dissout sur l'atelier teinté en sépia (un sépia papier en thème clair), puis sa couleur revient (1,4 s environ ; un passage manuel saute la tenue). Le relevé complet ne se joue qu'une fois par jour ; les autres onglets du jour ont droit à une reconnexion courte : les lignes apparaissent d'un coup, et l'écran a disparu en 0,8 s. Un clic, une touche (pas une touche de modification seule, ni une touche maintenue) ou la molette fait passer l'écran, dès sa première image. L'écran part quand l'atelier est réellement affiché ; si l'app tarde plus de 7 s, une dernière ligne en encre atténuée annonce « Liaison lente : la connexion est maintenue… », et l'écran cède la place au bout de 20 s. Un onglet ouvert en arrière-plan ne le joue pas. Sur téléphone, la barre du navigateur prend le noir de la pellicule tant que l'écran est là ; sous 400px les points de conduite disparaissent, un libellé trop long passe à la ligne (sa place est réservée dès la première image, rien ne bouge pendant le déchiffrement) et son statut ferme sa dernière ligne, aligné à droite ; sous 360px l'en-tête resserre son interlettrage pour tenir sur une ligne. Quand le système demande moins de mouvement, il n'y a ni pluie, ni grain, ni scintillement : les lignes et leurs statuts apparaissent entiers et l'écran se dissout en fondu. `?boot` force le relevé complet, `?boot=short` la reconnexion courte, `?boot=hold` garde l'écran affiché.

## Do's and Don'ts

### Do:

- **Do** réserver le Cyan néon (#20c9e8) à ce qui agit ou est actif : bouton, onglet, filtre ou emplacement sélectionné, lien courant.
- **Do** passer par les rôles de `src/styles/theme.css` (`--surface-raised`, `--status-success`…) et les tailles `--type-caption`, `--type-ui`, `--type-body` pour que le thème clair et l'échelle suivent sans retouche.
- **Do** écrire les titres en Chakra Petch 700 et tout le reste en IBM Plex Mono, chiffres tabulaires pour les valeurs comparables.
- **Do** nommer les zones et les emplacements par un libellé court en capitales espacées (12px, 0.08em).
- **Do** signaler un état par la lueur cyan (`--glow-primary`) et le trait cyan, et le retirer au retour au repos.
- **Do** garder les grands panneaux de l'atelier carrés et bordés de 1px, les commandes à 4px de coin.
- **Do** dessiner en pointillé ce qui est vide ou indisponible.
- **Do** laisser les effets et les détails céder la place avant le nom de l'objet quand l'écran manque de hauteur.
- **Do** rendre toute information utile atteignable au tap et au clavier (Popover, focus), pas seulement au survol.
- **Do** signaler un message par un cadre complet de 1px teinté par son sens.

### Don't:

- **Don't** utiliser le cyan ou une couleur de statut comme décoration, fond de section ou couleur de distinction neutre.
- **Don't** laisser une lueur permanente sur un élément qui n'est ni actif ni survolé (seule la marque « DS » en a une).
- **Don't** mettre Chakra Petch dans un paragraphe, un libellé ou une donnée.
- **Don't** descendre un texte sous 12px pour gagner de la place.
- **Don't** coder une couleur en dur dans un module CSS : elle casserait le thème clair.
- **Don't** arrondir un grand panneau ou donner une forme de pilule à une commande de l'atelier : la pilule reste à la Communauté, au badge « meilleure offre », à l'interrupteur de thème et à la jauge du budget de kits.
- **Don't** utiliser le pointillé comme ornement.
- **Don't** poser un liseré coloré sur un seul côté d'un message ou d'une carte : le trait gauche de 2px reste aux bandeaux d'en-tête de page.
