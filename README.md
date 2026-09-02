# DaVinci Notes Plugin Registry

This repository is a static catalog of approved DaVinci Notes plugins. It
contains metadata only. Plugin code remains in the author's repository and is
published as a GitHub Release asset.

## Entry format

Add an object to `plugins.json`:

```json
{
  "id": "example-plugin",
  "name": "Example Plugin",
  "author": "Author",
  "description": "Short description",
  "repo": "https://github.com/author/example-plugin",
  "artifact": "example-plugin.zip"
}
```

The author's repository must publish `versions.json` at its default branch.
Its keys are plugin SemVer versions and its values are the minimum compatible
DaVinci Notes app versions. Each compatible version must have a GitHub Release
with the declared ZIP asset. The archive must contain the Phase 2 package
layout and a valid root `manifest.json`.

## Submission

Authors open a pull request against this repository with one registry entry.
The automated check validates JSON shape, unique IDs, repository URLs, and
fetches each referenced `versions.json` and release metadata. Maintainers
review ownership, description, release metadata, and requested permissions
before merging. The app validates the downloaded manifest again at install
time; registry metadata is never treated as trusted code.

## Local validation

Requires Node.js 22 or newer and no additional dependencies:

```sh
node scripts/validate-registry.mjs
```
