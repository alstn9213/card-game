import { GameStatus, ErrorCode, createError, GameState } from "@card-game/shared";
import { TurnManager } from "./TurnManager";
import { EnemyManager } from "./enemy/EnemyManager";

// 클라이언트 애니메이션 싱크를 위한 상수
const ANIMATION_INTERVAL = 600; // 공격 간 간격 (useAttackEffects의 index * 600과 일치)
const ANIMATION_DURATION = 1000; // 공격 시작부터 복귀 완료까지 걸리는 시간 (넉넉하게 잡음)
const TURN_END_BUFFER = 500; // 모든 애니메이션 종료 후 턴 넘기기 전 여유 시간

export interface GameLoopContext {
  state: GameState;
  turnManager: TurnManager;
  enemyManager: EnemyManager;
}

export class GameLoopManager {
  private timers: NodeJS.Timeout[] = [];

  constructor(
    private getGameContext: () => GameLoopContext | null,
    private broadcastState: () => void,
    private onError: (error: unknown, code: ErrorCode, context: string) => void,
    private updateGameStatus: () => void
  ) {}

  public async startEnemyTurnSequence() {
    this.clearTimers();

    try {
      // 적 턴 시작 연출 대기 (1초)
      await this.wait(1000);
      
      const { state, turnManager, enemyManager } = this.validateContext();

      if (state.gameStatus === GameStatus.ENEMY_TURN) {
        turnManager.startEnemyTurn();
        enemyManager.attack();
        this.updateGameStatus();
      }
      
      // 비동기 시간(1초)동안 게임이 끊기는 경우 변경된 상태를 클라이언트에게 전파
      this.broadcastState();

      // 게임이 계속 진행 중이라면 플레이어 턴 전환 대기
      if (state.gameStatus === GameStatus.ENEMY_TURN) {
        const attackCount = state.attackLogs.length;

        if (attackCount > 0) {
          // 공격 횟수만큼 루프를 돌며 시간을 보냄 (클라이언트 애니메이션과 싱크)
          for (let i = 0; i < attackCount; i++) {
            await this.wait(ANIMATION_INTERVAL);
          }
          await this.wait(ANIMATION_DURATION); // 마지막 공격의 복귀 모션 대기
        } else {
          await this.wait(1500); // 공격이 없을 경우의 기본 대기 시간
        }

        // 대기 후 상태 재확인 (그 사이 게임이 끝났거나 유저가 나갔을 수 있음)
        const { turnManager: tm } = this.validateContext();
        tm.endEnemyTurn();
        tm.startPlayerTurn();
        this.updateGameStatus();
        this.broadcastState();
      }
      
    } 
    
    catch (error) {
      this.onError(error, ErrorCode.UNKNOWN_ERROR, "GameLoopManager: StartEnemyTurnSequence");
      // 에러 발생 시 복구 로직
      const context = this.getGameContext();
      // 에러가 나도 게임이 진행 중(적 턴)이었다면 플레이어 턴으로 넘겨줌
      if (context && context.state.gameStatus === GameStatus.ENEMY_TURN) {
        context.turnManager.startPlayerTurn();
        this.broadcastState();
      }
    }
  }

  public clearTimers() {
    this.timers.forEach(t => clearTimeout(t));
    this.timers = [];
  }

  // Promise 기반의 대기 함수
  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.timers = this.timers.filter(t => t !== timer);
        resolve();
      }, ms);
      this.timers.push(timer);
    });
  }

  // 컨텍스트 유효성 검사 헬퍼
  private validateContext(): GameLoopContext {
    const context = this.getGameContext();
    if (!context) {
      throw createError(ErrorCode.GAME_NOT_STARTED);
    }
    return context;
  }
}