import { ethers } from "hardhat";

async function main() {
  console.log("Deploying VaultFactory...");
  
  const factory = await ethers.deployContract("VaultFactory");
  await factory.waitForDeployment();
  
  const factoryAddress = await factory.getAddress();
  console.log("VaultFactory deployed to:", factoryAddress);
  
  const nftContractAddress = await factory.getNFTContract();
  console.log("VaultNFT contract at:", nftContractAddress);
  
  return { factory, factoryAddress, nftContractAddress };
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
