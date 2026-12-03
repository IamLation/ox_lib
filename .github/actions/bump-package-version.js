import { readFile, writeFile } from "node:fs/promises";

const packagePath = "./package/package.json";
const packageJson = JSON.parse(await readFile(packagePath, "utf8"));

const newVersion = process.env.TGT_RELEASE_VERSION;
packageJson.version = newVersion.replace("v", "");

await writeFile(packagePath, JSON.stringify(packageJson, null, 2));
