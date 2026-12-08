import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  loading,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div className="flex items-start gap-3 text-sm text-[#52665c]">
        <AlertTriangle className="w-5 h-5 text-[#a83d38] shrink-0 mt-0.5" />
        <p className="leading-relaxed">{description}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-[#e5ebe7] text-sm font-semibold text-[#385046] hover:bg-[#f4f7f5] transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[#a83d38] text-white text-sm font-semibold hover:bg-[#8e312d] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Eliminando...' : 'Eliminar registro'}
        </button>
      </div>
    </Modal>
  );
}
