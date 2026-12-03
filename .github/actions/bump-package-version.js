import { readFile, writeFile } from "node:fs/promises";

const tag = process.env.TGT_RELEASE_VERSION;
const releaseTag =
  /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const match = tag?.match(releaseTag);

if (!match || match[1]?.split(".").some((identifier) => /^0\d+$/.test(identifier))) {
  throw new Error(`Invalid release tag: ${tag}`);
}

const version = tag.slice(1);

for (const path of ["./package.json", "./package/package.json"]) {
  const manifest = JSON.parse(await readFile(path, "utf8"));
  manifest.version = version;
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`);
}
