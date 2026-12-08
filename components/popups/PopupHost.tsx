import React, { useEffect, useState } from 'react';
import { NavigationItemKey } from '@/types';
import { hasSeenPopup, markPopupSeen, popupKey, usePopups } from '@/lib/popups';
import { PopupDialog } from './PopupDialog';

/** Shows the pop-ups chosen for a page, one after the other. */
const PagePopups: React.FC<{ page: NavigationItemKey }> = ({ page }) => {
  const popups = usePopups();
  const [closed, setClosed] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Let the page appear first
  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), 600);
    return () => clearTimeout(timer);
  }, []);

  if (!isReady) return null;
  const next = popups.find(
    (p) => p.enabled && p.pages.includes(page) && !closed.includes(popupKey(p)) && !hasSeenPopup(p)
  );
  if (!next) return null;

  return (
    <PopupDialog
      key={popupKey(next)}
      title={next.title}
      text={next.text}
      imageUrl={next.imageUrl}
      onClose={() => {
        markPopupSeen(next);
        setClosed((prev) => [...prev, popupKey(next)]);
      }}
    />
  );
};

/** Starts fresh on every page, so "every time the page is opened" works. */
export const PopupHost: React.FC<{ page: NavigationItemKey }> = ({ page }) => <PagePopups key={page} page={page} />;
