import { AlertTriangle, HelpCircle } from 'lucide-react';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

// <ConfirmDialog
//   open={Boolean(toDelete)}
//   title="Delete this note?"
//   message="This cannot be undone."
//   confirmLabel="Delete"
//   loading={deleting}
//   onConfirm={handleDelete}
//   onCancel={() => setToDelete(null)}
// />
// The parent runs the request and controls `loading`. While loading, the
// dialog cannot be dismissed.
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  const isDanger = variant === 'danger';
  const Icon = isDanger ? AlertTriangle : HelpCircle;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={isDanger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${
            isDanger
              ? 'bg-red-500/15 text-red-300 ring-red-500/30'
              : 'bg-accent-500/15 text-accent-300 ring-accent-500/30'
          }`}
        >
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 pt-0.5">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          {message && <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{message}</p>}
          {children}
        </div>
      </div>
    </Modal>
  );
}