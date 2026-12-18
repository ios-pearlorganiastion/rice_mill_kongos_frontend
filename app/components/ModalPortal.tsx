'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const subscribe = () => () => {};

/**
 * Renders modal/overlay content into `document.body` so ancestor stacking contexts
 * (e.g. `animate-in`, `transform`, `overflow`) cannot trap dialogs under the
 * dashboard sidebar or sticky top navbar.
 */
export function ModalPortal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose?: () => void;
}) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!isClient) return null;
  return createPortal(children, document.body);
}
