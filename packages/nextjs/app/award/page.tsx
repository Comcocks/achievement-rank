"use client";

import { type FormEvent, useState } from "react";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { isAddress, maxUint256, zeroAddress } from "viem";
import { useAccount } from "wagmi";
import { RankCard } from "~~/components/achievement-rank/RankCard";
import {
  useDeployedContractInfo,
  useScaffoldReadContract,
  useScaffoldWriteContract,
  useTargetNetwork,
} from "~~/hooks/scaffold-eth";
import { getParsedError } from "~~/utils/scaffold-eth/getParsedError";

type Status = { type: "loading" | "success" | "error"; message: string };

const Award: NextPage = () => {
  const { address, chainId } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const { data: contract, isLoading: contractLoading } = useDeployedContractInfo({ contractName: "AchievementRank" });
  const { data: owner, isError: ownerError } = useScaffoldReadContract({
    contractName: "AchievementRank",
    functionName: "owner",
  });
  const { writeContractAsync, isMining } = useScaffoldWriteContract({ contractName: "AchievementRank" });
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<Status>();
  const [awardedUser, setAwardedUser] = useState<`0x${string}`>();
  const ownerAddress = typeof owner === "string" && isAddress(owner) ? owner : undefined;
  const isOwner = !!address && !!ownerAddress && address.toLowerCase() === ownerAddress.toLowerCase();
  const correctNetwork = chainId === targetNetwork.id;
  const busy = isMining || status?.type === "loading";

  const award = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const user = recipient.trim();
    if (!isOwner || !correctNetwork) {
      setStatus({ type: "error", message: "Подключите кошелёк администратора к нужной сети." });
      return;
    }
    if (!isAddress(user) || user.toLowerCase() === zeroAddress) {
      setStatus({ type: "error", message: "Введите корректный ненулевой адрес получателя." });
      return;
    }
    if (!/^\d+$/.test(amount) || amount.length > 78 || BigInt(amount) === 0n || BigInt(amount) > maxUint256) {
      setStatus({ type: "error", message: "Введите положительное целое количество XP." });
      return;
    }

    setStatus({ type: "loading", message: "Подтвердите транзакцию в кошельке. Ожидается подтверждение сети..." });
    setAwardedUser(undefined);
    try {
      const hash = await writeContractAsync({
        functionName: "awardExperience",
        args: [user, BigInt(amount)],
      });
      if (!hash) throw new Error("Транзакция не была отправлена.");
      setAwardedUser(user as `0x${string}`);
      setStatus({ type: "success", message: `Успешно начислено ${amount} XP.` });
      setAmount("");
    } catch (error) {
      setStatus({ type: "error", message: getParsedError(error) });
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-5 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Начисление опыта</h1>
      <p className="opacity-70">Только администратор может начислять XP за подтверждённые достижения.</p>
      <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300 mt-7">
        <div className="card-body gap-4">
          <h2 className="card-title">Панель администратора</h2>
          {ownerAddress && (
            <div>
              <div className="text-sm opacity-70 mb-2">Адрес администратора</div>
              <Address address={ownerAddress} chain={targetNetwork} />
            </div>
          )}
          {!contractLoading && !contract ? (
            <div role="alert" className="alert alert-error">
              Контракт недоступен. Проверьте локальную сеть и выполните yarn deploy.
            </div>
          ) : ownerError ? (
            <div role="alert" className="alert alert-error">
              Не удалось получить адрес администратора.
            </div>
          ) : !ownerAddress ? (
            <div role="status" className="opacity-70">
              Ожидание данных контракта. Проверьте, что сеть запущена и контракт развёрнут.
            </div>
          ) : !address ? (
            <div role="status" className="alert alert-info">
              Подключите кошелёк администратора.
            </div>
          ) : !correctNetwork ? (
            <div role="alert" className="alert alert-warning">
              Переключите кошелёк на сеть {targetNetwork.name}.
            </div>
          ) : !isOwner ? (
            <div role="alert" className="alert alert-warning">
              У вашего аккаунта нет прав на начисление опыта.
            </div>
          ) : (
            <form onSubmit={award}>
              <fieldset disabled={busy} className="flex flex-col gap-4">
                <div>
                  <div className="text-sm font-medium mb-2">Адрес получателя</div>
                  <AddressInput placeholder="0x..." value={recipient} onChange={value => setRecipient(value)} />
                </div>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Количество опыта (XP)</span>
                  <input
                    className="input input-bordered w-full"
                    inputMode="numeric"
                    placeholder="100"
                    value={amount}
                    onChange={event => setAmount(event.target.value)}
                  />
                </label>
                <button type="submit" className="btn btn-primary w-full" disabled={busy}>
                  {busy && <span className="loading loading-spinner loading-sm" />}
                  {busy ? "Ожидание подтверждения" : "Начислить опыт"}
                </button>
              </fieldset>
            </form>
          )}
          {status && (
            <div
              role={status.type === "error" ? "alert" : "status"}
              className={`alert ${status.type === "success" ? "alert-success" : status.type === "error" ? "alert-error" : "alert-info"} break-all`}
            >
              {status.message}
            </div>
          )}
        </div>
      </section>
      {awardedUser && (
        <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300 mt-5">
          <div className="card-body">
            <h2 className="card-title">Рейтинг получателя</h2>
            <RankCard key={awardedUser} address={awardedUser} />
          </div>
        </section>
      )}
    </div>
  );
};

export default Award;
