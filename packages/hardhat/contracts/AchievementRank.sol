// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

contract AchievementRank {
    address public immutable owner;
    mapping(address => uint256) private experience;

    event ExperienceAwarded(address indexed user, uint256 amount, uint256 totalExperience);

    constructor(address _owner) {
        require(_owner != address(0), "Invalid owner");
        owner = _owner;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not the owner");
        _;
    }

    function getProfile(address user) external view returns (uint256 xp, uint256 level) {
        xp = experience[user];
        level = xp / 100 + 1;
    }

    function awardExperience(address user, uint256 amount) external onlyOwner {
        require(user != address(0), "Invalid user address");
        require(amount > 0, "Amount must be positive");

        experience[user] += amount;
        emit ExperienceAwarded(user, amount, experience[user]);
    }
}
