import { hydrateRoot } from "react-dom/client";
import { App, type PageData } from "./app";

const page: PageData = JSON.parse(document.getElementById("page-data")!.textContent!);
hydrateRoot(document.getElementById("app")!, <App page={page} />);
