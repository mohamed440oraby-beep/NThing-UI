import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const preview = process.argv.includes("--preview"),
	assets = preview ? "preview" : "Assets";
const files = new Map([
	[
		"/",
		[readFileSync(preview ? "preview/index.html" : "Play.html"), "text/html"],
	],
	[
		"/api/status",
		['{"game":"Redline: Meridian","offline":true}', "application/json"],
	],
]);
for (const [file, type] of Object.entries({
	"game.js": "text/javascript",
	"style.css": "text/css",
	"700-normal.woff2": "font/woff2",
	"800-italic.woff2": "font/woff2",
}))
	files.set(`/Assets/${file}`, [readFileSync(`${assets}/${file}`), type]);
import { existsSync } from "node:fs";
if (existsSync("../REDLINE_MERIDIAN.zip"))
	files.set("/REDLINE_MERIDIAN.zip", [
		readFileSync("../REDLINE_MERIDIAN.zip"),
		"application/zip",
	]);
createServer((req, res) => {
	const f = files.get(req.url);
	if (!f) return res.writeHead(404).end();
	res.writeHead(200, { "Content-Type": f[1] }).end(f[0]);
}).listen(Number(process.env.PORT || 3000), "0.0.0.0");
