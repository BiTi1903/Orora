import React from "react";
import ReactDOM from "react-dom/client";
import StorefrontRouter from "./components/StorefrontRouter";

import App from "./App";

import {watchFontChoices} from "./lib/font-loading";
import {installLineBreaks} from "./lib/line-breaks";
watchFontChoices();
installLineBreaks();

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>

    <StorefrontRouter>
      <App />
    </StorefrontRouter>

  </React.StrictMode>
);