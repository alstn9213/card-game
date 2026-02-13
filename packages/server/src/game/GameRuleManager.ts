import { GameState, GameStatus } from "@card-game/shared";

export class GameRuleManager {
  constructor(private getState: () => GameState) {}

  // 게임 상태 업데이트 (승패 체크 및 라운드 클리어 체크)
  public updateGameStatus() {
    const state = this.getState();
    
    if (this.checkGameOver(state)) {
      return;
    }
    
    this.checkRoundClear(state);
  }

  // 게임 종료 여부 판단 헬퍼 (승리/패배)
  private checkGameOver(state: GameState): boolean {
    const isPlaying = state.gameStatus === GameStatus.PLAYER_TURN || state.gameStatus === GameStatus.ENEMY_TURN;

    if (!isPlaying) {
      return true;
    }

    if (state.player.currentHp <= 0) {
      state.gameStatus = GameStatus.DEFEAT;
      console.log(`[GameRuleManager] 플레이어가 패배했습니다.`);
      return true;
    } 
    
    else if (state.round > 50) {
      state.gameStatus = GameStatus.VICTORY;
      console.log(`[GameRuleManager] 플레이어가 승리했습니다.`);
      return true;
    }

    return false;
  }

  // 적 몬스터를 전부 무찔렀는지 판단하는 헬퍼
  private checkRoundClear(state: GameState) {
    const activeEnemyCount = state.enemyField.filter(unit => unit !== null).length;

    if (activeEnemyCount === 0) {
      state.shopItems = [...state.currentRoundEnemies];
      state.gameStatus = GameStatus.ROUND_VICTORY;
    }
  }
}