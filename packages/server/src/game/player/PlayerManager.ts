import { SpellManager } from './../spells/SpellManager';
import { GameState, ErrorCode, createError, GameStatus, CardType, FieldUnit, TargetSource, GameCard } from "@card-game/shared";
import { PlayCardHandler } from "./handlers/PlayCardHandler";
import { AttackHandler } from "./handlers/AttackHandler";

export class PlayerManager {
  private playCardHandler: PlayCardHandler;
  private attackHandler: AttackHandler;

  constructor(
    private getState: () => GameState,
    private spellManager: SpellManager
  ) {
    this.playCardHandler = new PlayCardHandler(getState, this.spellManager);
    this.attackHandler = new AttackHandler(getState);

  }

  // 카드 소환 메서드
  public playCard(cardIndex: number, targetId?: string): GameCard | null {
    const state = this.getState();

    if (state.gameStatus !== GameStatus.PLAYER_TURN) {
      throw createError(ErrorCode.NOT_YOUR_TURN);
    }

    const card = state.hand[cardIndex];

    if (!card) {
      throw createError(ErrorCode.CARD_NOT_FOUND);
    }

    if (card.type === CardType.UNIT || card.type === CardType.SPELL) {
      this.playCardHandler.execute(cardIndex, targetId as string);
      return card;
    } 
    
    return null;
  }

  // 공격 메서드
  public attack(attackerId: string, targetId: string): void {
    const state = this.getState();
    if (state.gameStatus !== GameStatus.PLAYER_TURN) {
      throw createError(ErrorCode.NOT_YOUR_TURN);
    }
    this.attackHandler.execute(attackerId, targetId);
  }


}