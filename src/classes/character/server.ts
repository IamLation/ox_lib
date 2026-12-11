import { Player, Remote, RemoteClassProvider } from "@overextended/ox_lib/index";
import { uuid as UUID } from "@overextended/ox_lib/uuid";
import { oxmysql } from "@overextended/oxmysql";
import { SELECT_UUID, UPDATE_UUID } from "framework";
import { framework } from "framework/common";
import { KvpStore } from "../../database/server/kvp";
import { db, type CharacterRow } from "../../database/server/sqlite";
import { User } from "../user/server";
import { USER_SYSTEM } from "convars";

/**
 * A persistent identity associated with a user. Multiple characters can exist for a single user.
 */
export class Character extends RemoteClassProvider {
  private static kvp = new KvpStore("character", "char_id");
  private static playerIds = new Map<number, Character>();

  static override fromId(charId: string | number) {
    if (!charId) throw new Error(`Invalid Character identifier '${charId}'.`);

    const cached = Character.getCached(charId);

    if (cached) return cached;

    const row = db.get<CharacterRow>`
      SELECT id, user_id, uuid_from_blob(uuid) AS uuid FROM character WHERE id = ${charId}
    `;

    if (!row) return;

    return Character.intern(row.id, () => new Character(row.id, row.user_id, row.uuid));
  }

  static setOnline(playerId: number, uuid: string): Character | null;
  static setOnline(playerId: number, charId: number): Character | null;
  static setOnline(playerId: number, charId: number | string): Character | null {
    const user = User.getOnline(playerId) || User.setOnline(playerId);
    let id: number | undefined = typeof charId === "number" ? charId : undefined;

    if (typeof charId === "string") {
      id = db.get<{ id: number }>`SELECT id FROM character WHERE uuid = uuid_to_blob(${charId})`?.id;
      id ??= db.get<{ id: number }>`
        INSERT INTO character (user_id, uuid, last_seen) VALUES (${user.id}, uuid_to_blob(${charId}), unixepoch())
        RETURNING id
      `?.id;

      if (!id) throw new Error(`Failed to create a character for User<${user.id}>.`);
    } else if (charId === -1) {
      id = db.get<{ id: number }>`
        SELECT id FROM character WHERE user_id = ${user.id} ORDER BY last_seen DESC LIMIT 1
      `?.id;
    }

    if (!id) {
      Character.setOffline(playerId);
      return null;
    }

    const character = Character.fromId(id);

    if (character?.userId !== user.id) throw new Error(`User<${user.id}> does not own Character<${id}>.`);

    const previous = Character.playerIds.get(playerId);

    if (previous === character) return character;

    if (character.playerId) {
      throw new Error(`Character<${character.id}> is already active for player ${character.playerId}.`);
    }

    if (previous) Character.setOffline(playerId);
    if (User.getOnline(playerId) !== user || Character.playerIds.has(playerId)) return null;

    if (character.playerId) {
      throw new Error(`Character<${character.id}> is already active for player ${character.playerId}.`);
    }

    character.playerId = playerId;
    Character.playerIds.set(playerId, character);

    const player = Player.fromId(playerId);
    player.sets("ox_uuid", character.uuid);
    player.setr("ox_char_id", character.id);

    emit("characterLoaded", playerId, user.id, character.id);

    return character;
  }

  static setOffline(playerId: number) {
    const character = Character.playerIds.get(playerId);

    if (!character) return;

    Character.playerIds.delete(playerId);
    delete character.playerId;

    if (DoesPlayerExist(playerId as any)) {
      const player = Player.fromId(playerId);
      player.sets("ox_uuid", null);
      player.sets("ox_char_id", null);
    }

    emit("characterUnloaded", playerId, character.userId, character.id);
  }

  static async fromFramework(playerId: number, identifier: string | number) {
    if (!framework.name) {
      throw new Error(`Cannot load character, no framework adapter is available.`);
    }

    await oxmysql.awaitConnection();

    let uuid = await oxmysql.scalar<string | null>(SELECT_UUID, [identifier]);

    if (!uuid) {
      const updated = await oxmysql.update(UPDATE_UUID, [UUID.generate(), identifier]);

      uuid = await oxmysql.scalar<string | null>(SELECT_UUID, [identifier]);

      if (updated && uuid) {
        $DEBUG: console.debug(`Generated UUID ${uuid} for ${framework.name} character (${identifier}).`);
      }
    }

    if (!uuid) return;

    return Character.setOnline(playerId, uuid);
  }

  @Remote("id")
  public readonly id: number;
  @Remote
  public readonly userId: number;
  @Remote
  public readonly uuid: string;
  public playerId?: number;

  private constructor(id: number, userId: number, uuid: string) {
    super();
    this.id = id;
    this.userId = userId;
    this.uuid = uuid;
  }

  @Remote
  public set(key: string, value: any) {
    return Character.kvp.set(this.id, key, value);
  }

  @Remote
  public get(...keys: string[]) {
    return Character.kvp.get(this.id, ...keys);
  }
}

if (USER_SYSTEM) {
  Character.register();

  on("userSessionEnd", Character.setOffline);
}
