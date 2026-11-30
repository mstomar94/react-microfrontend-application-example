import React from "react";
import RemoteUnavailable from "./RemoteUnavailable";

/** Keep a failed remote inside its region while preserving the host shell. */
export default class RemoteBoundary extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false };

  /** Switch to recovery UI when loading or rendering a remote rejects. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** Render an explicit reload because Webpack and React cache rejected imports. */
  render() {
    if (this.state.failed) {
      return <RemoteUnavailable />;
    }
    return this.props.children;
  }
}
