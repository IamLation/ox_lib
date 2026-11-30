export * from '../common/remote-class';
import { RemoteClassConsumer } from '../common/remote-class';

type KvpSet = (key: string, value: unknown) => boolean;
type KvpGet = (...keys: string[]) => Record<string, unknown>;

export type UserBan = {
  user_id: number;
  reason: string | null;
  banned_at: number;
  expires_at: number | null;
};

export type UserBanFilter = 'all' | 'active';

export class User extends RemoteClassConsumer {
  static readonly resource = 'ox_lib';

  declare readonly id: number;
  declare readonly license: string;
  declare set: KvpSet;
  declare get: KvpGet;
  declare isBanned: () => boolean;
  declare getBans: (filter?: UserBanFilter | number) => UserBan[];
  declare ban: (duration?: string | null, reason?: string | null) => void;
  declare unban: () => boolean;
}

export class Character extends RemoteClassConsumer {
  static readonly resource = 'ox_lib';

  declare readonly id: number;
  declare readonly userId: number;
  declare readonly uuid: string;
  declare set: KvpSet;
  declare get: KvpGet;
}
