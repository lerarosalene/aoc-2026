import { join } from "path";
import { build } from "esbuild";

async function main() {
  await build({
    entryPoints: [join("src", "index.ts")],
    bundle: true,
    minify: false,
    outfile: join("dist", "aoc-2026.js"),
    sourcemap: true,
    platform: "node",
    format: "esm",
    external: ["z3-solver"],
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
