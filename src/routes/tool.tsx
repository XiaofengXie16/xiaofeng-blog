import { pageMeta } from "~/constants/site";
import { Cloud, Grain } from "~/components/design/Atmosphere";
import { PageTitle } from "~/components/design/Section";
import { BlockBuilder } from "~/components/figures/Figures";
import { PlushFigure } from "~/components/three/PlushFigure";
import { ToolGridIsland } from "~/islands/ToolGrid";

export const head = pageMeta({
  title: "Tools | Xiaofeng Xie",
  description:
    "Developer tools, terminal utilities, and productivity software Xiaofeng Xie uses day to day.",
  path: "/tool",
});

export function Tool() {
  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-b from-[#F2B98F] via-[#F2CDB6] via-40% to-[#C7CDF2] pb-16">
        <Cloud
          style={{
            width: 520,
            height: 170,
            left: -60,
            top: 140,
            background: "#FFE6CF",
            opacity: 0.85,
          }}
        />
        <Cloud
          style={{
            width: 460,
            height: 160,
            right: -60,
            top: 260,
            background: "#E6D7F4",
            opacity: 0.7,
            animationDuration: "34s",
          }}
        />
        <Grain />
        <div className="relative z-[2] mx-auto flex max-w-[1240px] flex-wrap items-end gap-8 px-5 pt-40 sm:px-8">
          <div className="min-w-0 flex-[999_1_560px] pb-6">
            <PageTitle
              kicker="what's on the workbench"
              kickerClass="text-indigo"
              title="Toolkit"
              intro="The editors, terminals, runtimes and small utilities I reach for every day."
            />
          </div>
          <div className="hidden flex-[1_1_240px] justify-center md:flex">
            <PlushFigure
              figure="builder"
              className="h-[420px] w-[300px]"
              fallback={<BlockBuilder className="decor h-[394px] w-[230px]" />}
            />
          </div>
        </div>
      </section>

      <ToolGridIsland />
    </>
  );
}
