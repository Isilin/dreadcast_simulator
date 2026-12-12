# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Les joueurs de [Dreadcast](https://dreadcast.net), jeu de rôle cyberpunk francophone par navigateur. Deux publics comptent autant l'un que l'autre :

- **Les joueurs expérimentés** connaissent les mécaniques et optimisent leur build au point près : ils comparent, ajustent kits et implants, publient et reprennent les builds des autres.
- **Les nouveaux joueurs** découvrent l'équipement, les kits, les implants et les drogues, et veulent éviter de dépenser leurs crédits en jeu dans un mauvais build.

Leur tâche commune : préparer un personnage avant d'acheter quoi que ce soit en jeu, puis le garder, le retravailler et le partager. Ils le font sur ordinateur comme sur mobile, à part égale.

Les droits dépendent du niveau d'accès :

- **Visiteurs sans compte** : l'atelier complet, un build conservé dans le navigateur, et un aperçu des builds partagés par lien.
- **Membres connectés** : jusqu'à 5 builds synchronisés entre appareils, et la liste de la Communauté en aperçu.
- **Abonnés** : builds illimités et toute la Communauté (fiches, filtres avancés, notes, copie, publication).
- **Administrateur** : crée les comptes dans dc-auth et accorde les abonnements achetés sur la boutique (`/admin/abonnements`).

## Product Purpose

Simuler un personnage Dreadcast avant de dépenser : l'équiper (tête, torse, jambes, pieds, secondaire, armes), ajouter kits, implants, drogue et titres, et voir ses statistiques recalculées à chaque modification. Les builds sont enregistrés automatiquement, puis publiés, cherchés, notés et réutilisés dans la Communauté.

Quatre critères de réussite comptent ensemble, sans ordre entre eux :

- **Calculs fiables** : les statistiques correspondent au jeu, on peut s'y fier avant d'acheter.
- **Composer vite** : arriver au build voulu en peu de gestes.
- **Communauté active** : des builds publiés, notés, commentés et copiés.
- **Abonnements** : ils financent le projet.

## Positioning

Sans le simulateur, les joueurs se débrouillent avec des tableurs et des calculs à la main ; rien d'aussi poussé n'existe pour le jeu. Le simulateur réunit le catalogue complet (équipements, kits limités par la technologie, implants, drogues, titres, prérequis) et les formules connues du jeu dans un seul moteur de calcul. Ce même moteur sert l'atelier et la Communauté : un build publié affiche des statistiques calculées comme dans l'atelier, pas recopiées à la main.

C'est un projet communautaire, non officiel, créé par des joueurs.

## Operating Context

- **Atelier** (`/`) : un seul écran avec le catalogue, le poste d'équipement autour de la silhouette du personnage, puis le profil (genre, race) et les onglets Statistiques, Implants et Titres. On glisse un objet du catalogue sur son emplacement ; une arme à deux mains occupe les deux bras. Le catalogue se filtre par nom, emplacement, spécialisation, bonus de statistique ou objets portables par le personnage.
- **Builds** : l'enregistrement est automatique. Un compte retrouve ses builds sur tous ses appareils ; le pied de page de l'atelier permet de passer d'un build (slot) à l'autre.
- **Communauté** (`/communaute`, `/communaute/$id`) : publication d'une copie figée signée du nom du personnage, avec une spécialisation détectée d'après les statistiques (modifiable). Recherche par spécialisation, note, race, genre, armes et version du jeu ; pour les abonnés, seuils de statistiques, implants, drogue, équipement précis et favoris. Tri par tendance, note, nouveauté, nombre de notes ou dernière mise à jour. Notes de 1 à 5 étoiles, copie vers l'atelier, favoris, comparaison avec un de ses builds, recommandations « Pour vous » et « Builds proches du mien », lien de partage par publication.
- **Abonnement** (`/subscription`) : plusieurs durées, en années de jeu ou illimitée, achetées sur la boutique puis accordées par un administrateur ; un renouvellement démarre à la fin de l'abonnement en cours.
- **Connexion** (`/connection`) : identifiant et mot de passe. Les comptes sont créés par l'administrateur ; l'application n'a pas d'inscription libre.
- **Lien avec le jeu** : les statistiques suivent les formules connues de Dreadcast. Une mise à jour du jeu peut créer de légers écarts, et la Communauté filtre les builds par version du jeu.

## Capabilities and Constraints

- **Limites de builds** : 1 sans compte (navigateur), 5 avec un compte, illimités avec un abonnement. À la fin d'un abonnement, les builds au-delà de 5 sont conservés mais masqués.
- **Réservé aux abonnés** : publier, ouvrir le détail d'un build publié, filtres avancés, notes et copie. Les membres sans abonnement voient la liste en aperçu ; les visiteurs voient l'aperçu d'un lien partagé.
- **Comptes** : connexion commune aux outils Dreadcast (dc-auth), par l'id du personnage ; nom et id affichés partout.
- **Abonnements** : achetés sur la boutique, accordés par un administrateur depuis le simulateur.
- **Prérequis** : un objet ou un kit dont les conditions ne sont pas remplies (statistiques, titre, implant, race) est signalé, pas interdit.
- **Kits** : limités par la technologie de chaque équipement (jauge de tech restante). **Implants** : niveau par implant, dans la limite du nombre installable. **Armes** : bonus de dégâts de +0 à +5.
- **Thème** clair et sombre.
- **Langue** : français uniquement.
- **Données du jeu** : servies par l'API ; si le catalogue est indisponible, l'interface reste utilisable pour les builds déjà enregistrés localement.
- **Mobile** : priorité égale à l'ordinateur, mais les parcours mobiles ne sont aujourd'hui vérifiés qu'à la main (les tests Playwright couvrent l'ordinateur).
- **Vocabulaire du produit** : Atelier, Communauté, Catalogue, Poste d'équipement, Build actif, emplacement, Kits, Implants, Drogue, Titres, Prérequis, Spécialisation (médecin, tireur, tank…), Tech, Intégrité, abréviations de statistiques (FOR, AGI, RES, PER, INF…).

## Brand Commitments

- **Nom** : « Dreadcast Simulator » (titre de la page et métadonnées), présenté dans l'en-tête comme « Dreadcast — Atelier de build » ; le README dit « Simulateur de Build Dreadcast ». Le jeu s'écrit « Dreadcast », jamais « DreadCast ».
- **Voix** : vouvoiement partout, métadonnées de partage comprises.
- **Statut non officiel** : le produit se présente comme un outil communautaire sans lien avec l'administration de Dreadcast ; les données du jeu appartiennent à leurs propriétaires.
- **Partenaires durables** : Kessler Industries, Vertigo et Nomura Incorporated, organisations du jeu. Leurs logos et liens restent visibles (aujourd'hui dans le pied de page, `src/ui/AppFooter`). Le lien de Nomura renvoie volontairement au sujet de forum de Kessler Industries : ne pas le « corriger ».
- **Soutien et contact** : étoile GitHub, Ko-fi, don à Pelagia Nomura ; contact via GitHub (@Isilin) et Dreadcast (Pelagia Nomura), pas via Discord.
- **Voix iRP** : l'interface parle depuis l'univers. Pas de « jeu », « joueur », « personnage », « en jeu » ni de durée réelle (« Valable 1 an », jamais « soit 1 mois réel ») ; on dit compte, ID matriciel, personne. L'administrateur est un rôle méta, absent des textes visibles par les membres : on fait une demande d'abonnement sur K-Link, ou on contacte Pelagia Nomura. Seuls les liens du pied de page (GitHub, Ko-fi, partenaires) restent hors univers.

## Evidence on Hand

- Captures d'écran à jour dans `screenshots/` : atelier, catalogue, kits, implants, communauté, fiche d'un build publié.
- Image de partage `public/og-image.webp`, favicon, logos des partenaires et de Ko-fi dans `src/assets/`, silhouettes et images d'implants dans `src/assets/silhouette` et `src/assets/implant`, images des objets servies avec le catalogue.
- Liste des fonctionnalités et FAQ dans `README.md`.
- **Absences** : aucun témoignage, aucun chiffre d'utilisation (joueurs, builds, abonnés), aucun prix d'abonnement publié dans le dépôt, aucune caution officielle de Dreadcast. Ne pas en inventer.

## Product Principles

1. **Le calcul fait foi.** L'exactitude des statistiques passe avant tout le reste, et les limites connues (écarts après une mise à jour du jeu, prérequis non remplis) sont signalées plutôt que masquées.
2. **Deux publics, un même outil.** La profondeur sert le joueur qui optimise sans barrer la route à celui qui découvre : elle reste disponible sans être imposée.
3. **Peu de gestes, aucun travail perdu.** Chaque modification est recalculée et enregistrée aussitôt ; composer un build doit rester rapide.
4. **Ordinateur et mobile à égalité.** Un parcours qui ne marche que sur grand écran est un parcours incomplet.
5. **L'atelier complet reste ouvert sans compte.** Le compte et l'abonnement ajoutent de la portée (builds synchronisés ou illimités, Communauté complète), ce qui finance le projet.

## Accessibility & Inclusion

Aucun niveau WCAG n'a été fixé. Le glisser-déposer de l'atelier annonce ses actions aux lecteurs d'écran, et une partie des animations respecte `prefers-reduced-motion`.
