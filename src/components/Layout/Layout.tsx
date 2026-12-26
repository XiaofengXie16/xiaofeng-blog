import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { SvgDefs } from "../design/Atmosphere";

export const Layout = ({ children, path }: { children: ReactNode; path: string }) => (
  <div className="relative flex min-h-screen flex-col bg-cream text-ink">
    <SvgDefs />
    <Header path={path} />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);
