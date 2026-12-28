# Simulateur de Build Dreadcast

Préparez votre personnage de [Dreadcast](https://dreadcast.net), le jeu de rôle cyberpunk francophone par navigateur, avant de dépenser le moindre crédit : équipez-le, ajoutez kits, implants et drogue, et voyez ses statistiques évoluer en direct.

**[🚀 Ouvrir le simulateur](https://dc-simulator.isilinbn.fr/)**

![L'atelier : catalogue, poste d'équipement et statistiques du personnage](screenshots/atelier.png)

## L'atelier

Tout se passe sur un seul écran : le catalogue à gauche (équipement, drogues, implants, titres), le personnage au centre, son profil et ses statistiques à droite, toujours visibles.

- **Profil** : choisissez le genre et la race, qui fixent les statistiques de départ.
- **Équipement** : tête, torse, jambes, pieds, accessoire secondaire et armes. Glissez un objet du catalogue sur son emplacement ; une arme à deux mains occupe les deux bras. Chaque arme peut recevoir son bonus de dégâts (+0 à +5).
- **Catalogue** : recherche par nom, filtres par emplacement, par spécialisation (médecin, tireur, tank…), par bonus de statistique, ou seulement ce que votre personnage peut porter.
- **Kits** : ajoutez des kits sur chaque équipement dans la limite de sa technologie, avec la jauge de tech restante et les effets cumulés ; un kit trop coûteux pour la tech restante indique ce qui manque.
- **Liste de courses** : pour les abonnés, tous les kits du build, comptés et classés par type, dans un message à copier et à envoyer à un magasin de Dreadcast.
- **Implants** : réglez le niveau de chaque implant, dans la limite du nombre d'implants installables.
- **Drogue** : activez une drogue et ses effets secondaires.
- **Titres** : cochez les titres débloqués par votre personnage.
- **Prérequis** : un objet ou un kit dont les conditions ne sont pas remplies (statistiques, titre, implant, race) est signalé.
- **Statistiques** : attributs, vitalité, combat (plage de dégâts des armes, par coup et par rafale, encaissement, coups critiques) et plongée (classes de stockage et classes actives, selon l'informatique), recalculés à chaque modification, avec pour chacun la base (race et implants, celle des prérequis), le bonus de l'équipement, des kits et de la drogue, et le total ; chaque modification affiche l'écart sur les statistiques touchées. Les lignes peu utiles au type de build (la plongée d'un tireur, par exemple) sont repliées.

| Catalogue et filtres                                   | Gestion des kits                              | Implants                                        |
| ------------------------------------------------------ | --------------------------------------------- | ----------------------------------------------- |
| ![Catalogue et ses filtres](screenshots/catalogue.png) | ![Kits d'un équipement](screenshots/kits.png) | ![Niveaux d'implants](screenshots/implants.png) |

## Vos builds

- **Sans compte** : un build, conservé dans votre navigateur.
- **Avec un compte** : jusqu'à 5 builds, retrouvés sur tous vos appareils, à nommer et supprimer à volonté.
- **Avec un abonnement** : builds illimités. À la fin de l'abonnement, les builds au-delà de 5 sont conservés mais masqués.

Chaque modification est enregistrée automatiquement.

## La Communauté

![Les builds publiés par la communauté](screenshots/communaute.png)

- **Publier** : les abonnés publient une copie figée de leur build, signée du nom de leur personnage, avec une spécialisation détectée d'après les statistiques (modifiable).
- **Chercher** : filtres par spécialisation, note, race, genre, armes et version du jeu ; pour les abonnés, seuils de statistiques, implants, drogue, équipement précis et favoris. Tri par tendance, note, nouveauté, nombre de notes ou dernière mise à jour.
- **Consulter** : fiche complète du build (équipement, kits, implants, statistiques), avec note de 1 à 5 étoiles.
- **Réutiliser** : copier un build dans votre atelier, le mettre en favori, le comparer à l'un de vos builds.
- **Découvrir** : recommandations « Pour vous » et « Builds proches du mien ».
- **Partager** : chaque publication a son lien ; les visiteurs sans compte en voient un aperçu.

![Fiche d'un build publié](screenshots/communaute-detail.png)

Les membres connectés sans abonnement parcourent la liste en aperçu ; le détail, les filtres avancés, les notes et la copie sont réservés aux abonnés.

## Abonnements

Plusieurs durées d'abonnement (en années de jeu, ou illimité) sont proposées sur la page Abonnement, dont les prix sont visibles sans compte. La page récapitule le prix et l'adresse de versement avant l'envoi de la demande ; un administrateur la valide après vérification du versement. Tant qu'elle n'est pas validée, la demande reste affichée avec l'adresse et peut être annulée.

## FAQ

**Les statistiques sont-elles identiques au jeu ?**
Les calculs reprennent les formules connues du jeu ; de légers écarts peuvent apparaître après une mise à jour de Dreadcast.

**Le simulateur est-il officiel ?**
Non, c'est un projet communautaire créé par des joueurs.

**Comment signaler un bug ou proposer une idée ?**
Ouvrez une [issue sur GitHub](https://github.com/Isilin/dreadcast_simulator/issues).

## Soutenir le projet

- ⭐ Mettez une étoile au projet sur GitHub
- ☕ Offrez un café sur [Ko-fi](https://ko-fi.com/isilin)
- 🎮 Faites un don en jeu à Pelagia sur Dreadcast

## Contact

- **Discord** : isilinbn
- **GitHub** : [@Isilin](https://github.com/Isilin)
- **Dreadcast** : Pelagia

Vous voulez contribuer au code ? Le guide technique est dans [FRONTEND_README.md](FRONTEND_README.md).

---

> **Note légale** : ce projet est un outil communautaire non officiel, sans lien avec l'administration de Dreadcast. Les données du jeu appartiennent à leurs propriétaires respectifs.
