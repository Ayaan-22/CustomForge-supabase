import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeyboardViewport } from "@/hooks/use-keyboard-viewport";

const effects = vi.hoisted(() => ({ cleanup: () => {} }));
vi.mock("react", () => ({
  useEffect: (effect: () => () => void) => { effects.cleanup = effect(); },
}));

function ViewportHarness() {
  useKeyboardViewport();
  return null;
}

function mount(inDialog: boolean) {
  const styles = new Map<string, string>();
  const style = {
    setProperty: styles.set.bind(styles),
    getPropertyValue: styles.get.bind(styles),
    removeProperty: styles.delete.bind(styles),
  };
  const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
  class Field {
    matches = () => true;
    closest = () => inDialog ? {} : null;
    getBoundingClientRect = () => ({ top: 470, bottom: 514, height: 44 });
    scrollIntoView = vi.fn();
  }
  const field = new Field();
  const scrollBy = vi.fn();
  vi.stubGlobal("HTMLElement", Field);
  vi.stubGlobal("window", { visualViewport: viewport, innerHeight: 800, scrollBy });
  vi.stubGlobal("document", Object.assign(new EventTarget(), {
    documentElement: { style }, activeElement: field,
  }));
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => { run(); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  ViewportHarness();
  function resize(height: number, scale = 1) {
    Object.assign(viewport, { height, scale });
    viewport.dispatchEvent(new Event("resize"));
  }
  return { styles, viewport, field, scrollBy, resize };
}

afterEach(() => {
  effects.cleanup();
  vi.unstubAllGlobals();
});

describe("mobile keyboard viewport", () => {
  it("reveals a covered field in the tray without moving the page behind it", () => {
    const { field, styles, viewport, resize, scrollBy } = mount(true);
    resize(320);
    expect(styles.get("--keyboard-height")).toBe("320px");
    expect(field.scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollBy).not.toHaveBeenCalled();
    viewport.offsetTop = 31;
    viewport.dispatchEvent(new Event("scroll"));
    expect(styles.get("--keyboard-top")).toBe("31px");
    expect(field.scrollIntoView).toHaveBeenCalledOnce();
    resize(800);
    expect(styles.size).toBe(0);
  });

  it("does not confuse pinch zoom or a browser toolbar with a keyboard", () => {
    const { resize, styles, field } = mount(false);
    resize(740);
    resize(340, 2);
    expect(styles.size).toBe(0);
    expect(field.scrollIntoView).not.toHaveBeenCalled();
  });

  it("centers offscreen page inputs and disconnects on unmount", () => {
    const { resize, scrollBy, styles } = mount(false);
    resize(350);
    expect(scrollBy).toHaveBeenCalledWith({ top: 317, behavior: "instant" });
    effects.cleanup();
    resize(280);
    expect(styles.size).toBe(0);
    expect(scrollBy).toHaveBeenCalledOnce();
  });
});
