const frameworks = {
  es_extended: ["users", "identifier"],
  qbx_core: ["players", "citizenid"],
  "qb-core": ["players", "citizenid"],
  ox_core: ["characters", "charId"],
} as const;

type Framework = keyof typeof frameworks | undefined;

const name = Object.keys(frameworks).find((name) => {
  return GetResourceState(name) !== "missing";
}) as Framework;

export const framework = {
  name,
  getDb(name: Framework) {
    return name ? frameworks[name] : [];
  },
};
