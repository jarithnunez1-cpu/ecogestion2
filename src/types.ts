export type UserRole = 'ADMINISTRADOR' | 'RECICLADOR';

export type DataMode = 'cloud' | 'demo';

export type NavRoute =
  | 'dashboard'
  | 'recolectores'
  | 'empresas'
  | 'materiales'
  | 'recolecciones'
  | 'indicadores'
  | 'reportes'
  | 'resumen'
  | 'nueva';

export interface UserSession {
  uid: string;
  nombre: string;
  correo: string;
  rol: UserRole;
  mode: DataMode;
  recolectorId?: string;
}

export type CollectorStatus = 'Activo' | 'Inactivo';
export type CompanyStatus = 'Activa' | 'Inactiva';

export interface Recolector {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  zona: string;
  empresaAsignadaId: string;
  estado: CollectorStatus;
  adminUid: string;
  adminNombre: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface EmpresaAfiliada {
  id: string;
  nombre: string;
  direccion: string;
  contacto: string;
  rubro: string;
  estado: CompanyStatus;
  adminUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TipoMaterial {
  id: string;
  nombreMaterial: string;
  porcentajeMeta: number;
  adminUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Recoleccion {
  id: string;
  fecha: string;
  cantidadKg: number;
  recolectorId: string;
  recolectorCorreo: string;
  empresaId: string;
  materialId: string;
  createdByUid: string;
  createdAtMs: number;
}

export interface RecolectorInput {
  nombre: string;
  correo: string;
  telefono?: string;
  zona?: string;
  empresaAsignadaId?: string;
  estado: CollectorStatus;
}

export interface EmpresaInput {
  nombre: string;
  direccion: string;
  contacto: string;
  rubro?: string;
  estado: CompanyStatus;
}

export interface MaterialInput {
  nombreMaterial: string;
  porcentajeMeta: number;
}

export interface RecoleccionInput {
  fecha: string;
  cantidadKg: number;
  recolectorId: string;
  empresaId: string;
  materialId: string;
}

export const FIELD_LIMITS = {
  nombre: 120,
  correo: 150,
  telefono: 40,
  zona: 100,
  empresaNombre: 140,
  direccion: 200,
  contacto: 120,
  rubro: 100,
  nombreMaterial: 100,
  maxCantidadKg: 1000000,
} as const;

export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
