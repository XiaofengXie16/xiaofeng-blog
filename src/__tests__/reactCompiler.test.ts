import { describe, expect, test } from "bun:test";
import { transform } from "oxc-transform-react";

// Components hand inline callbacks to `ref` and rely on React Compiler to keep
// them stable between renders. A new ref callback on every render tears down
// and rebuilds whatever it mounted (3D scenes, the palette dialog, scroll
// listeners), so each one must be memoized or declared at module level.
const files = [...new Bun.Glob("**/*.tsx").scanSync({ cwd: "src" })].filter(
  (file) => !file.includes("__tests__"),
);

async function compile(file: string) {
  const code = await Bun.file(`src/${file}`).text();
  return transform(file, code, {
    jsx: { runtime: "automatic", development: false },
    reactCompiler: { reportDiagnostics: true },
  });
}

/** Identifiers passed to `ref` that the compiled output re-creates on every render. */
function unstableRefs(compiled: string) {
  const cached = (name: string) =>
    new RegExp(`\\$\\[\\d+\\] = ${name};`).test(compiled) ||
    new RegExp(`^(const|let|function) ${name}\\b`, "m").test(compiled) ||
    new RegExp(`const ${name} = useRef\\(`).test(compiled);
  const aliasOf = (name: string) =>
    new RegExp(`const ${name} = (t\\d+);`).exec(compiled)?.[1] ?? name;

  return (
    [...compiled.matchAll(/\bref: ([^,\n}]+)/g)]
      // For `cond ? callback : undefined`, only the branches are callbacks.
      .map(([, expr]) => (expr!.includes("?") ? expr!.slice(expr!.indexOf("?") + 1) : expr!))
      .flatMap((expr) => expr.match(/\b[A-Za-z_$][\w$]*\b/g) ?? [])
      .filter((name) => !["undefined", "void", "null"].includes(name))
      .filter((name) => !cached(name) && !cached(aliasOf(name)))
  );
}

describe("React Compiler", () => {
  test.each(files)("compiles %s without skipping anything", async (file) => {
    const { errors } = await compile(file);
    expect(errors.map((error) => error.message)).toEqual([]);
  });

  test.each(files)("keeps every ref callback in %s stable", async (file) => {
    const { code } = await compile(file);
    expect(unstableRefs(code)).toEqual([]);
  });
});
