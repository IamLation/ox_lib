import { framework } from "framework/common";

export const SV_LAN = GetConvarBool("SV_LAN", false);
export const DB_PATH = GetConvar("ox_db", "ox.db");
export const MIN_BAN_TOKEN_MATCHES = GetConvarInt("ox_minBanTokenMatches", 2);
export const USER_SYSTEM = !!framework.name || GetConvarBool("ox_enableUserSystem", false);
export const BAN_SYSTEM = GetConvarBool("ox_enableBanSystem", USER_SYSTEM);
