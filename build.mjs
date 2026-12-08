import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await build({
  stdin: {
    contents: 'import "zone.js"; import "@angular/compiler"; void import("./frontend/main.ts");',
    resolveDir: process.cwd(),
  },
  outfile: "dist/app-directory.js",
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
for (const asset of ["styles.css", "assets"]) {
  await cp("frontend/" + asset, "dist/" + asset, { recursive: true });
}

const html = await readFile("frontend/index.html", "utf8");
await writeFile("dist/index.html", html.replace("/app.js", "/app-directory.js"));
