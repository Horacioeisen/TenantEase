import Modal from "./Modal";

export default function ConfirmDialog({ title, children, confirmLabel = "Confirm", danger, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="modal-body">{children}</div>
      <div className="form-actions">
        <button type="button" className="secondary-btn" onClick={onCancel}>Cancel</button>
        <button type="button" className={`primary-btn compact${danger ? " danger" : ""}`} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
