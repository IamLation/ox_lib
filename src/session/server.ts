import { sleep, waitFor } from "@overextended/ox_lib/utils";
import { GetPlayerLicense, User } from "../classes/user/server";
import { Character } from "classes/character";
import Locale from "common/locale";
import { framework } from "framework/common";

interface ConnectionDeferrals {
  defer(): void;
  done(failureReason?: string): void;
}

on("playerConnecting", async (playerName: string, _setKickReason: () => void, deferrals: ConnectionDeferrals) => {
  const playerId = source;

  deferrals.defer();
  await sleep(0);

  let failureReason: string | undefined;

  try {
    const user = User.fromLicense(GetPlayerLicense(playerId));
    user.addTokens(getPlayerTokens(playerId));

    failureReason = user.formatBanMessage();

    if (user.playerId) {
      DropPlayer(user.playerId as any, Locale("session.new_location"));
    }
  } catch (error) {
    failureReason = Locale("session.verification_failed");

    console.error(Locale("session.verification_error", playerName, playerId));
    console.log(error);
  }

  if (failureReason) return deferrals.done(failureReason);

  deferrals.done();
});

on("playerJoining", async () => {
  const playerId = source;

  await sleep(20000);

  const joined = await waitFor(() => {
    if (!DoesPlayerExist(playerId as any)) return false;
    if (GetPlayerPed(playerId as any)) return true;
  }, 1000).catch(() => false);

  if (joined) User.setOnline(playerId);
});

on("playerDropped", () => User.setOffline(source));

setTimeout(() => {
  for (const id of getPlayers()) {
    const playerId = +id;

    if (User.getOnline(playerId)) continue;

    User.setOnline(playerId);

    if (framework.name) Character.setOnline(playerId, -1);
  }
}, 500);
