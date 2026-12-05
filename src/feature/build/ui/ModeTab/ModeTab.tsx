import { Tabs } from '@base-ui/react/tabs';

import styles from './ModeTab.module.css';

interface ModeTabProps<T extends string> {
  mode: T;
  children: string;
  /** Also called on the selected tab: it can lead back to its own view. */
  onClick?: () => void;
}

/**
 * A tab of a Base UI Tabs.Root: arrow keys between the tabs, one stop in
 * the Tab order, the panel named by the selected tab.
 */
export const ModeTab = <T extends string>({
  mode,
  children,
  onClick,
}: ModeTabProps<T>) => (
  <Tabs.Tab value={mode} className={styles.tab} onClick={onClick}>
    {children}
  </Tabs.Tab>
);
