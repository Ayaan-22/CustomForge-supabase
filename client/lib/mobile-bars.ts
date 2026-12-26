// React 19 ref cleanups release the reserved space on navigation or dismissal.
// Measure the actual height, including wrapped labels and safe-area padding.
function reserveHeight(name: string) {
  return (node: HTMLDivElement | null) => {
    if (!node) return;
    const style = document.body.style;
    const measure = () => style.setProperty(name, node.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
      style.removeProperty(name);
    };
  };
}

export const measureActionBar = reserveHeight("--forge-action-height");
export const measureCompareDock = reserveHeight("--forge-dock-height");
