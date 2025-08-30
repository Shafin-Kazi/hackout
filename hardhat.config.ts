import dotenv from "dotenv";
import "@nomicfoundation/hardhat-toolbox";

dotenv.config({ path: '.env.local' });

const config = {
    solidity: {
        version: "0.8.19",
        settings: {
            optimizer: {
                enabled: true,
                runs: 200,
            },
        },
    },
    networks: {
        // Sepolia Testnet (Recommended for demo)
        sepolia: {
            url: `https://sepolia.infura.io/v3/${process.env.ETHEREUM_RPC_URL?.split('/v3/')[1]}`,
            accounts: process.env.ADMIN_PRIVATE_KEY ? [process.env.ADMIN_PRIVATE_KEY] : [],
        },
        // Polygon Mumbai Testnet (Alternative)
        mumbai: {
            url: "https://rpc-mumbai.maticvigil.com",
            accounts: process.env.ADMIN_PRIVATE_KEY ? [process.env.ADMIN_PRIVATE_KEY] : [],
        },
        // Local hardhat network for testing
        localhost: {
            url: "http://127.0.0.1:8545",
        },
    },
};

export default config;
