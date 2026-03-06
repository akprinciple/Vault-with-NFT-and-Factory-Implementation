import { ethers } from "hardhat";

const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";


async function main() {
  // console.log("🚀 Vault Factory Demo on Mainnet Fork\n");

  // Deploy factory and NFT contracts
  const contractFactory = await ethers.getContractFactory("VaultFactory");
  const factory = await contractFactory.deploy();
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ VaultFactory deployed to:", factoryAddress);

  const nftAddress = await factory.getNFTContract();
  console.log("✅ VaultNFT deployed to:", nftAddress);

  // Get signer with tokens (whale)
  const [owner] = await ethers.getSigners();

  // Create USDC vault
  console.log("\n💰 Creating USDC Vault...");
  await ethers.provider.send("hardhat_impersonateAccount", [
    "0x187fE1a8B76c60b85c00A2819152ff00Ff642386",
  ]);
  const usdcWhale = await ethers.getSigner("0x187fE1a8B76c60b85c00A2819152ff00Ff642386");

  // await owner.sendTransaction({
  //   to: await usdcWhale.getAddress(),
  //   value: ethers.parseEther("10"),
  // });

  const usdcContract = await ethers.getContractAt("IERC20", USDC_ADDRESS);
  const usdcAmount = ethers.parseUnits("100", 6);

  await usdcContract.connect(usdcWhale).approve(factoryAddress, usdcAmount);

  const usdcTx = await factory.connect(usdcWhale).createVault(USDC_ADDRESS, usdcAmount);
  const usdcReceipt = await usdcTx.wait();

  const usdcEvent = usdcReceipt?.logs
    .map((log) => {
      try {
        return factory.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((e) => e?.name === "VaultCreated");

  console.log("✅ USDC Vault created!");
  console.log("   Vault Address:", usdcEvent?.args[1]);
  console.log("   NFT ID:", usdcEvent?.args[3].toString());

  // Display vault info
  const usdcVault = await ethers.getContractAt("Vault", usdcEvent?.args[1]);
  console.log("   Total Deposited:", ethers.formatUnits(await usdcVault.totalDeposited(), 6), "USDC");

  // Get NFT metadata
  const nftContract = await ethers.getContractAt("VaultNFT", nftAddress);
  const tokenURI = await nftContract.tokenURI(usdcEvent?.args[3]);

  const jsonData = Buffer.from(
    tokenURI.replace("data:application/json;base64,", ""),
    "base64"
  ).toString();
  const metadata = JSON.parse(jsonData);

  console.log("\n🎨 NFT Metadata:");
  console.log("   Name:", metadata.name);
  console.log("   Description:", metadata.description);
  console.log("   Attributes:");
  metadata.attributes.forEach((attr: any) => {
    console.log(`     - ${attr.trait_type}: ${attr.value}`);
  });

  console.log("\n✨ Demo Complete! The vault system is working perfectly.\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
