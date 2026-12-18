import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    await env.deploy("AchievementRank", {
      account: deployer,
      artifact: artifacts.AchievementRank,
      args: [deployer],
    });
  },
  {
    tags: ["AchievementRank"],
  },
);
