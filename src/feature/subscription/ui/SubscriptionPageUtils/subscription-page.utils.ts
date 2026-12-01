export { getActiveSubscription } from '../../model';

/**
 * Duration of a plan in in-game years (the hero says one lasts a real
 * month). A non-breaking space keeps "1 an" on one line.
 */
export const describePlanDuration = (durationIngameYears: number | null) => {
  if (durationIngameYears === null) return 'Accès illimité';
  const plural = durationIngameYears > 1 ? 's' : '';
  return `Valable ${durationIngameYears}\u00a0an${plural}`;
};

const centsFormatter = new Intl.NumberFormat('fr-FR');

export const formatPrice = (priceCents: number) =>
  `${centsFormatter.format(priceCents)}¢`;

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoDate));
