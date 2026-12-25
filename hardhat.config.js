require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const path = require("path");
const { subtask } = require("hardhat/config");
const {
  TASK_COMPILE_SOLIDITY_GET_SOURCE_PATHS,
} = require("hardhat/builtin-tasks/task-names");

// contracts/legacy/ is kept for the record only. It targets Solidity 0.4.17
// and is never deployed, so it is left out of compilation.
const LEGACY_DIR = path.join(__dirname, "contracts", "legacy") + path.sep;

subtask(TASK_COMPILE_SOLIDITY_GET_SOURCE_PATHS).setAction(
  async (args, hre, runSuper) => {
    const paths = await runSuper(args);
    return paths.filter((p) => !path.normalize(p).startsWith(LEGACY_DIR));
  }
);

/**
 * Solidity 0.8.20, as stated in Section 3 of the manuscript.
 *
 * The optimizer settings below matter for the deployed-size and gas figures of
 * Section 4.1. If you change them, the numbers change, so re-run `npm run
 * bench` and update the paper rather than leaving the old figures in place.
 */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "paris",
    },
  },
  networks: {
    hardhat: {
      // Deterministic local chain; every number in results/results.json that
      // is not marked "sepolia" comes from here.
      blockGasLimit: 30000000,
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  gasReporter: {
    enabled: true,
    currency: "USD",
    outputFile: "results/gas-report.txt",
    noColors: true,
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    artifacts: "./artifacts",
  },
};
