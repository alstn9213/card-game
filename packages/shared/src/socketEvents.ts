import type { GameState } from "./interfaces";
import type { GameError } from "./errors";

export enum ClientEvents {
  JOIN_GAME = "joinGame",
  PLAY_CARD = "playCard",
  END_TURN = "endTurn",
  ATTACK = "attack",
  CONTINUE_ROUND = "continueRound",
  BUY_CARD = "buyCard",
  ENTER_SHOP = "enterShop",
}

export type ClientToServerEvents = {
  [ClientEvents.JOIN_GAME]: (deck: string[]) => void;
  [ClientEvents.PLAY_CARD]: (cardIndex: number, targetId?: string) => void;
  [ClientEvents.END_TURN]: () => void;
  [ClientEvents.ATTACK]: (attackerId: string, targetId: string) => void;
  [ClientEvents.CONTINUE_ROUND]: () => void;
  [ClientEvents.BUY_CARD]: (cardIndex: number) => void;
  [ClientEvents.ENTER_SHOP]: () => void;
};

export enum ServerEvents {
  GAME_STATE_UPDATE = "gameStateUpdate",
  ERROR = "error",
  SPELL_CAST = "spellCast",
}

export type ServerToClientEvents = {
  [ServerEvents.GAME_STATE_UPDATE]: (state: GameState) => void;
  [ServerEvents.ERROR]: (error: GameError) => void;
  [ServerEvents.SPELL_CAST]: (data: { cardId: string; targetId?: string }) => void;
};
