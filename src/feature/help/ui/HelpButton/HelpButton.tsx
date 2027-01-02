import { Dialog } from '@base-ui/react/dialog';

import styles from './HelpButton.module.css';

import { StatValues } from '@/domain';
// The service module alone: the header must not pull the whole feature.
import { AUTHENTICATED_FREE_SLOTS } from '@/feature/persistence/services/persistence.service';
import { Modal } from '@/ui';

interface GlossaryEntry {
  term: string;
  definition: string;
}

/** The words of the workbench that the game does not explain on the page. */
const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Tech',
    definition:
      'Ce qu’un équipement peut porter en kits. Chaque kit coûte de la tech : la jauge « N libres » sous un équipement dit ce qu’il reste.',
  },
  {
    term: 'Tech inutilisée',
    definition:
      'Plus de 40 points de tech libres sur un équipement : de la place pour d’autres kits. C’est une indication, pas une erreur ; le rouge signale seulement des kits qui dépassent la tech.',
  },
  {
    term: 'Kits',
    definition:
      'Améliorations posées sur un équipement, parfois plusieurs fois, dans la limite de sa tech. Leurs bonus s’ajoutent à ceux de l’objet.',
  },
  {
    term: 'Intégrité',
    definition:
      'La solidité de l’objet. Elle est affichée pour choisir, sans entrer dans les statistiques.',
  },
  {
    term: 'Prérequis',
    definition:
      'Ce qu’un objet demande pour être porté : une statistique, un titre, un implant ou une race. Pour une statistique, seule la colonne Base compte (race et implants) : l’équipement porté n’aide pas.',
  },
  {
    term: 'Base, Bonus, Total',
    definition:
      'Base : race et implants. Bonus : équipement, kits et drogue. Total : la somme, votre valeur effective.',
  },
  {
    term: 'Combat',
    definition:
      'Dégâts : la plage de l’arme, puis le bonus de l’arme et de ses kits, ajouté au minimum et au maximum ; Rafale : tous les coups d’une arme qui en porte plusieurs. L’effet des attributs sur les dégâts n’est pas simulé. Encaissement : selon la résistance. Critiques : le multiplicateur des coups critiques, selon la force (CaC) ou la perception (Tir). Chances critique : selon l’agilité. Les bonus de combat de l’équipement ne sont pas comptés dedans.',
  },
  {
    term: 'Plongée',
    definition:
      'Les classes en plus que donne l’informatique. Stockage : celles à embarquer, selon le total. Classes actives : celles utilisables en même temps, selon la base seule (race et implants).',
  },
  {
    term: 'Lignes peu utiles',
    definition:
      'Les bonus qui comptent peu pour votre type de build (la plongée d’un tireur, par exemple) sont repliés. Un clic sur la ligne les affiche.',
  },
  {
    term: 'Effet non simulé',
    definition:
      'Un effet hors des statistiques (une capacité, un effet de combat) : il est décrit, mais le simulateur ne le calcule pas.',
  },
];

/** The workbench shortcuts (BuildWorkbench, UndoToast, catalogue grid). */
const SHORTCUTS = [
  {
    keys: '1 à 7',
    action:
      'Choisir un emplacement, dans l’ordre du poste (le numéro s’affiche au clavier)',
  },
  { keys: '8', action: 'Choisir une drogue' },
  { keys: '/', action: 'Aller à la recherche du catalogue' },
  { keys: 'Flèches', action: 'Parcourir le catalogue et ses onglets' },
  { keys: 'Ctrl+Z', action: 'Annuler la dernière modification du build' },
  { keys: 'Ctrl+Maj+Z', action: 'Rétablir la modification annulée' },
];

/**
 * "?" in the header: how the workbench works and the words it uses, one
 * click away from any page.
 */
export const HelpButton = () => (
  <Dialog.Root>
    <Dialog.Trigger className={styles.button} aria-label="Aide et glossaire">
      ?
    </Dialog.Trigger>
    <Modal>
      <Modal.Header>
        <Modal.Title>Aide</Modal.Title>
      </Modal.Header>
      <Modal.Content>
        <div className={styles.body}>
          <section aria-labelledby="help-start">
            <h3 id="help-start" className={styles.heading}>
              Construire un build
            </h3>
            <ol className={styles.steps}>
              <li>
                Choisissez un emplacement sur le poste, puis un équipement du
                catalogue : un clic, un toucher ou un glisser.
              </li>
              <li>Ajoutez des kits par la jauge de tech sous l’équipement.</li>
              <li>
                Réglez la race, les implants, les titres et la drogue : les
                statistiques se recalculent à chaque choix.
              </li>
              <li>
                Un retrait ou un remplacement s’annule quelques secondes (Ctrl+Z
                au clavier).
              </li>
            </ol>
          </section>

          <section aria-labelledby="help-glossary">
            <h3 id="help-glossary" className={styles.heading}>
              Glossaire
            </h3>
            <dl className={styles.glossary}>
              {GLOSSARY.map(({ term, definition }) => (
                <div key={term} className={styles.entry}>
                  <dt>{term}</dt>
                  <dd>{definition}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* The pills and the stat sheet use the game's short names. */}
          <section aria-labelledby="help-abbreviations">
            <h3 id="help-abbreviations" className={styles.heading}>
              Abréviations
            </h3>
            <dl className={styles.abbreviations}>
              {Object.values(StatValues).map(({ tag, label }) => (
                <div key={tag} className={styles.abbreviation}>
                  <dt>{tag}</dt>
                  <dd>{label}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="help-shortcuts">
            <h3 id="help-shortcuts" className={styles.heading}>
              Raccourcis clavier
            </h3>
            <dl className={styles.abbreviations}>
              {SHORTCUTS.map(({ keys, action }) => (
                <div key={keys} className={styles.abbreviation}>
                  <dt>
                    <kbd>{keys}</kbd>
                  </dt>
                  <dd>{action}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="help-builds">
            <h3 id="help-builds" className={styles.heading}>
              Vos builds
            </h3>
            <p className={styles.text}>
              Sans compte, un build reste dans ce navigateur. Connecté, vous en
              gardez {AUTHENTICATED_FREE_SLOTS} dans votre compte ; abonné, sans
              limite, avec la publication dans la Communauté et la liste de
              courses des kits, à envoyer à un magasin.
            </p>
          </section>
        </div>
      </Modal.Content>
    </Modal>
  </Dialog.Root>
);
