import { build } from "esbuild";
import { cp, mkdir } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["frontend/main.ts"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  format: "esm",
  loader: { ".html": "text" },
  tsconfigRaw: {
    compilerOptions: {
      experimentalDecorators: true,
      useDefineForClassFields: false,
    },
  },
  define: { ngDevMode: "false" },
});
for (const asset of ["index.html", "styles.css", "assets"]) {
  await cp("frontend/" + asset, "dist/" + asset, { recursive: true });
}
