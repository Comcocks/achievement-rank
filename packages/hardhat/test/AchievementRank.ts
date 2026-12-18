import { expect } from "chai";
import { network } from "hardhat";

const { networkHelpers, ethers } = await network.create();

async function deployFixture() {
  const [owner, user, other] = await ethers.getSigners();
  const achievementRank = await ethers.deployContract("AchievementRank", [owner.address]);
  await achievementRank.waitForDeployment();
  return { achievementRank, user, other };
}

describe("AchievementRank", function () {
  it("Should start with zero experience and level one", async function () {
    const { achievementRank, user } = await networkHelpers.loadFixture(deployFixture);
    const [xp, level] = await achievementRank.getProfile(user.address);
    expect(xp).to.equal(0n);
    expect(level).to.equal(1n);
  });

  it("Should award and accumulate experience", async function () {
    const { achievementRank, user, other } = await networkHelpers.loadFixture(deployFixture);
    await achievementRank.awardExperience(user.address, 40n);
    await achievementRank.awardExperience(user.address, 60n);
    expect((await achievementRank.getProfile(user.address))[0]).to.equal(100n);
    expect((await achievementRank.getProfile(other.address))[0]).to.equal(0n);
  });

  it("Should increase the level at each 100 XP", async function () {
    const { achievementRank, user } = await networkHelpers.loadFixture(deployFixture);
    await achievementRank.awardExperience(user.address, 99n);
    expect((await achievementRank.getProfile(user.address))[1]).to.equal(1n);
    await achievementRank.awardExperience(user.address, 1n);
    expect((await achievementRank.getProfile(user.address))[1]).to.equal(2n);
    await achievementRank.awardExperience(user.address, 150n);
    expect((await achievementRank.getProfile(user.address))[1]).to.equal(3n);
  });

  it("Should emit ExperienceAwarded", async function () {
    const { achievementRank, user } = await networkHelpers.loadFixture(deployFixture);
    await achievementRank.awardExperience(user.address, 20n);
    await expect(achievementRank.awardExperience(user.address, 50n))
      .to.emit(achievementRank, "ExperienceAwarded")
      .withArgs(user.address, 50n, 70n);
  });

  it("Should reject awards from non-owners", async function () {
    const { achievementRank, user } = await networkHelpers.loadFixture(deployFixture);
    await expect(achievementRank.connect(user).awardExperience(user.address, 100n)).to.be.revertedWith("Not the owner");
  });

  it("Should reject zero experience", async function () {
    const { achievementRank, user } = await networkHelpers.loadFixture(deployFixture);
    await expect(achievementRank.awardExperience(user.address, 0n)).to.be.revertedWith("Amount must be positive");
  });

  it("Should reject the zero address", async function () {
    const { achievementRank } = await networkHelpers.loadFixture(deployFixture);
    await expect(achievementRank.awardExperience(ethers.ZeroAddress, 100n)).to.be.revertedWith("Invalid user address");
  });
});
