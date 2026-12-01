import { useId, useMemo, useState, type FormEvent } from 'react';

import {
  useAllPlans,
  useAllSubscriptions,
  useGrantSubscription,
  usePlayers,
  useRevokeSubscription,
  useSetPurchaseUrl,
} from '../../services/admin.queries';
import type { AdminPlan, AdminSubscription } from '../../services/admin.repo';
import styles from './AdminSubscriptionsPage.module.css';

import { isSubscriptionActive } from '@/feature/subscription';
import { Spinner } from '@/ui';
import { formatPlayer } from '@/utils/player';

const DREADCAST_ID = /^[0-9]{5}$/;

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const formatDate = (iso: string) =>
  iso.startsWith('9999') ? 'jamais' : dateFormatter.format(new Date(iso));

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Erreur inattendue.';

const statusOf = (
  { starts_at: startsAt, ends_at: endsAt }: AdminSubscription,
  now: number,
) => {
  if (isSubscriptionActive({ startsAt, endsAt }, now)) {
    return 'En cours';
  }
  return Date.parse(startsAt) > now ? 'À venir' : 'Terminé';
};

// --- Granting -----------------------------------------------------------------

const GrantForm = ({ plans }: { plans: ReadonlyArray<AdminPlan> }) => {
  const id = useId();
  const players = usePlayers();
  const grant = useGrantSubscription();
  const activePlans = plans.filter((plan) => plan.is_active);

  const [dreadcastId, setDreadcastId] = useState('');
  const [name, setName] = useState('');
  const [planCode, setPlanCode] = useState('');
  const [startsAt, setStartsAt] = useState('');

  const known = players.data?.find(
    (player) => player.dreadcast_id === dreadcastId,
  );
  const isNewPlayer = DREADCAST_ID.test(dreadcastId) && !known;
  const selectedPlan = planCode || activePlans[0]?.code || '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    grant.mutate(
      {
        dreadcastId,
        planCode: selectedPlan,
        ...(isNewPlayer && { name: name.trim() }),
        ...(startsAt && { startsAt: new Date(startsAt).toISOString() }),
      },
      {
        onSuccess: () => {
          setDreadcastId('');
          setName('');
          setStartsAt('');
        },
      },
    );
  };

  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2 className={styles.sectionTitle}>Accorder un abonnement</h2>
      <p className={styles.hint}>
        Une fois l’achat vérifié sur la boutique. Sans date, l’abonnement
        démarre à la fin de celui en cours, ou tout de suite.
      </p>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>Id Dreadcast</span>
          <input
            className={styles.input}
            value={dreadcastId}
            onChange={(event) => setDreadcastId(event.target.value.trim())}
            inputMode="numeric"
            pattern="[0-9]{5}"
            maxLength={5}
            required
            list={`${id}-players`}
          />
          <datalist id={`${id}-players`}>
            {players.data?.map((player) => (
              <option key={player.dreadcast_id} value={player.dreadcast_id}>
                {player.name}
              </option>
            ))}
          </datalist>
          <span className={styles.fieldNote}>
            {known
              ? known.name
              : isNewPlayer
                ? 'Jamais connecté : indiquez son nom.'
                : '5 chiffres'}
          </span>
        </label>
        {isNewPlayer ? (
          <label className={styles.field}>
            <span>Nom du personnage</span>
            <input
              className={styles.input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </label>
        ) : null}
        <label className={styles.field}>
          <span>Formule</span>
          <select
            className={styles.input}
            value={selectedPlan}
            onChange={(event) => setPlanCode(event.target.value)}
            required
          >
            {activePlans.map((plan) => (
              <option key={plan.code} value={plan.code}>
                {plan.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span>Début (facultatif)</span>
          <input
            className={styles.input}
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.primary}
          disabled={grant.isPending || !selectedPlan}
        >
          {grant.isPending ? 'Envoi...' : 'Accorder'}
        </button>
        {grant.isError ? (
          <p className={styles.error} role="alert">
            {errorMessage(grant.error)}
          </p>
        ) : null}
        {grant.isSuccess ? (
          <output className={styles.success}>
            Abonnement accordé à{' '}
            {formatPlayer({
              name: grant.data.player_name,
              dreadcastId: grant.data.user_id,
            })}{' '}
            jusqu’au {formatDate(grant.data.ends_at)}.
          </output>
        ) : null}
      </div>
    </form>
  );
};

// --- Subscriptions ------------------------------------------------------------

const SubscriptionsTable = () => {
  const subscriptions = useAllSubscriptions();
  const revoke = useRevokeSubscription();
  const [query, setQuery] = useState('');
  const [currentOnly, setCurrentOnly] = useState(true);
  // Statuses as of the last fetch (refetched after each grant).
  const now = subscriptions.dataUpdatedAt;

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (subscriptions.data ?? []).filter(
      (row) =>
        (!currentOnly || Date.parse(row.ends_at) >= now) &&
        (search === '' ||
          row.user_id.includes(search) ||
          row.player_name.toLowerCase().includes(search)),
    );
  }, [currentOnly, now, query, subscriptions.data]);

  const confirmRevoke = (row: AdminSubscription) => {
    const who = formatPlayer({
      name: row.player_name,
      dreadcastId: row.user_id,
    });
    if (
      window.confirm(`Révoquer l’abonnement « ${row.plan_name} » de ${who} ?`)
    ) {
      revoke.mutate(row.id);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="admin-subscriptions">
      <h2 id="admin-subscriptions" className={styles.sectionTitle}>
        Abonnements
      </h2>
      <div className={styles.filters}>
        <input
          className={styles.input}
          type="search"
          placeholder="Nom ou id"
          aria-label="Chercher un joueur"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={currentOnly}
            onChange={(event) => setCurrentOnly(event.target.checked)}
          />
          En cours et à venir seulement
        </label>
      </div>

      {subscriptions.isPending ? <Spinner /> : null}
      {subscriptions.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(subscriptions.error)}
        </p>
      ) : null}
      {revoke.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(revoke.error)}
        </p>
      ) : null}

      {subscriptions.data && rows.length === 0 ? (
        <p className={styles.hint}>Aucun abonnement.</p>
      ) : null}

      {rows.length > 0 ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Joueur</th>
                <th scope="col">Formule</th>
                <th scope="col">Début</th>
                <th scope="col">Fin</th>
                <th scope="col">Statut</th>
                <th scope="col">
                  <span className={styles.visuallyHidden}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    {formatPlayer({
                      name: row.player_name,
                      dreadcastId: row.user_id,
                    })}
                  </td>
                  <td>{row.plan_name}</td>
                  <td>{formatDate(row.starts_at)}</td>
                  <td>{formatDate(row.ends_at)}</td>
                  <td>{statusOf(row, now)}</td>
                  <td>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => confirmRevoke(row)}
                      disabled={revoke.isPending}
                    >
                      Révoquer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
};

// --- Shop links ---------------------------------------------------------------

const PurchaseUrlRow = ({ plan }: { plan: AdminPlan }) => {
  const save = useSetPurchaseUrl();
  const [url, setUrl] = useState(plan.purchase_url);

  return (
    <form
      className={styles.linkRow}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ code: plan.code, url: url.trim() });
      }}
    >
      <label className={styles.field}>
        <span>
          {plan.label}
          {plan.is_active ? '' : ' (inactive)'}
        </span>
        <input
          className={styles.input}
          type="url"
          pattern="https://.+"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          required
        />
      </label>
      <button
        type="submit"
        className={styles.secondary}
        disabled={save.isPending || url.trim() === plan.purchase_url}
      >
        Enregistrer
      </button>
      {save.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(save.error)}
        </p>
      ) : null}
    </form>
  );
};

// --- Page -----------------------------------------------------------------------

export const AdminSubscriptionsPage = () => {
  const plans = useAllPlans();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.overline}>Administration</p>
        <h1 className={styles.title}>Abonnements</h1>
      </header>

      {plans.isPending ? <Spinner /> : null}
      {plans.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(plans.error)}
        </p>
      ) : null}
      {plans.data ? <GrantForm plans={plans.data} /> : null}

      <SubscriptionsTable />

      {plans.data ? (
        <section className={styles.panel} aria-labelledby="admin-links">
          <h2 id="admin-links" className={styles.sectionTitle}>
            Liens d’achat
          </h2>
          <p className={styles.hint}>
            Page de la boutique ouverte par le bouton « Acheter » de chaque
            formule.
          </p>
          {plans.data.map((plan) => (
            <PurchaseUrlRow key={plan.code} plan={plan} />
          ))}
        </section>
      ) : null}
    </div>
  );
};
