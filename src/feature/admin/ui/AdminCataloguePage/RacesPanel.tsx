import { useState, type FormEvent } from 'react';

import { parseInt0 } from '../../model/catalogue-form.rules';
import {
  useAdminRaces,
  useUpdateRace,
} from '../../services/catalog-admin.queries';
import type {
  CatalogRace,
  RaceFields,
} from '../../services/catalog-admin.repo';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';
import { errorMessage } from './CatalogueBrowser';

import { StatValues } from '@/domain';
import { Spinner } from '@/ui';

const RACE_STATS = [
  'strength',
  'agility',
  'robustness',
  'perception',
  'stealth',
  'computing',
  'medicine',
  'engineering',
  'health',
  'stamina',
] as const satisfies ReadonlyArray<keyof RaceFields>;

const fieldsOf = ({ type: _type, ...fields }: CatalogRace): RaceFields =>
  fields;

const RaceRow = ({ race }: { race: CatalogRace }) => {
  const [fields, setFields] = useState<RaceFields>(() => fieldsOf(race));
  const update = useUpdateRace();
  const isDirty = RACE_STATS.some((stat) => fields[stat] !== race[stat]);
  const formId = `race-${race.type}`;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ type: race.type, fields });
  };

  return (
    <tr>
      <th scope="row">{race.type}</th>
      {RACE_STATS.map((stat) => (
        <td key={stat}>
          <input
            className={`${base.input} ${styles.raceInput}`}
            form={formId}
            type="number"
            min={0}
            step={1}
            aria-label={`${race.type} : ${StatValues[stat].label}`}
            value={fields[stat]}
            onChange={(event) =>
              setFields((previous) => ({
                ...previous,
                [stat]: parseInt0(event.target.value),
              }))
            }
            required
          />
        </td>
      ))}
      <td>
        <form id={formId} onSubmit={submit} className={styles.raceActions}>
          <button
            type="submit"
            className={base.secondary}
            disabled={update.isPending || !isDirty}
          >
            Enregistrer
          </button>
          {update.isError ? (
            <span className={base.error} role="alert">
              {errorMessage(update.error)}
            </span>
          ) : null}
          {update.isSuccess && !isDirty ? (
            <output className={base.success}>Enregistré.</output>
          ) : null}
        </form>
      </td>
    </tr>
  );
};

export const RacesPanel = () => {
  const races = useAdminRaces();

  return (
    <section className={base.panel} aria-labelledby="admin-races">
      <h2 id="admin-races" className={base.sectionTitle}>
        Valeurs de base des races
      </h2>
      <p className={base.hint}>
        Stats de départ de chaque race, avant équipement, implants et
        compétences. La santé comprend déjà le bonus de base.
      </p>
      {races.isPending ? <Spinner /> : null}
      {races.isError ? (
        <p className={base.error} role="alert">
          {errorMessage(races.error)}
        </p>
      ) : null}
      {races.data ? (
        <div className={base.tableWrap}>
          <table className={base.table}>
            <thead>
              <tr>
                <th scope="col">Race</th>
                {RACE_STATS.map((stat) => (
                  <th key={stat} scope="col" title={StatValues[stat].label}>
                    {StatValues[stat].tag}
                  </th>
                ))}
                <th scope="col">
                  <span className={base.visuallyHidden}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {races.data.map((race) => (
                <RaceRow key={race.type} race={race} />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
};
