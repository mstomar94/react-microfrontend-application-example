import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./App.scss";

const element = document.getElementById("root");
if (!element) throw new Error("Missing #root mount target");
const root = createRoot(element);
root.render(<App />);

// Dispose nested remote roots through React's normal effect cleanup.
if (module.hot) module.hot.dispose(() => root.unmount());
