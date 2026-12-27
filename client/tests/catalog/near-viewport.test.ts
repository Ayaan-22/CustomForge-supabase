import { afterEach, describe, expect, it, vi } from "vitest";
import { useNearViewport } from "@/hooks/use-near-viewport";

const hook = vi.hoisted(() => ({
  element: {},
  setReady: vi.fn(),
  cleanup: undefined as undefined | (() => void),
}));

vi.mock("react", () => ({
  useRef: () => ({ current: hook.element }),
  useState: () => [false, hook.setReady],
  useEffect: (effect: () => typeof hook.cleanup) => { hook.cleanup = effect(); },
}));

function Section({ enabled = true } = {}) {
  useNearViewport("250px", enabled);
  return null;
}

function observe() {
  const observe = vi.fn();
  const disconnect = vi.fn();
  let intersect: (visible: boolean) => void;
  class Observer {
    observe = observe;
    disconnect = disconnect;
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options: IntersectionObserverInit) {
      expect(options.rootMargin).toBe("250px");
      intersect = (visible) => callback([{ isIntersecting: visible }]);
    }
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("window", { IntersectionObserver: Observer });
  return { observe, disconnect, enter: (visible: boolean) => intersect(visible) };
}

afterEach(() => {
  hook.cleanup?.();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("deferred storefront sections", () => {
  it("waits until a section approaches the viewport and then stops observing", () => {
    const observer = observe();
    Section();
    expect(observer.observe).toHaveBeenCalledWith(hook.element);
    observer.enter(false);
    expect(hook.setReady).not.toHaveBeenCalled();
    observer.enter(true);
    expect(hook.setReady).toHaveBeenCalledWith(true);
    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  it("disconnects if the user navigates away before scrolling", () => {
    const observer = observe();
    Section();
    hook.cleanup?.();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(hook.setReady).not.toHaveBeenCalled();
  });

  it("loads immediately on browsers without IntersectionObserver", () => {
    vi.stubGlobal("window", {});
    Section({ enabled: false });
    expect(hook.setReady).not.toHaveBeenCalled();
    Section();
    expect(hook.setReady).toHaveBeenCalledWith(true);
  });
});
