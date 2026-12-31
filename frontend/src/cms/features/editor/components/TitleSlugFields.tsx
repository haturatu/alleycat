import type { RefObject } from "react";
import { AdminButton, AdminTextField } from "@cms/ui/AriaControls";

type TitleSlugFieldsProps = {
  title: string;
  slug: string;
  slugEditedManually: boolean;
  titleError?: string;
  slugError?: string;
  autoDisabled?: boolean;
  aiGenerateAvailable?: boolean;
  aiGenerateDisabled?: boolean;
  titleInputRef?: RefObject<HTMLInputElement | null>;
  slugInputRef?: RefObject<HTMLInputElement | null>;
  onTitleChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onAutoSlug: () => void;
  onAISlugGenerate?: () => void;
  onToggleSlugMode?: () => void;
  editorial?: boolean;
};

export default function TitleSlugFields({
  title,
  slug,
  slugEditedManually,
  titleError,
  slugError,
  autoDisabled,
  aiGenerateAvailable,
  aiGenerateDisabled,
  titleInputRef,
  slugInputRef,
  onTitleChange,
  onSlugChange,
  onAutoSlug,
  onAISlugGenerate,
  onToggleSlugMode,
  editorial = false,
}: TitleSlugFieldsProps) {
  return (
    <>
      <AdminTextField
        inputRef={titleInputRef}
        inputClassName={editorial ? "admin-title-input" : undefined}
        label="Title"
        value={title}
        onChange={onTitleChange}
        placeholder={editorial ? "Untitled" : undefined}
        error={titleError}
      />
      <div className="admin-slug-row">
        <AdminTextField
          label="Slug"
          inputRef={slugInputRef}
          value={slug}
          onChange={onSlugChange}
          spellCheck={false}
          error={slugError}
        />
        <div className="admin-actions">
          {onToggleSlugMode ? (
            <AdminButton onPress={onToggleSlugMode}>
              {slugEditedManually ? "Auto" : "Manual"}
            </AdminButton>
          ) : null}
          <AdminButton disabled={autoDisabled} onPress={onAutoSlug}>
            Generate
          </AdminButton>
          {aiGenerateAvailable && onAISlugGenerate ? (
            <AdminButton disabled={aiGenerateDisabled} onPress={onAISlugGenerate}>
              AI Generate
            </AdminButton>
          ) : null}
        </div>
      </div>
      {slugError ? null : (
        <p className="admin-note">
          {slugEditedManually ? "Manual mode is on." : "Slug follows title automatically."}
        </p>
      )}
    </>
  );
}
