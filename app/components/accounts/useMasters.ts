'use client';

import { useCallback, useEffect, useState } from 'react';
import accountsService, { type BankAccount, type Party } from '../../../services/accountsService';
import { errMsg } from './AccountsUi';

/** Loads Parties + Bank accounts once (they feed every dropdown). The guide says to load masters first. */
export function useMasters() {
  const [parties, setParties] = useState<Party[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setError('');
    try {
      const [p, b] = await Promise.all([accountsService.listParties(), accountsService.listBanks()]);
      setParties(p);
      setBanks(b);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  return { parties, banks, loading, error, reload };
}

export type Masters = ReturnType<typeof useMasters>;
