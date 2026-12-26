import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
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
for (const file of ["photography.html", "photography.css", "photography-globe.js", "photo-orbit.js", "portal-transition.js", "portal-return.js", "work-ruler.js", "window-theme.css"]) {
  photographyVersion.update(await readFile(path.join(outputDir, file)));
}
const release = photographyVersion.digest("hex").slice(0, 12);
const versions = new Map();
const dependencyPattern = /(\s(?:href|src)=")((?:[\w.-]+\/)*[\w.-]+\.(?:css|js))(?:\?[^"]*)?"/g;
for (const name of await readdir(outputDir)) {
  if (!name.endsWith(".html")) continue;
  const file = path.join(outputDir, name);
  let html = await readFile(file, "utf8");
  for (const match of html.matchAll(dependencyPattern)) {
    const dependency = match[2];
    if (!versions.has(dependency)) {
      const bytes = await readFile(path.join(outputDir, dependency));
      versions.set(dependency, createHash("sha256").update(bytes).digest("hex").slice(0, 12));
    }
  }
  html = html.replaceAll(dependencyPattern, (_, attribute, dependency) =>
    `${attribute}${dependency}?release=${versions.get(dependency)}"`);
  html = html.replaceAll(/href="photography\.html(?:\?release=[^"]*)?"/g, `href="photography.html?release=${release}"`);
  await writeFile(file, html);
}

console.log(`Built static site: ${path.relative(root, sourceDir)} -> ${path.relative(root, outputDir)}`);
