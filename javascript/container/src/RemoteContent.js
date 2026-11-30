import React from "react";
import ChildComp from "App1/ChildComp";
import RemoteMount from "./RemoteMount";

/** Start the whole-app example only after the shared remote component is available. */
export default function RemoteContent() {
  return (
    <>
      <ChildComp />
      <RemoteMount />
    </>
  );
}
