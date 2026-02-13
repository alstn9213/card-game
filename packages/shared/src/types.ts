// 카드 종류
export enum CardType {
  UNIT = "UNIT",
  SPELL = "SPELL"
}

// 타겟 방식 (누구를 때릴지)
export enum TargetType {
  SINGLE_ENEMY = "SINGLE_ENEMY",
  ALL_ENEMIES = "ALL_ENEMIES",
  PLAYER_FIELD = "PLAYER_FIELD",
  SELF = "SELF",                 // 나 자신 (힐, 버프)
  NONE = "NONE"                  // 타겟 필요 없음 (필드 마법 등)
}

// 효과의 종류.
export enum EffectType {
  DAMAGE = "DAMAGE",       // 데미지
  HEAL = "HEAL",            // 회복
  GOLD = "GOLD",
  DRAW = "DRAW",
}

// 덱 구성 규칙
export enum DeckRules {
  MAX_COPIES_PER_CARD = 3, // 동일 카드 최대 매수
  MIN_DECK_SIZE = 15,      // 최소 덱 매수
  MAX_DECK_SIZE = 30       // 최대 덱 매수
}

// 게임 상태
export enum GameStatus {
  PLAYER_TURN = "player-turn",
  ENEMY_TURN = "enemy-turn",
  PLAYING = "playing",
  ROUND_VICTORY = "round-victory",
  VICTORY = "victory",
  DEFEAT = "defeat",
  SHOP = "shop"
}

// 타겟 영역
export enum TargetSource {
  ENEMY_FIELD = "enemy-field",
  PLAYER = "player",
  PLAYER_FIELD = "player-field",
  NONE = "none"
}
