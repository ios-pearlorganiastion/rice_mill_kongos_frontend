'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import { inwardTokenService, type InwardTokenItem } from '../../services/inwardTokenService';
import { extractErrorMessage } from '../../lib/inward';

interface Props {
  /** 'all' -> GET /inward/tokens (settlement)  |  'godown' -> GET /inward/godown-unloading/tokens (pending queue) */
  source: 'all' | 'godown';
  value: string; // selected gate_token
  onChange: (gateToken: string, item?: InwardTokenItem) => void;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Searchable token dropdown. Option text = item.label, option value = item.gate_token.
 * Items with is_godown_unloaded === true are disabled on the godown source.
 * Typing a token that is not in the list and pressing Enter still works (manual fallback).
 */
export default function InwardTokenSelect({ source, value, onChange, placeholder = 'Select gate token…', disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<InwardTokenItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const reqId = useRef(0);

  const fetchItems = useCallback(
    async (search: string) => {
      const id = ++reqId.current;
      setLoading(true);
      setError(null);
      try {
        const res =
          source === 'godown'
            ? await inwardTokenService.listGodownPending({ search })
            : await inwardTokenService.list({ search });
        if (id === reqId.current) setItems(res.items ?? []);
      } catch (err) {
        if (id === reqId.current) setError(extractErrorMessage(err));
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [source],
  );

  // Debounced server-side search while the list is open.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void fetchItems(query.trim()), query ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [open, query, fetchItems]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const pick = (item: InwardTokenItem) => {
    if (source === 'godown' && item.is_godown_unloaded) return;
    setSelectedLabel(item.label);
    setQuery('');
    setOpen(false);
    onChange(item.gate_token, item);
  };

  const applyTyped = () => {
    const typed = query.trim();
    if (!typed) return;
    setSelectedLabel(typed.toUpperCase());
    setQuery('');
    setOpen(false);
    onChange(typed.toUpperCase());
  };

  const display = open ? query : value ? selectedLabel || value : '';

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          value={display}
          disabled={disabled}
          placeholder={value && !open ? value : placeholder}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (items.length === 1 && !(source === 'godown' && items[0].is_godown_unloaded)) pick(items[0]);
              else applyTyped();
            } else if (e.key === 'Escape') setOpen(false);
          }}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-16 font-mono text-xs font-semibold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-600 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
          {value && !disabled && (
            <button
              type="button"
              aria-label="Clear token"
              onClick={() => {
                setSelectedLabel('');
                setQuery('');
                onChange('');
              }}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {error && <li className="px-3 py-2 text-rose-600">{error}</li>}
          {!error && !loading && items.length === 0 && (
            <li className="px-3 py-3 text-slate-400">
              {source === 'godown' ? 'No tokens are waiting for godown unloading.' : 'No tokens found.'}
              {query.trim() && (
                <button type="button" onClick={applyTyped} className="ml-1 font-semibold text-teal-600 underline cursor-pointer">
                  Use “{query.trim().toUpperCase()}”
                </button>
              )}
            </li>
          )}
          {items.map((item) => {
            const blocked = source === 'godown' && item.is_godown_unloaded;
            return (
              <li key={item.inward_id} role="option" aria-selected={item.gate_token === value} aria-disabled={blocked}>
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() => pick(item)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 cursor-pointer ${
                    item.gate_token === value ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-800 dark:text-slate-100">{item.label}</span>
                    <span className="block text-[11px] text-slate-400">
                      {[item.driver_name, item.procurement_channel, item.mandi_name].filter(Boolean).join(' · ') || item.status}
                    </span>
                  </span>
                  {blocked && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">Unloaded</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
