import { useState } from 'react';

import { AdminNav } from '../AdminNav';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';
import { ItemsPanel } from './ItemsPanel';
import { KitsPanel } from './KitsPanel';
import { RacesPanel } from './RacesPanel';

const TABS = [
  { id: 'items', label: 'Équipements' },
  { id: 'kits', label: 'Kits' },
  { id: 'races', label: 'Races' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/**
 * The game catalogue, edited live: the simulator reads it within 5 minutes
 * (cache of the public catalogue). No more seed per balance patch.
 */
export const AdminCataloguePage = () => {
  const [tab, setTab] = useState<Tab>('items');

  return (
    <div className={base.page}>
      <header className={base.header}>
        <p className={base.overline}>Administration</p>
        <h1 className={base.title}>Catalogue</h1>
        <AdminNav />
      </header>

      <p className={base.hint}>
        Les changements s’appliquent en direct au simulateur (au plus 5 minutes
        de cache). Une copie du catalogue est reprise chaque nuit dans le dépôt
        pour les previews et les tests.
      </p>

      <div className={styles.tabs} role="tablist" aria-label="Catalogue">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`catalogue-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`catalogue-panel-${id}`}
            className={styles.tab}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className={styles.tabPanel}
        role="tabpanel"
        id={`catalogue-panel-${tab}`}
        aria-labelledby={`catalogue-tab-${tab}`}
      >
        {tab === 'items' ? <ItemsPanel /> : null}
        {tab === 'kits' ? <KitsPanel /> : null}
        {tab === 'races' ? <RacesPanel /> : null}
      </div>
    </div>
  );
};
