export function ActionIcon({ action }: { action: string }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {action === "password" && (
        <>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3" />
        </>
      )}
      {action === "reset" && (
        <>
          <circle cx="8" cy="15" r="5" />
          <path d="M11.5 11.5 20 3m-3 3 3 3m-6 0 2 2" />
        </>
      )}
      {action === "disable" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m6 6 12 12" />
        </>
      )}
      {action === "enable" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </>
      )}
      {action === "edit" && (
        <path d="M15 5l4 4M3 21l1-5L16.6 3.4a2.83 2.83 0 0 1 4 4L8 20z" />
      )}
      {action === "delete" && (
        <path d="M3 6h18M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7" />
      )}
      {action === "archive" && (
        <>
          <rect x="2.5" y="3.5" width="19" height="5" rx="1.5" />
          <path d="M4.5 8.5v10a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-10M10 13h4" />
        </>
      )}
    </svg>
  );
}
