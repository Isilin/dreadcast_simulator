import { useEffect } from 'react';

const APP_NAME = 'Dreadcast Simulator';

/** "Page · Dreadcast Simulator": the tab and the history name the page. */
export const formatDocumentTitle = (title?: string): string =>
  title ? `${title} · ${APP_NAME}` : APP_NAME;

/** Names the page in the browser tab while it is shown. */
export const useDocumentTitle = (title?: string): void => {
  useEffect(() => {
    document.title = formatDocumentTitle(title);
  }, [title]);
};
