import { join } from "path";
import { build } from "esbuild";

async function main() {
  const params = {
    entryPoints: [join("src", "index.ts")],
    bundle: true,
    sourcemap: true,
    platform: "node",
    format: "esm",
    external: ["z3-solver"],
  };

  await build({
    ...params,
    minify: false,
    outfile: join("dist", "aoc-2026.js"),
  });

  await build({
    ...params,
    minify: true,
    outfile: join("dist", "aoc-2026.min.js"),
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
