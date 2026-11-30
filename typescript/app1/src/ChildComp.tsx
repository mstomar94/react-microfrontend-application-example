import React, { useId } from "react";

/** Federated component; its hook consumes the React instance shared by the host. */
const ChildComp = () => {
  const id = useId();
  return <div id={id}>Child App Exposed Component</div>;
};

export default ChildComp;
