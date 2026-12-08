import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { EmpresasView } from './components/EmpresasView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { MaterialesView } from './components/MaterialesView';
import { RecoleccionesView } from './components/RecoleccionesView';
import { RecolectoresView } from './components/RecolectoresView';
import { ReportesView } from './components/ReportesView';
import { auth, googleProvider } from './firebase';
import {
  createEmpresa,
  createMaterial,
  createRecoleccion,
  createRecolector,
  deleteEmpresa,
  deleteMaterial,
  deleteRecolector,
  loadWorkspaceData,
  resetDemoStore,
  resolveCloudSession,
  seedCloudSampleData,
  updateEmpresa,
  updateMaterial,
  updateRecolector,
  WorkspaceData,
} from './services/recyclingStore';
import {
  EmpresaInput,
  MaterialInput,
  NavRoute,
  RecoleccionInput,
  Recolector,
  RecolectorInput,
  UserRole,
  UserSession,
} from './types';

interface ToastState {
  message: string;
  isError: boolean;
}

function CollectorSummary({
  session,
  data,
  onNavigate,
}: {
  session: UserSession;
  data: WorkspaceData;
  onNavigate: (route: NavRoute) => void;
}) {
  const ym = new Date().toISOString().slice(0, 7);
  const monthCollections = data.recolecciones.filter((c) => c.fecha.startsWith(ym));
  const totalKg = monthCollections.reduce((sum, c) => sum + c.cantidadKg, 0);
  const matMap = new Map(data.materiales.map((m) => [m.id, m.nombreMaterial]));

  const byMat = new Map<string, { name: string; count: number; kg: number }>();
  for (const c of monthCollections) {
    const name = matMap.get(c.materialId) ?? 'Material';
    const prev = byMat.get(c.materialId) ?? { name, count: 0, kg: 0 };
    byMat.set(c.materialId, {
      name,
      count: prev.count + 1,
      kg: prev.kg + c.cantidadKg,
    });
  }
  const rows = Array.from(byMat.values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#23745c]">
            Mi actividad
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Hola, {session.nombre}
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Resumen de tus recolecciones durante el mes en curso ({ym}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('nueva')}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors cursor-pointer self-start sm:self-auto"
        >
          Registrar recolección
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <span className="text-xs font-medium text-[#687a70]">Total del mes</span>
          <p className="mt-3 text-3xl font-display font-extrabold text-[#172a25] font-mono tabular-nums">
            {new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(totalKg)}{' '}
            <span className="text-base font-semibold text-[#52665c]">kg</span>
          </p>
        </article>
        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <span className="text-xs font-medium text-[#687a70]">Entregas registradas</span>
          <p className="mt-3 text-3xl font-display font-extrabold text-[#172a25] font-mono tabular-nums">
            {monthCollections.length}
          </p>
        </article>
        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <span className="text-xs font-medium text-[#687a70]">Materiales distintos</span>
          <p className="mt-3 text-3xl font-display font-extrabold text-[#172a25] font-mono tabular-nums">
            {rows.length}
          </p>
        </article>
      </div>

      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e5ebe7]">
          <h2 className="text-base font-bold text-[#172a25]">Detalle por material</h2>
        </div>
        {rows.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#778780]">
            Aún no registraste recolecciones este mes.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Material</th>
                  <th className="py-3 px-4 text-right">Recolecciones</th>
                  <th className="py-3 px-5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {rows.map((r) => (
                  <tr key={r.name}>
                    <td className="py-3.5 px-5 font-semibold text-[#172a25]">{r.name}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#52665c]">
                      {r.count}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-[#123b32]">
                      {new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(r.kg)} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function VerdeCicloApp() {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);

  const [session, setSession] = useState<UserSession | null>(null);
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [dataLoading, setDataLoading] = useState(false);
  const [data, setData] = useState<WorkspaceData>({
    recolectores: [],
    empresas: [],
    materiales: [],
    recolecciones: [],
  });

  const [collectorModalOpen, setCollectorModalOpen] = useState(false);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3600);
  }, []);

  const refreshData = useCallback(
    async (activeSession: UserSession) => {
      setDataLoading(true);
      try {
        const loaded = await loadWorkspaceData(activeSession);
        setData(loaded);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'No se pudieron cargar los datos.',
          true
        );
      } finally {
        setDataLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 1500);

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      window.clearTimeout(fallbackTimer);
      if (!fbUser) {
        setSession((prev) => (prev?.mode === 'demo' ? prev : null));
        setUnauthorizedEmail(null);
        setAuthReady(true);
        return;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const resolved = await resolveCloudSession(fbUser);
        if (!resolved) {
          setUnauthorizedEmail(fbUser.email ?? 'usuario');
          setSession(null);
        } else {
          setUnauthorizedEmail(null);
          setSession(resolved);
          setRoute(resolved.rol === 'ADMINISTRADOR' ? 'dashboard' : 'resumen');
          await refreshData(resolved);
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Error al validar tu sesión.'
        );
      } finally {
        setAuthLoading(false);
        setAuthReady(true);
      }
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, [refreshData]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google.'
      );
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setAuthError(null);
    setUnauthorizedEmail(null);
    const demoSession: UserSession =
      role === 'ADMINISTRADOR'
        ? {
            uid: 'demo-admin',
            nombre: 'Administración Demo',
            correo: 'admin.demo@verdeciclo.com',
            rol: 'ADMINISTRADOR',
            mode: 'demo',
          }
        : {
            uid: 'demo-collector',
            nombre: 'María Rojas',
            correo: 'maria.rojas@verdeciclo.com',
            rol: 'RECICLADOR',
            mode: 'demo',
            recolectorId: 'rec-maria',
          };
    setSession(demoSession);
    setRoute(role === 'ADMINISTRADOR' ? 'dashboard' : 'resumen');
    await refreshData(demoSession);
  };

  const handleSignOut = async () => {
    if (session?.mode === 'cloud' || auth.currentUser) {
      await signOut(auth);
    }
    setSession(null);
    setUnauthorizedEmail(null);
    setData({ recolectores: [], empresas: [], materiales: [], recolecciones: [] });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7f5]">
        <p className="text-sm font-medium text-[#52665c]">Cargando VerdeCiclo...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        loading={authLoading}
        authError={authError}
        unauthorizedEmail={unauthorizedEmail}
        onGoogleLogin={handleGoogleLogin}
        onDemoLogin={handleDemoLogin}
        onSignOut={handleSignOut}
      />
    );
  }

  const handleCreateRecolector = async (input: RecolectorInput) => {
    await createRecolector(session, input);
    await refreshData(session);
    showToast('Recolector agregado correctamente.');
  };

  const handleUpdateRecolector = async (item: Recolector, input: RecolectorInput) => {
    await updateRecolector(session, item, input);
    await refreshData(session);
    showToast('Datos del recolector actualizados.');
  };

  const handleDeleteRecolector = async (item: Recolector) => {
    try {
      await deleteRecolector(session, item);
      await refreshData(session);
      showToast('Recolector eliminado.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const handleCreateEmpresa = async (input: EmpresaInput) => {
    await createEmpresa(session, input);
    await refreshData(session);
    showToast('Empresa afiliada agregada correctamente.');
  };

  const handleUpdateEmpresa = async (id: string, input: EmpresaInput) => {
    await updateEmpresa(session, id, input);
    await refreshData(session);
    showToast('Empresa afiliada actualizada.');
  };

  const handleDeleteEmpresa = async (id: string) => {
    try {
      await deleteEmpresa(session, id);
      await refreshData(session);
      showToast('Empresa afiliada eliminada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const handleCreateMaterial = async (input: MaterialInput) => {
    await createMaterial(session, input);
    await refreshData(session);
    showToast('Material creado correctamente.');
  };

  const handleUpdateMaterial = async (id: string, input: MaterialInput) => {
    await updateMaterial(session, id, input);
    await refreshData(session);
    showToast('Material actualizado.');
  };

  const handleDeleteMaterial = async (id: string) => {
    try {
      await deleteMaterial(session, id);
      await refreshData(session);
      showToast('Material eliminado.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const handleCreateRecoleccion = async (
    input: RecoleccionInput,
    recolectorCorreo: string
  ) => {
    await createRecoleccion(session, input, recolectorCorreo);
    await refreshData(session);
    showToast('Recolección registrada.');
  };

  const handleSeedCloud = async () => {
    await seedCloudSampleData(session);
    await refreshData(session);
    showToast('Datos de ejemplo cargados en Firebase.');
  };

  const handleResetDemo = () => {
    const fresh = resetDemoStore();
    setData(fresh);
    showToast('Datos de demostración restablecidos.');
  };

  return (
    <AppShell
      session={session}
      activeRoute={route}
      onNavigate={setRoute}
      onSignOut={handleSignOut}
      onRefresh={() => refreshData(session)}
      refreshing={dataLoading}
    >
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 top-5 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.isError ? 'bg-[#a83d38]' : 'bg-[#123b32]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {session.rol === 'ADMINISTRADOR' ? (
        <>
          {(route === 'dashboard' || route === 'indicadores') && (
            <DashboardView
              mode={session.mode}
              recolectores={data.recolectores}
              empresas={data.empresas}
              materiales={data.materiales}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              onNavigate={setRoute}
              onOpenNewCollector={() => {
                setRoute('recolectores');
                setCollectorModalOpen(true);
              }}
              onOpenNewCompany={() => {
                setRoute('empresas');
                setCompanyModalOpen(true);
              }}
              onSeedCloud={session.mode === 'cloud' ? handleSeedCloud : undefined}
              onResetDemo={session.mode === 'demo' ? handleResetDemo : undefined}
            />
          )}

          {route === 'recolectores' && (
            <RecolectoresView
              recolectores={data.recolectores}
              empresas={data.empresas}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              onCreate={handleCreateRecolector}
              onUpdate={handleUpdateRecolector}
              onDelete={handleDeleteRecolector}
              modalOpen={collectorModalOpen}
              setModalOpen={setCollectorModalOpen}
            />
          )}

          {route === 'empresas' && (
            <EmpresasView
              empresas={data.empresas}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              onCreate={handleCreateEmpresa}
              onUpdate={handleUpdateEmpresa}
              onDelete={handleDeleteEmpresa}
              modalOpen={companyModalOpen}
              setModalOpen={setCompanyModalOpen}
            />
          )}

          {route === 'materiales' && (
            <MaterialesView
              materiales={data.materiales}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              onCreate={handleCreateMaterial}
              onUpdate={handleUpdateMaterial}
              onDelete={handleDeleteMaterial}
              modalOpen={materialModalOpen}
              setModalOpen={setMaterialModalOpen}
            />
          )}

          {route === 'recolecciones' && (
            <RecoleccionesView
              session={session}
              recolectores={data.recolectores}
              empresas={data.empresas}
              materiales={data.materiales}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              onCreate={handleCreateRecoleccion}
            />
          )}

          {route === 'reportes' && (
            <ReportesView
              empresas={data.empresas}
              materiales={data.materiales}
              recolecciones={data.recolecciones}
            />
          )}
        </>
      ) : (
        <>
          {route === 'resumen' && (
            <CollectorSummary session={session} data={data} onNavigate={setRoute} />
          )}
          {(route === 'nueva' || route === 'recolecciones') && (
            <RecoleccionesView
              key={route}
              session={session}
              recolectores={data.recolectores}
              empresas={data.empresas}
              materiales={data.materiales}
              recolecciones={data.recolecciones}
              loading={dataLoading}
              defaultOpenModal={route === 'nueva'}
              onCreate={handleCreateRecoleccion}
            />
          )}
        </>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VerdeCicloApp />
    </ErrorBoundary>
  );
}
