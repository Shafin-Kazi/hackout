import hre from "hardhat";
const { ethers } = hre;

async function main() {
    console.log("🚀 Deploying Green Hydrogen Platform Smart Contracts...\n");

    // Get deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with account:", deployer.address);
    console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH\n");

    // Deploy Green Hydrogen Token first
    console.log("📝 Deploying Green Hydrogen Token...");
    const GreenHydrogenToken = await ethers.getContractFactory("GreenHydrogenToken");
    const token = await GreenHydrogenToken.deploy();
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();
    console.log("✅ Green Hydrogen Token deployed to:", tokenAddress);

    // Deploy Green Hydrogen Subsidy contract
    console.log("\n📝 Deploying Green Hydrogen Subsidy...");
    const GreenHydrogenSubsidy = await ethers.getContractFactory("GreenHydrogenSubsidy");
    const subsidy = await GreenHydrogenSubsidy.deploy();
    await subsidy.waitForDeployment();
    const subsidyAddress = await subsidy.getAddress();
    console.log("✅ Green Hydrogen Subsidy deployed to:", subsidyAddress);

    // Display summary
    console.log("\n" + "=".repeat(60));
    console.log("🎉 DEPLOYMENT COMPLETE!");
    console.log("=".repeat(60));
    console.log("🪙 Green Hydrogen Token:", tokenAddress);
    console.log("🏛️ Green Hydrogen Subsidy:", subsidyAddress);
    console.log("👤 Deployer Address:", deployer.address);
    console.log("=".repeat(60));

    // Save addresses to environment file
    console.log("\n📄 Contract addresses for your .env.local file:");
    console.log(`SUBSIDY_CONTRACT_ADDRESS=${subsidyAddress}`);
    console.log(`AUDIT_CONTRACT_ADDRESS=${subsidyAddress}`);

    console.log("\n✨ Copy the above addresses to your .env.local file!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });
