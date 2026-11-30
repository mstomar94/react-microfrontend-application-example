import React, { Suspense } from "react";
import RemoteBoundary from "./RemoteBoundary";
import RemoteUnavailable from "./RemoteUnavailable";

/** Load the remote lazily, keeping expected transport failures inside recovery UI. */
const RemoteApp = React.lazy(() => import("./RemoteContent").catch(() => ({
  // Expected transport failures are UI state; render failures still reach the boundary.
  default: RemoteUnavailable,
})));

/** Render the host shell even while its independently deployed remote is unavailable. */
const App = () => (
  <div className="parent-container">
    <h1>Container App</h1>
    <RemoteBoundary>
      <Suspense fallback={<p role="status">Loading App1 component…</p>}>
        <RemoteApp />
      </Suspense>
    </RemoteBoundary>
  </div>
);

export default App;
