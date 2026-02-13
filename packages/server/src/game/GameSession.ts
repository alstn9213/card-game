import { ClientToServerEvents, ServerToClientEvents, ClientEvents, ServerEvents, ErrorCode, createError, CardType, FieldUnit, GameCard, GameError, GameState, GameStatus } from "@card-game/shared";
import { Socket } from "socket.io";
import { GameLoopManager, GameLoopContext } from "./GameLoopManager";
import { ErrorHandler } from "./ErrorHandler";
import { PlayerManager } from "./player/PlayerManager";
import { EnemyManager } from "./enemy/EnemyManager";
import { TurnManager } from "./TurnManager";
import { ShopManager } from "./shop/ShopManager";
import { GameRuleManager } from "./GameRuleManager";
import { SpellManager } from "./spells/SpellManager";
import { initializeGame } from "./GameStateFactory";

interface GameSessionContext extends GameLoopContext {
  playerManager: PlayerManager;
  shopManager: ShopManager;
  spellManager: SpellManager;
}

export class GameSession {
  private socket: Socket<ClientToServerEvents, ServerToClientEvents>;
  private gameLoopManager: GameLoopManager;
  private state: GameState | null = null;
  private playerManager: PlayerManager | null = null;
  private enemyManager: EnemyManager | null = null;
  private turnManager: TurnManager | null = null;
  private shopManager: ShopManager | null = null;
  private gameRuleManager: GameRuleManager | null = null;
  private spellManager: SpellManager | null = null;

  constructor(socket: Socket) {
    this.socket = socket;
    
    const errorHandler = (error: unknown, code: ErrorCode, context: string) => 
      ErrorHandler.handleError(this.socket, error, code, context);

    this.gameLoopManager = new GameLoopManager(
      () => this.getGameLoopContext(),
      () => this.broadcastState(),
      errorHandler,
      () => this.updateGameStatus()
    );

    this.setupListeners();
  }

  // --- 헬퍼 메서드 ---

  // 게임 상태 최신화 헬퍼
  private broadcastState() {
    if (this.state) {
      this.socket.emit(ServerEvents.GAME_STATE_UPDATE, this.state);
    }
  }
  
  // 소켓 리스너
  private setupListeners() {
    this.socket.on(ClientEvents.JOIN_GAME, (deck: string[]) => {
      this.handleStartGame(deck);
    });

    this.socket.on(ClientEvents.PLAY_CARD, (cardIndex: number, targetId?: string) => {
      this.handlePlayCard(cardIndex, targetId);
    });

    this.socket.on(ClientEvents.END_TURN, () => {
      this.handleEndTurn();
    });

    this.socket.on(ClientEvents.ATTACK, (attackerId: string, targetId: string) => {
      this.handleAttack(attackerId, targetId);
    });

    this.socket.on(ClientEvents.CONTINUE_ROUND, () => {
      this.handleContinueRound();
    });

    this.socket.on(ClientEvents.BUY_CARD, (cardIndex: number) => {
      this.handleBuyCard(cardIndex);
    });

    this.socket.on(ClientEvents.ENTER_SHOP, () => {
      this.handleEnterShop();
    });

    this.socket.on("disconnect", () => {
      this.gameLoopManager.clearTimers();
      this.clearGameSession();
    });
  }

  // 게임 시작 핸들러
  private handleStartGame(playerDeck: string[]) {
    try {
      // 이전 게임의 타이머가 남아있을 수 있으므로 정리
      this.gameLoopManager.clearTimers();
      
      this.state = initializeGame(playerDeck);
      this.spellManager = new SpellManager(() => this.state!);
      this.playerManager = new PlayerManager(() => this.state!, this.spellManager);
      this.enemyManager = new EnemyManager(() => this.state!);
      this.turnManager = new TurnManager(() => this.state!);
      this.shopManager = new ShopManager(() => this.state!);
      this.gameRuleManager = new GameRuleManager(() => this.state!);

      this.executeAction((context) => {
        context.enemyManager.spawnEnemies();
        context.turnManager.endEnemyTurn();
      }, "GameSession: StartGame");     
    } 
    
    catch (err: unknown) {
      this.clearGameSession();
      ErrorHandler.handleError(this.socket, err, ErrorCode.UNKNOWN_ERROR, "GameSession: StartGame");
    }
  }

  
  // 카드소환 핸들러
  private handlePlayCard(cardIndex: number, targetId?: string) {
    let playedCard: GameCard | null = null;

    this.executeAction((context) => {
      const state = context.state;
      const card = state.hand[cardIndex];

      if (!card) {
        return;
      }

      playedCard = context.playerManager.playCard(cardIndex, targetId);
      if (playedCard && playedCard.type === CardType.SPELL) {
        this.socket.emit(ServerEvents.SPELL_CAST, {
        cardId: playedCard.cardId,
        targetId: targetId
        });
      }
    }, "GameSession: PlayCard");    
  }

  // 플레이어의 상대 공격 핸들러
  private handleAttack(attackerId: string, targetId: string) {
    this.executeAction(
      (context) => context.playerManager.attack(attackerId, targetId),
      "GameSession: Attack"
    );
  }

   // 플레이어 턴이 끝나면 상대 로직 실행 핸들러
  private handleEndTurn() {
    const success = this.executeAction(
      (context) => context.turnManager.endPlayerTurn(),
      "GameSession: EndTurn"
    );

    if (success) {
      this.gameLoopManager.startEnemyTurnSequence();
    }
  }

  // 상점에서 카드 구매 핸들러  
  private handleBuyCard(cardIndex: number) {
    this.executeAction(
      (context) => context.shopManager.buyCard(cardIndex),
      "GameSession: BuyCard"
    );
  }

  // 다음 라운드 진행 핸들러
  private handleContinueRound() {
    this.executeAction(
      (context) => {
        context.turnManager.startNextRound();
        context.enemyManager.spawnEnemies();
        context.turnManager.endEnemyTurn();
      },
      "GameSession: ContinueRound"
    );
  }


  // 상점 진입 핸들러
  private handleEnterShop() {
    this.executeAction(
      (context) => context.turnManager.enterShop(),
      "GameSession: EnterShop"
    );
  }

  // 액션 실행 헬퍼
  private executeAction(
    action: (context: GameSessionContext) => void,
    contextName: string
  ): boolean {
    try {
      const context = this.validateSessionContext();
      action(context);
      this.updateGameStatus();
      this.broadcastState();
      return true;
    } 
    
    catch (error) {
      ErrorHandler.handleError(this.socket, error, ErrorCode.UNKNOWN_ERROR, contextName);
      return false;
    }
  }
  
  // 게임 상태 업데이트 (승패 체크 및 라운드 클리어 체크)
  private updateGameStatus() {
    if (this.gameRuleManager) {
      this.gameRuleManager.updateGameStatus();
    }
  }

  // 세션 컨텍스트 유효성 검사 및 생성
  private validateSessionContext(): GameSessionContext {
    if (!this.state || !this.playerManager || !this.enemyManager || !this.turnManager || !this.shopManager || !this.spellManager) {
      throw createError(ErrorCode.GAME_NOT_STARTED);
    }
    return {
      state: this.state,
      playerManager: this.playerManager,
      enemyManager: this.enemyManager,
      turnManager: this.turnManager,
      shopManager: this.shopManager,
      spellManager: this.spellManager
    };
  }

  // GameLoopManager용 컨텍스트 반환
  private getGameLoopContext(): GameLoopContext | null {
    if (!this.state || !this.turnManager || !this.enemyManager) {
      return null;
    }
    return {
      state: this.state,
      turnManager: this.turnManager,
      enemyManager: this.enemyManager
    };
  }

  // 세션 초기화
  private clearGameSession() {
    this.state = null;
    this.playerManager = null;
    this.enemyManager = null;
    this.turnManager = null;
    this.shopManager = null;
    this.gameRuleManager = null;
    this.spellManager = null;
  }
}