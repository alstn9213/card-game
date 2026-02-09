import { createError, ErrorCode, GameState, GameStatus } from "@card-game/shared";
import { AiAttackHandler } from "./handlers/AiAttackHandler";
import { EnemySpawnHandler } from "./handlers/EnemySpawnHandler";


export class EnemyManager {
  private aiAttackHandler: AiAttackHandler;
  private enemySpawnHandler: EnemySpawnHandler;

  constructor(
    private getState: () => GameState
  ) {
    this.aiAttackHandler = new AiAttackHandler(getState);
    this.enemySpawnHandler = new EnemySpawnHandler(getState);
  }

  // 몬스터 소환 메서드
  public spawnEnemies(): void {
    this.enemySpawnHandler.execute();
  }

  // 공격 메서드
  public attack(): void {
    this.aiAttackHandler.execute();
  }
}