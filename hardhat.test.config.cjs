require("@nomicfoundation/hardhat-ethers");
require("@nomicfoundation/hardhat-verify");

/** @type import("hardhat/types").HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },

  paths: {
    sources: "./src/contracts/solidity",
    tests: "./test",
  },

  networks: {
    hardhat: {
      type: "edr-simulated",
      chainId: 31337,
    }
  },

  mocha: {
    timeout: 100000,
  },
};
