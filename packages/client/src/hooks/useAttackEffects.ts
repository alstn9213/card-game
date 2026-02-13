import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { TargetSource, type GameState } from "@card-game/shared";
import { applyLogToState } from "../utils/GameLogUtils";
import { useTimeoutManager } from "./useTimeoutManager";
import "../css/AttackEffects.css";

export const useAttackEffects = (
  gameState: GameState | null,
  setGameState: Dispatch<SetStateAction<GameState | null>>,
  getUnitCenter: (id: string) => { x: number; y: number } | null,
  getUnitElement: (id: string) => HTMLElement | null
) => {
  const lastKnownPositions = useRef<Map<string, {x: number, y: number}>>(new Map());
  const processedLogCount = useRef<number>(0);
  const { addTimeout } = useTimeoutManager();

  const playerField = gameState?.playerField;
  const enemyField = gameState?.enemyField;
  const attackLogs = gameState?.attackLogs;

  // 유닛 위치 캐싱 (유닛이 죽어서 사라져도 마지막 위치를 기억하기 위함)
  useEffect(() => {
    if (!playerField || !enemyField) {
      return;
    }

    const cachePosition = (id: string) => {
      const pos = getUnitCenter(id);
      if (pos) {
        lastKnownPositions.current.set(id, pos);
      }
    };

    // 플레이어 유닛, 적 유닛, 플레이어 본체 위치 저장
    playerField.forEach(u => u && cachePosition(u.id));
    enemyField.forEach(u => u && cachePosition(u.id));
    cachePosition(TargetSource.PLAYER);
  }, [playerField, enemyField, getUnitCenter]);

  // Promise 기반의 대기 함수
  const wait = (ms: number) => new Promise<void>((resolve) => {
    addTimeout(resolve, ms);
  });

  // 공격 애니메이션 처리 (attackLogs 기반)
  useEffect(() => {
    if (!attackLogs) {
      return;
    }

    // 턴이 바뀌거나 로그가 초기화된 경우 카운트 리셋
    if (attackLogs.length < processedLogCount.current) {
      processedLogCount.current = 0;
    }

    // 새로운 로그만 처리
    const newLogs = attackLogs.slice(processedLogCount.current);
    
    if (newLogs.length > 0) {
      // 중복 실행 방지를 위해 카운트를 먼저 업데이트
      processedLogCount.current = attackLogs.length;

      const runAnimations = async () => {
        for (const log of newLogs) {
          await triggerAttackAnimation(log);
        }
      };

      runAnimations();
    }
  }, [attackLogs]);

  const triggerAttackAnimation = async (log: { attackerId: string; targetId: string; damage: number }) => {
    const { attackerId, targetId } = log;
    // 현재 위치를 가져오거나, 없으면 캐시된 마지막 위치 사용
    const start = getUnitCenter(attackerId) || lastKnownPositions.current.get(attackerId);
    const end = getUnitCenter(targetId) || lastKnownPositions.current.get(targetId);
    const attackerEl = getUnitElement(attackerId);

    // 요소가 없으면 상태만 업데이트하고 종료
    if (!start || !end || !attackerEl) {
      setGameState((prev) => (prev ? applyLogToState(prev, log) : null));
      return;
    }

    const dx = end.x - start.x;
    const dy = end.y - start.y;

    // 1. 공격 시작 (이동)
    attackerEl.style.setProperty('--attack-dx', `${dx}px`);
    attackerEl.style.setProperty('--attack-dy', `${dy}px`);
    attackerEl.classList.add('attacking-unit');

    // 2. 타격 시점까지 대기 (CSS transition duration과 맞춤 + 안전장치)
    await new Promise<void>((resolve) => {
      const handleTransitionEnd = (e: TransitionEvent) => {
        if (e.propertyName === 'transform') {
          attackerEl.removeEventListener('transitionend', handleTransitionEnd);
          resolve();
        }
      };
      
      attackerEl.addEventListener('transitionend', handleTransitionEnd);
      
      // 트랜지션 이벤트가 발생하지 않을 경우를 대비한 타임아웃 (300ms)
      addTimeout(() => {
        attackerEl.removeEventListener('transitionend', handleTransitionEnd);
        resolve();
      }, 300);
    });

    // 3. 데미지 적용 및 상태 업데이트 (이펙트 발생)
    setGameState((prev) => (prev ? applyLogToState(prev, log) : null));

    // 4. 복귀 애니메이션 시작
    attackerEl.classList.add('returning');
    
    // 5. 복귀 완료 대기 (400ms)
    await wait(400);

    // 6. 정리 (초기화)
    attackerEl.classList.remove('attacking-unit', 'returning');
    attackerEl.style.removeProperty('--attack-dx');
    attackerEl.style.removeProperty('--attack-dy');
  };
};