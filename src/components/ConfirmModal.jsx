import Modal from './Modal';

// A yes/no question in the app's own dialog, in place of window.confirm.
//   message: text or JSX; danger: red confirm button for removing things.
//   busy: the action is running (buttons disabled, Esc ignored), showing busyLabel.
export default function ConfirmModal({ title, message, confirmLabel = 'OK', busyLabel = 'Saving…', danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} busy={busy}>
      <div className="confirm-message">{message}</div>
      <div className="modal-footer">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={danger ? 'btn-danger-solid' : 'btn-blue'} onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
