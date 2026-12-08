import React, { useMemo, useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import {
  EmpresaAfiliada,
  Recoleccion,
  RecoleccionInput,
  Recolector,
  TipoMaterial,
  UserSession,
} from '../types';
import { Modal } from './Modal';

interface RecoleccionesViewProps {
  session: UserSession;
  recolectores: Recolector[];
  empresas: EmpresaAfiliada[];
  materiales: TipoMaterial[];
  recolecciones: Recoleccion[];
  loading: boolean;
  defaultOpenModal?: boolean;
  onCreate: (input: RecoleccionInput, recolectorCorreo: string) => Promise<void>;
}

const formatNum = (val: number) =>
  new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(val);

export function RecoleccionesView({
  session,
  recolectores,
  empresas,
  materiales,
  recolecciones,
  loading,
  defaultOpenModal = false,
  onCreate,
}: RecoleccionesViewProps) {
  const isAdmin = session.rol === 'ADMINISTRADOR';
  const [modalOpen, setModalOpen] = useState(defaultOpenModal);
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [cantidadKg, setCantidadKg] = useState('');
  const [recolectorId, setRecolectorId] = useState(
    session.recolectorId ?? recolectores[0]?.id ?? ''
  );
  const [empresaId, setEmpresaId] = useState(empresas[0]?.id ?? '');
  const [materialId, setMaterialId] = useState(materiales[0]?.id ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const collectorMap = useMemo(
    () => new Map(recolectores.map((r) => [r.id, r])),
    [recolectores]
  );
  const companyMap = useMemo(
    () => new Map(empresas.map((e) => [e.id, e])),
    [empresas]
  );
  const materialMap = useMemo(
    () => new Map(materiales.map((m) => [m.id, m])),
    [materiales]
  );

  const activeCollectors = useMemo(
    () => recolectores.filter((r) => r.estado === 'Activo'),
    [recolectores]
  );
  const activeCompanies = useMemo(
    () => empresas.filter((e) => e.estado === 'Activa'),
    [empresas]
  );

  const openModal = () => {
    setFecha(new Date().toISOString().slice(0, 10));
    setCantidadKg('');
    setRecolectorId(
      isAdmin ? activeCollectors[0]?.id ?? '' : session.recolectorId ?? recolectores[0]?.id ?? ''
    );
    setEmpresaId(activeCompanies[0]?.id ?? '');
    setMaterialId(materiales[0]?.id ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const selectedCollector = collectorMap.get(recolectorId);
    if (!selectedCollector) {
      setFormError('Selecciona un recolector válido.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreate(
        {
          fecha,
          cantidadKg: Number(cantidadKg),
          recolectorId,
          empresaId,
          materialId,
        },
        selectedCollector.correo
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo registrar la recolección.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#23745c]">
            {isAdmin ? 'Registro operativo' : 'Mi actividad'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            {isAdmin ? 'Recolecciones' : 'Mis recolecciones'}
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            {isAdmin
              ? 'Historial completo de entregas asociadas a recolectores y empresas afiliadas.'
              : 'Historial de recolecciones registradas con tu cuenta.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#c8ee78]" />
          <span>Registrar recolección</span>
        </button>
      </div>

      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-11 rounded-xl bg-[#f4f7f5] animate-pulse" />
            ))}
          </div>
        ) : recolecciones.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <ClipboardList className="w-8 h-8 text-[#8ead9b] mx-auto mb-3" />
            <h2 className="text-base font-bold text-[#172a25]">
              Todavía no hay recolecciones registradas
            </h2>
            <p className="mt-1 text-sm text-[#52665c] max-w-md mx-auto">
              Registra una entrega asociando fecha, recolector, empresa afiliada, material y peso en kilogramos.
            </p>
            <button
              type="button"
              onClick={openModal}
              className="mt-5 px-4 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#c8ee78]" />
              <span>Registrar primera recolección</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Fecha</th>
                  <th className="py-3 px-4">Recolector</th>
                  <th className="py-3 px-4">Empresa afiliada</th>
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-5 text-right">Cantidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {recolecciones.map((c) => {
                  const rec = collectorMap.get(c.recolectorId);
                  const emp = companyMap.get(c.empresaId);
                  const mat = materialMap.get(c.materialId);
                  return (
                    <tr key={c.id} className="hover:bg-[#fafcfb]">
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#52665c]">
                        {c.fecha}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#172a25]">
                        {rec?.nombre ?? c.recolectorCorreo}
                      </td>
                      <td className="py-3.5 px-4 text-[#52665c]">
                        {emp?.nombre ?? 'Empresa'}
                      </td>
                      <td className="py-3.5 px-4 text-[#52665c]">
                        {mat?.nombreMaterial ?? 'Material'}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-[#123b32]">
                        {formatNum(c.cantidadKg)} kg
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title="Registrar recolección"
        subtitle="Vincula la entrega con un recolector, una empresa afiliada y el tipo de material."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#f2cbc8] bg-[#fff3f2] p-3 text-xs text-[#a83d38]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Fecha *
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Cantidad (kg) *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0.00"
                value={cantidadKg}
                onChange={(e) => setCantidadKg(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm font-mono tabular-nums text-[#172a25]"
              />
            </div>

            {isAdmin && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                  Recolector *
                </label>
                <select
                  required
                  value={recolectorId}
                  onChange={(e) => setRecolectorId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
                >
                  <option value="">Selecciona un recolector</option>
                  {activeCollectors.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} ({r.correo})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Empresa afiliada *
              </label>
              <select
                required
                value={empresaId}
                onChange={(e) => setEmpresaId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
              >
                <option value="">Selecciona una empresa</option>
                {activeCompanies.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Tipo de material *
              </label>
              <select
                required
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
              >
                <option value="">Selecciona un material</option>
                {materiales.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombreMaterial}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#eff2ee]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#e5ebe7] text-sm font-semibold text-[#385046] hover:bg-[#f4f7f5] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar recolección'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
