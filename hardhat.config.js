import dotenv from "dotenv";
import "@nomicfoundation/hardhat-ethers";

dotenv.config({ path: '.env.local' });

export default {
    solidity: "0.8.19",
    networks: {
        // Local deployment for testing
        hardhat: {
            type: "edr-simulated",
            chainId: 1337
        },
        // Sepolia testnet via Infura
        sepolia: {
            type: "http",
            url: process.env.ETHEREUM_RPC_URL || "https://sepolia.infura.io/v3/0507300e1c6e467589b324668ff3a61d",
            accounts: process.env.ADMIN_PRIVATE_KEY ? [process.env.ADMIN_PRIVATE_KEY] : []
        }
    }
};
