import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(root, "newweb");
const outputDir = path.join(root, "dist");
const excludedNames = new Set([".DS_Store", "Thumbs.db", "README.md", "migration-report.json"]);
const excludedRelativeDirs = new Set(["tests", "scripts"]);

async function assertDirectory(directory, label) {
  try {
    const directoryStat = await stat(directory);

    if (!directoryStat.isDirectory()) {
      throw new Error(`${label} exists but is not a directory: ${directory}`);
    }
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error(`${label} directory does not exist: ${directory}`);
    }

    throw error;
  }
}

await assertDirectory(sourceDir, "Source");
await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(sourceDir, outputDir, {
  recursive: true,
  filter: (source) => {
    const relativeSource = path.relative(sourceDir, source);

    if (excludedNames.has(path.basename(source))) return false;

    return ![...excludedRelativeDirs].some((excludedDir) => {
      return relativeSource === excludedDir || relativeSource.startsWith(`${excludedDir}${path.sep}`);
    });
  },
});

// A changed Photography bundle gets a fresh URL even for visitors with an older cached page.
const photographyVersion = createHash("sha256");
for (const file of ["photography.html", "photography.css", "photography-globe.js", "work-ruler.js", "window-theme.css"]) {
  photographyVersion.update(await readFile(path.join(outputDir, file)));
}
const indexFile = path.join(outputDir, "index.html");
const indexHtml = await readFile(indexFile, "utf8");
const release = photographyVersion.digest("hex").slice(0, 12);
const photographyFile = path.join(outputDir, "photography.html");
const photographyHtml = await readFile(photographyFile, "utf8");
const photographyDependencies = /((?:href|src)="(?:photography\.css|photography-globe\.js|work-ruler\.js|window-theme\.css))(?:\?[^"]*)?"/g;
await writeFile(photographyFile, photographyHtml.replaceAll(photographyDependencies, `$1?release=${release}"`));
await writeFile(indexFile, indexHtml.replaceAll(/href="photography\.html(?:\?release=[^"]*)?"/g, `href="photography.html?release=${release}"`));

console.log(`Built static site: ${path.relative(root, sourceDir)} -> ${path.relative(root, outputDir)}`);
