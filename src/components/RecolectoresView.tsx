import React, { useMemo, useState } from 'react';
import { CheckCircle2, PauseCircle, Plus, Search, Users } from 'lucide-react';
import {
  CollectorStatus,
  EmpresaAfiliada,
  FIELD_LIMITS,
  Recoleccion,
  Recolector,
  RecolectorInput,
} from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { Modal } from './Modal';

interface RecolectoresViewProps {
  recolectores: Recolector[];
  empresas: EmpresaAfiliada[];
  recolecciones: Recoleccion[];
  loading: boolean;
  onCreate: (input: RecolectorInput) => Promise<void>;
  onUpdate: (recolector: Recolector, input: RecolectorInput) => Promise<void>;
  onDelete: (recolector: Recolector) => Promise<void>;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
}

const EMPTY_FORM: RecolectorInput = {
  nombre: '',
  correo: '',
  telefono: '',
  zona: '',
  empresaAsignadaId: '',
  estado: 'Activo',
};

export function RecolectoresView({
  recolectores,
  empresas,
  recolecciones,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  modalOpen,
  setModalOpen,
}: RecolectoresViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | CollectorStatus>('Todos');
  const [editing, setEditing] = useState<Recolector | null>(null);
  const [form, setForm] = useState<RecolectorInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Recolector | null>(null);
  const [deleting, setDeleting] = useState(false);

  const companyMap = useMemo(
    () => new Map(empresas.map((e) => [e.id, e.nombre])),
    [empresas]
  );

  const statsByCollector = useMemo(() => {
    const map = new Map<string, { count: number; kg: number }>();
    for (const c of recolecciones) {
      const prev = map.get(c.recolectorId) ?? { count: 0, kg: 0 };
      map.set(c.recolectorId, { count: prev.count + 1, kg: prev.kg + c.cantidadKg });
    }
    return map;
  }, [recolecciones]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recolectores.filter((r) => {
      if (statusFilter !== 'Todos' && r.estado !== statusFilter) return false;
      if (!q) return true;
      return (
        r.nombre.toLowerCase().includes(q) ||
        r.correo.toLowerCase().includes(q) ||
        r.zona.toLowerCase().includes(q)
      );
    });
  }, [recolectores, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: Recolector) => {
    setEditing(item);
    setForm({
      nombre: item.nombre,
      correo: item.correo,
      telefono: item.telefono,
      zona: item.zona,
      empresaAsignadaId: item.empresaAsignadaId,
      estado: item.estado,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (editing) {
        await onUpdate(editing, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el recolector.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#23745c]">
            Gestión de equipo
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Recolectores
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Agrega, edita y supervisa al personal recolector autorizado en el sistema.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#c8ee78]" />
          <span>Nuevo recolector</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#778780] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, correo o zona..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4f7f5] border border-[#e5ebe7]">
            {(['Todos', 'Activo', 'Inactivo'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#172a25] border border-[#e5ebe7]'
                    : 'text-[#52665c] hover:text-[#172a25]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#778780] font-mono tabular-nums whitespace-nowrap pl-2">
            {filtered.length} de {recolectores.length}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-11 rounded-xl bg-[#f4f7f5] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Users className="w-8 h-8 text-[#8ead9b] mx-auto mb-3" />
            <h2 className="text-base font-bold text-[#172a25]">
              {recolectores.length === 0
                ? 'Todavía no hay recolectores registrados'
                : 'No hay recolectores que coincidan con tu búsqueda'}
            </h2>
            <p className="mt-1 text-sm text-[#52665c] max-w-md mx-auto">
              {recolectores.length === 0
                ? 'Registra al primer recolector para habilitar su acceso y asociar sus recolecciones.'
                : 'Prueba limpiando los filtros o registrando un nuevo miembro del equipo.'}
            </p>
            {recolectores.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 px-4 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#c8ee78]" />
                <span>Agregar primer recolector</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Recolector</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4">Zona / Empresa</th>
                  <th className="py-3 px-4 text-right">Registros</th>
                  <th className="py-3 px-4 text-right">Volumen</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {filtered.map((item) => {
                  const stat = statsByCollector.get(item.id) ?? { count: 0, kg: 0 };
                  const companyName = item.empresaAsignadaId
                    ? companyMap.get(item.empresaAsignadaId)
                    : undefined;
                  return (
                    <tr key={item.id} className="hover:bg-[#fafcfb] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-[#edf5e9] text-[#123b32] font-bold text-xs flex items-center justify-center shrink-0">
                            {item.nombre[0]?.toUpperCase() || 'R'}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#172a25] truncate">{item.nombre}</p>
                            <p className="text-xs text-[#778780] truncate">
                              Alta por {item.adminNombre || 'Administración'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[#172a25] text-xs sm:text-sm">{item.correo}</p>
                        {item.telefono && (
                          <p className="text-xs text-[#778780] font-mono tabular-nums">
                            {item.telefono}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#52665c]">
                        <p className="text-[#172a25] font-medium">{item.zona || 'Sin zona asignada'}</p>
                        {companyName && <p className="text-[#778780]">{companyName}</p>}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#172a25]">
                        {stat.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#123b32]">
                        {new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(stat.kg)} kg
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.estado === 'Activo' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a]" />
                            <span>Activo</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#687a70]">
                            <PauseCircle className="w-3.5 h-3.5 text-[#778780]" />
                            <span>Inactivo</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="text-xs font-semibold text-[#23745c] hover:text-[#123b32] cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="text-xs font-semibold text-[#a83d38] hover:text-[#7f2824] cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Collector Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar recolector' : 'Agregar recolector'}
        subtitle={
          editing
            ? 'Actualiza los datos operativos o el estado del recolector.'
            : 'Registra un recolector nuevo para habilitar su acceso y asociar recolecciones.'
        }
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#f2cbc8] bg-[#fff3f2] p-3 text-xs text-[#a83d38]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Nombre completo *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.nombre}
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. María Rojas"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Correo electrónico *
              </label>
              <input
                type="email"
                required
                maxLength={FIELD_LIMITS.correo}
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
                placeholder="recolector@empresa.com"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
              <p className="mt-1 text-[11px] text-[#778780]">
                Si utiliza Google con este correo podrá ingresar al panel de Recolector.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Teléfono
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.telefono}
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="+591 700 00000"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Estado
              </label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as CollectorStatus })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Zona o ruta asignada
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.zona}
                value={form.zona}
                onChange={(e) => setForm({ ...form, zona: e.target.value })}
                placeholder="Ej. Sopocachi · Centro"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Empresa afiliada principal
              </label>
              <select
                value={form.empresaAsignadaId}
                onChange={(e) =>
                  setForm({ ...form, empresaAsignadaId: e.target.value })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              >
                <option value="">Sin empresa fija</option>
                {empresas.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#eff2ee]">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#e5ebe7] text-sm font-semibold text-[#385046] hover:bg-[#f4f7f5] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Guardando...'
                : editing
                  ? 'Guardar cambios'
                  : 'Crear recolector'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar recolector"
        description={
          deleteTarget
            ? `¿Deseas eliminar a ${deleteTarget.nombre} (${deleteTarget.correo})? Si tiene recolecciones históricas registradas, el sistema protegerá el historial impidiendo la eliminación.`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
