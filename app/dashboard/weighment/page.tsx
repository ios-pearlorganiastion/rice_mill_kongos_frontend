'use client';
//fix the ui glitch
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { isAxiosError } from 'axios';
import {
  weighbridgeService,
  PendingGrossQueueItem,
  GrossWeighmentResponse,
  GrossWeighmentSlip,
  WeighbridgeLookupResponse,
} from '../../../services/weighbridgeService';
import {
  Truck,
  Scale,
  Clock,
  Warehouse,
  Search,
  Printer,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface QueueItem {
  token: string;
  grossWeight?: number;
  apiItem: PendingGrossQueueItem;
}

const INITIAL_QUEUE: QueueItem[] = [];
const API_QUEUE_FIELDS: Array<{ key: keyof PendingGrossQueueItem; label: string }> = [
  { key: 'gate_token', label: 'Gate token' },
  { key: 'procurement_channel', label: 'Procurement channel' },
  { key: 'mandi_name', label: 'Mandi name' },
  { key: 'tender_number', label: 'Tender number' },
  { key: 'vehicle_number', label: 'Vehicle number' },
  { key: 'driver_name', label: 'Driver name' },
  { key: 'driver_mobile', label: 'Driver mobile' },
  { key: 'transporter_name', label: 'Transporter name' },
  { key: 'material_type', label: 'Material type' },
  { key: 'expected_quantity', label: 'Expected quantity' },
  { key: 'expected_quantity_unit', label: 'Expected quantity unit' },
  { key: 'expected_bags', label: 'Expected bags' },
  { key: 'arrival_date_time', label: 'Arrival date/time' },
  { key: 'inward_status', label: 'Inward status' },
  { key: 'gross_weight', label: 'Gross weight' },
  { key: 'gross_date_time', label: 'Gross date/time' },
  { key: 'gross_slip_number', label: 'Gross slip number' },
];
const LOOKUP_DETAIL_FIELDS: Array<{ key: keyof WeighbridgeLookupResponse; label: string }> = [
  { key: 'gate_token', label: 'Gate token' },
  { key: 'procurement_channel', label: 'Procurement channel' },
  { key: 'mandi_name', label: 'Mandi name' },
  { key: 'tender_number', label: 'Tender number' },
  { key: 'unit_price', label: 'Unit price' },
  { key: 'vehicle_number', label: 'Vehicle number' },
  { key: 'driver_name', label: 'Driver name' },
  { key: 'driver_mobile', label: 'Driver mobile' },
  { key: 'transporter_name', label: 'Transporter name' },
  { key: 'material_type', label: 'Material type' },
  { key: 'material_type_other', label: 'Other material type' },
  { key: 'source_type', label: 'Source type' },
  { key: 'source_name', label: 'Source name' },
  { key: 'source_location', label: 'Source location' },
  { key: 'reference_number', label: 'Reference number' },
  { key: 'challan_number', label: 'Challan number' },
  { key: 'expected_quantity', label: 'Expected quantity' },
  { key: 'expected_quantity_unit', label: 'Quantity unit' },
  { key: 'expected_bags', label: 'Expected bags' },
  { key: 'expected_weight_kg', label: 'Expected weight (kg)' },
  { key: 'inward_status', label: 'Inward status' },
  { key: 'weighment_stage', label: 'Weighment stage' },
  { key: 'existing_gross_weight', label: 'Existing gross weight' },
  { key: 'existing_gross_slip_number', label: 'Existing gross slip number' },
  { key: 'existing_tare_weight', label: 'Existing tare weight' },
  { key: 'existing_net_weight_kg', label: 'Existing net weight (kg)' },
  { key: 'existing_net_weight_quintals', label: 'Existing net weight (quintals)' },
  { key: 'arrival_date_time', label: 'Arrival date/time' },
];
const GROSS_RESULT_FIELDS: Array<{ key: keyof GrossWeighmentResponse; label: string }> = [
  { key: 'id', label: 'Weighment ID' },
  { key: 'gate_token', label: 'Gate token' },
  { key: 'vehicle_number', label: 'Vehicle number' },
  { key: 'procurement_channel', label: 'Procurement channel' },
  { key: 'mandi_name', label: 'Mandi name' },
  { key: 'tender_number', label: 'Tender number' },
  { key: 'unit_price', label: 'Unit price' },
  { key: 'material_type', label: 'Material type' },
  { key: 'source_name', label: 'Source name' },
  { key: 'status', label: 'Status' },
  { key: 'gross_weight', label: 'Gross weight' },
  { key: 'gross_date_time', label: 'Gross date/time' },
  { key: 'gross_slip_number', label: 'Gross slip number' },
  { key: 'gross_operator_id', label: 'Gross operator ID' },
  { key: 'gross_operator_name', label: 'Gross operator name' },
  { key: 'gross_manual_override', label: 'Gross manual override' },
  { key: 'gross_remarks', label: 'Gross remarks' },
  { key: 'tare_weight', label: 'Tare weight' },
  { key: 'tare_date_time', label: 'Tare date/time' },
  { key: 'tare_slip_number', label: 'Tare slip number' },
  { key: 'tare_operator_id', label: 'Tare operator ID' },
  { key: 'tare_operator_name', label: 'Tare operator name' },
  { key: 'tare_manual_override', label: 'Tare manual override' },
  { key: 'tare_remarks', label: 'Tare remarks' },
  { key: 'net_weight_kg', label: 'Net weight (kg)' },
  { key: 'net_weight_quintals', label: 'Net weight (quintals)' },
  { key: 'net_weight_mt', label: 'Net weight (MT)' },
  { key: 'expected_weight_kg', label: 'Expected weight (kg)' },
  { key: 'weight_difference_kg', label: 'Weight difference (kg)' },
  { key: 'weight_difference_quintals', label: 'Weight difference (quintals)' },
  { key: 'discrepancy_percentage', label: 'Discrepancy percentage' },
  { key: 'has_discrepancy', label: 'Has discrepancy' },
  { key: 'discrepancy_reason', label: 'Discrepancy reason' },
  { key: 'discrepancy_status', label: 'Discrepancy status' },
  { key: 'discrepancy_reviewed_by', label: 'Discrepancy reviewed by' },
  { key: 'discrepancy_reviewed_by_name', label: 'Discrepancy reviewed by name' },
  { key: 'discrepancy_reviewed_at', label: 'Discrepancy reviewed at' },
  { key: 'discrepancy_review_notes', label: 'Discrepancy review notes' },
  { key: 'created_at', label: 'Created at' },
];
type GrossSlipDisplayKey = Exclude<keyof GrossWeighmentSlip, 'barcode_image' | 'instructions'>;
const GROSS_SLIP_FIELDS: Array<{ key: GrossSlipDisplayKey; label: string }> = [
  { key: 'mill_name', label: 'Mill name' },
  { key: 'slip_title', label: 'Slip title' },
  { key: 'slip_number', label: 'Slip number' },
  { key: 'gate_token', label: 'Gate token' },
  { key: 'procurement_channel', label: 'Procurement channel' },
  { key: 'mandi_name', label: 'Mandi name' },
  { key: 'tender_number', label: 'Tender number' },
  { key: 'unit_price', label: 'Unit price' },
  { key: 'vehicle_number', label: 'Vehicle number' },
  { key: 'driver_name', label: 'Driver name' },
  { key: 'driver_mobile', label: 'Driver mobile' },
  { key: 'transporter_name', label: 'Transporter name' },
  { key: 'material_type', label: 'Material type' },
  { key: 'source_type', label: 'Source type' },
  { key: 'source_name', label: 'Source name' },
  { key: 'source_location', label: 'Source location' },
  { key: 'reference_number', label: 'Reference number' },
  { key: 'challan_number', label: 'Challan number' },
  { key: 'gross_weight_kg', label: 'Gross weight (kg)' },
  { key: 'gross_date_time', label: 'Gross date/time' },
  { key: 'tare_weight_kg', label: 'Tare weight (kg)' },
  { key: 'tare_date_time', label: 'Tare date/time' },
  { key: 'net_weight_kg', label: 'Net weight (kg)' },
  { key: 'net_weight_quintals', label: 'Net weight (quintals)' },
  { key: 'net_weight_mt', label: 'Net weight (MT)' },
  { key: 'expected_quantity_declared', label: 'Expected quantity' },
  { key: 'weight_difference_kg', label: 'Weight difference (kg)' },
  { key: 'has_discrepancy', label: 'Has discrepancy' },
  { key: 'discrepancy_reason', label: 'Discrepancy reason' },
  { key: 'gross_operator_name', label: 'Gross operator' },
  { key: 'tare_operator_name', label: 'Tare operator' },
  { key: 'next_step', label: 'Next step' },
];
function formatApiValue(key: string, value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';

  if ((key.endsWith('_date_time') || key.endsWith('_at')) && typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleString();
  }

  return String(value);
}

function mapPendingGrossApiItem(item: PendingGrossQueueItem): QueueItem {
  const parsedGrossWeight = item.gross_weight === null || item.gross_weight === undefined
    ? undefined
    : Number(item.gross_weight);
  return {
    token: item.gross_slip_number || item.gate_token || 'Token not provided',
    grossWeight: parsedGrossWeight !== undefined && Number.isFinite(parsedGrossWeight) ? parsedGrossWeight : undefined,
    apiItem: item,
  };
}

export default function WeighbridgePage() {
  const { t } = useLanguage();

  const [queue, setQueue] = useState<QueueItem[]>(INITIAL_QUEUE);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);
  const [queueLoadError, setQueueLoadError] = useState<string | null>(null);
  const [lookupToken, setLookupToken] = useState('');
  const [lookupResult, setLookupResult] = useState<WeighbridgeLookupResponse | null>(null);
  const [isLookingUpToken, setIsLookingUpToken] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [grossWeightInput, setGrossWeightInput] = useState('');
  const [grossMandiName, setGrossMandiName] = useState('');
  const [grossRemarks, setGrossRemarks] = useState('');
  const [grossWeighmentResult, setGrossWeighmentResult] = useState<GrossWeighmentResponse | null>(null);
  const [isSubmittingGross, setIsSubmittingGross] = useState(false);
  const [grossSubmitError, setGrossSubmitError] = useState<string | null>(null);
  const [grossWeighmentSlip, setGrossWeighmentSlip] = useState<GrossWeighmentSlip | null>(null);
  const [isLoadingGrossSlip, setIsLoadingGrossSlip] = useState(false);
  const [grossSlipError, setGrossSlipError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loadPendingGrossQueue = async () => {
        setIsLoadingQueue(true);
        setQueueLoadError(null);

        try {
          const response = await weighbridgeService.getPendingGrossQueue();
          const mappedQueue = Array.isArray(response) ? response.map(mapPendingGrossApiItem) : [];
          setQueue(mappedQueue.length > 0 ? mappedQueue : INITIAL_QUEUE);
        } catch (error) {
          console.error('Failed to load weighbridge queue', error);
          setQueue(INITIAL_QUEUE);
          setQueueLoadError('Could not load the pending gross records from the API.');
        } finally {
          setIsLoadingQueue(false);
        }
      };

      void loadPendingGrossQueue();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const loadGrossWeighmentSlip = async (gateToken: string) => {
    setIsLoadingGrossSlip(true);
    setGrossWeighmentSlip(null);
    setGrossSlipError(null);

    try {
      const response = await weighbridgeService.getGrossWeighmentSlip(gateToken);
      setGrossWeighmentSlip(response);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        setGrossSlipError('No gross weighment slip exists for this token yet. Save the gross weight to generate one.');
      } else {
        console.error('Failed to load gross weighment slip', error);
        setGrossSlipError('The weighment slip could not be loaded. Try again.');
      }
    } finally {
      setIsLoadingGrossSlip(false);
    }
  };

  const handleLookupSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const gateToken = lookupToken.trim();
    if (!gateToken) {
      setLookupError('Enter a gate token to look up the truck.');
      return;
    }

    setIsLookingUpToken(true);
    setLookupError(null);
    setLookupResult(null);
    setGrossWeighmentResult(null);
    setGrossSubmitError(null);
    setGrossWeighmentSlip(null);
    setGrossSlipError(null);

    try {
      const response = await weighbridgeService.lookupByGateToken(gateToken);
      setLookupResult(response);
      setGrossMandiName(response.mandi_name || '');
      setGrossWeightInput('');
      setGrossRemarks('');
      setGrossWeighmentResult(null);
      setGrossSubmitError(null);
      if (response.existing_gross_slip_number) {
        await loadGrossWeighmentSlip(gateToken);
      }
    } catch (error) {
      if (isAxiosError<{ detail?: string }>(error) && error.response?.status === 404) {
        const apiMessage = error.response.data?.detail;
        setLookupError(
          typeof apiMessage === 'string' && apiMessage.trim()
            ? apiMessage
            : `No truck was found for gate token "${gateToken}". Verify the token and try again.`,
        );
      } else {
        console.error('Failed to look up weighbridge gate token', error);
        setLookupError('Could not load truck details. Check the connection and try again.');
      }
    } finally {
      setIsLookingUpToken(false);
    }
  };

  const handleGrossWeighmentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const gateToken = lookupResult?.gate_token?.trim() || lookupToken.trim();
    const grossWeight = Number(grossWeightInput);
    const mandiName = grossMandiName.trim();

    if (!gateToken || !Number.isFinite(grossWeight) || grossWeight <= 0 || !mandiName) {
      setGrossSubmitError('Enter a valid gross weight and mandi name.');
      return;
    }

    setIsSubmittingGross(true);
    setGrossSubmitError(null);
    setGrossWeighmentResult(null);
    setGrossWeighmentSlip(null);
    setGrossSlipError(null);

    try {
      const response = await weighbridgeService.submitGrossWeight({
        gate_token: gateToken,
        gross_weight: grossWeight,
        mandi_name: mandiName,
        remarks: grossRemarks.trim(),
      });
      setGrossWeighmentResult(response);
      await loadGrossWeighmentSlip(gateToken);
    } catch (error) {
      console.error('Failed to submit gross weighment', error);
      setGrossSubmitError('Gross weighment could not be saved. Check the details and try again.');
    } finally {
      setIsSubmittingGross(false);
    }
  };

  const grossWeightCount = queue.filter((item) => item.grossWeight !== undefined).length;
  const expectedQuantityCount = queue.filter((item) => item.apiItem.expected_quantity !== null && item.apiItem.expected_quantity !== undefined).length;
  const visibleQueueFields = API_QUEUE_FIELDS.filter((field) =>
    queue.some((item) => {
      const value = item.apiItem[field.key];
      return value !== null && value !== undefined && !(typeof value === 'string' && !value.trim());
    }),
  );
  const visibleLookupFields = lookupResult
    ? LOOKUP_DETAIL_FIELDS.filter((field) => {
        const value = lookupResult[field.key];
        return value !== null && value !== undefined && !(typeof value === 'string' && !value.trim());
      })
    : [];
  const visibleGrossResultFields = grossWeighmentResult
      ? GROSS_RESULT_FIELDS.filter((field) => {
          const value = grossWeighmentResult[field.key];
          return value !== null && value !== undefined && !(typeof value === 'string' && !value.trim());
        })
      : [];
  const visibleGrossSlipFields = grossWeighmentSlip
    ? GROSS_SLIP_FIELDS.filter((field) => {
        const value = grossWeighmentSlip[field.key];
        return value !== null && value !== undefined && !(typeof value === 'string' && !value.trim());
      })
    : [];

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-4 lg:divide-y-0">
        <div className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pending gross</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{queue.length} <span className="text-xs font-medium text-slate-500">{t('ui_5736894ffc48')}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50">
            <Truck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gross weight provided</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{grossWeightCount} <span className="text-xs font-medium text-slate-500">{t('ui_7a4d63b1ba71')}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50">
            <Scale className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Expected quantity</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{expectedQuantityCount} <span className="text-xs font-medium text-slate-500">{t('ui_5736894ffc48')}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${queueLoadError ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'}`}>
            <Warehouse className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Queue API</p>
            <p className={`text-sm font-bold ${queueLoadError ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>
              {isLoadingQueue ? 'Loading' : queueLoadError ? 'Unavailable' : 'Connected'}
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Weighbridge operations</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Look up a gate token, record gross weight, and review the generated slip.
            </p>
          </div>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={lookupToken}
            onChange={(event) => {
              setLookupToken(event.target.value);
              setLookupResult(null);
              setLookupError(null);
              setGrossWeightInput('');
              setGrossMandiName('');
              setGrossRemarks('');
              setGrossWeighmentResult(null);
              setGrossSubmitError(null);
              setGrossWeighmentSlip(null);
              setGrossSlipError(null);
            }}
            placeholder="e.g. GIN-20261113-0001"
            aria-label="Gate token"
            autoComplete="off"
            required
            disabled={isLookingUpToken}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-mono text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={isLookingUpToken || !lookupToken.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {isLookingUpToken ? 'Looking up…' : 'Get details'}
          </button>
        </form>

        {lookupError && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Truck details
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadGrossWeighmentSlip(lookupResult.gate_token?.trim() || lookupToken.trim())}
                  disabled={isLoadingGrossSlip}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
                >
                  {isLoadingGrossSlip ? 'Loading slip…' : grossWeighmentSlip ? 'Refresh slip' : 'Show slip'}
                </button>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {visibleLookupFields.length} fields
                </span>
              </div>
            </div>
            {visibleLookupFields.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-5 px-1 pt-2 sm:grid-cols-3 lg:grid-cols-4">
                {visibleLookupFields.map((field) => (
                  <div
                    key={field.key}
                    className="min-w-0 border-b border-slate-100 py-3 dark:border-slate-800"
                  >
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {field.label}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold text-slate-900 dark:text-white">
                      {formatApiValue(field.key, lookupResult[field.key])}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-slate-500">The API returned no displayable details.</p>
            )}
          </div>
        )}

        {lookupResult && (
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Record gross weight
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Enter the loaded truck weight in kilograms.</p>
              </div>
              {lookupResult.gate_token && (
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {lookupResult.gate_token}
                </span>
              )}
            </div>
            <form onSubmit={handleGrossWeighmentSubmit} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
              <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gross weight (kg) *
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={grossWeightInput}
                  onChange={(event) => setGrossWeightInput(event.target.value)}
                  disabled={isSubmittingGross}
                  placeholder="e.g. 42000"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mandi name *
                <input
                  type="text"
                  required
                  value={grossMandiName}
                  onChange={(event) => setGrossMandiName(event.target.value)}
                  disabled={isSubmittingGross}
                  placeholder="Enter mandi name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-1">
                Remarks
                <textarea
                  rows={2}
                  value={grossRemarks}
                  onChange={(event) => setGrossRemarks(event.target.value)}
                  disabled={isSubmittingGross}
                  placeholder="Optional notes about this weighing"
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              {grossSubmitError && (
                <p role="alert" className="sm:col-span-2 lg:col-span-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {grossSubmitError}
                </p>
              )}
              <div className="flex justify-end sm:col-span-2 lg:col-span-1">
                <button
                  type="submit"
                  disabled={isSubmittingGross || !grossWeightInput || !grossMandiName.trim()}
                  className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmittingGross
                    ? isLoadingGrossSlip ? 'Loading weighment slip…' : 'Saving gross weight…'
                    : 'Save gross weight'}
                </button>
              </div>
            </form>
          </div>
        )}

        {grossWeighmentResult && (
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Gross weighment saved
              </h3>
              {grossWeighmentResult.status && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {grossWeighmentResult.status}
                </span>
              )}
            </div>
            {visibleGrossResultFields.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3 lg:grid-cols-4">
                {visibleGrossResultFields.map((field) => (
                  <div
                    key={field.key}
                    className="min-w-0 border-b border-slate-100 py-3 dark:border-slate-800"
                  >
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {field.label}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold text-slate-900 dark:text-white">
                      {formatApiValue(field.key, grossWeighmentResult[field.key])}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">The API saved the gross weighment but returned no displayable details.</p>
            )}
          </div>
        )}

        {(grossWeighmentSlip || isLoadingGrossSlip || grossSlipError) && (
          <div id="gross-weighment-slip" className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Gross weighment slip
                </h3>
                {grossWeighmentSlip?.slip_number && (
                  <p className="mt-1 font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                    {grossWeighmentSlip.slip_number}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {grossSlipError && (
                  <button
                    type="button"
                    onClick={() => void loadGrossWeighmentSlip(lookupResult?.gate_token?.trim() || lookupToken.trim())}
                    disabled={isLoadingGrossSlip}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:opacity-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
                  >
                    Retry
                  </button>
                )}
                {grossWeighmentSlip && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 print:hidden"
                  >
                    <Printer className="h-4 w-4" />
                    Print slip
                  </button>
                )}
              </div>
            </div>
            {isLoadingGrossSlip && (
              <p className="p-4 text-sm text-slate-600 dark:text-slate-300">Loading weighment slip…</p>
            )}
            {grossSlipError && (
              <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                {grossSlipError}
              </p>
            )}
            {grossWeighmentSlip && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_160px]">
                <div>
                  {visibleGrossSlipFields.length > 0 ? (
                    <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3 lg:grid-cols-4">
                      {visibleGrossSlipFields.map((field) => (
                        <div
                          key={field.key}
                          className="min-w-0 border-b border-slate-100 py-3 dark:border-slate-800"
                        >
                          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            {field.label}
                          </p>
                          <p className="mt-1 break-words text-xs font-semibold text-slate-900 dark:text-white">
                            {formatApiValue(field.key, grossWeighmentSlip[field.key])}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">The API returned no displayable slip details.</p>
                  )}
                  {grossWeighmentSlip.instructions && grossWeighmentSlip.instructions.length > 0 && (
                    <div className="mt-4 border-l-2 border-amber-400 pl-3">
                      <h4 className="text-xs font-bold text-amber-800 dark:text-amber-200">
                        Instructions
                      </h4>
                      <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {grossWeighmentSlip.instructions.filter(Boolean).map((instruction, index) => (
                          <li key={`${index}-${instruction}`}>{instruction}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {grossWeighmentSlip.barcode_image && (
                  <div className="flex flex-col items-center justify-start pt-3">
                    <Image
                      src={grossWeighmentSlip.barcode_image}
                      alt={`Barcode for ${grossWeighmentSlip.slip_number || grossWeighmentSlip.gate_token || 'weighment slip'}`}
                      width={144}
                      height={144}
                      unoptimized
                      className="h-36 w-36 object-contain"
                    />
                    {grossWeighmentSlip.barcode_data && (
                      <p className="mt-2 break-all text-center text-[10px] font-mono text-slate-500">
                        {grossWeighmentSlip.barcode_data}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pending gross queue</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{queue.length} trucks waiting for gross weighment</p>
          </div>
        </div>

        <div>
          {queueLoadError && (
            <p role="alert" className="py-2 text-sm text-rose-700 dark:text-rose-300">
              {queueLoadError}
            </p>
          )}
          {!isLoadingQueue && !queueLoadError && queue.length === 0 && (
            <p className="py-3 text-sm text-slate-500">
              The API returned no pending gross records.
            </p>
          )}
          {queue.length > 0 && visibleQueueFields.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {visibleQueueFields.map((field) => (
                      <th key={field.key} className="min-w-32 whitespace-nowrap px-4 py-3">
                        {field.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {queue.map((item) => (
                    <tr key={item.token} className="transition-colors hover:bg-teal-50/50 dark:hover:bg-teal-950/20">
                      {visibleQueueFields.map((field) => (
                        <td key={field.key} className="max-w-56 px-4 py-4 font-medium text-slate-800 dark:text-slate-200">
                          <span className="block break-words">
                            {formatApiValue(field.key, item.apiItem[field.key])}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
      <style jsx global>{`
        @media print {
          @page {
            margin: 14mm;
          }

          html,
          body {
            height: auto !important;
            background: #fff !important;
          }

          body * {
            visibility: hidden !important;
          }

          #gross-weighment-slip,
          #gross-weighment-slip * {
            visibility: visible !important;
          }

          #gross-weighment-slip {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            border: 0 !important;
            background: #fff !important;
            box-shadow: none !important;
          }

          #gross-weighment-slip * {
            color: #111827 !important;
            border-color: #d1d5db !important;
          }

          #gross-weighment-slip button {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}