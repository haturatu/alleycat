import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLInputAutoCompleteAttribute,
  type KeyboardEventHandler,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Button,
  ComboBox,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "react-aria-components";

// modest-ui (mdst-ui) is CSS only. Native elements carry its classes directly;
// react-aria supplies behaviour only where HTML has no equivalent (combo box, tabs).

type ButtonVariant = "default" | "solid" | "borderless";

const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(" ");

export const buttonClass = (variant: ButtonVariant = "default", ...extra: Array<string | false | undefined>) =>
  cx("mdst-button", variant !== "default" && `mdst-button--${variant}`, ...extra);

type AdminButtonProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  danger?: boolean;
  small?: boolean;
  className?: string;
  disabled?: boolean;
  onPress?: () => void;
  type?: "button" | "submit";
  ariaLabel?: string;
  ariaPressed?: boolean;
  style?: CSSProperties;
};

export function AdminButton({
  children,
  variant,
  danger,
  small,
  className,
  disabled,
  onPress,
  type = "button",
  ariaLabel,
  ariaPressed,
  style,
}: AdminButtonProps) {
  return (
    <button
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      className={buttonClass(variant, danger && "mdst-danger", small && "mdst-button--sm", className)}
      disabled={disabled}
      onClick={onPress ? () => onPress() : undefined}
      style={style}
      type={type}
    >
      {children}
    </button>
  );
}

function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <small aria-live="polite" className="admin-field-error" id={id}>
      {children}
    </small>
  ) : null;
}

type AdminTextFieldProps = {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  inputClassName?: string;
  type?: "text" | "email" | "password" | "search" | "url" | "datetime-local" | "number";
  name?: string;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  spellCheck?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  error?: string;
  ariaLabel?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
};

export function AdminTextField({
  label,
  value,
  onChange,
  className,
  inputClassName,
  type = "text",
  name,
  autoComplete,
  spellCheck,
  placeholder,
  disabled,
  required,
  min,
  max,
  step,
  error,
  ariaLabel,
  inputRef,
}: AdminTextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [revealed, setRevealed] = useState(false);
  const input = (
    <input
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
      aria-label={ariaLabel}
      autoComplete={autoComplete}
      className={cx("mdst-input", inputClassName)}
      disabled={disabled}
      id={id}
      max={max}
      min={min}
      name={name}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      ref={inputRef}
      required={required}
      spellCheck={spellCheck}
      step={step}
      type={type === "password" && revealed ? "text" : type}
      value={value}
    />
  );

  return (
    <div className={cx("admin-field", className)}>
      {label === "" ? null : <label htmlFor={id}>{label}</label>}
      {type === "password" ? (
        <div className="mdst-password-input">
          {input}
          <input
            aria-label={`Show ${typeof label === "string" && label ? label : "password"}`}
            checked={revealed}
            disabled={disabled}
            onChange={(event) => setRevealed(event.target.checked)}
            type="checkbox"
          />
        </div>
      ) : (
        input
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

type AdminTextAreaFieldProps = {
  label: ReactNode;
  name?: string;
  description?: ReactNode;
  spellCheck?: boolean;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
};

export function AdminTextAreaField({
  label,
  name,
  description,
  spellCheck,
  value,
  onChange,
  className,
  rows = 3,
  placeholder,
  disabled,
}: AdminTextAreaFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  return (
    <div className={cx("admin-field", className)}>
      <label htmlFor={id}>{label}</label>
      {description ? (
        <small className="mdst-muted" id={descriptionId}>
          {description}
        </small>
      ) : null}
      <textarea
        aria-describedby={description ? descriptionId : undefined}
        className="mdst-input"
        disabled={disabled}
        id={id}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        spellCheck={spellCheck}
        value={value}
      />
    </div>
  );
}

type AdminCheckboxFieldProps = {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  /** Draw and announce the checkbox as an on/off switch. */
  toggle?: boolean;
};

export function AdminCheckboxField({
  label,
  checked,
  onChange,
  className,
  disabled,
  ariaLabel,
  toggle,
}: AdminCheckboxFieldProps) {
  return (
    <label className={cx("admin-check", className)}>
      <input
        aria-label={ariaLabel}
        checked={checked}
        className="mdst-input"
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        role={toggle ? "switch" : undefined}
        type="checkbox"
      />
      {label === "" ? null : <span>{label}</span>}
    </label>
  );
}

type ChoiceOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

type AdminCheckboxGroupFieldProps = {
  label: ReactNode;
  values: string[];
  options: ChoiceOption[];
  onChange: (values: string[]) => void;
  className?: string;
};

export function AdminCheckboxGroupField({ label, values, options, onChange, className }: AdminCheckboxGroupFieldProps) {
  return (
    <fieldset className={cx("mdst-fieldset", className)}>
      <legend className="mdst-legend">{label}</legend>
      <div className="admin-choice-group">
        {options.map((option) => (
          <AdminCheckboxField
            checked={values.includes(option.value)}
            disabled={option.disabled}
            key={option.value}
            label={option.label}
            onChange={(checked) =>
              onChange(checked ? [...values, option.value] : values.filter((value) => value !== option.value))
            }
          />
        ))}
      </div>
    </fieldset>
  );
}

type SelectOption = {
  value: string | number;
  label: string;
};

type AdminSelectFieldProps = {
  label: ReactNode;
  value: string | number;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
};

export function AdminSelectField({
  label,
  value,
  onChange,
  options,
  className,
  disabled,
  placeholder,
  ariaLabel,
}: AdminSelectFieldProps) {
  const id = useId();
  const current = String(value);
  // A native select silently shows its first option for an unknown value.
  const unmatched = !options.some((option) => String(option.value) === current);
  return (
    <div className={cx("admin-field", className)}>
      {label === "" ? null : <label htmlFor={id}>{label}</label>}
      <select
        aria-label={ariaLabel}
        className="mdst-dropdown"
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={current}
      >
        {unmatched ? (
          <option disabled hidden value={current}>
            {current || placeholder || ""}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={String(option.value)} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type AdminComboBoxFieldProps = {
  label: string;
  value: string;
  onInputChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  onSelectionChange?: (value: string) => void;
  onBlur?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send";
  error?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
};

export function AdminComboBoxField({
  label,
  value,
  onInputChange,
  options,
  className,
  placeholder,
  disabled,
  onSelectionChange,
  onBlur,
  onKeyDown,
  enterKeyHint,
  error,
  inputRef,
}: AdminComboBoxFieldProps) {
  const errorId = `${useId()}-error`;
  return (
    <ComboBox
      className={cx("admin-field", className)}
      inputValue={value}
      isDisabled={disabled}
      isInvalid={Boolean(error)}
      menuTrigger="input"
      onInputChange={onInputChange}
      onSelectionChange={(key) => onSelectionChange?.(key == null ? "" : String(key))}
    >
      <Label>{label}</Label>
      <div className="admin-combobox-row">
        <Input
          aria-describedby={error ? errorId : undefined}
          className="mdst-input"
          enterKeyHint={enterKeyHint}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          ref={inputRef}
        />
        <Button aria-label={`${label} options`} className={buttonClass()}>
          <span aria-hidden="true">▾</span>
        </Button>
      </div>
      <FieldError id={errorId}>{error}</FieldError>
      <Popover className="mdst-popover admin-combobox-popover">
        <ListBox className="admin-combobox-list">
          {options.map((item) => (
            <ListBoxItem className="admin-combobox-option" id={item.value} key={item.value} textValue={item.label}>
              {item.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

type AdminFileFieldProps = {
  label: ReactNode;
  accept?: string;
  multiple?: boolean;
  files: File[];
  onSelect: (files: File[]) => void;
  disabled?: boolean;
};

export function AdminFileField({ label, accept, multiple, files, onSelect, disabled }: AdminFileFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // File inputs are uncontrolled: clear the shown name when the form is reset.
  useEffect(() => {
    if (files.length === 0 && inputRef.current) inputRef.current.value = "";
  }, [files]);

  return (
    <div className="admin-field">
      <label htmlFor={id}>{label}</label>
      <input
        accept={accept}
        className="mdst-input"
        disabled={disabled}
        id={id}
        multiple={multiple}
        onChange={(event) => onSelect(Array.from(event.target.files ?? []))}
        ref={inputRef}
        type="file"
      />
      {files.length > 1 ? <small className="mdst-muted">{files.map((file) => file.name).join(", ")}</small> : null}
    </div>
  );
}

type AdminDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  variant?: "dialog" | "drawer";
};

export function AdminDialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "dialog",
}: AdminDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const block = `mdst-${variant}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      aria-labelledby={titleId}
      className={cx(block, variant === "drawer" && "mdst-drawer--start mdst-drawer--sm")}
      // The dialog has no padding, so only backdrop clicks target the element itself.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      // Also fires after Escape, when the parent still believes the dialog is open.
      onClose={() => open && onClose()}
      ref={ref}
    >
      <div className={`${block}__header`}>
        <div>
          <h2 className="mdst-dialog__title admin-dialog-title" id={titleId}>
            {title}
          </h2>
          {description ? <p className="admin-note">{description}</p> : null}
        </div>
        <button aria-label="Close" className={`${block}__close`} onClick={onClose} type="button">
          ✕
        </button>
      </div>
      <div className={`${block}__body`}>{children}</div>
      {footer ? <div className={`${block}__footer`}>{footer}</div> : null}
    </dialog>
  );
}

type AdminConfirmDialogProps = {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  confirmDisabled?: boolean;
};

export function AdminConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  onConfirm,
  onCancel,
  confirmDisabled,
}: AdminConfirmDialogProps) {
  return (
    <AdminDialog
      footer={
        <>
          <AdminButton onPress={onCancel}>{cancelLabel}</AdminButton>
          <AdminButton danger={danger} disabled={confirmDisabled} onPress={onConfirm} variant="solid">
            {confirmLabel}
          </AdminButton>
        </>
      }
      onClose={onCancel}
      open={open}
      title={title}
    >
      <p>{message}</p>
    </AdminDialog>
  );
}

type AdminTabsProps<T extends string> = {
  selectedKey: T;
  onSelectionChange: (key: T) => void;
  label: string;
  tabs: Array<{ id: T; label: ReactNode; panel: ReactNode }>;
};

export function AdminTabs<T extends string>({ selectedKey, onSelectionChange, label, tabs }: AdminTabsProps<T>) {
  const activeTab = tabs.find((tab) => tab.id === selectedKey) ?? tabs[0];

  return (
    <Tabs
      className="mdst-tabs"
      onSelectionChange={(key) => onSelectionChange(String(key) as T)}
      selectedKey={selectedKey}
    >
      <TabList aria-label={label} className="mdst-tabs__list">
        {tabs.map((tab) => (
          <Tab
            className="mdst-tabs__tab"
            data-state={tab.id === activeTab?.id ? "active" : "inactive"}
            id={tab.id}
            key={tab.id}
          >
            {tab.label}
          </Tab>
        ))}
      </TabList>
      {activeTab ? (
        <TabPanel className="mdst-tabs__panel" data-state="active" id={activeTab.id} key={activeTab.id}>
          {activeTab.panel}
        </TabPanel>
      ) : null}
    </Tabs>
  );
}

type AdminTableColumn<T> = {
  id: string;
  name: ReactNode;
  mobileLabel?: string;
  width?: string;
  className?: string;
  render: (item: T) => ReactNode;
  isRowHeader?: boolean;
};

type AdminTableProps<T extends { id: string }> = {
  ariaLabel: string;
  columns: AdminTableColumn<T>[];
  items: T[];
};

export function AdminTable<T extends { id: string }>({ ariaLabel, columns, items }: AdminTableProps<T>) {
  return (
    <div className="mdst-table-wrap">
      <table aria-label={ariaLabel} className="mdst-table mdst-table--stack admin-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                className={column.className}
                key={column.id}
                scope="col"
                style={column.width ? { width: column.width } : undefined}
              >
                {column.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              {columns.map((column) =>
                column.isRowHeader ? (
                  <th className={column.className} key={column.id} scope="row">
                    {column.render(item)}
                  </th>
                ) : (
                  <td className={column.className} key={column.id}>
                    {column.mobileLabel ? (
                      <span className="admin-table-mobile-label">{column.mobileLabel}</span>
                    ) : null}
                    {column.render(item)}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type AdminPaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  loading: boolean;
  onPageChange: (page: number) => void;
};

export function AdminPagination({ page, totalPages, totalItems, loading, onPageChange }: AdminPaginationProps) {
  return (
    <nav aria-label="Pagination" className="admin-pagination">
      <span className="mdst-muted">
        Page {page} / {Math.max(1, totalPages)} ({totalItems} items)
      </span>
      <div className="admin-actions">
        <AdminButton disabled={loading || page <= 1} onPress={() => onPageChange(page - 1)}>
          Previous Page
        </AdminButton>
        <AdminButton disabled={loading || page >= totalPages} onPress={() => onPageChange(Math.min(totalPages, page + 1))}>
          Next Page
        </AdminButton>
      </div>
    </nav>
  );
}
