import { AdminButton } from "./AriaControls";
import LoadingSpinner from "./LoadingSpinner";

type SaveButtonProps = {
  onClick: () => void;
  saving: boolean;
  disabled?: boolean;
  idleLabel?: string;
  savingLabel?: string;
};

export default function SaveButton({
  onClick,
  saving,
  disabled = false,
  idleLabel = "Save",
  savingLabel = "Saving…",
}: SaveButtonProps) {
  return (
    <AdminButton variant="solid" onPress={onClick} disabled={saving || disabled}>
      {saving ? <LoadingSpinner /> : null}
      {idleLabel}
      <span aria-live="polite" className="mdst-sr-only">{saving ? savingLabel : ""}</span>
    </AdminButton>
  );
}
