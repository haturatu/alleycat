import type { TranslationJobRecord } from "@cms/lib/pb";
import FormStatusMessage from "@cms/ui/FormStatusMessage";
import { AdminButton, AdminDialog } from "@cms/ui/AriaControls";

type TranslationStatusModalProps = {
  open: boolean;
  job: TranslationJobRecord | null;
  loading: boolean;
  onClose: () => void;
};

const statusLabel = (status?: TranslationJobRecord["status"]) => {
  if (status === "completed") return "Completed";
  if (status === "failed") return "Failed";
  if (status === "running") return "Running";
  if (status === "queued") return "Queued";
  return "Preparing";
};

export default function TranslationStatusModal({
  open,
  job,
  loading,
  onClose,
}: TranslationStatusModalProps) {
  const total = Math.max(0, Number(job?.total_locales || 0));
  const completed = Math.max(0, Number(job?.completed_locales || 0));
  const failed = Math.max(0, Number(job?.failed_locales || 0));
  const pending = Math.max(0, total - completed - failed);
  const done = job?.status === "completed" || job?.status === "failed";

  return (
    <AdminDialog
      open={open}
      onClose={onClose}
      title="Translation status"
      description="Source content is already saved. Translation continues in the background."
      footer={<AdminButton onPress={onClose}>Close Status</AdminButton>}
    >
      <div className="admin-stack">
        <div className="admin-status-grid">
          <div>
            <span className="admin-section-label">Status</span>
            <strong>{loading && !job ? "Loading…" : statusLabel(job?.status)}</strong>
          </div>
          <div>
            <span className="admin-section-label">Completed</span>
            <strong>{completed}</strong>
          </div>
          <div>
            <span className="admin-section-label">Pending</span>
            <strong>{pending}</strong>
          </div>
          <div>
            <span className="admin-section-label">Failed</span>
            <strong>{failed}</strong>
          </div>
        </div>
        <FormStatusMessage error={job?.last_error} />
        {done ? (
          <p role="status">
            {job?.status === "completed"
              ? "All translation tasks finished."
              : "Translation finished with at least one failure."}
          </p>
        ) : (
          <p className="admin-note">You can close this modal and keep editing while translation runs.</p>
        )}
      </div>
    </AdminDialog>
  );
}
