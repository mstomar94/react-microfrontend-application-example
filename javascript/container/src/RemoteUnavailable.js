import React from "react";

/** Offer deliberate recovery for cached load failures without hiding the host shell. */
export default function RemoteUnavailable() {
  return (
    <div role="alert">
      <p>App1 is unavailable. Check that the remote is running, then reload.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload application
      </button>
    </div>
  );
}
