import { readFile } from "node:fs/promises";

const registry = JSON.parse(await readFile(new URL("../plugins.json", import.meta.url), "utf8"));
if (registry.schemaVersion !== 1 || !Array.isArray(registry.plugins)) {
  throw new Error("plugins.json must use schemaVersion 1 and contain plugins[]");
}
const themes = Array.isArray(registry.themes) ? registry.themes : [];

async function validateEntries(entries, kind) {
  const ids = new Set();
  for (const item of entries) {
    if (!item || typeof item !== "object") throw new Error(`Every ${kind} entry must be an object`);
    if (!/^[A-Za-z0-9_-]+$/.test(item.id) || ids.has(item.id)) {
      throw new Error(`Invalid or duplicate ${kind} id: ${item.id}`);
    }
    if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(item.repo)) {
      throw new Error(`Invalid GitHub repository URL: ${item.repo}`);
    }
    ids.add(item.id);
    const directUrl = kind === "theme" ? (item.cssUrl || item.downloadUrl) : item.downloadUrl;
    if (directUrl) {
      if (!directUrl.startsWith("https://")) throw new Error(`${item.id}: direct asset URL must use https`);
      const res = await fetch(directUrl, { method: "HEAD" });
      if (!res.ok) throw new Error(`${item.id}: ${directUrl} returned ${res.status}`);
      continue;
    }
    if (item.artifact && !/^[^/]+\.zip$/.test(item.artifact)) {
      throw new Error(`Invalid release artifact name: ${item.artifact}`);
    }
    const [, owner, repository] = item.repo.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/);
    const versionsUrl = `https://raw.githubusercontent.com/${owner}/${repository}/HEAD/versions.json`;
    const response = await fetch(versionsUrl);
    if (!response.ok) throw new Error(`${item.id}: versions.json returned ${response.status}`);
    const versions = await response.json();
    if (!versions || typeof versions !== "object" || Array.isArray(versions) || Object.keys(versions).length === 0) {
      throw new Error(`${item.id}: versions.json is empty or invalid`);
    }
  }
}

await validateEntries(registry.plugins, "plugin");
await validateEntries(themes, "theme");

console.log(`Validated ${registry.plugins.length} plugin(s) and ${themes.length} theme(s).`);
