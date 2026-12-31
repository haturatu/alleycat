type FormStatusMessageProps = {
  error?: string;
  success?: string;
};

export default function FormStatusMessage({ error, success }: FormStatusMessageProps) {
  if (!error && !success) return null;
  return (
    <div className="admin-stack">
      {error ? (
        <div className="mdst-banner mdst-danger" role="alert">
          <div className="mdst-banner__content">{error}</div>
        </div>
      ) : null}
      {success ? (
        <div className="mdst-banner mdst-success" role="status">
          <div className="mdst-banner__content">{success}</div>
        </div>
      ) : null}
    </div>
  );
}
