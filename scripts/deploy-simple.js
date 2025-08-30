// Simple deployment script that works without hardhat toolbox dependencies
import { ethers } from 'ethers';
import fs from 'fs';
import { config } from 'dotenv';

config({ path: '.env.local' });

async function deployContracts() {
    console.log("🚀 Starting deployment to Sepolia testnet...");
    
    // Load contract artifacts
    const tokenArtifact = JSON.parse(fs.readFileSync('./artifacts/contracts/GreenHydrogenToken.sol/GreenHydrogenToken.json'));
    const subsidyArtifact = JSON.parse(fs.readFileSync('./artifacts/contracts/GreenHydrogenSubsidy.sol/GreenHydrogenSubsidy.json'));
    
    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);
    const wallet = new ethers.Wallet(process.env.ADMIN_PRIVATE_KEY, provider);
    
    console.log("📝 Deploying from address:", wallet.address);
    
    try {
        // Deploy GreenHydrogenToken
        console.log("🪙 Deploying GreenHydrogenToken...");
        const TokenFactory = new ethers.ContractFactory(tokenArtifact.abi, tokenArtifact.bytecode, wallet);
        const token = await TokenFactory.deploy();
        await token.waitForDeployment();
        const tokenAddress = await token.getAddress();
        console.log("✅ GreenHydrogenToken deployed to:", tokenAddress);
        
        // Deploy GreenHydrogenSubsidy with token address
        console.log("💰 Deploying GreenHydrogenSubsidy...");
        const SubsidyFactory = new ethers.ContractFactory(subsidyArtifact.abi, subsidyArtifact.bytecode, wallet);
        const subsidy = await SubsidyFactory.deploy(tokenAddress);
        await subsidy.waitForDeployment();
        const subsidyAddress = await subsidy.getAddress();
        console.log("✅ GreenHydrogenSubsidy deployed to:", subsidyAddress);
        
        // Update environment variables
        console.log("\n📋 Contract Addresses:");
        console.log("SUBSIDY_CONTRACT_ADDRESS=" + subsidyAddress);
        console.log("AUDIT_CONTRACT_ADDRESS=" + subsidyAddress); // Using same for demo
        console.log("TOKEN_CONTRACT_ADDRESS=" + tokenAddress);
        
        console.log("\n🔗 Verify on Sepolia Etherscan:");
        console.log("Token: https://sepolia.etherscan.io/address/" + tokenAddress);
        console.log("Subsidy: https://sepolia.etherscan.io/address/" + subsidyAddress);
        
        return {
            token: tokenAddress,
            subsidy: subsidyAddress,
            network: "sepolia"
        };
        
    } catch (error) {
        console.error("❌ Deployment failed:", error);
        throw error;
    }
}

// Run deployment
deployContracts()
    .then(() => {
        console.log("🎉 Deployment completed successfully!");
        process.exit(0);
    })
    .catch(error => {
        console.error("💥 Deployment failed:", error);
        process.exit(1);
    });

export { deployContracts };
