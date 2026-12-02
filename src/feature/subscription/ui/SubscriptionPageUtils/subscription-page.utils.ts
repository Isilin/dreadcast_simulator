export { getActiveSubscription } from '../../model';

/**
 * Duration of a plan in in-game years. A non-breaking space keeps "1 an" on
 * one line.
 */
export const describePlanDuration = (durationIngameYears: number | null) => {
  if (durationIngameYears === null) return 'Accès illimité';
  const plural = durationIngameYears > 1 ? 's' : '';
  return `Valable ${durationIngameYears} an${plural} en jeu`;
};

/**
 * The same duration in real time (a year in game is a real month), which a
 * newcomer cannot guess from "6 ans". Null for an unlimited plan.
 */
export const describeRealDuration = (durationIngameYears: number | null) => {
  if (durationIngameYears === null) return null;
  return durationIngameYears === 1
    ? 'soit 1 mois réel'
    : `soit ${durationIngameYears} mois réels`;
};

const centsFormatter = new Intl.NumberFormat('fr-FR');

export const formatPrice = (priceCents: number) =>
  `${centsFormatter.format(priceCents)}¢`;

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoDate));
