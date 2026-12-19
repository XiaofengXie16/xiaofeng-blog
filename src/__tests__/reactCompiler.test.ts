import { describe, expect, test } from "bun:test";

// Components hand inline callbacks to `ref` and rely on React Compiler to keep
// them stable between renders. A new ref callback on every render tears down
// and rebuilds whatever it mounted (3D scenes, the palette dialog, scroll
// listeners), so each one must be memoized or declared at module level.
//
// These checks run Bun's own React Compiler (`reactCompiler: true`), the one
// scripts/build.tsx ships with, on each component file.
const files = [...new Bun.Glob("**/*.tsx").scanSync({ cwd: "src" })].filter(
  (file) => !file.includes("__tests__"),
);

const build = await Bun.build({
  entrypoints: files.map((file) => `src/${file}`),
  root: "src",
  target: "browser",
  external: ["*"],
  reactCompiler: true,
});
const compiled = new Map(
  build.outputs.map((output) => [
    output.path.replace(/^\.\//, "").replace(/\.js$/, ".tsx"),
    output,
  ]),
);

async function compile(file: string) {
  const output = compiled.get(file);
  if (!output) throw new Error("No compiler output for " + file);
  return output.text();
}

/**
 * Components the compiler skipped. Bun skips a component it cannot compile
 * (a conditional hook, a mutated prop) without a warning, leaving it without a
 * memo cache, so every component in the output must call `_c(`.
 */
function uncompiledComponents(code: string) {
  const declarations = [...code.matchAll(/^(?:function ([A-Z]\w*)\(|var ([A-Z]\w*) = \()/gm)];
  return declarations.flatMap((match, i) => {
    const body = code.slice(match.index, declarations[i + 1]?.index ?? code.length);
    return body.includes("_c(") ? [] : [match[1] ?? match[2]!];
  });
}

/** Identifiers passed to `ref` that the compiled output re-creates on every render. */
function unstableRefs(code: string) {
  const cached = (name: string) =>
    new RegExp(`\\$\\[\\d+\\] = ${name}[;,]`).test(code) ||
    new RegExp(`^(var|let|const|function) ${name}\\b`, "m").test(code) ||
    new RegExp(`(let|const) ${name} = useRef\\(`).test(code);
  const aliasOf = (name: string) =>
    new RegExp(`(?:let|const) ${name} = (t\\d+);`).exec(code)?.[1] ?? name;

  return (
    [...code.matchAll(/\bref: ([^,\n}]+)/g)]
      // For `cond ? callback : undefined`, only the branches are callbacks.
      .map(([, expr]) => (expr!.includes("?") ? expr!.slice(expr!.indexOf("?") + 1) : expr!))
      .flatMap((expr) => expr.match(/\b[A-Za-z_$][\w$]*\b/g) ?? [])
      .filter((name) => !["undefined", "void", "null"].includes(name))
      .filter((name) => !cached(name) && !cached(aliasOf(name)))
  );
}

describe("React Compiler", () => {
  test("detects a component it had to skip", async () => {
    const bad = await Bun.build({
      entrypoints: ["bad.tsx"],
      files: {
        "bad.tsx": `import { useState } from "react";
export function Bad({ x }: { x: boolean }) { if (x) useState(0); return <p>{String(x)}</p>; }`,
      },
      external: ["*"],
      reactCompiler: true,
    });
    expect(uncompiledComponents(await bad.outputs[0]!.text())).toEqual(["Bad"]);
  });

  test.each(files)("compiles %s without skipping anything", async (file) => {
    expect(uncompiledComponents(await compile(file))).toEqual([]);
  });

  test.each(files)("keeps every ref callback in %s stable", async (file) => {
    expect(unstableRefs(await compile(file))).toEqual([]);
  });
});
