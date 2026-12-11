import "./common";
import "database";
import "anticheese";
import "version";
import "session";
import "classes/character";
import "classes/user";
import "framework";
import "states";
import { Player } from "@overextended/ox_lib/game/Player";

process.removeAllListeners("warning").on("warning", (err) => {
  if (err.name !== "ExperimentalWarning" && !err.message.includes("SQLite")) {
    console.warn(err);
  }
});

$DEBUG: {
  on("userSessionStart", (playerId: number, userId: number) => {
    console.debug(`Player<${playerId}> has loaded User<${userId}>.`);

    const player = Player.fromId(playerId);
    const user = player.getUser();

    console.debug(user);
  });

  on("userSessionEnd", (playerId: number, userId: number) => {
    console.debug(`Player<${playerId}> has unloaded User<${userId}>.`);
  });

  on("characterLoaded", (playerId: number, userId: number, charId: number) => {
    console.debug(`User<${userId}> has loaded Character<${charId}>.`);

    const player = Player.fromId(playerId);
    const char = player.getCharacter();

    console.debug(char);
  });

  on("characterUnloaded", (playerId: number, userId: number, charId: number) => {
    console.debug(`User<${userId}> has unloaded Character<${charId}>.`);
  });
}
