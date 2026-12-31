import { onPage } from "./page";

interface Controller {
  root: HTMLElement;
  trigger: HTMLButtonElement;
  select: HTMLSelectElement;
  panel: HTMLElement;
  options: HTMLButtonElement[];
  valueEl: HTMLElement | null;
  name: string;
  variant: string;
  open: boolean;
  sync: () => void;
  close: (restoreFocus?: boolean) => void;
}

const desktopQuery = matchMedia(
  "(min-width: 681px) and (hover: hover) and (pointer: fine)",
);
const controllers = new WeakMap<HTMLSelectElement, Controller>();
const openControllers = new Set<Controller>();

function optionDisplay(option: HTMLOptionElement) {
  return option.dataset.display ?? option.text;
}

function init(root: HTMLElement, signal: AbortSignal) {
  if (root.dataset.paperSelectReady) return;
  root.dataset.paperSelectReady = "true";
  const trigger = root.querySelector<HTMLButtonElement>(
    "[data-paper-select-trigger]",
  )!;
  const select = root.querySelector<HTMLSelectElement>(
    "[data-paper-select-native]",
  )!;
  const panel = root.querySelector<HTMLElement>("[data-paper-select-panel]")!;
  const valueEl = root.querySelector<HTMLElement>("[data-paper-select-value]");
  const options = [
    ...panel.querySelectorAll<HTMLButtonElement>('[role="option"]'),
  ];
  const name = panel.getAttribute("aria-label") ?? "";
  const variant = root.dataset.paperSelectVariant ?? "filter";
  const page = root.closest(".writing-site")
    ? "writing"
    : root.closest(".life-site")
      ? "life"
      : "";
  if (panel.parentElement !== document.body) {
    panel.dataset.page = page;
    document.body.append(panel);
  }

  const controller: Controller = {
    root,
    trigger,
    select,
    panel,
    options,
    valueEl,
    name,
    variant,
    open: false,
    sync: () => {},
    close: () => {},
  };

  function sync() {
    const index = select.selectedIndex;
    const selected = select.options[index] ?? select.options[0];
    const display = selected ? optionDisplay(selected) : "";
    const calendar = variant === "calendar";
    if (!calendar && valueEl) valueEl.textContent = display;
    const visible =
      calendar && valueEl?.querySelector("time")
        ? (valueEl.querySelector("time")!.textContent?.trim() ?? display)
        : display;
    trigger.setAttribute("aria-label", name ? `${name}：${visible}` : visible);
    const active = !calendar && index > 0;
    trigger.toggleAttribute("data-active", active);
    select.toggleAttribute("data-active", active);
    options.forEach((option, i) => {
      const native = select.options[i];
      if (!native) return;
      option.setAttribute("aria-selected", String(i === index));
      option.disabled = native.disabled;
      option.toggleAttribute("aria-disabled", native.disabled);
      option.tabIndex = -1;
    });
  }

  function close(restoreFocus = false) {
    if (!controller.open) return;
    controller.open = false;
    openControllers.delete(controller);
    trigger.setAttribute("aria-expanded", "false");
    panel.hidden = true;
    root.removeAttribute("data-open");
    panel.removeAttribute("data-placement");
    if (restoreFocus) trigger.focus();
  }

  function enabledIndexes() {
    return options
      .map((option, i) => (option.disabled ? -1 : i))
      .filter((i) => i >= 0);
  }

  function focusIndex(index: number) {
    const enabled = enabledIndexes();
    if (!enabled.length) {
      panel.tabIndex = -1;
      panel.focus();
      return;
    }
    const target = enabled.includes(index) ? index : enabled[0];
    options[target].focus();
  }

  function moveFocus(current: Element | null, step: number) {
    const enabled = enabledIndexes();
    if (!enabled.length) return;
    const cur = current instanceof HTMLButtonElement ? options.indexOf(current) : -1;
    const pos = enabled.indexOf(cur);
    const next =
      pos < 0
        ? step > 0
          ? 0
          : enabled.length - 1
        : Math.max(0, Math.min(enabled.length - 1, pos + step));
    options[enabled[next]].focus();
  }

  function positionPanel() {
    const rect = trigger.getBoundingClientRect();
    const margin = 8;
    const gap = 7;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    panel.style.maxBlockSize = "";
    panel.style.left = "0px";
    panel.style.top = "0px";
    const measured = panel.getBoundingClientRect();
    const below = vh - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const placeAbove = below < measured.height && above > below;
    const available = placeAbove ? above : below;
    panel.style.maxBlockSize = `${Math.max(96, Math.min(340, available))}px`;
    const final = panel.getBoundingClientRect();
    let top = placeAbove ? rect.top - gap - final.height : rect.bottom + gap;
    top = Math.max(margin, Math.min(top, vh - margin - final.height));
    let left =
      rect.left + rect.width / 2 > vw / 2
        ? rect.right - final.width
        : rect.left;
    left = Math.max(margin, Math.min(left, vw - margin - final.width));
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
    panel.dataset.placement = placeAbove ? "above" : "below";
  }

  function openPanel(which: "selected" | "first" | "last" = "selected") {
    if (!desktopQuery.matches || select.disabled) return;
    for (const other of [...openControllers]) other.close(false);
    sync();
    controller.open = true;
    openControllers.add(controller);
    trigger.setAttribute("aria-expanded", "true");
    root.setAttribute("data-open", "");
    panel.hidden = false;
    panel.style.visibility = "hidden";
    positionPanel();
    panel.style.visibility = "";
    const enabled = enabledIndexes();
    let target = Math.max(0, select.selectedIndex);
    if (which === "first") target = enabled[0] ?? target;
    else if (which === "last") target = enabled[enabled.length - 1] ?? target;
    focusIndex(target);
  }

  trigger.addEventListener("click", () => {
    if (!desktopQuery.matches) return;
    if (controller.open) close(true);
    else openPanel("selected");
  });
  trigger.addEventListener("keydown", (event) => {
    if (!desktopQuery.matches) return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    event.stopPropagation();
    if (controller.open)
      moveFocus(document.activeElement, event.key === "ArrowDown" ? 1 : -1);
    else openPanel(event.key === "ArrowDown" ? "first" : "last");
  });

  panel.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      close(true);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      moveFocus(document.activeElement, event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      event.stopPropagation();
      const enabled = enabledIndexes();
      if (enabled.length)
        options[event.key === "Home" ? enabled[0] : enabled[enabled.length - 1]].focus();
    }
  });

  options.forEach((option) => {
    option.addEventListener("click", () => {
      const index = options.indexOf(option);
      const native = select.options[index];
      if (!native || native.disabled) return;
      select.selectedIndex = index;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
      close(true);
    });
  });

  select.addEventListener("change", sync);
  desktopQuery.addEventListener("change", applyMode, { signal });

  function applyMode() {
    const desktop = desktopQuery.matches;
    root.dataset.mode = desktop ? "desktop" : "native";
    close(false);
    if (desktop) {
      trigger.removeAttribute("tabindex");
      trigger.removeAttribute("aria-hidden");
    } else {
      trigger.tabIndex = -1;
      trigger.setAttribute("aria-hidden", "true");
    }
  }

  document.addEventListener("pointerdown", (event) => {
    if (!controller.open) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (root.contains(target) || panel.contains(target)) return;
    close(false);
  }, { signal });
  document.addEventListener("focusin", (event) => {
    if (!controller.open) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (root.contains(target) || panel.contains(target)) return;
    close(false);
  }, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !controller.open) return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    },
    { signal, capture: true },
  );
  window.addEventListener("resize", () => {
    if (controller.open) positionPanel();
  }, { signal });
  document.addEventListener(
    "scroll",
    (event) => {
      if (!controller.open) return;
      const target = event.target;
      if (target instanceof Node && panel.contains(target)) return;
      positionPanel();
    },
    { signal, capture: true },
  );

  controller.sync = sync;
  controller.close = close;
  controllers.set(select, controller);
  signal.addEventListener("abort", () => openControllers.delete(controller));
  applyMode();
  sync();
}

onPage("[data-paper-select]", (signal) => {
  document
    .querySelectorAll<HTMLElement>("[data-paper-select]")
    .forEach((root) => init(root, signal));
});

export function syncPaperSelect(select: HTMLSelectElement) {
  controllers.get(select)?.sync();
}
