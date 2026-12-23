import { useId, useRef } from "react";
import { ActionIcon } from "./ActionIcon.js";

export function RowActions({
  actions,
  record,
  workflow = false,
  onSelect,
}: {
  actions: string[];
  record: string;
  workflow?: boolean;
  onSelect: (action: string) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  if (!actions.length) return <small>Read only</small>;
  const heading = workflow ? "Workflow" : "Actions";

  function toggle(last = false) {
    const panel = menu.current!;
    if (panel.matches(":popover-open")) return panel.hidePopover();
    panel.showPopover();
    const rect = trigger.current!.getBoundingClientRect();
    panel.style.maxHeight =
      Math.max(60, Math.max(rect.top, window.innerHeight - rect.bottom) - 14) +
      "px";
    const { offsetWidth: w, offsetHeight: h } = panel;
    const below = rect.bottom + 6;
    const top = below + h <= window.innerHeight - 8 ? below : rect.top - h - 6;
    panel.style.left =
      Math.max(8, Math.min(rect.right - w, window.innerWidth - w - 8)) + "px";
    panel.style.top = Math.max(8, top) + "px";
    panel
      .querySelectorAll("button")
      [last ? actions.length - 1 : 0].focus({ preventScroll: true });
    const listeners = new AbortController();
    const dismiss = (e: Event) => {
      if (e.target !== panel) panel.hidePopover();
    };
    window.addEventListener("scroll", dismiss, {
      capture: true,
      signal: listeners.signal,
    });
    window.addEventListener("resize", dismiss, { signal: listeners.signal });
    panel.addEventListener("beforetoggle", () => listeners.abort(), {
      once: true,
    });
  }

  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-label={heading + " for " + record}
        title={heading}
        aria-haspopup="menu"
        aria-controls={id}
        aria-expanded="false"
        popoverTarget={id}
        onClick={(event) => {
          event.preventDefault();
          toggle();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            toggle(e.key === "ArrowUp");
          }
        }}
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          {[4, 10, 16].map((y) => (
            <circle key={y} cx="10" cy={y} r="1.8" />
          ))}
        </svg>
      </button>
      <div
        id={id}
        popover="auto"
        ref={menu}
        role="menu"
        className={workflow ? "row-menu user-workflow" : "row-menu"}
        aria-label={heading + " for " + record}
        onToggle={(e) =>
          trigger.current?.setAttribute(
            "aria-expanded",
            String(e.currentTarget.matches(":popover-open")),
          )
        }
        onBlur={(e) => {
          if (
            e.relatedTarget !== trigger.current &&
            !e.currentTarget.contains(e.relatedTarget)
          )
            e.currentTarget.hidePopover();
        }}
        onKeyDown={(e) => {
          const items = e.currentTarget.querySelectorAll("button");
          const i = Array.from(items).indexOf(e.target as HTMLButtonElement);
          if (e.key === "Escape") {
            e.currentTarget.hidePopover();
            trigger.current?.focus();
            return;
          }
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            items[
              (i + (e.key === "ArrowUp" ? -1 : 1) + items.length) % items.length
            ].focus();
          }
        }}
      >
        {actions.map((a) => (
          <button
            key={a}
            type="button"
            role="menuitem"
            data-manage={a}
            onClick={() => {
              menu.current!.hidePopover();
              onSelect(a);
            }}
          >
            <ActionIcon action={a} />
            {a === "password"
              ? "Change password"
              : a === "reset"
                ? "Issue reset token"
                : a[0].toUpperCase() + a.slice(1)}
          </button>
        ))}
      </div>
    </>
  );
}
