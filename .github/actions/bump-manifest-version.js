import { readFile, writeFile } from "node:fs/promises";

const manifestPath = "./fxmanifest.lua";
const fxManifest = await readFile(manifestPath, "utf8");

let newVersion = process.env.TGT_RELEASE_VERSION;
newVersion = newVersion.replace("v", "");

const newFileContent = fxManifest.replace(/\bversion\s+(.*)$/gm, `version '${newVersion}'`);

await writeFile(manifestPath, newFileContent);
