export { getActiveSubscription } from '../../model';

/**
 * Duration of a plan, in years. A non-breaking space keeps "1 an" on
 * one line.
 */
export const describePlanDuration = (durationIngameYears: number | null) => {
  if (durationIngameYears === null) return 'Accès illimité';
  const plural = durationIngameYears > 1 ? 's' : '';
  return `Valable ${durationIngameYears} an${plural}`;
};

const centsFormatter = new Intl.NumberFormat('fr-FR');

export const formatPrice = (priceCents: number) =>
  `${centsFormatter.format(priceCents)}¢`;

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoDate));
