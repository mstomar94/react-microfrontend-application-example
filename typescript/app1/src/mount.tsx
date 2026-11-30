import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import MountedAppBoundary from "./MountedAppBoundary";
import "./App.scss";

const mountedElements = new WeakSet<HTMLElement>();

/**
 * Mount the remote in a caller-owned element without import-time DOM effects.
 * Render failures show recovery UI inside this root; cleanup remains caller-owned.
 * @param {HTMLElement} element Empty element owned by this application.
 * @returns {() => void} Idempotent cleanup; call before removing the element.
 * @throws {Error} If the element already hosts an active remote root.
 */
export function mount(element: HTMLElement): () => void {
  if (mountedElements.has(element)) {
    throw new Error("App1 is already mounted in this element");
  }
  const root = createRoot(element);
  mountedElements.add(element);
  root.render(<MountedAppBoundary><App /></MountedAppBoundary>);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    root.unmount();
    mountedElements.delete(element);
  };
}
