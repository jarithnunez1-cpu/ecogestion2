import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DATE_PATTERN,
  EMAIL_PATTERN,
  EmpresaAfiliada,
  EmpresaInput,
  FIELD_LIMITS,
  MaterialInput,
  Recoleccion,
  RecoleccionInput,
  Recolector,
  RecolectorInput,
  TipoMaterial,
  UserSession,
} from '../types';

const DEMO_STORAGE_KEY = 'verdeciclo_demo_state_v1';
const BOOTSTRAPPED_ADMIN_EMAIL = 'jarithnunez1@gmail.com';

export interface WorkspaceData {
  recolectores: Recolector[];
  empresas: EmpresaAfiliada[];
  materiales: TipoMaterial[];
  recolecciones: Recoleccion[];
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function cleanStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function validateRecolectorInput(input: RecolectorInput): RecolectorInput {
  const nombre = cleanStr(input.nombre, FIELD_LIMITS.nombre);
  const correo = cleanStr(input.correo, FIELD_LIMITS.correo).toLowerCase();
  const telefono = cleanStr(input.telefono, FIELD_LIMITS.telefono);
  const zona = cleanStr(input.zona, FIELD_LIMITS.zona);
  const empresaAsignadaId = cleanStr(input.empresaAsignadaId, 128);

  if (!nombre) throw new Error('El nombre del recolector es obligatorio.');
  if (!EMAIL_PATTERN.test(correo)) throw new Error('Ingresa un correo electrónico válido.');

  return {
    nombre,
    correo,
    telefono,
    zona,
    empresaAsignadaId,
    estado: input.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
  };
}

export function validateEmpresaInput(input: EmpresaInput): EmpresaInput {
  const nombre = cleanStr(input.nombre, FIELD_LIMITS.empresaNombre);
  const direccion = cleanStr(input.direccion, FIELD_LIMITS.direccion);
  const contacto = cleanStr(input.contacto, FIELD_LIMITS.contacto);
  const rubro = cleanStr(input.rubro, FIELD_LIMITS.rubro);

  if (!nombre) throw new Error('El nombre de la empresa afiliada es obligatorio.');
  if (!direccion) throw new Error('La dirección es obligatoria.');
  if (!contacto) throw new Error('El contacto es obligatorio.');

  return {
    nombre,
    direccion,
    contacto,
    rubro,
    estado: input.estado === 'Inactiva' ? 'Inactiva' : 'Activa',
  };
}

export function validateMaterialInput(input: MaterialInput): MaterialInput {
  const nombreMaterial = cleanStr(input.nombreMaterial, FIELD_LIMITS.nombreMaterial);
  const porcentajeMeta = Number(input.porcentajeMeta);

  if (!nombreMaterial) throw new Error('El nombre del material es obligatorio.');
  if (!Number.isFinite(porcentajeMeta) || porcentajeMeta < 0 || porcentajeMeta > 100) {
    throw new Error('El porcentaje meta debe estar entre 0 y 100.');
  }

  return {
    nombreMaterial,
    porcentajeMeta: Math.round(porcentajeMeta * 100) / 100,
  };
}

export function validateRecoleccionInput(input: RecoleccionInput): RecoleccionInput {
  const fecha = cleanStr(input.fecha, 10);
  const cantidadKg = Number(input.cantidadKg);
  const recolectorId = cleanStr(input.recolectorId, 128);
  const empresaId = cleanStr(input.empresaId, 128);
  const materialId = cleanStr(input.materialId, 128);

  if (!DATE_PATTERN.test(fecha)) throw new Error('Selecciona una fecha válida (AAAA-MM-DD).');
  if (!Number.isFinite(cantidadKg) || cantidadKg <= 0 || cantidadKg > FIELD_LIMITS.maxCantidadKg) {
    throw new Error('La cantidad en kilogramos debe ser mayor que cero.');
  }
  if (!recolectorId) throw new Error('Selecciona un recolector.');
  if (!empresaId) throw new Error('Selecciona una empresa afiliada.');
  if (!materialId) throw new Error('Selecciona un tipo de material.');

  return {
    fecha,
    cantidadKg: Math.round(cantidadKg * 100) / 100,
    recolectorId,
    empresaId,
    materialId,
  };
}

// ============================================================================
// Demo Sandbox Persistence (localStorage)
// ============================================================================

function getInitialDemoData(): WorkspaceData {
  const now = Date.now();
  const d = new Date();
  const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 15);
  const prevYm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  const prev2 = new Date(d.getFullYear(), d.getMonth() - 2, 12);
  const prev2Ym = `${prev2.getFullYear()}-${String(prev2.getMonth() + 1).padStart(2, '0')}`;

  return {
    empresas: [
      {
        id: 'emp-ecoandes',
        nombre: 'EcoAndes S.R.L.',
        direccion: 'Av. 6 de Agosto 2450, Sopocachi, La Paz',
        contacto: '+591 700 12345 · Sofía Vargas',
        rubro: 'Centro de acopio',
        estado: 'Activa',
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 30,
        updatedAtMs: now - 86400000 * 5,
      },
      {
        id: 'emp-recicentro',
        nombre: 'ReciCentro Bolivia',
        direccion: 'Calle Díaz Romero 1320, Miraflores, La Paz',
        contacto: '+591 700 23456 · Javier Paredes',
        rubro: 'Planta clasificadora',
        estado: 'Activa',
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 25,
        updatedAtMs: now - 86400000 * 4,
      },
      {
        id: 'emp-circularsur',
        nombre: 'Circular Sur',
        direccion: 'Av. Bolivia 410, Villa Adela, El Alto',
        contacto: '+591 700 34567 · Paola Condori',
        rubro: 'Industria recicladora',
        estado: 'Activa',
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 20,
        updatedAtMs: now - 86400000 * 3,
      },
      {
        id: 'emp-verdefuturo',
        nombre: 'Verde Futuro',
        direccion: 'Calle 18 de Calacoto 8022, La Paz',
        contacto: '+591 700 45678 · Rodrigo Lima',
        rubro: 'Comercio aliado',
        estado: 'Activa',
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 15,
        updatedAtMs: now - 86400000 * 2,
      },
    ],
    recolectores: [
      {
        id: 'rec-maria',
        nombre: 'María Rojas',
        correo: 'maria.rojas@verdeciclo.com',
        telefono: '+591 715 40112',
        zona: 'Sopocachi · Centro',
        empresaAsignadaId: 'emp-ecoandes',
        estado: 'Activo',
        adminUid: 'demo-admin',
        adminNombre: 'Administración General',
        createdAtMs: now - 86400000 * 28,
        updatedAtMs: now - 86400000 * 2,
      },
      {
        id: 'rec-luis',
        nombre: 'Luis Quispe',
        correo: 'luis.quispe@verdeciclo.com',
        telefono: '+591 720 88910',
        zona: 'Miraflores',
        empresaAsignadaId: 'emp-recicentro',
        estado: 'Activo',
        adminUid: 'demo-admin',
        adminNombre: 'Administración General',
        createdAtMs: now - 86400000 * 24,
        updatedAtMs: now - 86400000 * 2,
      },
      {
        id: 'rec-ana',
        nombre: 'Ana Flores',
        correo: 'ana.flores@verdeciclo.com',
        telefono: '+591 731 19044',
        zona: 'Villa Adela · El Alto',
        empresaAsignadaId: 'emp-circularsur',
        estado: 'Activo',
        adminUid: 'demo-admin',
        adminNombre: 'Administración General',
        createdAtMs: now - 86400000 * 18,
        updatedAtMs: now - 86400000 * 2,
      },
      {
        id: 'rec-carlos',
        nombre: 'Carlos Mendoza',
        correo: 'carlos.mendoza@verdeciclo.com',
        telefono: '+591 740 55218',
        zona: 'Zona Sur · Calacoto',
        empresaAsignadaId: 'emp-verdefuturo',
        estado: 'Activo',
        adminUid: 'demo-admin',
        adminNombre: 'Administración General',
        createdAtMs: now - 86400000 * 12,
        updatedAtMs: now - 86400000 * 1,
      },
    ],
    materiales: [
      {
        id: 'mat-pet',
        nombreMaterial: 'Plástico PET',
        porcentajeMeta: 40,
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 30,
        updatedAtMs: now - 86400000 * 10,
      },
      {
        id: 'mat-carton',
        nombreMaterial: 'Cartón',
        porcentajeMeta: 30,
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 30,
        updatedAtMs: now - 86400000 * 10,
      },
      {
        id: 'mat-vidrio',
        nombreMaterial: 'Vidrio',
        porcentajeMeta: 20,
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 30,
        updatedAtMs: now - 86400000 * 10,
      },
      {
        id: 'mat-aluminio',
        nombreMaterial: 'Aluminio',
        porcentajeMeta: 10,
        adminUid: 'demo-admin',
        createdAtMs: now - 86400000 * 30,
        updatedAtMs: now - 86400000 * 10,
      },
    ],
    recolecciones: [
      {
        id: 'col-1',
        fecha: `${ym}-06`,
        cantidadKg: 142.5,
        recolectorId: 'rec-maria',
        recolectorCorreo: 'maria.rojas@verdeciclo.com',
        empresaId: 'emp-ecoandes',
        materialId: 'mat-pet',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 1,
      },
      {
        id: 'col-2',
        fecha: `${ym}-05`,
        cantidadKg: 98,
        recolectorId: 'rec-luis',
        recolectorCorreo: 'luis.quispe@verdeciclo.com',
        empresaId: 'emp-recicentro',
        materialId: 'mat-carton',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 2,
      },
      {
        id: 'col-3',
        fecha: `${ym}-04`,
        cantidadKg: 113,
        recolectorId: 'rec-carlos',
        recolectorCorreo: 'carlos.mendoza@verdeciclo.com',
        empresaId: 'emp-circularsur',
        materialId: 'mat-vidrio',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 3,
      },
      {
        id: 'col-4',
        fecha: `${ym}-02`,
        cantidadKg: 64.5,
        recolectorId: 'rec-ana',
        recolectorCorreo: 'ana.flores@verdeciclo.com',
        empresaId: 'emp-verdefuturo',
        materialId: 'mat-aluminio',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 4,
      },
      {
        id: 'col-5',
        fecha: `${prevYm}-22`,
        cantidadKg: 210,
        recolectorId: 'rec-maria',
        recolectorCorreo: 'maria.rojas@verdeciclo.com',
        empresaId: 'emp-ecoandes',
        materialId: 'mat-pet',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 20,
      },
      {
        id: 'col-6',
        fecha: `${prevYm}-14`,
        cantidadKg: 165,
        recolectorId: 'rec-luis',
        recolectorCorreo: 'luis.quispe@verdeciclo.com',
        empresaId: 'emp-recicentro',
        materialId: 'mat-carton',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 28,
      },
      {
        id: 'col-7',
        fecha: `${prev2Ym}-18`,
        cantidadKg: 184,
        recolectorId: 'rec-ana',
        recolectorCorreo: 'ana.flores@verdeciclo.com',
        empresaId: 'emp-circularsur',
        materialId: 'mat-pet',
        createdByUid: 'demo-admin',
        createdAtMs: now - 86400000 * 50,
      },
    ],
  };
}

let memoryDemoStore: WorkspaceData | null = null;

function readDemoStore(): WorkspaceData {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seed = memoryDemoStore ?? getInitialDemoData();
      memoryDemoStore = seed;
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as WorkspaceData;
    memoryDemoStore = parsed;
    return parsed;
  } catch {
    if (!memoryDemoStore) {
      memoryDemoStore = getInitialDemoData();
    }
    return memoryDemoStore;
  }
}

function writeDemoStore(data: WorkspaceData): void {
  memoryDemoStore = data;
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignorar si el almacenamiento local está bloqueado en el navegador
  }
}

export function resetDemoStore(): WorkspaceData {
  const fresh = getInitialDemoData();
  writeDemoStore(fresh);
  return fresh;
}

// ============================================================================
// Cloud Session Resolution (Firebase Auth + Firestore)
// ============================================================================

export async function resolveCloudSession(user: User): Promise<UserSession | null> {
  const email = (user.email ?? '').trim().toLowerCase();
  if (!email || !user.emailVerified) {
    return null;
  }

  const adminRef = doc(db, 'admins', user.uid);
  try {
    const adminSnap = await getDoc(adminRef);
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      return {
        uid: user.uid,
        nombre: String(data.nombre || user.displayName || email),
        correo: email,
        rol: 'ADMINISTRADOR',
        mode: 'cloud',
      };
    }

    if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
      const adminName = cleanStr(user.displayName || 'Administración', FIELD_LIMITS.nombre) || 'Administración';
      await setDoc(adminRef, {
        nombre: adminName,
        correo: email,
        createdAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        nombre: adminName,
        correo: email,
        rol: 'ADMINISTRADOR',
        mode: 'cloud',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }

  const allowedRef = doc(db, 'allowed_collectors', email);
  try {
    const allowedSnap = await getDoc(allowedRef);
    if (allowedSnap.exists()) {
      const allowedData = allowedSnap.data();
      return {
        uid: user.uid,
        nombre: String(allowedData.nombre || user.displayName || email),
        correo: email,
        rol: 'RECICLADOR',
        mode: 'cloud',
        recolectorId: String(allowedData.recolectorId),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `allowed_collectors/${email}`);
  }

  return null;
}

// ============================================================================
// Unified Read / Write API
// ============================================================================

export async function loadWorkspaceData(session: UserSession): Promise<WorkspaceData> {
  if (session.mode === 'demo') {
    const data = readDemoStore();
    if (session.rol === 'RECICLADOR' && session.recolectorId) {
      return {
        recolectores: data.recolectores.filter((r) => r.id === session.recolectorId),
        empresas: data.empresas,
        materiales: data.materiales,
        recolecciones: data.recolecciones.filter((c) => c.recolectorId === session.recolectorId),
      };
    }
    return data;
  }

  const recolectoresPath = 'recolectores';
  const empresasPath = 'empresas_afiliadas';
  const materialesPath = 'tipos_material';
  const recoleccionesPath = 'recolecciones';

  let recolectores: Recolector[] = [];
  let empresas: EmpresaAfiliada[] = [];
  let materiales: TipoMaterial[] = [];
  let recolecciones: Recoleccion[] = [];

  try {
    const qRec =
      session.rol === 'ADMINISTRADOR'
        ? query(collection(db, recolectoresPath), limit(200))
        : query(collection(db, recolectoresPath), where('correo', '==', session.correo), limit(1));
    const snap = await getDocs(qRec);
    recolectores = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        nombre: String(v.nombre ?? ''),
        correo: String(v.correo ?? ''),
        telefono: String(v.telefono ?? ''),
        zona: String(v.zona ?? ''),
        empresaAsignadaId: String(v.empresaAsignadaId ?? ''),
        estado: v.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
        adminUid: String(v.adminUid ?? ''),
        adminNombre: String(v.adminNombre ?? ''),
        createdAtMs: toMs(v.createdAt),
        updatedAtMs: toMs(v.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recolectoresPath);
  }

  try {
    const snap = await getDocs(query(collection(db, empresasPath), limit(200)));
    empresas = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        nombre: String(v.nombre ?? ''),
        direccion: String(v.direccion ?? ''),
        contacto: String(v.contacto ?? ''),
        rubro: String(v.rubro ?? ''),
        estado: v.estado === 'Inactiva' ? 'Inactiva' : 'Activa',
        adminUid: String(v.adminUid ?? ''),
        createdAtMs: toMs(v.createdAt),
        updatedAtMs: toMs(v.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, empresasPath);
  }

  try {
    const snap = await getDocs(query(collection(db, materialesPath), limit(200)));
    materiales = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        nombreMaterial: String(v.nombreMaterial ?? ''),
        porcentajeMeta: Number(v.porcentajeMeta ?? 0),
        adminUid: String(v.adminUid ?? ''),
        createdAtMs: toMs(v.createdAt),
        updatedAtMs: toMs(v.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, materialesPath);
  }

  try {
    const qCol =
      session.rol === 'ADMINISTRADOR'
        ? query(collection(db, recoleccionesPath), limit(300))
        : query(
            collection(db, recoleccionesPath),
            where('recolectorCorreo', '==', session.correo),
            limit(200)
          );
    const snap = await getDocs(qCol);
    recolecciones = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        fecha: String(v.fecha ?? ''),
        cantidadKg: Number(v.cantidadKg ?? 0),
        recolectorId: String(v.recolectorId ?? ''),
        recolectorCorreo: String(v.recolectorCorreo ?? ''),
        empresaId: String(v.empresaId ?? ''),
        materialId: String(v.materialId ?? ''),
        createdByUid: String(v.createdByUid ?? ''),
        createdAtMs: toMs(v.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recoleccionesPath);
  }

  recolectores.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  empresas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  materiales.sort((a, b) => a.nombreMaterial.localeCompare(b.nombreMaterial, 'es'));
  recolecciones.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.createdAtMs - a.createdAtMs);

  return { recolectores, empresas, materiales, recolecciones };
}

// ============================================================================
// Recolectores CRUD
// ============================================================================

export async function createRecolector(
  session: UserSession,
  rawInput: RecolectorInput
): Promise<void> {
  const input = validateRecolectorInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    if (store.recolectores.some((r) => r.correo.toLowerCase() === input.correo)) {
      throw new Error('Ya existe un recolector registrado con ese correo.');
    }
    const now = Date.now();
    store.recolectores.push({
      id: `rec-${crypto.randomUUID().slice(0, 8)}`,
      nombre: input.nombre,
      correo: input.correo,
      telefono: input.telefono || '',
      zona: input.zona || '',
      empresaAsignadaId: input.empresaAsignadaId || '',
      estado: input.estado,
      adminUid: session.uid,
      adminNombre: session.nombre,
      createdAtMs: now,
      updatedAtMs: now,
    });
    writeDemoStore(store);
    return;
  }

  const allowedRef = doc(db, 'allowed_collectors', input.correo);
  try {
    const existingAllowed = await getDoc(allowedRef);
    if (existingAllowed.exists()) {
      throw new Error('Ya existe un recolector registrado con ese correo.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('Ya existe')) throw error;
    handleFirestoreError(error, OperationType.GET, `allowed_collectors/${input.correo}`);
  }

  const newDocRef = doc(collection(db, 'recolectores'));
  try {
    const batch = writeBatch(db);
    batch.set(newDocRef, {
      nombre: input.nombre,
      correo: input.correo,
      telefono: input.telefono || '',
      zona: input.zona || '',
      empresaAsignadaId: input.empresaAsignadaId || '',
      estado: input.estado,
      adminUid: session.uid,
      adminNombre: cleanStr(session.nombre, FIELD_LIMITS.nombre) || 'Administrador',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(allowedRef, {
      recolectorId: newDocRef.id,
      nombre: input.nombre,
      adminUid: session.uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `recolectores/${newDocRef.id}`);
  }
}

export async function updateRecolector(
  session: UserSession,
  recolector: Recolector,
  rawInput: RecolectorInput
): Promise<void> {
  const input = validateRecolectorInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    if (
      store.recolectores.some(
        (r) => r.id !== recolector.id && r.correo.toLowerCase() === input.correo
      )
    ) {
      throw new Error('Otro recolector ya utiliza ese correo.');
    }
    store.recolectores = store.recolectores.map((r) =>
      r.id === recolector.id
        ? {
            ...r,
            nombre: input.nombre,
            correo: input.correo,
            telefono: input.telefono || '',
            zona: input.zona || '',
            empresaAsignadaId: input.empresaAsignadaId || '',
            estado: input.estado,
            updatedAtMs: Date.now(),
          }
        : r
    );
    writeDemoStore(store);
    return;
  }

  const emailChanged = recolector.correo.toLowerCase() !== input.correo;
  const newAllowedRef = doc(db, 'allowed_collectors', input.correo);

  if (emailChanged) {
    try {
      const taken = await getDoc(newAllowedRef);
      if (taken.exists()) {
        throw new Error('Otro recolector ya utiliza ese correo.');
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('ya utiliza')) throw error;
      handleFirestoreError(error, OperationType.GET, `allowed_collectors/${input.correo}`);
    }
  }

  const recRef = doc(db, 'recolectores', recolector.id);
  try {
    const batch = writeBatch(db);
    batch.update(recRef, {
      nombre: input.nombre,
      correo: input.correo,
      telefono: input.telefono || '',
      zona: input.zona || '',
      empresaAsignadaId: input.empresaAsignadaId || '',
      estado: input.estado,
      updatedAt: serverTimestamp(),
    });

    if (emailChanged) {
      batch.delete(doc(db, 'allowed_collectors', recolector.correo.toLowerCase()));
      batch.set(newAllowedRef, {
        recolectorId: recolector.id,
        nombre: input.nombre,
        adminUid: session.uid,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(newAllowedRef, {
        recolectorId: recolector.id,
        nombre: input.nombre,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `recolectores/${recolector.id}`);
  }
}

export async function deleteRecolector(
  session: UserSession,
  recolector: Recolector
): Promise<void> {
  if (session.mode === 'demo') {
    const store = readDemoStore();
    if (store.recolecciones.some((c) => c.recolectorId === recolector.id)) {
      throw new Error('No se puede eliminar: el recolector tiene recolecciones históricas.');
    }
    store.recolectores = store.recolectores.filter((r) => r.id !== recolector.id);
    writeDemoStore(store);
    return;
  }

  try {
    const histSnap = await getDocs(
      query(
        collection(db, 'recolecciones'),
        where('recolectorId', '==', recolector.id),
        limit(1)
      )
    );
    if (!histSnap.empty) {
      throw new Error('No se puede eliminar: el recolector tiene recolecciones históricas.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('recolecciones históricas')) throw error;
    handleFirestoreError(error, OperationType.LIST, 'recolecciones');
  }

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'recolectores', recolector.id));
    batch.delete(doc(db, 'allowed_collectors', recolector.correo.toLowerCase()));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `recolectores/${recolector.id}`);
  }
}

// ============================================================================
// Empresas Afiliadas CRUD
// ============================================================================

export async function createEmpresa(
  session: UserSession,
  rawInput: EmpresaInput
): Promise<void> {
  const input = validateEmpresaInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    const now = Date.now();
    store.empresas.push({
      id: `emp-${crypto.randomUUID().slice(0, 8)}`,
      nombre: input.nombre,
      direccion: input.direccion,
      contacto: input.contacto,
      rubro: input.rubro || '',
      estado: input.estado,
      adminUid: session.uid,
      createdAtMs: now,
      updatedAtMs: now,
    });
    writeDemoStore(store);
    return;
  }

  const ref = doc(collection(db, 'empresas_afiliadas'));
  try {
    await setDoc(ref, {
      nombre: input.nombre,
      direccion: input.direccion,
      contacto: input.contacto,
      rubro: input.rubro || '',
      estado: input.estado,
      adminUid: session.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `empresas_afiliadas/${ref.id}`);
  }
}

export async function updateEmpresa(
  session: UserSession,
  empresaId: string,
  rawInput: EmpresaInput
): Promise<void> {
  const input = validateEmpresaInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    store.empresas = store.empresas.map((e) =>
      e.id === empresaId
        ? {
            ...e,
            nombre: input.nombre,
            direccion: input.direccion,
            contacto: input.contacto,
            rubro: input.rubro || '',
            estado: input.estado,
            updatedAtMs: Date.now(),
          }
        : e
    );
    writeDemoStore(store);
    return;
  }

  try {
    await updateDoc(doc(db, 'empresas_afiliadas', empresaId), {
      nombre: input.nombre,
      direccion: input.direccion,
      contacto: input.contacto,
      rubro: input.rubro || '',
      estado: input.estado,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `empresas_afiliadas/${empresaId}`);
  }
}

export async function deleteEmpresa(
  session: UserSession,
  empresaId: string
): Promise<void> {
  if (session.mode === 'demo') {
    const store = readDemoStore();
    if (store.recolecciones.some((c) => c.empresaId === empresaId)) {
      throw new Error('No se puede eliminar: la empresa tiene recolecciones históricas.');
    }
    store.empresas = store.empresas.filter((e) => e.id !== empresaId);
    writeDemoStore(store);
    return;
  }

  try {
    const histSnap = await getDocs(
      query(
        collection(db, 'recolecciones'),
        where('empresaId', '==', empresaId),
        limit(1)
      )
    );
    if (!histSnap.empty) {
      throw new Error('No se puede eliminar: la empresa tiene recolecciones históricas.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('recolecciones históricas')) throw error;
    handleFirestoreError(error, OperationType.LIST, 'recolecciones');
  }

  try {
    await deleteDoc(doc(db, 'empresas_afiliadas', empresaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `empresas_afiliadas/${empresaId}`);
  }
}

// ============================================================================
// Tipos de Material CRUD
// ============================================================================

export async function createMaterial(
  session: UserSession,
  rawInput: MaterialInput
): Promise<void> {
  const input = validateMaterialInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    const now = Date.now();
    store.materiales.push({
      id: `mat-${crypto.randomUUID().slice(0, 8)}`,
      nombreMaterial: input.nombreMaterial,
      porcentajeMeta: input.porcentajeMeta,
      adminUid: session.uid,
      createdAtMs: now,
      updatedAtMs: now,
    });
    writeDemoStore(store);
    return;
  }

  const ref = doc(collection(db, 'tipos_material'));
  try {
    await setDoc(ref, {
      nombreMaterial: input.nombreMaterial,
      porcentajeMeta: input.porcentajeMeta,
      adminUid: session.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tipos_material/${ref.id}`);
  }
}

export async function updateMaterial(
  session: UserSession,
  materialId: string,
  rawInput: MaterialInput
): Promise<void> {
  const input = validateMaterialInput(rawInput);

  if (session.mode === 'demo') {
    const store = readDemoStore();
    store.materiales = store.materiales.map((m) =>
      m.id === materialId
        ? {
            ...m,
            nombreMaterial: input.nombreMaterial,
            porcentajeMeta: input.porcentajeMeta,
            updatedAtMs: Date.now(),
          }
        : m
    );
    writeDemoStore(store);
    return;
  }

  try {
    await updateDoc(doc(db, 'tipos_material', materialId), {
      nombreMaterial: input.nombreMaterial,
      porcentajeMeta: input.porcentajeMeta,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tipos_material/${materialId}`);
  }
}

export async function deleteMaterial(
  session: UserSession,
  materialId: string
): Promise<void> {
  if (session.mode === 'demo') {
    const store = readDemoStore();
    if (store.recolecciones.some((c) => c.materialId === materialId)) {
      throw new Error('No se puede eliminar: el material tiene recolecciones históricas.');
    }
    store.materiales = store.materiales.filter((m) => m.id !== materialId);
    writeDemoStore(store);
    return;
  }

  try {
    const histSnap = await getDocs(
      query(
        collection(db, 'recolecciones'),
        where('materialId', '==', materialId),
        limit(1)
      )
    );
    if (!histSnap.empty) {
      throw new Error('No se puede eliminar: el material tiene recolecciones históricas.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('recolecciones históricas')) throw error;
    handleFirestoreError(error, OperationType.LIST, 'recolecciones');
  }

  try {
    await deleteDoc(doc(db, 'tipos_material', materialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tipos_material/${materialId}`);
  }
}

// ============================================================================
// Recolecciones
// ============================================================================

export async function createRecoleccion(
  session: UserSession,
  rawInput: RecoleccionInput,
  recolectorCorreo: string
): Promise<void> {
  const input = validateRecoleccionInput(rawInput);
  const correo = cleanStr(recolectorCorreo, FIELD_LIMITS.correo).toLowerCase();
  if (!EMAIL_PATTERN.test(correo)) {
    throw new Error('El recolector seleccionado no tiene un correo válido.');
  }

  if (session.mode === 'demo') {
    const store = readDemoStore();
    store.recolecciones.unshift({
      id: `col-${crypto.randomUUID().slice(0, 8)}`,
      fecha: input.fecha,
      cantidadKg: input.cantidadKg,
      recolectorId: input.recolectorId,
      recolectorCorreo: correo,
      empresaId: input.empresaId,
      materialId: input.materialId,
      createdByUid: session.uid,
      createdAtMs: Date.now(),
    });
    writeDemoStore(store);
    return;
  }

  const ref = doc(collection(db, 'recolecciones'));
  try {
    await setDoc(ref, {
      fecha: input.fecha,
      cantidadKg: input.cantidadKg,
      recolectorId: input.recolectorId,
      recolectorCorreo: correo,
      empresaId: input.empresaId,
      materialId: input.materialId,
      createdByUid: session.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `recolecciones/${ref.id}`);
  }
}

// ============================================================================
// Seed Cloud Sample Data (Explicit user action, <= 10 docs)
// ============================================================================

export async function seedCloudSampleData(session: UserSession): Promise<void> {
  if (session.mode !== 'cloud' || session.rol !== 'ADMINISTRADOR') return;

  const today = new Date().toISOString().slice(0, 10);
  const batch = writeBatch(db);

  const emp1 = doc(db, 'empresas_afiliadas', 'emp_ecoandes');
  const emp2 = doc(db, 'empresas_afiliadas', 'emp_recicentro');
  const rec1 = doc(db, 'recolectores', 'rec_maria_rojas');
  const rec2 = doc(db, 'recolectores', 'rec_luis_quispe');
  const allow1 = doc(db, 'allowed_collectors', 'maria.rojas@verdeciclo.com');
  const allow2 = doc(db, 'allowed_collectors', 'luis.quispe@verdeciclo.com');
  const mat1 = doc(db, 'tipos_material', 'mat_plastico_pet');
  const mat2 = doc(db, 'tipos_material', 'mat_carton');
  const col1 = doc(db, 'recolecciones', 'col_inicial_1');
  const col2 = doc(db, 'recolecciones', 'col_inicial_2');

  batch.set(emp1, {
    nombre: 'EcoAndes S.R.L.',
    direccion: 'Av. 6 de Agosto 2450, Sopocachi, La Paz',
    contacto: '+591 700 12345 · Sofía Vargas',
    rubro: 'Centro de acopio',
    estado: 'Activa',
    adminUid: session.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(emp2, {
    nombre: 'ReciCentro Bolivia',
    direccion: 'Calle Díaz Romero 1320, Miraflores, La Paz',
    contacto: '+591 700 23456 · Javier Paredes',
    rubro: 'Planta clasificadora',
    estado: 'Activa',
    adminUid: session.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(rec1, {
    nombre: 'María Rojas',
    correo: 'maria.rojas@verdeciclo.com',
    telefono: '+591 715 40112',
    zona: 'Sopocachi · Centro',
    empresaAsignadaId: 'emp_ecoandes',
    estado: 'Activo',
    adminUid: session.uid,
    adminNombre: cleanStr(session.nombre, FIELD_LIMITS.nombre) || 'Administrador',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(allow1, {
    recolectorId: 'rec_maria_rojas',
    nombre: 'María Rojas',
    adminUid: session.uid,
    createdAt: serverTimestamp(),
  });

  batch.set(rec2, {
    nombre: 'Luis Quispe',
    correo: 'luis.quispe@verdeciclo.com',
    telefono: '+591 720 88910',
    zona: 'Miraflores',
    empresaAsignadaId: 'emp_recicentro',
    estado: 'Activo',
    adminUid: session.uid,
    adminNombre: cleanStr(session.nombre, FIELD_LIMITS.nombre) || 'Administrador',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(allow2, {
    recolectorId: 'rec_luis_quispe',
    nombre: 'Luis Quispe',
    adminUid: session.uid,
    createdAt: serverTimestamp(),
  });

  batch.set(mat1, {
    nombreMaterial: 'Plástico PET',
    porcentajeMeta: 40,
    adminUid: session.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(mat2, {
    nombreMaterial: 'Cartón',
    porcentajeMeta: 30,
    adminUid: session.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(col1, {
    fecha: today,
    cantidadKg: 128,
    recolectorId: 'rec_maria_rojas',
    recolectorCorreo: 'maria.rojas@verdeciclo.com',
    empresaId: 'emp_ecoandes',
    materialId: 'mat_plastico_pet',
    createdByUid: session.uid,
    createdAt: serverTimestamp(),
  });
  batch.set(col2, {
    fecha: today,
    cantidadKg: 86,
    recolectorId: 'rec_luis_quispe',
    recolectorCorreo: 'luis.quispe@verdeciclo.com',
    empresaId: 'emp_recicentro',
    materialId: 'mat_carton',
    createdByUid: session.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_sample_data');
  }
}
