import { useEffect, useState, useRef } from "react";
function Eye({ hide = false }: { hide?: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {hide && <path d="M3 3L21 21" />}
    </svg>
  );
}
export function PasswordCell({
  row,
  self,
  open,
}: {
  row: any;
  self: boolean;
  open: (action: string, row: any) => void;
}) {
  if (row.status !== "Active") return <small>Unavailable</small>;
  if (self)
    return (
      <button type="button" onClick={() => open("password", row)}>
        Change password
      </button>
    );
  return (
    <span className="inline-flex items-center gap-2">
      {row.temporaryAvailable ? (
        <>
          <input
            aria-label="Temporary password"
            style={{ width: "7rem" }}
            readOnly
            type="password"
            value="********"
            autoComplete="off"
          />
          <button
            type="button"
            title="Show Password"
            aria-label="Show Password"
            onClick={() => open("reveal", row)}
          >
            <Eye />
          </button>
        </>
      ) : (
        <small className="whitespace-normal max-w-32">
          Password Reset Required
        </small>
      )}
      <button
        type="button"
        title="Reset Password"
        aria-label="Reset Password"
        onClick={() => open("generate", row)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M10 12h6m-2 0v3" />
          <circle cx="9" cy="12" r="2" />
        </svg>
      </button>
    </span>
  );
}
export function TemporaryDialog({
  username,
  value,
  close,
}: {
  username: string;
  value: string;
  close: () => void;
}) {
  const [message, setMessage] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const timer = setTimeout(close, 30000);
    document.addEventListener("visibilitychange", close);
    window.addEventListener("pagehide", close);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", close);
      window.removeEventListener("pagehide", close);
    };
  }, []);
  return (
    <dialog ref={ref} onCancel={close} style={{ maxWidth: "94vw" }}>
      <div className="grid gap-4 min-w-0">
        <h2 className="text-xl break-all">Temporary password ? {username}</h2>
        <code className="select-all break-all bg-emerald-50 p-3 rounded-lg text-lg">
          {value}
        </code>
        <p>
          Hides in 30 seconds. Available for up to 15 minutes after issue, until
          the user changes it or the server restarts.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(value);
                setMessage("Password copied");
              } catch {
                setMessage("Select the password above and copy it manually.");
              }
            }}
          >
            Copy Password
          </button>
          <button className="inline-flex gap-2 items-center" onClick={close}>
            <Eye hide />
            Hide Password
          </button>
        </div>
        <span role="status">{message}</span>
      </div>
    </dialog>
  );
}
