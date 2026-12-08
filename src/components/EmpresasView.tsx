import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, PauseCircle, Plus, Search } from 'lucide-react';
import {
  CompanyStatus,
  EmpresaAfiliada,
  EmpresaInput,
  FIELD_LIMITS,
  Recoleccion,
} from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { Modal } from './Modal';

interface EmpresasViewProps {
  empresas: EmpresaAfiliada[];
  recolecciones: Recoleccion[];
  loading: boolean;
  onCreate: (input: EmpresaInput) => Promise<void>;
  onUpdate: (empresaId: string, input: EmpresaInput) => Promise<void>;
  onDelete: (empresaId: string) => Promise<void>;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
}

const EMPTY_FORM: EmpresaInput = {
  nombre: '',
  direccion: '',
  contacto: '',
  rubro: '',
  estado: 'Activa',
};

export function EmpresasView({
  empresas,
  recolecciones,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  modalOpen,
  setModalOpen,
}: EmpresasViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | CompanyStatus>('Todas');
  const [editing, setEditing] = useState<EmpresaAfiliada | null>(null);
  const [form, setForm] = useState<EmpresaInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmpresaAfiliada | null>(null);
  const [deleting, setDeleting] = useState(false);

  const statsByCompany = useMemo(() => {
    const map = new Map<string, { count: number; kg: number }>();
    for (const c of recolecciones) {
      const prev = map.get(c.empresaId) ?? { count: 0, kg: 0 };
      map.set(c.empresaId, { count: prev.count + 1, kg: prev.kg + c.cantidadKg });
    }
    return map;
  }, [recolecciones]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return empresas.filter((emp) => {
      if (statusFilter !== 'Todas' && emp.estado !== statusFilter) return false;
      if (!q) return true;
      return (
        emp.nombre.toLowerCase().includes(q) ||
        emp.direccion.toLowerCase().includes(q) ||
        emp.contacto.toLowerCase().includes(q) ||
        emp.rubro.toLowerCase().includes(q)
      );
    });
  }, [empresas, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: EmpresaAfiliada) => {
    setEditing(item);
    setForm({
      nombre: item.nombre,
      direccion: item.direccion,
      contacto: item.contacto,
      rubro: item.rubro,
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
        await onUpdate(editing.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la empresa.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.id);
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
            Red de aliados
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Empresas afiliadas
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Administra los puntos aliados que entregan o reciben material reciclable.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#c8ee78]" />
          <span>Nueva empresa</span>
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
            placeholder="Buscar por nombre, dirección, rubro o contacto..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4f7f5] border border-[#e5ebe7]">
            {(['Todas', 'Activa', 'Inactiva'] as const).map((status) => (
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
            {filtered.length} de {empresas.length}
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
            <Building2 className="w-8 h-8 text-[#8ead9b] mx-auto mb-3" />
            <h2 className="text-base font-bold text-[#172a25]">
              {empresas.length === 0
                ? 'Todavía no hay empresas afiliadas'
                : 'No se encontraron empresas con ese criterio'}
            </h2>
            <p className="mt-1 text-sm text-[#52665c] max-w-md mx-auto">
              {empresas.length === 0
                ? 'Agrega las empresas asociadas para habilitar el registro de recolecciones y los informes mensuales.'
                : 'Prueba modificando la búsqueda o registra una nueva empresa afiliada.'}
            </p>
            {empresas.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 px-4 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#c8ee78]" />
                <span>Agregar primera empresa</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Empresa</th>
                  <th className="py-3 px-4">Dirección</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4 text-right">Recolecciones</th>
                  <th className="py-3 px-4 text-right">Volumen</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {filtered.map((item) => {
                  const stat = statsByCompany.get(item.id) ?? { count: 0, kg: 0 };
                  return (
                    <tr key={item.id} className="hover:bg-[#fafcfb] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#172a25]">{item.nombre}</p>
                        {item.rubro && (
                          <p className="text-xs text-[#778780]">{item.rubro}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs sm:text-sm text-[#52665c] max-w-xs truncate">
                        {item.direccion}
                      </td>
                      <td className="py-3.5 px-4 text-xs sm:text-sm text-[#172a25]">
                        {item.contacto}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#172a25]">
                        {stat.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#123b32]">
                        {new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(stat.kg)} kg
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.estado === 'Activa' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a]" />
                            <span>Activa</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#687a70]">
                            <PauseCircle className="w-3.5 h-3.5 text-[#778780]" />
                            <span>Inactiva</span>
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

      {/* Add / Edit Company Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar empresa afiliada' : 'Agregar empresa afiliada'}
        subtitle={
          editing
            ? 'Actualiza los datos de ubicación y contacto de la empresa.'
            : 'Registra una empresa asociada para vincular recolecciones e informes mensuales.'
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
                Nombre de la empresa *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.empresaNombre}
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. EcoAndes S.R.L."
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Dirección *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.direccion}
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                placeholder="Ej. Av. 6 de Agosto 2450, Sopocachi, La Paz"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Contacto (teléfono y/o responsable) *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.contacto}
                value={form.contacto}
                onChange={(e) => setForm({ ...form, contacto: e.target.value })}
                placeholder="Ej. +591 700 12345 · Sofía Vargas"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Rubro o categoría
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.rubro}
                value={form.rubro}
                onChange={(e) => setForm({ ...form, rubro: e.target.value })}
                placeholder="Ej. Centro de acopio"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#385046] mb-1.5">
                Estado de afiliación
              </label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as CompanyStatus })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
              >
                <option value="Activa">Activa</option>
                <option value="Inactiva">Inactiva</option>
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
                  : 'Crear empresa'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar empresa afiliada"
        description={
          deleteTarget
            ? `¿Deseas eliminar a ${deleteTarget.nombre}? Si existen recolecciones históricas asociadas, no se permitirá eliminarla.`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
