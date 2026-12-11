import { sleep, waitFor } from "@overextended/ox_lib/utils";
import { GetPlayerLicense, User } from "../classes/user/server";
import { Character } from "classes/character";
import Locale from "common/locale";
import { Player } from "@overextended/ox_lib/index";
import { framework } from "framework/common";
import { BAN_SYSTEM, USER_SYSTEM } from "convars";

interface ConnectionDeferrals {
  defer(): void;
  done(failureReason?: string): void;
}

on("playerConnecting", async (playerName: string, _setKickReason: () => void, deferrals: ConnectionDeferrals) => {
  if (!USER_SYSTEM) return;

  const playerId = source;

  deferrals.defer();
  await sleep(0);

  let failureReason: string | undefined;

  try {
    const user = User.fromLicense(GetPlayerLicense(playerId));
    user.addTokens(getPlayerTokens(playerId));

    if (BAN_SYSTEM) failureReason = user.formatBanMessage();
  } catch (error) {
    failureReason = Locale("session.verification_failed");

    console.error(Locale("session.verification_error", playerName, playerId));
    console.log(error);
  }

  if (failureReason) return deferrals.done(failureReason);

  deferrals.done();
});

on("playerJoining", async () => {
  if (!USER_SYSTEM) return;

  const playerId = source;

  await sleep(20000);

  const joined = await waitFor(() => {
    if (!DoesPlayerExist(playerId as any)) return false;
    if (GetPlayerPed(playerId as any)) return true;
  }, 1000).catch(() => false);

  if (!joined || User.getOnline(playerId)) return;

  User.setOnline(playerId);

  if (!framework.name) Character.setOnline(playerId, -1);
});

on("playerDropped", () => {
  if (!USER_SYSTEM) return;

  const playerId = source;

  User.setOffline(playerId);
  Character.setOffline(playerId);
});

setTimeout(() => {
  if (!USER_SYSTEM) return;

  for (const id of getPlayers()) {
    const playerId = +id;

    if (User.getOnline(playerId)) continue;

    const charId = Player.fromId(playerId).get<number>("ox_char_id") ?? (framework.name ? undefined : -1);

    try {
      User.setOnline(playerId);

      if (charId) Character.setOnline(playerId, charId);
    } catch (err) {
      console.error(err);
      DropPlayer(playerId as any, Locale("session.verification_failed"));
    }
  }
}, 500);
