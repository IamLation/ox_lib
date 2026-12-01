import { sleep } from "@overextended/ox_lib/utils";
import { GetPlayerLicense, User } from "../classes/user/server";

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
      DropPlayer(user.playerId as any, "Your account signed in from a new location.");
    }
  } catch (error) {
    failureReason = "Unable to verify your account. Please try again.";

    console.error(`Failed to check the connection for ${playerName} [${playerId}].`);
    console.log(error);
  }

  if (failureReason) return deferrals.done(failureReason);

  deferrals.done();
});
