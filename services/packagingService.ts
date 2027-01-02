import { createHttp, type Row } from './moduleApiClient';

/**
 * Phase 3 - Finished Goods & Packaging  ·  /packaging
 * Allowed roles: packaging, supervisor, admin, owner.
 */
export interface NamedMaster {
  id: number;
  name: string;
  code?: string | null;
  [key: string]: unknown;
}
export interface PackagingType extends NamedMaster {
  bag_weight_kg?: number | string | null;
  is_loose?: boolean;
}
export interface FinishedGood {
  id: number;
  sku_code?: string | null;
  name: string;
  [key: string]: unknown;
}
export interface FinishedBatch {
  id: number;
  [key: string]: unknown;
}

const http = createHttp('Finished Goods & Packaging', 'packaging, supervisor, admin, owner');

export const packagingService = {
  listBrands: () => http.list<NamedMaster>('/packaging/brands'),
  createBrand: (b: Record<string, unknown>) => http.post<NamedMaster>('/packaging/brands', b),
  listGrades: () => http.list<NamedMaster>('/packaging/grades'),
  createGrade: (b: Record<string, unknown>) => http.post<NamedMaster>('/packaging/grades', b),
  /** First call auto-seeds the 7 default bag types. */
  listTypes: () => http.list<PackagingType>('/packaging/types'),
  createType: (b: Record<string, unknown>) => http.post<PackagingType>('/packaging/types', b),

  listItems: () => http.list<FinishedGood>('/packaging/items'),
  createItem: (b: Record<string, unknown>) => http.post<FinishedGood>('/packaging/items', b),

  listBatches: (p: { finished_goods_id?: number | string; available_only?: boolean } = {}) =>
    http.list<FinishedBatch>('/packaging/batches', p),
  createBatch: (b: Record<string, unknown>) => http.post<FinishedBatch>('/packaging/batches', b),

  transfer: (b: Record<string, unknown>) => http.post('/packaging/transfer', b),
  adjust: (b: Record<string, unknown>) => http.post('/packaging/adjust', b),
  movements: (p: { batch_id?: number | string } = {}) => http.list<Row>('/packaging/movements', p),
};

export default packagingService;
