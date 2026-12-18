import api from '../lib/axios';

/**
 * Department, Designation & Role master (HR / Admin / Owner)
 *  - GET    /staff/hr/departments?active_only=      (auto-seeds 8 defaults on first call)
 *  - POST   /staff/hr/departments
 *  - PATCH  /staff/hr/departments/{id}
 *  - DELETE /staff/hr/departments/{id}             soft delete
 *  - GET    /staff/hr/designations?department_id=&active_only=
 *  - POST   /staff/hr/designations
 *  - PATCH  /staff/hr/designations/{id}
 *  - DELETE /staff/hr/designations/{id}            soft delete
 *  - GET    /staff/hr/roles                        (auto-seeds 11 built-in roles incl. supervisor)
 *  - POST   /staff/hr/roles
 *  - PATCH  /staff/hr/roles/{role_id}
 *  - DELETE /staff/hr/roles/{role_id}              soft delete custom role
 */
export interface HrRole {
  id: number;
  name: string;
  display_name: string;
  is_system: boolean;
}

export interface CreateRolePayload {
  name: string;
  display_name?: string;
}

export interface UpdateRolePayload {
  display_name: string;
}

export interface Department {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface Designation {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  department_id?: number | null;
  department_name?: string | null;
  is_active: boolean;
}

export interface DepartmentPayload {
  name?: string;
  code?: string;
  description?: string;
  is_active?: boolean;
}

export interface DesignationPayload extends DepartmentPayload {
  department_id?: number | null;
}

type ListResponse<T> = T[] | { items?: T[] };
const unwrap = <T,>(d: ListResponse<T>): T[] => (Array.isArray(d) ? d : d?.items ?? []);

export const hrMasterService = {
  listDepartments: async (activeOnly = false): Promise<Department[]> => {
    const res = await api.get<ListResponse<Department>>('/staff/hr/departments', {
      params: activeOnly ? { active_only: true } : {},
    });
    return unwrap(res.data);
  },
  createDepartment: async (payload: DepartmentPayload): Promise<Department> =>
    (await api.post<Department>('/staff/hr/departments', payload)).data,
  updateDepartment: async (id: number, payload: DepartmentPayload): Promise<Department> =>
    (await api.patch<Department>(`/staff/hr/departments/${id}`, payload)).data,
  deleteDepartment: async (id: number): Promise<void> => {
    await api.delete(`/staff/hr/departments/${id}`);
  },

  listDesignations: async (opts: { departmentId?: number | null; activeOnly?: boolean } = {}): Promise<Designation[]> => {
    const params: Record<string, string | number | boolean> = {};
    if (opts.departmentId) params.department_id = opts.departmentId;
    if (opts.activeOnly) params.active_only = true;
    const res = await api.get<ListResponse<Designation>>('/staff/hr/designations', { params });
    return unwrap(res.data);
  },
  createDesignation: async (payload: DesignationPayload): Promise<Designation> =>
    (await api.post<Designation>('/staff/hr/designations', payload)).data,
  updateDesignation: async (id: number, payload: DesignationPayload): Promise<Designation> =>
    (await api.patch<Designation>(`/staff/hr/designations/${id}`, payload)).data,
  deleteDesignation: async (id: number): Promise<void> => {
    await api.delete(`/staff/hr/designations/${id}`);
  },

  listRoles: async (): Promise<HrRole[]> => {
    const res = await api.get<ListResponse<HrRole>>('/staff/hr/roles');
    return unwrap(res.data);
  },
  createRole: async (payload: CreateRolePayload): Promise<HrRole> =>
    (await api.post<HrRole>('/staff/hr/roles', payload)).data,
  updateRole: async (roleId: number, payload: UpdateRolePayload): Promise<HrRole> =>
    (await api.patch<HrRole>(`/staff/hr/roles/${roleId}`, payload)).data,
  deleteRole: async (roleId: number): Promise<void> => {
    await api.delete(`/staff/hr/roles/${roleId}`);
  },
};

export default hrMasterService;
