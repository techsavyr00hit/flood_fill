import { useEffect, useId, useRef } from "react";
import { Modal } from "./Modal";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  return (
    <Modal
      open={open}
      title={title}
      describedBy={descriptionId}
      initialFocusRef={cancelRef}
      onClose={onCancel}
    >
      <p id={descriptionId}>{description}</p>
      <div className="modal-actions">
        <button ref={cancelRef} className="btn" type="button" onClick={onCancel}>
          Keep playing
        </button>
        <button
          className="btn btn-strong"
          type="button"
          onClick={() => {
            // Ignore a second click while the dialog is fading out.
            if (openRef.current) onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
