import { GameEntity, Player } from "@overextended/ox_lib/index";

on("onPlayerBucketChange", (playerId: string, bucket: number) => {
  Player.fromId(+playerId).setr("bucket", bucket);
});

on("onEntityBucketChange", (entityId: string, bucket: number) => {
  GameEntity.fromHandle(+entityId).setr("bucket", bucket);
});
