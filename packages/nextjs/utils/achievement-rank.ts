import type { Address, Hash } from "viem";

export type AwardEvent = {
  user: Address;
  amount: bigint;
  totalExperience: bigint;
  blockNumber: bigint;
  logIndex: number;
  transactionHash: Hash;
};

export const sortAwards = (events: AwardEvent[]) => {
  return [...events].sort((a, b) => {
    if (a.blockNumber !== b.blockNumber) return a.blockNumber > b.blockNumber ? -1 : 1;
    return b.logIndex - a.logIndex;
  });
};

export const getLeaderboard = (events: AwardEvent[]) => {
  const users = new Map<string, { address: Address; experience: bigint }>();

  for (const event of events) {
    const key = event.user.toLowerCase();
    const previous = users.get(key);
    if (!previous || event.totalExperience > previous.experience) {
      users.set(key, { address: event.user, experience: event.totalExperience });
    }
  }

  return [...users.values()].sort((a, b) => {
    if (a.experience !== b.experience) return a.experience > b.experience ? -1 : 1;
    return a.address.toLowerCase().localeCompare(b.address.toLowerCase());
  });
};
