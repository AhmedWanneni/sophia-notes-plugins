import { readFile } from "node:fs/promises";

const registry = JSON.parse(await readFile(new URL("../plugins.json", import.meta.url), "utf8"));
if (registry.schemaVersion !== 1 || !Array.isArray(registry.plugins)) {
  throw new Error("plugins.json must use schemaVersion 1 and contain plugins[]");
}

const ids = new Set();
for (const plugin of registry.plugins) {
  if (!plugin || typeof plugin !== "object") throw new Error("Every plugin entry must be an object");
  if (!/^[A-Za-z0-9_-]+$/.test(plugin.id) || ids.has(plugin.id)) {
    throw new Error(`Invalid or duplicate plugin id: ${plugin.id}`);
  }
  if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(plugin.repo)) {
    throw new Error(`Invalid GitHub repository URL: ${plugin.repo}`);
  }
  if (plugin.artifact && !/^[^/]+\.zip$/.test(plugin.artifact)) {
    throw new Error(`Invalid release artifact name: ${plugin.artifact}`);
  }
  ids.add(plugin.id);
  const [, owner, repository] = plugin.repo.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/);
  const versionsUrl = `https://raw.githubusercontent.com/${owner}/${repository}/HEAD/versions.json`;
  const response = await fetch(versionsUrl);
  if (!response.ok) throw new Error(`${plugin.id}: versions.json returned ${response.status}`);
  const versions = await response.json();
  if (!versions || typeof versions !== "object" || Array.isArray(versions) || Object.keys(versions).length === 0) {
    throw new Error(`${plugin.id}: versions.json is empty or invalid`);
  }
}

console.log(`Validated ${registry.plugins.length} plugin entr${registry.plugins.length === 1 ? "y" : "ies"}.`);
