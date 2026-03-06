import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const MAINNET_RPC_URL = process.env.MAINNET_RPC_URL || "https://eth.publicnode.com";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.28",
    settings: {
      evmVersion: "cancun",
    },
  },
  networks: {
    hardhat: {
      forking: {
        enabled: true,
        url: MAINNET_RPC_URL,
      },
    },
    localhost: {
      url: "http://127.0.0.1:8545",
    },
  },
};

export default config;
