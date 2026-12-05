import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CommandAgentProvider } from "../CommandAgent/CommandAgentProvider";
import { SvgDefs } from "../design/Atmosphere";

export const Layout = ({ children }: { children: ReactNode }) => (
  <CommandAgentProvider>
    <div className="relative flex min-h-screen flex-col bg-cream text-ink">
      <SvgDefs />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  </CommandAgentProvider>
);
