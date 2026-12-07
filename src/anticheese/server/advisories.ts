import { isEnhanced } from "@overextended/ox_lib/index";
import Locale from "common/locale";

const convars = [
  { name: "sv_stateBagStrictMode", recommended: true, default: false },
  { name: "sv_enableNetworkedSounds", recommended: false, default: false },
  { name: "sv_enableNetworkedPhoneExplosions", recommended: false, default: false },
  { name: "sv_protectServerEntities", recommended: true, default: false },
  { name: "sv_enableNetworkedScriptEntityStates", recommended: false, default: true },
  { name: "sv_filterRequestControl", recommended: 2, default: 0 },
  { name: "sv_scriptHookAllowed", recommended: false, default: false },
];

setTimeout(() => {
  if (isEnhanced) return;

  const ignoreAdvisories = new Set(JSON.parse(GetConvar("ox:ignoreSecurityAdvisory", "[]")));
  const settings: string[] = [];

  for (const { name, recommended, default: defaultValue } of convars) {
    if (ignoreAdvisories.has(name.replace("sv_", ""))) continue;

    const value = JSON.parse(GetConvar(name, String(defaultValue)));

    if (value === recommended || (typeof recommended === "number" && value >= recommended)) continue;

    const key = typeof recommended === "number" ? "security.recommended_minimum" : "security.recommended_value";
    settings.push(Locale(key, name, String(value), recommended));
  }

  if (!settings.length) return;

  console.warn(Locale("security.unsafe_convars", settings.length, settings.join("\n")));
}, 2000);
