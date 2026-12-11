import { oxmysql } from "@overextended/oxmysql";
import { framework } from "./common";
import { Character } from "classes/character";
import { USER_SYSTEM } from "convars";

const [USER_TABLE, IDENTIFIER_COLUMN] = framework.getDb(framework.name);

export const SELECT_UUID = `SELECT uuid FROM \`${USER_TABLE}\` WHERE \`${IDENTIFIER_COLUMN}\` = ? LIMIT 1`;
export const UPDATE_UUID = `UPDATE \`${USER_TABLE}\` SET uuid = ? WHERE \`${IDENTIFIER_COLUMN}\` = ? AND (uuid IS NULL OR uuid = '')`;

if (USER_SYSTEM && USER_TABLE) {
  oxmysql.ready(async () => {
    const column = await oxmysql.single(`SHOW COLUMNS FROM \`${USER_TABLE}\` WHERE Field = "uuid"`);

    if (column) return;

    oxmysql.query(`ALTER TABLE \`${USER_TABLE}\` ADD COLUMN \`uuid\` CHAR(36) NULL UNIQUE`);
  });

  const setOffline = (playerId: number) => Character.setOffline(playerId);

  switch (framework.name) {
    case "ox_core": {
      on("ox:playerLoaded", (playerId: number, _userId: number, charId: number) => {
        Character.fromFramework(playerId, charId);
      });

      on("ox:playerLogout", setOffline);

      break;
    }

    case "es_extended": {
      on("esx:playerLoaded", (playerId: number, player: any) => {
        Character.fromFramework(playerId, player.identifier);
      });

      on("esx:playerLogout", setOffline);

      break;
    }

    case "qb-core":
    case "qbx_core": {
      on("QBCore:Server:PlayerLoaded", ({ PlayerData }: any) => {
        Character.fromFramework(PlayerData.source, PlayerData.citizenid);
      });

      on("QBCore:Server:OnPlayerUnload", setOffline);

      break;
    }
  }
}
