import { Mark, PRODUCT_SHORT } from "@/components/brand";

/**
 * The opening screen, as on the dashboard: the mark on a breathing glow with a ring orbiting it,
 * then the name, one line and a sliding bar. Shown while a session or a workspace is loading,
 * so nobody sees a flash of the wrong page.
 */
export function PageLoader({
  label = "Opening your workspace",
  error,
  actions,
}: {
  label?: string;
  error?: string;
  actions?: React.ReactNode;
}) {
  return (
    <main className="portal-loading" aria-busy={!error}>
      <div className="pl-stage" aria-hidden="true">
        <span className="pl-glow" />
        <span className="pl-orbit" />
        <span className="pl-tile">
          <Mark size={56} />
        </span>
      </div>
      <div className="wordmark">{PRODUCT_SHORT}</div>
      {error ? (
        <>
          <p role="alert">{error}</p>
          {actions ? <div className="pl-actions">{actions}</div> : null}
        </>
      ) : (
        <>
          <p className="pl-say" role="status">
            {label}
          </p>
          <span className="pl-track" aria-hidden="true">
            <i />
          </span>
        </>
      )}
    </main>
  );
}
