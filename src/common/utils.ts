import { cache } from "../../package/common/cache";

console.debug = (...data: any[]) =>
  console.log(
    `^5${data.map((value) => (value && typeof value === "object" && JSON.stringify(value, null, 2)) || value)}^0`,
  );

export function LoadFile<T extends keyof Public>(path: T): Public[T] {
  path = path.replace("public/", "dist/") as T;
  const file = LoadResourceFile(cache.resource, path);

  if (!file) {
    throw new Error(`Failed to load file "${path}" (file not found)`);
  }

  const ext = path.slice(path.lastIndexOf(".") + 1);

  switch (ext) {
    case "js":
      return new Function(file)();
    case "json":
      return JSON.parse(file);
  }

  throw new Error(`Failed to load file "${path}" (invalid extension type)`);
}
