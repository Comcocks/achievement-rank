"use client";

import { type FormEvent, useState } from "react";
import { AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { isAddress, zeroAddress } from "viem";
import type { Address } from "viem";
import { useAccount } from "wagmi";
import { RankCard } from "~~/components/achievement-rank/RankCard";
import { useDeployedContractInfo } from "~~/hooks/scaffold-eth";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { data: contract, isLoading } = useDeployedContractInfo({ contractName: "AchievementRank" });
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<Address>();
  const [error, setError] = useState("");

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = input.trim();
    if (!isAddress(value) || value.toLowerCase() === zeroAddress) {
      setError("Введите корректный ненулевой Ethereum-адрес.");
      setAddress(undefined);
      return;
    }
    setError("");
    setAddress(value);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-5 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Рейтинг пользователей</h1>
      <p className="opacity-70">Накапливайте опыт за достижения. Каждые 100 XP повышают уровень.</p>
      {isLoading ? (
        <div role="status" className="loading loading-spinner" />
      ) : !contract ? (
        <div role="alert" className="alert alert-error">
          Контракт недоступен. Проверьте локальную сеть и выполните yarn deploy.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5 items-start mt-7">
          <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300">
            <div className="card-body">
              <h2 className="card-title">Мой профиль</h2>
              {connectedAddress ? (
                <RankCard address={connectedAddress} />
              ) : (
                <p className="opacity-70">Подключите кошелёк, чтобы увидеть свой рейтинг.</p>
              )}
            </div>
          </section>
          <section className="card rounded-xl bg-base-100 shadow-sm border border-base-300">
            <div className="card-body">
              <h2 className="card-title">Поиск пользователя</h2>
              <form className="flex flex-col gap-3" onSubmit={search}>
                <div className="text-sm font-medium">Адрес Ethereum-кошелька</div>
                <AddressInput
                  placeholder="0x..."
                  value={input}
                  onChange={value => {
                    setInput(value);
                    setError("");
                    setAddress(undefined);
                  }}
                />
                <button className="btn btn-primary" type="submit">
                  Проверить рейтинг
                </button>
              </form>
              {error && (
                <div role="alert" className="alert alert-error mt-2">
                  {error}
                </div>
              )}
              {address && (
                <div className="border-t border-base-300 pt-5 mt-3">
                  <RankCard key={address} address={address} />
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Home;
