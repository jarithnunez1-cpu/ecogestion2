import React, { useMemo, useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { FIELD_LIMITS, MaterialInput, Recoleccion, TipoMaterial } from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { Modal } from './Modal';

interface MaterialesViewProps {
  materiales: TipoMaterial[];
  recolecciones: Recoleccion[];
  loading: boolean;
  onCreate: (input: MaterialInput) => Promise<void>;
  onUpdate: (materialId: string, input: MaterialInput) => Promise<void>;
  onDelete: (materialId: string) => Promise<void>;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
}

export function MaterialesView({
  materiales,
  recolecciones,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  modalOpen,
  setModalOpen,
}: MaterialesViewProps) {
  const [editing, setEditing] = useState<TipoMaterial | null>(null);
  const [nombreMaterial, setNombreMaterial] = useState('');
  const [porcentajeMeta, setPorcentajeMeta] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TipoMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const statsByMaterial = useMemo(() => {
    const map = new Map<string, { count: number; kg: number }>();
    for (const c of recolecciones) {
      const prev = map.get(c.materialId) ?? { count: 0, kg: 0 };
      map.set(c.materialId, { count: prev.count + 1, kg: prev.kg + c.cantidadKg });
    }
    return map;
  }, [recolecciones]);

  const openCreateModal = () => {
    setEditing(null);
    setNombreMaterial('');
    setPorcentajeMeta('25');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: TipoMaterial) => {
    setEditing(item);
    setNombreMaterial(item.nombreMaterial);
    setPorcentajeMeta(String(item.porcentajeMeta));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload: MaterialInput = {
        nombreMaterial,
        porcentajeMeta: Number(porcentajeMeta),
      };
      if (editing) {
        await onUpdate(editing.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el material.');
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
            Catálogo operativo
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Tipos de material
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Define los materiales reciclables y su porcentaje meta de participación (0–100%).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#c8ee78]" />
          <span>Nuevo material</span>
        </button>
      </div>

      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-11 rounded-xl bg-[#f4f7f5] animate-pulse" />
            ))}
          </div>
        ) : materiales.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Package className="w-8 h-8 text-[#8ead9b] mx-auto mb-3" />
            <h2 className="text-base font-bold text-[#172a25]">
              Todavía no hay materiales configurados
            </h2>
            <p className="mt-1 text-sm text-[#52665c] max-w-md mx-auto">
              Crea los tipos de material reciclable (ej. Plástico PET, Cartón, Vidrio) para clasificar las recolecciones.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 px-4 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#c8ee78]" />
              <span>Agregar primer material</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Material</th>
                  <th className="py-3 px-4 text-right">Porcentaje meta</th>
                  <th className="py-3 px-4 text-right">Recolecciones</th>
                  <th className="py-3 px-4 text-right">Volumen acumulado</th>
                  <th className="py-3 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {materiales.map((item) => {
                  const stat = statsByMaterial.get(item.id) ?? { count: 0, kg: 0 };
                  return (
                    <tr key={item.id} className="hover:bg-[#fafcfb] transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#172a25]">
                        {item.nombreMaterial}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#172a25]">
                        {item.porcentajeMeta}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#52665c]">
                        {stat.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#123b32]">
                        {new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(stat.kg)} kg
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

      <Modal
        open={modalOpen}
        title={editing ? 'Editar material' : 'Nuevo tipo de material'}
        subtitle="Define el nombre del material y el porcentaje meta esperado."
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

          <div>
            <label className="block text-xs font-semibold text-[#385046] mb-1.5">
              Nombre del material *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.nombreMaterial}
              value={nombreMaterial}
              onChange={(e) => setNombreMaterial(e.target.value)}
              placeholder="Ej. Plástico PET"
              className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25] focus:outline-none focus:border-[#23745c]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#385046] mb-1.5">
              Porcentaje meta (0–100) *
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.01"
              required
              value={porcentajeMeta}
              onChange={(e) => setPorcentajeMeta(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm font-mono tabular-nums text-[#172a25] focus:outline-none focus:border-[#23745c]"
            />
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
              {submitting ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear material'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar material"
        description={
          deleteTarget
            ? `¿Deseas eliminar "${deleteTarget.nombreMaterial}"? Si tiene recolecciones registradas, el sistema impedirá eliminarlo.`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
