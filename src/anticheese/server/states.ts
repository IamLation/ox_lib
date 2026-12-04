import Locale from "common/locale";

/**
 * Removes players from the server if server-set only states are modified by the client.
 *
 * For servers not using `sv_stateBagStrictMode true`.
 */
function secureState(bag: string, key: string, value: unknown, reserved: number, replicated: boolean) {
  if (!replicated) return;

  const playerId = bag.startsWith("player:")
    ? GetPlayerFromStateBagName(bag)
    : NetworkGetEntityOwner(GetEntityFromStateBagName(bag));

  if (!playerId) return;

  if (reserved) {
    console.warn(Locale("security.invalid_state_log", playerId, bag, key, String(value)));
    DropPlayer(playerId as any, Locale("security.invalid_state"));
  }
}

AddStateBagChangeHandler("ox_uuid", "", secureState);
AddStateBagChangeHandler("ox_user_id", "", secureState);
AddStateBagChangeHandler("ox_char_id", "", secureState);
