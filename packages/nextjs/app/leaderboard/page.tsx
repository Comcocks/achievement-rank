"use client";

import { useState } from "react";
import Link from "next/link";
import { Address } from "@scaffold-ui/components";
import { useQuery } from "@tanstack/react-query";
import type { NextPage } from "next";
import { parseAbiItem } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { useDeployedContractInfo, useTargetNetwork } from "~~/hooks/scaffold-eth";
import { type AwardEvent, getLeaderboard, sortAwards } from "~~/utils/achievement-rank";

const awardEvent = parseAbiItem(
  "event ExperienceAwarded(address indexed user, uint256 amount, uint256 totalExperience)",
);
const PAGE_SIZE = 10;

const Leaderboard: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const { data: contract, isLoading: contractLoading } = useDeployedContractInfo({ contractName: "AchievementRank" });
  const client = usePublicClient({ chainId: targetNetwork.id });
  const [onlyMine, setOnlyMine] = useState(false);
  const [page, setPage] = useState(1);

  const historyQuery = useQuery({
    queryKey: ["achievementRankHistory", targetNetwork.id, contract?.address],
    enabled: Boolean(client && contract),
    refetchInterval: 5000,
    queryFn: async () => {
      if (!client || !contract) throw new Error("Контракт недоступен.");

      const logs = await client.getLogs({
        address: contract.address,
        event: awardEvent,
        fromBlock: 0n,
        toBlock: "latest",
        strict: true,
      });

      const events: AwardEvent[] = [];
      for (const log of logs) {
        const { user, amount, totalExperience } = log.args;
        if (
          !user ||
          typeof amount !== "bigint" ||
          typeof totalExperience !== "bigint" ||
          log.blockNumber === null ||
          log.logIndex === null ||
          log.transactionHash === null
        ) {
          continue;
        }
        events.push({
          user,
          amount,
          totalExperience,
          blockNumber: log.blockNumber,
          logIndex: log.logIndex,
          transactionHash: log.transactionHash,
        });
      }
      return sortAwards(events);
    },
  });

  const events = historyQuery.data ?? [];
  const leaderboard = getLeaderboard(events).slice(0, 10);
  const showOnlyMine = onlyMine && Boolean(connectedAddress);
  const history = showOnlyMine
    ? events.filter(event => event.user.toLowerCase() === connectedAddress?.toLowerCase())
    : events;
  const totalPages = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleEvents = history.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="w-full max-w-5xl mx-auto px-5 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Таблица лидеров</h1>
      <p className="opacity-70">Рейтинг и история начислений на основе событий смарт-контракта.</p>

      {contractLoading ? (
        <div role="status" className="flex items-center gap-2">
          <span className="loading loading-spinner loading-sm" />
          Проверка контракта...
        </div>
      ) : !contract ? (
        <div role="alert" className="alert alert-error">
          Контракт недоступен. Проверьте локальную сеть и развёртывание контракта.
        </div>
      ) : historyQuery.isPending ? (
        <div role="status" className="flex items-center gap-2">
          <span className="loading loading-spinner loading-sm" />
          Загрузка событий...
        </div>
      ) : historyQuery.isError ? (
        <div role="alert" className="alert alert-error">
          Не удалось получить историю начислений.
          <button type="button" className="btn btn-sm" onClick={() => historyQuery.refetch()}>
            Повторить
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 mt-7">
          <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300">
            <div className="card-body">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="card-title">Топ-10 пользователей</h2>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  disabled={historyQuery.isFetching}
                  onClick={() => historyQuery.refetch()}
                >
                  {historyQuery.isFetching ? "Обновление..." : "Обновить"}
                </button>
              </div>

              {leaderboard.length === 0 ? (
                <p className="opacity-70">Пока ни одному пользователю не начислен опыт.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Место</th>
                        <th>Кошелёк</th>
                        <th>Опыт (XP)</th>
                        <th>Уровень</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((user, index) => (
                        <tr key={user.address.toLowerCase()}>
                          <td className="font-bold whitespace-nowrap">
                            {index + 1} {["🥇", "🥈", "🥉"][index]}
                          </td>
                          <td>
                            <Address address={user.address} chain={targetNetwork} />
                          </td>
                          <td className="font-bold">{user.experience.toString()}</td>
                          <td>{(user.experience / 100n + 1n).toString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300">
            <div className="card-body">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="card-title">История начислений</h2>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={showOnlyMine}
                    disabled={!connectedAddress}
                    onChange={event => {
                      setOnlyMine(event.target.checked);
                      setPage(1);
                    }}
                  />
                  Только мои начисления
                </label>
              </div>

              {visibleEvents.length === 0 ? (
                <p className="opacity-70">Нет начислений для отображения.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Получатель</th>
                        <th>Начислено</th>
                        <th>Всего XP</th>
                        <th>Блок</th>
                        <th>Транзакция</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleEvents.map(event => (
                        <tr key={`${event.transactionHash}-${event.logIndex}`}>
                          <td>
                            <Address address={event.user} chain={targetNetwork} />
                          </td>
                          <td className="font-bold">+{event.amount.toString()} XP</td>
                          <td>{event.totalExperience.toString()}</td>
                          <td>{event.blockNumber.toString()}</td>
                          <td>
                            <Link
                              href={`/blockexplorer/transaction/${event.transactionHash}`}
                              title={event.transactionHash}
                              className="link whitespace-nowrap"
                            >
                              {event.transactionHash.slice(0, 8)}...{event.transactionHash.slice(-4)}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm opacity-70">Всего начислений: {history.length}</span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={currentPage === 1}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      Назад
                    </button>
                    <span className="text-sm">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={currentPage === totalPages}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      Далее
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
