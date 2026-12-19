import { createElement, lazy, type ComponentType } from "react";

// A lazy component that renders without suspending once its module has been
// fetched ahead of time. React.lazy alone would show its fallback for a beat
// even when the module is already in memory.
export function preloadable<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
) {
  let loaded: ComponentType<P> | undefined;
  let pending: Promise<unknown> | undefined;
  const fetch = () =>
    (pending ??= load().then((m) => (loaded = m.default)));
  const Lazy = lazy(() => fetch().then(() => ({ default: loaded! })));
  function View(props: P) {
    return createElement(loaded ?? Lazy, props);
  }
  View.preload = fetch;
  return View;
}

// Fetch the other views once the page is idle, unless the visitor asked to
// save data. A failed fetch is retried when the view opens.
export function preloadWhenIdle(views: { preload: () => Promise<unknown> }[]) {
  const connection = (navigator as { connection?: { saveData?: boolean } })
    .connection;
  if (connection?.saveData) return;
  const idle =
    window.requestIdleCallback ??
    ((run: () => void) => window.setTimeout(run, 1500));
  idle(
    () => {
      for (const view of views) view.preload().catch(() => {});
    },
    { timeout: 5000 },
  );
}
