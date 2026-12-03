import Popper from "@mui/material/Popper";
import { useEffect, useState } from "react";
import { shortIconTooltipLabel } from "./iconTooltipLabel";

type ActiveTooltip = { anchor: HTMLElement; label: string };

function iconOnlyButton(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const button = target.closest<HTMLElement>('button, a, [role="button"]');
  if (!button || !button.querySelector("svg, img") || button.closest('[data-icon-tooltip="off"]')) return null;
  const copy = button.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('svg, img, [aria-hidden="true"], .sr-only').forEach((node) => node.remove());
  return copy.textContent?.trim() ? null : button;
}

/** Ayudas de búsqueda y exportación, incluso dentro de áreas con scroll. */
export function IconButtonTooltips() {
  const [active, setActive] = useState<ActiveTooltip | null>(null);

  useEffect(() => {
    let anchor: HTMLElement | null = null;
    let originalTitle: string | null = null;
    let addedLabel = false;
    let timer: number | undefined;

    const close = () => {
      window.clearTimeout(timer);
      if (anchor && originalTitle !== null && !anchor.hasAttribute("title")) anchor.setAttribute("title", originalTitle);
      if (anchor && addedLabel && anchor.getAttribute("aria-label") === originalTitle) anchor.removeAttribute("aria-label");
      anchor = null;
      originalTitle = null;
      addedLabel = false;
      setActive(null);
    };
    const show = (target: EventTarget | null, immediate: boolean) => {
      const next = iconOnlyButton(target);
      if (!next) return;
      if (next === anchor) {
        if (immediate) {
          window.clearTimeout(timer);
          const label = shortIconTooltipLabel(next.getAttribute("aria-label") || originalTitle || "");
          if (label) setActive({ anchor: next, label });
        }
        return;
      }
      const title = next.getAttribute("title");
      const label = shortIconTooltipLabel(next.getAttribute("aria-label") || title || "");
      close();
      if (!label && title === null) return;
      anchor = next;
      originalTitle = title;
      if (title !== null) {
        next.removeAttribute("title");
        if (!next.hasAttribute("aria-label")) {
          next.setAttribute("aria-label", title);
          addedLabel = true;
        }
      }
      if (label) timer = window.setTimeout(() => { if (anchor === next && next.isConnected) setActive({ anchor: next, label }); }, immediate ? 0 : 400);
    };
    const onPointerOver = (event: PointerEvent) => { if (event.pointerType !== "touch") show(event.target, false); };
    const onPointerOut = (event: PointerEvent) => {
      if (anchor && event.target instanceof Node && anchor.contains(event.target) && !(event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) && document.activeElement !== anchor) close();
    };
    const onFocusIn = (event: FocusEvent) => show(event.target, true);
    const onFocusOut = (event: FocusEvent) => { if (anchor && event.target instanceof Node && anchor.contains(event.target)) close(); };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      close();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return <Popper open={Boolean(active?.anchor.isConnected)} anchorEl={active?.anchor} placement="top" popperOptions={{ strategy: "fixed" }} style={{ zIndex: 9999, pointerEvents: "none" }}>
    <span aria-hidden="true" className="block rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow" style={{ maxWidth: "min(16rem, calc(100vw - 16px))" }}>{active?.label}</span>
  </Popper>;
}
