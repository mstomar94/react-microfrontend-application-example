import React from "react";

/** Isolate App render/lifecycle failures inside this independently mounted React root. */
export default class MountedAppBoundary extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false };

  /** Replace the failed tree locally without propagating errors into another root. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** Offer document reload so a corrected remote can be fetched on the next attempt. */
  render() {
    if (this.state.failed) {
      return (
        <div role="alert">
          <p>App1 could not be displayed. Reload the application to try again.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
