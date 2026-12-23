import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { build, stepId, type Step } from "./steps.js";
import "./tour.css";

type Stage = "idle" | "welcome" | "help" | "walk" | "done";
export function useTour(
  api: any,
  u: any,
  data: any,
  tabs: string[],
  can: any,
  label: any,
  current: string,
) {
  const [stage, set] = useState<Stage>("idle"),
    [steps, plan] = useState<Step[]>([]),
    [index, move] = useState(0),
    [saved, save] = useState(""),
    [error, warn] = useState(""),
    [ready, enable] = useState(false);
  const started = useRef(false),
    chain = useRef(Promise.resolve()),
    pageOnly = useRef(false),
    focus = useRef<HTMLElement | null>(null);
  const all = () =>
    build(
      tabs,
      (t: string, a: string) =>
        !(t === "finance" && u.scope === "assigned") && can(t, a),
      label,
      data,
      u.scope === "all",
    );
  useEffect(() => {
    if (!u || !data.stats || started.current) return;
    started.current = true;
    api("tutorial", { state: "begin" })
      .then((r: any) => {
        save(r.checkpoint || (r.state === "started" ? "start" : ""));
        enable(true);
        if (r.first) set("welcome");
      })
      .catch(() => {
        enable(true);
        warn("Tutorial progress unavailable. Check your connection.");
      });
  }, [u, data]);
  const step = stage === "walk" ? steps[index] : undefined;
  function persist(state: string, checkpoint?: string) {
    save(checkpoint || "");
    chain.current = chain.current
      .then(() => api("tutorial", { state, checkpoint }))
      .then(() => warn(""))
      .catch(() =>
        warn("Progress could not be saved. Reconnect and try again."),
      );
  }
  function begin(mode: string) {
    const list = all().filter((x) => mode !== "page" || x.page === current);
    if (!list.length) return;
    pageOnly.current = mode === "page";
    plan(list);
    move(
      mode === "resume"
        ? Math.max(
            0,
            list.findIndex((x) => stepId(x) === saved),
          )
        : 0,
    );
    set("walk");
  }
  useEffect(() => {
    if (step && !pageOnly.current) persist("started", stepId(step));
  }, [step]);
  function close() {
    set("idle");
    requestAnimationFrame(() => focus.current?.focus({ preventScroll: true }));
  }
  function skip() {
    if (!pageOnly.current) persist("skipped");
    close();
  }
  function next() {
    if (index < steps.length - 1) move(index + 1);
    else {
      if (!pageOnly.current) persist("completed");
      set("done");
    }
  }
  const pause = () => {
    if (stage === "done" || stage === "help") close();
    else {
      if (stage === "welcome") {
        save("start");
        persist("started", "start");
      }
      close();
    }
  };
  const help = (
    <button
      data-guide="help"
      disabled={!ready}
      onClick={(e) => {
        focus.current = e.currentTarget;
        set("help");
      }}
    >
      Help
    </button>
  );
  const overlay =
    stage !== "idle"
      ? createPortal(
          <Guide
            {...{
              stage,
              step,
              index,
              total: steps.length,
              next,
              prev: () => move(index - 1),
              skip,
              close,
              begin,
              pause,
              error,
              saved,
            }}
          />,
          document.body,
        )
      : null;
  return { step, help, overlay, active: stage !== "idle" };
}
type Box = { left: number; top: number; width: number; height: number };
function layout(r: DOMRect, w: number, h: number, W: number, H: number) {
  const gap = 20,
    pad = 10,
    clamp = (x: number, max: number) => Math.max(pad, Math.min(x, max - pad));
  const cx = r.left + r.width / 2,
    cy = r.top + r.height / 2;
  const x = clamp(cx - w / 2, W - w),
    y = clamp(cy - h / 2, H - h);
  const choices: [string, number, number, number][] = [
    ["up", x, r.bottom + gap, H - r.bottom - gap - pad - h],
    ["down", x, r.top - gap - h, r.top - gap - pad - h],
    ["left", r.right + gap, y, W - r.right - gap - pad - w],
    ["right", r.left - gap - w, y, r.left - gap - pad - w],
  ];
  const [side, left, top] =
    choices.find((c) => c[3] >= 0) || choices.sort((a, b) => b[3] - a[3])[0];
  const X = clamp(left, W - w),
    Y = clamp(top, H - h);
  return {
    left: X,
    top: Y,
    side,
    arrow:
      side === "up" || side === "down" ? clamp(cx - X, w) : clamp(cy - Y, h),
  };
}
function Guide({
  stage,
  step,
  index,
  total,
  next,
  prev,
  skip,
  close,
  begin,
  pause,
  error,
  saved,
}: any) {
  const card = useRef<HTMLDivElement>(null),
    target = useRef<HTMLElement | null>(null),
    latest = useRef<any>(null);
  latest.current = { next, prev, pause };
  const [box, position] = useState<{
    rect: Box;
    point: ReturnType<typeof layout>;
    key: string;
  }>();
  const key = step ? stepId(step) : stage;
  useLayoutEffect(() => {
    const panel = card.current!;
    const root = document.getElementById("root")!;
    let frame = 0,
      timeout = 0,
      locked = false,
      delayed = 0;
    const observer = new ResizeObserver(schedule);
    function measure() {
      const el = target.current;
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      const W = document.documentElement.clientWidth,
        H = window.innerHeight;
      const inner=panel.querySelector<HTMLElement>(".tour-inner")!
      const room=Math.max(r.top,H-r.bottom)-36
      const narrow=Math.max(r.left,W-r.right)<panel.offsetWidth+32
      inner.style.maxHeight=narrow ? Math.max(100,room)+"px" : ""
      const bounds = panel.getBoundingClientRect();
      const rect = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      };
      position({
        rect,
        point: layout(r, bounds.width, bounds.height, W, H),
        key,
      });
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    function locate() {
      const el = document.querySelector<HTMLElement>(step.target);
      if (!el || !el.getClientRects().length) return false;
      target.current = el;
      el.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      });
      observer.observe(el);
      observer.observe(panel);
      measure();
      return true;
    }
    const mutation = new MutationObserver(() => {
      if (!target.current?.isConnected && locate()) clearTimeout(timeout);
    });
    if (step) {
      if (!locate()) {
        mutation.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["open", "hidden"],
        });
        timeout = window.setTimeout(() => {
          if (!locate()) latest.current.next();
        }, 3500);
      }
    } else position(undefined);
    panel.querySelector(".tour-inner")?.scrollTo(0,0)
    panel.focus({ preventScroll: true });
    const advance = () => {
      if (!locked) {
        locked = true;
        latest.current.next();
      }
    };
    function guard(e: Event) {
      const node = e.target as HTMLElement;
      if (panel.contains(node)) return;
      const el = target.current;
      const hit = el?.contains(node);
      if (
        hit &&
        (step?.mode === "input" || step?.mode === "select") &&
        e.type !== "submit"
      ) {
        if (
          ((e.type === "change" && step.mode === "select") ||
            (e.type === "input" && step.mode === "input")) &&
          (el as HTMLInputElement).value
        ) {
          clearTimeout(delayed);
          delayed = window.setTimeout(
            advance,
            step.mode === "input" ? 850 : 80,
          );
        }
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (hit && step?.mode === "click" && e.type === "click") advance();
    }
    function keys(e: KeyboardEvent) {
      const el = target.current;
      const typing =
        e.target === el && ["input", "select"].includes(step?.mode);
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        latest.current.pause();
        return;
      }
      if (e.key === "Tab") {
        const controls = [
          ...(step?.mode && el ? [el] : []),
          ...panel.querySelectorAll<HTMLElement>("button:not(:disabled)"),
        ];
        const i = controls.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        controls[
          (i + (e.shiftKey ? -1 : 1) + controls.length) % controls.length
        ]?.focus({ preventScroll: true });
        return;
      }
      if (typing && e.key !== "Enter") return;
      if (step && e.key === "ArrowRight") {
        e.preventDefault();
        advance();
      }
      if (step && index && e.key === "ArrowLeft") {
        e.preventDefault();
        latest.current.prev();
      }
      if (!panel.contains(e.target as Node) && e.key === "Enter") {
        e.preventDefault();
        if (step) advance();
      }
    }
    const events = [
      "click",
      "submit",
      "pointerdown",
      "mousedown",
      "change",
      "input",
      "beforeinput",
      "drop",
    ];
    events.forEach((t) => document.addEventListener(t, guard, true));
    document.addEventListener("keydown", keys, true);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      target.current = null;
      clearTimeout(timeout);
      clearTimeout(delayed);
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutation.disconnect();
      events.forEach((t) => document.removeEventListener(t, guard, true));
      document.removeEventListener("keydown", keys, true);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [key]);
  const live = step && box?.key === key ? box : undefined;
  return (
    <div className="guide" data-stage={stage}>
      {live ? (
        <div aria-hidden className="tour-ring" style={live.rect} />
      ) : (
        <div className="tour-shade" />
      )}
      <div
        ref={card}
        className={"tour-card " + (live ? "pointed" : "centered")}
        role="dialog"
        aria-labelledby="guide-heading"
        tabIndex={-1}
        style={
          live ? { top: live.point.top, left: live.point.left } : undefined
        }
      >
        {live && (
          <i
            className={"tip " + live.point.side}
            style={{
              [["up", "down"].includes(live.point.side) ? "left" : "top"]:
                live.point.arrow,
            }}
          />
        )}
        <div className="tour-inner">
          <div className="tour-brand">
            SST · GUIDED TOUR{" "}
            {step && (
              <span>
                {index + 1} / {total}
              </span>
            )}
          </div>
          {step && (
            <progress
              value={index + 1}
              max={total}
              aria-label="Tutorial progress"
            />
          )}
          <h2 id="guide-heading" aria-live="polite">
            {stage === "welcome"
              ? "Welcome to the Application!"
              : stage === "done"
                ? "You're All Set!"
                : stage === "help"
                  ? "Tutorials"
                  : step?.title}
          </h2>
          {stage === "welcome" && (
            <>
              <p>
                Let's take a quick tour to help you understand how everything
                works.
              </p>
              <button className="active" onClick={() => begin("full")}>
                Start Tutorial
              </button>
              <button onClick={skip}>Skip Tutorial</button>
            </>
          )}
          {stage === "help" && (
            <>
              <button onClick={() => begin("full")}>
                Replay Full Tutorial
              </button>
              <button onClick={() => begin("page")}>
                View Page-Specific Tutorial
              </button>
              <button disabled={!saved} onClick={() => begin("resume")}>
                Resume Incomplete Tutorial
              </button>
              <button onClick={close}>Close</button>
            </>
          )}
          {stage === "done" && (
            <>
              <p>
                You have successfully completed the application tutorial. You
                can now start using the application confidently.
              </p>
              <button className="active" onClick={close}>
                Get Started
              </button>
            </>
          )}
          {step && (
            <>
              <p>{step.text}</p>
              <small>Practice only · No business records will change.</small>
              <div className="tour-row">
                <button disabled={!index} onClick={prev}>
                  Previous
                </button>
                <button className="active" onClick={next}>
                  {index === total - 1 ? "Finish" : "Next"}
                </button>
              </div>
              <div className="tour-row">
                <button onClick={skip}>Skip Tutorial</button>
                <button onClick={pause}>Pause</button>
              </div>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}
