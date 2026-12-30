import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <div
            className={`stat-icon ${variant === 'danger' ? 'stat-icon-rose' : 'stat-icon-teal'}`}
            style={{ width: 38, height: 38 }}
          >
            <AlertTriangle size={19} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 className="card-title">{title}</h3>
            <p className="text-secondary text-sm mt-1" style={{ lineHeight: 1.55 }}>
              {message}
            </p>
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
