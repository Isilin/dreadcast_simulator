export { getActiveSubscription } from '../../model';

/** In-game address the subscription credits are paid to. */
export const SUBSCRIPTION_CREDITS_ADDRESS: string =
  import.meta.env.VITE_SUBSCRIPTION_CREDITS_ADDRESS ??
  'DREADCAST-CREDITS-ADMIN';

/**
 * One in-game year lasts one real month. Non-breaking spaces keep each
 * duration on one line when the card is narrow.
 */
export const describePlanDuration = (durationIngameYears: number | null) => {
  if (durationIngameYears === null) return 'Accès illimité';
  const years = `${durationIngameYears}\u00a0an${durationIngameYears > 1 ? 's' : ''}\u00a0en\u00a0jeu`;
  const months = `${durationIngameYears}\u00a0mois\u00a0réel${durationIngameYears > 1 ? 's' : ''}`;
  return `Valable ${years} · ${months}`;
};

const centsFormatter = new Intl.NumberFormat('fr-FR');

export const formatPrice = (priceCents: number) =>
  `${centsFormatter.format(priceCents)}¢`;

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoDate));
