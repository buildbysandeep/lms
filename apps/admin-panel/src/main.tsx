import React from "react";
import ReactDOM from "react-dom/client";
import { brand } from "@lms/config";
import { App } from "./App";
import "./styles/globals.css";

document.title = brand.panels.admin.browserTitle;

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
