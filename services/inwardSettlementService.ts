import api from '../lib/axios';

/**
 * Inward Processing & Settlement API (14 endpoints)
 * Source: Postman collection "Kongos Rice Mill - Inward Processing & Settlement API"
 *         + "Rice Mill Inward Module - Architecture & API Specification" PDF.
 *
 * {token} = inward token such as INW-GOVT-001 / INW-PVT-002.
 * NOTE: the PDF prints the override URL as ".../manualoverride" but the Postman
 * collection (source of truth) uses ".../manual-override" - we follow Postman.
 */

const tk = (token: string) => encodeURIComponent(token.trim());

export const INWARD_SETTLEMENT_ENDPOINTS = {
  laborRates: '/inward/rates/labor', // GET, PUT
  godownUnloading: (token: string) => `/inward/${tk(token)}/godown-unloading`, // GET
  unloading: (token: string) => `/inward/${tk(token)}/godown-unloading`, // POST
  initialQc: (token: string) => `/inward/${tk(token)}/initial-qc`, // POST
  finalQc: (token: string) => `/inward/${tk(token)}/final-qc`, // POST
  qcSummary: (token: string) => `/inward/${tk(token)}/qc-summary`, // GET
  tareWeighment: (token: string) => `/inward/${tk(token)}/tare-weighment`, // POST
  shortageCheck: (token: string) => `/inward/${tk(token)}/shortage-check`, // GET
  invoices: (token: string) => `/inward/${tk(token)}/invoices`, // GET
  invoiceById: (id: number | string) => `/inward/invoices/${encodeURIComponent(String(id))}`, // GET
  manualOverride: (id: number | string) =>
    `/inward/invoices/${encodeURIComponent(String(id))}/manual-override`, // PATCH
  finalizeSettlement: (token: string) => `/inward/${tk(token)}/finalize-settlement`, // POST
  allInvoices: '/inward/invoices/all', // GET
} as const;

// ---------------------------------------------------------------- types
export type InvoiceType = 'INVOICE_1_LABOR' | 'INVOICE_2_MATERIAL';
export type InvoiceStatus = 'DRAFT_EDITABLE' | 'SETTLED_LOCKED';
export type ProcurementChannelCode = 'GOVT_TENDER' | 'PRIVATE_VENDOR';
export type ShortageAlertLevel = 'RED_SHORTAGE' | 'YELLOW_EXCESS' | 'GREEN_MATCH' | 'NONE';
export type PaymentMode = 'NEFT' | 'RTGS' | 'CASH' | 'CHEQUE' | 'BANK_TRANSFER';
export const PAYMENT_MODES: PaymentMode[] = ['NEFT', 'RTGS', 'CASH', 'CHEQUE', 'BANK_TRANSFER'];

export interface LaborRate {
  high_let_rate: number;
  low_let_rate: number;
  currency?: string;
  is_active?: boolean;
  remarks?: string | null;
  last_updated_at?: string | null;
  last_updated_by?: string | null;
}
export interface LaborRatePayload {
  high_let_rate: number; // > 0
  low_let_rate: number; // > 0
  remarks?: string;
}

export interface GodownUnloadingPayload {
  high_let_bags: number;
  low_let_bags: number;
  godown_number: string;
  godown_id?: number;
  supervisor_notes?: string;
}
export interface GodownUnloading {
  id: number;
  inward_id: number;
  token: string;
  high_let_bags: number;
  low_let_bags: number;
  total_bags: number;
  godown_number?: string | null;
  supervisor_name?: string | null;
  unloaded_at?: string | null;
  supervisor_notes?: string | null;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  invoice_type: InvoiceType | string;
  payee_name?: string | null;
  high_let_bags?: number | null;
  high_let_rate?: number | null;
  low_let_bags?: number | null;
  low_let_rate?: number | null;
  gross_weight_kg?: number | null;
  tare_weight_kg?: number | null;
  net_weight_kg?: number | null;
  rate_per_kg?: number | null;
  total_amount: number;
  status: InvoiceStatus | string;
  is_overridden?: boolean;
  override_reason?: string | null;
}
export interface GodownUnloadingResponse {
  status: string;
  message: string;
  unloading: GodownUnloading;
  invoice_1: Invoice;
}

export interface QcPayload {
  moisture_percent: number; // 0-100, 2dp
  product_ratio_percent: number; // 0-100, 2dp
  bata_kg: number; // >= 0
  remarks?: string;
}
export interface QualityCheck {
  id?: number;
  inward_id?: number;
  qc_stage?: 'INITIAL_QC' | 'FINAL_QC' | string;
  moisture_percent: number;
  product_ratio_percent: number;
  bata_kg: number;
  inspector_name?: string | null;
  inspected_at?: string | null;
  remarks?: string | null;
}
export interface QcSummary {
  token: string;
  vehicle_number?: string | null;
  initial_qc?: QualityCheck | null;
  final_qc?: QualityCheck | null;
  display_avg_moisture?: number | null;
  display_avg_ratio?: number | null;
  total_bata_kg?: number | null;
}

export interface TarePayload {
  tare_weight_kg: number;
  manual_override?: boolean;
  operator_remarks?: string;
}
export interface TareWeighmentResponse {
  status: string;
  message: string;
  weighment: {
    inward_id: number;
    token: string;
    vehicle_number?: string | null;
    gross_weight_kg: number;
    tare_weight_kg: number;
    tare_slip_number?: string | null;
    net_weight_kg: number;
    recorded_at?: string | null;
  };
  invoice_2: Invoice;
}

export interface ShortageCheck {
  token: string;
  vehicle_number?: string | null;
  procurement_channel?: string | null;
  tender_number?: string | null;
  challan_quantity_kg?: number | null;
  actual_net_weight_kg?: number | null;
  difference_kg?: number | null;
  difference_percentage?: number | null;
  alert_level: ShortageAlertLevel | string;
  alert_message?: string | null;
}

export interface InwardInvoices {
  token: string;
  vehicle_number?: string | null;
  procurement_channel?: string | null;
  current_stage?: string | null;
  invoice_1_labor?: Invoice | null;
  invoice_2_material?: Invoice | null;
  shortage_check?: { alert_level: ShortageAlertLevel | string; difference_kg?: number | null } | null;
}

export interface InvoiceAuditLog {
  id: number;
  field_name: string;
  old_value?: string | null;
  new_value?: string | null;
  reason?: string | null;
  modified_by_name?: string | null;
  created_at?: string | null;
}
export interface InvoiceDetail extends Invoice {
  audit_logs?: InvoiceAuditLog[];
  party_id?: number | null;
  purchase_bill_id?: number | null;
  payment_status?: string | null;
  paid_amount?: number | string | null;
  pending_amount?: number | string | null;
}

export interface ManualOverridePayload {
  override_net_weight_kg?: number;
  override_rate_per_kg?: number;
  override_total_amount?: number;
  override_bata_kg?: number;
  adjustment_reason: string; // min 3 chars
}

export interface FinalizePayload {
  payment_mode: PaymentMode;
  approval_notes?: string;
}
export interface FinalizeResponse {
  status: string;
  message: string;
  inward_token: string;
  inward_status: string;
  settled_at?: string | null;
  invoice_1_status?: string;
  invoice_2_status?: string;
}

export interface InvoiceListRow {
  id: number;
  invoice_number: string;
  token: string;
  vehicle_number?: string | null;
  invoice_type: InvoiceType | string;
  procurement_channel?: string | null;
  payee_name?: string | null;
  net_weight_kg?: number | null;
  total_amount: number;
  status: InvoiceStatus | string;
  is_overridden?: boolean;
  shortage_alert_level?: ShortageAlertLevel | string;
  created_at?: string | null;
}
export interface InvoiceListParams {
  channel?: ProcurementChannelCode | '';
  status?: InvoiceStatus | '';
  invoice_type?: InvoiceType | '';
  skip?: number;
  limit?: number;
}

// -------------------------------------------------------------- service
export const inwardSettlementService = {
  // 1. GET /inward/rates/labor
  getLaborRates: async (): Promise<LaborRate> =>
    (await api.get<LaborRate>(INWARD_SETTLEMENT_ENDPOINTS.laborRates)).data,

  // 2. PUT /inward/rates/labor
  updateLaborRates: async (payload: LaborRatePayload): Promise<LaborRate> =>
    (
      await api.put<LaborRate>(INWARD_SETTLEMENT_ENDPOINTS.laborRates, {
        high_let_rate: payload.high_let_rate,
        low_let_rate: payload.low_let_rate,
        ...(payload.remarks?.trim() ? { remarks: payload.remarks.trim() } : {}),
      })
    ).data,

  // 3. POST /inward/{token}/godown-unloading  (auto-generates Invoice 1)
  submitGodownUnloading: async (
    token: string,
    payload: GodownUnloadingPayload,
  ): Promise<GodownUnloadingResponse> =>
    (
      await api.post<GodownUnloadingResponse>(INWARD_SETTLEMENT_ENDPOINTS.unloading(token), {
        ...(payload.godown_id ? { godown_id: payload.godown_id } : {}),
        high_let_bags: payload.high_let_bags,
        low_let_bags: payload.low_let_bags,
        godown_number: payload.godown_number.trim(),
        ...(payload.supervisor_notes?.trim() ? { supervisor_notes: payload.supervisor_notes.trim() } : {}),
      })
    ).data,

  // 4. GET /inward/{token}/godown-unloading
  getGodownUnloading: async (token: string): Promise<GodownUnloading> =>
    (await api.get<GodownUnloading>(INWARD_SETTLEMENT_ENDPOINTS.godownUnloading(token))).data,

  // 5. POST /inward/{token}/initial-qc  (Bata 1)
  submitInitialQc: async (token: string, payload: QcPayload): Promise<QualityCheck> =>
    (await api.post<QualityCheck>(INWARD_SETTLEMENT_ENDPOINTS.initialQc(token), cleanQc(payload))).data,

  // 6. POST /inward/{token}/final-qc  (Bata 2)
  submitFinalQc: async (token: string, payload: QcPayload): Promise<QualityCheck> =>
    (await api.post<QualityCheck>(INWARD_SETTLEMENT_ENDPOINTS.finalQc(token), cleanQc(payload))).data,

  // 7. GET /inward/{token}/qc-summary
  getQcSummary: async (token: string): Promise<QcSummary> =>
    (await api.get<QcSummary>(INWARD_SETTLEMENT_ENDPOINTS.qcSummary(token))).data,

  // 8. POST /inward/{token}/tare-weighment  (auto-generates Invoice 2)
  recordTareWeighment: async (token: string, payload: TarePayload): Promise<TareWeighmentResponse> =>
    (
      await api.post<TareWeighmentResponse>(INWARD_SETTLEMENT_ENDPOINTS.tareWeighment(token), {
        tare_weight_kg: payload.tare_weight_kg,
        manual_override: payload.manual_override ?? false,
        ...(payload.operator_remarks?.trim() ? { operator_remarks: payload.operator_remarks.trim() } : {}),
      })
    ).data,

  // 9. GET /inward/{token}/shortage-check  (Govt tender only)
  getShortageCheck: async (token: string): Promise<ShortageCheck> =>
    (await api.get<ShortageCheck>(INWARD_SETTLEMENT_ENDPOINTS.shortageCheck(token))).data,

  // 10. GET /inward/{token}/invoices
  getInwardInvoices: async (token: string): Promise<InwardInvoices> =>
    (await api.get<InwardInvoices>(INWARD_SETTLEMENT_ENDPOINTS.invoices(token))).data,

  // 11. GET /inward/invoices/{invoice_id}
  getInvoiceById: async (id: number | string): Promise<InvoiceDetail> =>
    (await api.get<InvoiceDetail>(INWARD_SETTLEMENT_ENDPOINTS.invoiceById(id))).data,

  // 12. PATCH /inward/invoices/{invoice_id}/manual-override
  manualOverride: async (id: number | string, payload: ManualOverridePayload): Promise<InvoiceDetail> =>
    (
      await api.patch<InvoiceDetail>(INWARD_SETTLEMENT_ENDPOINTS.manualOverride(id), {
        ...payload,
        adjustment_reason: payload.adjustment_reason.trim(),
      })
    ).data,

  // 13. POST /inward/{token}/finalize-settlement
  finalizeSettlement: async (token: string, payload: FinalizePayload): Promise<FinalizeResponse> =>
    (
      await api.post<FinalizeResponse>(INWARD_SETTLEMENT_ENDPOINTS.finalizeSettlement(token), {
        payment_mode: payload.payment_mode,
        ...(payload.approval_notes?.trim() ? { approval_notes: payload.approval_notes.trim() } : {}),
      })
    ).data,

  // 14. GET /inward/invoices/all?channel=&status=&invoice_type=&skip=&limit=
  listAllInvoices: async (params: InvoiceListParams = {}): Promise<InvoiceListRow[]> => {
    const q: Record<string, string | number> = { skip: params.skip ?? 0, limit: params.limit ?? 50 };
    if (params.channel) q.channel = params.channel;
    if (params.status) q.status = params.status;
    if (params.invoice_type) q.invoice_type = params.invoice_type;
    const data = (await api.get<InvoiceListRow[] | { items?: InvoiceListRow[] }>(
      INWARD_SETTLEMENT_ENDPOINTS.allInvoices,
      { params: q },
    )).data;
    return Array.isArray(data) ? data : data?.items ?? [];
  },

  // 15. GET /inward/farmers/{party_id}/history
  getFarmerHistory: async (id: number | string) =>
    (await api.get(`/inward/farmers/${encodeURIComponent(String(id))}/history`)).data,
};

function cleanQc(p: QcPayload) {
  return {
    moisture_percent: p.moisture_percent,
    product_ratio_percent: p.product_ratio_percent,
    bata_kg: p.bata_kg,
    ...(p.remarks?.trim() ? { remarks: p.remarks.trim() } : {}),
  };
}

export default inwardSettlementService;
