import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APPIMAGE_URL } from "./package-install-command.mjs";

test("desktop packaging and release checks target the fork", () => {
  const builder = readFileSync(new URL("../electron-builder.yml", import.meta.url), "utf8");
  assert.match(builder, /publish:\s*\n\s*- provider: github\s*\n\s*owner: InkNight-DedNET\s*\n\s*repo: OpenMausBot\b/);
  assert.equal(APPIMAGE_URL, "https://github.com/InkNight-DedNET/OpenMausBot/releases/latest/download/OpenMausBot.AppImage");
  const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
  assert.match(workflow, /GITHUB_REPOSITORY.*InkNight-DedNET\/OpenMausBot/);
  assert.equal((workflow.match(/\^owner: InkNight-DedNET\$/g) ?? []).length, 3);
  assert.doesNotMatch(workflow, /milind-soni\/openmausbot-releases/i);
  const mirror = readFileSync(new URL("../.github/workflows/sync-published-release.yml", import.meta.url), "utf8");
  assert.match(mirror, /if: github\.repository == 'milind-soni\/OpenMausBot' &&/);
  const verifier = readFileSync(new URL("../scripts/verify-linux-package.mjs", import.meta.url), "utf8");
  assert.match(verifier, /\^owner: InkNight-DedNET\$/);
});
