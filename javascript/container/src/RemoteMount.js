import React, { useEffect, useRef, useState } from "react";
import RemoteUnavailable from "./RemoteUnavailable";

/** Own the remote root and dispose it even if loading finishes after host teardown. */
export default function RemoteMount() {
  const element = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unmount;
    import("App1/root").then(({ mount }) => {
      if (!active) return;
      unmount = mount(element.current);
      setLoading(false);
    }).catch((cause) => {
      if (active) setError(cause);
    });
    return () => {
      active = false;
      // A nested React root must unmount after the parent finishes its commit.
      if (unmount) queueMicrotask(unmount);
    };
  }, []);

  if (error) return <RemoteUnavailable />;
  return (
    <section aria-label="Mounted App1">
      {loading && <p role="status">Loading App1 application…</p>}
      <div ref={element} />
    </section>
  );
}
