import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CommandAgentProvider } from "../CommandAgent/CommandAgentProvider";
import { SvgDefs } from "../design/Atmosphere";

export const Layout = ({ children, path }: { children: ReactNode; path: string }) => (
  <CommandAgentProvider>
    <div className="relative flex min-h-screen flex-col bg-cream text-ink">
      <SvgDefs />
      <Header path={path} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  </CommandAgentProvider>
);
