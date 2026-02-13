import { DeckRules } from "./types";

// 에러 코드
export enum ErrorCode {
  GAME_NOT_STARTED = "GAME_NOT_STARTED",
  GAME_NOT_SHOP = "GAME_NOT_SHOP",
  NOT_YOUR_TURN = "NOT_YOUR_TURN",
  NOT_ENEMY_TURN = "NOT_ENEMY_TURN",
  CARD_NOT_ON_FIELD = "CARD_NOT_ON_FIELD",
  CARD_NOT_FOUND = "CARD_NOT_FOUND",
  FIELD_FULL = "FIELD_FULL",
  NOT_ENOUGH_GOLD = "NOT_ENOUGH_GOLD",
  ATTACK_FAILED = "ATTACK_FAILED",
  CANNOT_ATTACK_STATE = "CANNOT_ATTACK_STATE",
  ALREADY_ATTACKED = "ALREADY_ATTACKED",
  TARGET_NOT_FOUND = "TARGET_NOT_FOUND",
  ATTACK_ENEMY_ONLY = "ATTACK_ENEMY_ONLY",
  DECK_FULL = "DECK_FULL",
  MIN_DECK_SIZE = "MIN_DECK_SIZE",
  MAX_DECK_SIZE = "MAX_DECK_SIZE",
  MAX_COPIES_PER_CARD = "MAX_COPIES_PER_CARD",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.GAME_NOT_STARTED]: "게임이 시작되지 않았습니다.",
  [ErrorCode.GAME_NOT_SHOP]: "상점 단계가 아닙니다.",
  [ErrorCode.NOT_YOUR_TURN]: "상대 차례입니다",
  [ErrorCode.NOT_ENEMY_TURN]: "플레이어 차례입니다",
  [ErrorCode.CARD_NOT_ON_FIELD]: "카드가 필드에 없습니다.",
  [ErrorCode.CARD_NOT_FOUND]: "카드를 찾을 수 없습니다.",
  [ErrorCode.FIELD_FULL]: "필드가 가득 찼습니다",
  [ErrorCode.NOT_ENOUGH_GOLD]: "금화가 부족합니다.",
  [ErrorCode.ATTACK_FAILED]: "공격 실패",
  [ErrorCode.CANNOT_ATTACK_STATE]: "공격할 수 없는 상태입니다.",
  [ErrorCode.ALREADY_ATTACKED]: "이미 공격한 유닛입니다.",
  [ErrorCode.TARGET_NOT_FOUND]: "대상을 찾을 수 없습니다.",
  [ErrorCode.ATTACK_ENEMY_ONLY]: "적군만 공격할 수 있습니다.",
  [ErrorCode.DECK_FULL]: "덱이 가득 찼습니다.",
  [ErrorCode.MIN_DECK_SIZE]: `덱은 최소 ${DeckRules.MIN_DECK_SIZE}장 이상이어야 합니다.`,
  [ErrorCode.MAX_DECK_SIZE]: `덱은 최대 ${DeckRules.MAX_DECK_SIZE}장 까지만 구성할 수 있습니다.`,
  [ErrorCode.MAX_COPIES_PER_CARD]: `동일 카드는 ${DeckRules.MAX_COPIES_PER_CARD}장까지만 넣을 수 있습니다.`,
  [ErrorCode.UNKNOWN_ERROR]: "알 수 없는 오류가 발생했습니다.",
};

export interface GameError {
  code: ErrorCode;
  message: string;
}

export const createError = (code: ErrorCode): GameError => ({
  code,
  message: ErrorMessages[code] || "알 수 없는 오류가 발생했습니다."
});