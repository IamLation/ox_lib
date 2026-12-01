import { KvpStore } from "../../database/server/kvp";
import { db, type UserRow } from "../../database/server/sqlite";
import type { UserBan, UserBanFilter } from "@overextended/ox_lib/remote-class";
import { Player, Remote, RemoteClassProvider } from "@overextended/ox_lib/index";
import { SV_LAN } from "convars";

const banDateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const banUserIdsSql = `
  SELECT ?1
  UNION ALL
  SELECT user_id FROM user_tokens
  WHERE token IN (SELECT token FROM user_tokens WHERE user_id = ?1)
`;

export function GetPlayerLicense(playerId: string | number) {
  const license = GetPlayerIdentifierByType(playerId as string, "license");

  if (license) return license;

  if (SV_LAN) {
    const hash = GetHashKey(GetPlayerIdentifierByType(playerId as string, "ip"));
    return `temp${hash.toString(16).padStart(36, "0")}`;
  }

  throw new Error(`player:${playerId} has no valid license.`);
}

/**
 * A persistent account associated with a player's game license.
 */
export class User extends RemoteClassProvider {
  private static active = new Map<string, User>();
  private static playerIds = new Map<number, User>();
  private static kvp = new KvpStore("user");

  static override fromId(userId: string | number) {
    if (!userId) throw new Error(`Invalid User identifier '${userId}'.`);

    const user = User.getCached(userId);

    if (user) return user;

    const license = db.get<{ license: string }>`
      SELECT license FROM user WHERE id = ${userId}
    `?.license;

    if (!license) throw new Error(`User<${userId}> does not exist.`);

    return User.load(license);
  }

  static fromLicense(license: string) {
    const active = User.active.get(license);

    if (active) return active;

    const id = db.get<{ id: number }>`SELECT id FROM user WHERE license = ${license}`?.id;

    return (id ? User.getCached(id) : undefined) ?? User.load(license);
  }

  private static load(license: string) {
    const { id } = db.get<UserRow>`
      INSERT INTO user (license, last_seen) VALUES (${license}, unixepoch())
      ON CONFLICT (license) DO UPDATE SET last_seen = unixepoch()
      RETURNING id
    `!;

    return User.intern(id, () => new User(license, id));
  }

  static getOnline(playerId: number) {
    return User.playerIds.get(playerId);
  }

  static setOnline(playerId: number) {
    if (!Number.isSafeInteger(playerId) || playerId < 1) throw new Error(`Invalid player ID '${playerId}'.`);

    const online = User.getOnline(playerId);

    if (online) return online;

    const user = User.fromLicense(GetPlayerLicense(playerId));

    if (user.playerId) User.setOffline(user.playerId);

    if (User.getOnline(playerId) === user) return user;

    if (user.playerId || User.getOnline(playerId)) {
      throw new Error(`Session changed while setting User<${user.id}> online for player ${playerId}.`);
    }

    const player = Player.fromId(playerId);

    user.playerId = playerId;
    User.active.set(user.license, user);
    User.playerIds.set(playerId, user);

    player.setr("userId", user.id);

    if (User.getOnline(playerId) === user) emit("userSessionStart", playerId, user.id);

    return user;
  }

  static setOffline(playerId: number) {
    const user = User.getOnline(playerId);

    if (!user) return;

    delete user.playerId;
    User.active.delete(user.license);
    User.playerIds.delete(playerId);

    emit("userSessionEnd", playerId, user.id);
  }

  @Remote("id")
  public readonly id: number;
  @Remote
  public readonly license: string;
  public playerId?: number;

  private constructor(license: string, id: number) {
    super();
    this.id = id;
    this.license = license;
  }

  public addTokens(tokens: string[]) {
    if (!tokens.length) return;

    void db.run`
      INSERT OR IGNORE INTO user_tokens (user_id, token, last_seen)
      SELECT ${this.id}, value, unixepoch() FROM json_each(${JSON.stringify(tokens)})
    `;
  }

  @Remote
  public set(key: string, value: any) {
    return User.kvp.set(this.id, key, value);
  }

  @Remote
  public get(...keys: string[]) {
    return User.kvp.get(this.id, ...keys);
  }

  public getCharacterIds() {
    return db.all<{ id: number }>`SELECT id FROM character WHERE user_id = ${this.id} ORDER BY id`.map(({ id }) => id);
  }

  @Remote
  public isBanned() {
    const result = db.get<{ banned: number }>(
      `
      SELECT EXISTS (
        SELECT 1 FROM user_bans
        WHERE user_id IN (${banUserIdsSql})
          AND (expires_at IS NULL OR expires_at > unixepoch())
      ) AS banned
      `,
      this.id,
    );

    return result?.banned === 1;
  }

  @Remote
  public getBans(filter: UserBanFilter | number = "all") {
    if (filter !== "all" && filter !== "active" && !(typeof filter === "number" && Number.isSafeInteger(filter))) {
      throw new TypeError("Expected 'all', 'active', or a whole-number ban record limit.");
    }

    const limit = typeof filter === "number" ? filter : -1;

    return db.all<UserBan>(
      `
      SELECT user_id, reason, banned_at, expires_at FROM user_bans
      WHERE user_id IN (${banUserIdsSql})
        AND (?2 = 0 OR expires_at IS NULL OR expires_at > unixepoch())
      ORDER BY banned_at DESC, rowid DESC
      LIMIT ?3
      `,
      this.id,
      filter === "active" ? 1 : 0,
      limit,
    );
  }

  public formatBanMessage(): string | undefined {
    const bans = this.getBans("active");
    const [latestBan] = bans;

    if (!latestBan) return;

    const issuedAt = banDateFormat.format(latestBan.banned_at * 1000);
    const summary =
      bans.length === 1
        ? `You have been banned.\nBan issued on ${issuedAt} UTC.`
        : `You have ${bans.length} active bans.\nMost recent ban issued on ${issuedAt} UTC.`;

    let expiresAt = 0;

    for (const ban of bans) {
      if (ban.expires_at === null) return `${summary}\nYour ban is permanent.`;

      expiresAt = Math.max(expiresAt, ban.expires_at);
    }

    return `${summary}\nYour ban expires on ${banDateFormat.format(expiresAt * 1000)} UTC.`;
  }

  @Remote
  public ban(duration: string | null = null, reason: string | null = null) {
    const result = db.run`
      WITH ban_times AS (
        SELECT unixepoch() AS banned_at, unixepoch('now', ${duration}) AS expires_at
      )
      INSERT INTO user_bans (user_id, reason, banned_at, expires_at)
      SELECT ${this.id}, ${reason}, banned_at, expires_at FROM ban_times
      WHERE ${duration} IS NULL OR expires_at > banned_at
    `;

    if (!result.changes) throw new RangeError(`Ban duration for User<${this.id}> was invalid (received ${duration}).`);

    if (this.playerId) DropPlayer(this.playerId as any, this.formatBanMessage() ?? "You have been banned.");
  }

  @Remote
  public unban() {
    const result = db.run`
      UPDATE user_bans
      SET expires_at = unixepoch()
      WHERE user_id = ${this.id}
        AND (expires_at IS NULL OR expires_at > unixepoch())
    `;

    return result.changes > 0;
  }
}

User.register();
