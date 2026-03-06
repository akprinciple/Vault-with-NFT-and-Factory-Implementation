const helpers = require("@nomicfoundation/hardhat-network-helpers");
import { ethers } from "hardhat";

async function main() {
    // 1. Setup Mainnet Addresses
    const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
    const TokenHolder = "0x187fE1a8B76c60b85c00A2819152ff00Ff642386"; 
    const FACTORY = "0x5B38Da6a701c568545dCfcB03FcB875f56beddC4"; 

    const [deployer] = await ethers.getSigners();

    // 2. Impersonate Whale to get USDC
    await helpers.impersonateAccount(TokenHolder);
    const Signer = await ethers.getSigner(TokenHolder);
    
    const usdc = await ethers.getContractAt("IERC20", USDC_ADDRESS);

    // 3. Deploy the Vault
    console.log("Deploying Vault...");
    const Vault = await ethers.getContractFactory("Vault");
    // Passing USDC address and our factory address to constructor
    const vault = await Vault.deploy(USDC_ADDRESS, FACTORY);
    await vault.waitForDeployment();
    const vaultAddress = await vault.getAddress();
    console.log("Vault deployed to:", vaultAddress);

    // 4. Send 1000 USDC to our deployer for testing
    const amount = ethers.parseUnits("1000", 6); // USDC has 6 decimals
    await usdc.connect(Signer).transfer(deployer.address, amount);
    console.log("Transferred 1000 USDC to deployer.");

    // 5. THE DEPOSIT STEP
    console.log("--- Executing Deposit ---");
    // IMPORTANT: You MUST approve the vault to spend your USDC
    await usdc.connect(deployer).approve(vaultAddress, amount);
    console.log("Approved Vault to spend USDC");

    const depositTx = await vault.connect(deployer).deposit(amount);
    await depositTx.wait();
    console.log("Deposited 1000 USDC into Vault.");

    // 6. Check Balances
    const userVaultBal = await vault.getBalance(deployer.address);
    const totalInVault = await vault.totalDeposited();
    console.log(`User balance in Vault: ${ethers.formatUnits(userVaultBal, 6)} USDC`);
    console.log(`Total Vault Assets: ${ethers.formatUnits(totalInVault, 6)} USDC`);

    // 7. THE WITHDRAWAL STEP
    console.log("--- Executing Withdrawal ---");
    const withdrawAmount = ethers.parseUnits("500", 6);
    const withdrawTx = await vault.connect(deployer).withdraw(withdrawAmount);
    await withdrawTx.wait();
    
    const finalBal = await vault.getBalance(deployer.address);
    console.log(`User balance after 500 USDC withdrawal: ${ethers.formatUnits(finalBal, 6)} USDC`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});