import { build } from "esbuild";
import { mkdirSync, copyFileSync } from "node:fs";
const outdir = process.argv.includes("--preview") ? "preview" : "Assets";
mkdirSync(outdir, { recursive: true });
await build({
	entryPoints: ["src/game.js"],
	bundle: true,
	minify: true,
	format: "iife",
	outfile: `${outdir}/game.js`,
	legalComments: "inline",
});
for (const f of ["700-normal", "800-italic"])
	copyFileSync(
		`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${f}.woff2`,
		`${outdir}/${f}.woff2`,
	);
for (const f of ["three", "@fontsource/barlow-condensed"])
	copyFileSync(
		`node_modules/${f}/LICENSE`,
		`${outdir}/${f.split("/").pop()}.txt`,
	);
copyFileSync("src/style.css", `${outdir}/style.css`);
if (outdir === "preview") copyFileSync("Play.html", "preview/index.html");
