import { oxmysql } from "@overextended/oxmysql";
import { framework } from "./common";
import { Character } from "classes/character";

const [USER_TABLE, IDENTIFIER_COLUMN] = framework.getDb(framework.name);

export const SELECT_UUID = `SELECT uuid FROM \`${USER_TABLE}\` WHERE \`${IDENTIFIER_COLUMN}\` = ? LIMIT 1`;
export const UPDATE_UUID = `UPDATE \`${USER_TABLE}\` SET uuid = ? WHERE \`${IDENTIFIER_COLUMN}\` = ? AND (uuid IS NULL OR uuid = '')`;

oxmysql.ready(async () => {
  if (!USER_TABLE) return;

  const column = await oxmysql.single(`SHOW COLUMNS FROM \`${USER_TABLE}\` WHERE Field = "uuid"`);

  if (column) return;

  oxmysql.query(`ALTER TABLE \`${USER_TABLE}\` ADD COLUMN \`uuid\` CHAR(36) NULL UNIQUE`);
});

const setOffline = (playerId: number) => Character.setOffline(playerId);

on("ox:playerLoaded", (playerId: number, _userId: number, charId: number) => {
  Character.fromFramework(playerId, charId);
});

on("esx:playerLoaded", (playerId: number, player: any) => {
  Character.fromFramework(playerId, player.identifier);
});

on("QBCore:Server:PlayerLoaded", ({ PlayerData }: any) => {
  Character.fromFramework(PlayerData.source, PlayerData.citizenid);
});

on("ox:playerLogout", setOffline);
on("esx:playerLogout", setOffline);
on("QBCore:Server:OnPlayerUnload", setOffline);
