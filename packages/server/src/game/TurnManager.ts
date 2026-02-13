import { GameState, GameStatus } from "@card-game/shared";
import { GameUtils } from "./utils/GameUtils";

export class TurnManager {
  constructor(
    private getState: () => GameState,
  ) {}

  // 플레이어의 턴을 시작하는 메서드
  public startPlayerTurn() {
    const state = this.getState();
    state.turn++;
    state.gameStatus = GameStatus.PLAYER_TURN;
    state.attackLogs = [];

    // 유닛 공격권 초기화
    state.playerField.forEach(unit => {
      if (unit) {
        unit.hasAttacked = false;
      }
    });

    GameUtils.drawCard(state);
    GameUtils.earnGold(state, 2);
  }

  // 적의 턴을 시작하는 메서드
  public startEnemyTurn() {
    const state = this.getState();
    state.gameStatus = GameStatus.ENEMY_TURN;
    state.attackLogs = [];

    // 적 유닛 공격권 초기화
    state.enemyField.forEach(unit => {
      if (unit) {
        unit.hasAttacked = false;
      }
    });
  }

  // 플레이어의 턴을 종료하는 메서드
  public endPlayerTurn() {
    const state = this.getState();
    state.gameStatus = GameStatus.ENEMY_TURN;
  }

  // 적 턴을 종료하는 메서드
  public endEnemyTurn() {
    const state = this.getState();
    state.gameStatus = GameStatus.PLAYER_TURN;
  }

  // 다음 라운드를 시작하는 메서드
  public startNextRound() {
    const state = this.getState();
    state.gameStatus = GameStatus.ENEMY_TURN;
    state.round++;
    this.startPlayerTurn();
  }

  // 승리 화면에서 상점으로 진입하는 메서드
  public enterShop() {
    const state = this.getState();
    state.gameStatus = GameStatus.SHOP;
  }
}
