"use client";

import { Address } from "@scaffold-ui/components";
import type { Address as WalletAddress } from "viem";
import { TrophyIcon } from "@heroicons/react/24/outline";
import { useScaffoldReadContract, useTargetNetwork } from "~~/hooks/scaffold-eth";

export const RankCard = ({ address }: { address: WalletAddress }) => {
  const { targetNetwork } = useTargetNetwork();
  const profile = useScaffoldReadContract({
    contractName: "AchievementRank",
    functionName: "getProfile",
    args: [address],
  });

  if (profile.isError) {
    return (
      <div role="alert" className="alert alert-error">
        Не удалось прочитать данные рейтинга.
      </div>
    );
  }

  if (!Array.isArray(profile.data) || typeof profile.data[0] !== "bigint" || typeof profile.data[1] !== "bigint") {
    return (
      <div role="status" className="flex items-center gap-2 py-6">
        <span className="loading loading-spinner loading-sm" />
        Загрузка рейтинга...
      </div>
    );
  }

  const [xp, currentLevel] = profile.data;
  const progress = Number(xp % 100n);
  const ranks = ["Новичок", "Участник", "Продвинутый", "Эксперт", "Мастер"];
  const rank = ranks[Number(currentLevel >= 5n ? 4n : currentLevel - 1n)];

  return (
    <div className="flex flex-col gap-5">
      <Address address={address} chain={targetNetwork} />
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-base-200 p-4">
          <TrophyIcon className="h-9 w-9" />
        </div>
        <div>
          <div className="text-sm opacity-70">Текущий ранг</div>
          <div className="text-2xl font-bold">{rank}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-base-200 p-4 min-w-0">
          <div className="text-sm opacity-70">Общий опыт</div>
          <div className="text-2xl font-bold break-all">{xp.toString()} XP</div>
        </div>
        <div className="rounded-xl bg-base-200 p-4 min-w-0">
          <div className="text-sm opacity-70">Уровень</div>
          <div className="text-2xl font-bold break-all">{currentLevel.toString()}</div>
        </div>
      </div>
      <div>
        <div className="flex justify-between gap-2 text-sm">
          <span>До следующего уровня</span>
          <span>{100 - progress} XP</span>
        </div>
        <progress className="progress progress-accent w-full" aria-label="Прогресс уровня" value={progress} max={100} />
        <div className="text-right text-sm opacity-70">{progress} / 100 XP</div>
      </div>
    </div>
  );
};
