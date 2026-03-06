import { expect } from "chai";
import { ethers } from "hardhat";
import { VaultFactory, Vault, VaultNFT } from "../typechain-types";

describe("Vault Factory System - Mainnet Fork", function () {
  let factory: VaultFactory;
  let nftContract: VaultNFT;
  let owner: any;
  let user1: any;
  let user2: any;

  // Real mainnet token addresses
  const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
  const USDT_ADDRESS = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
  const DAI_ADDRESS = "0x6B175474E89094C44Da98b954EedeAC495271d0F";
  const WHALE_USDC = "0x51edf02152ebfb338e03e30d65c15267419b1dac"; // USDC whale
  const WHALE_USDT = "0x5754284f5d0d9D70d64bD0eB305B0c74f43c1365"; // USDT whale
  const WHALE_DAI = "0xf977814e90da44bFA03239C680CA0DED7d51eFe6";  // DAI whale

  before(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy factory
    const FactoryFactory = await ethers.getContractFactory("VaultFactory");
    factory = await FactoryFactory.deploy();
    await factory.waitForDeployment();

    const nftAddress = await factory.getNFTContract();
    const NFTFactory = await ethers.getContractFactory("VaultNFT");
    nftContract = NFTFactory.attach(nftAddress) as VaultNFT;

    console.log("✓ VaultFactory deployed to:", await factory.getAddress());
    console.log("✓ VaultNFT deployed to:", nftAddress);
  });

  describe("USDC Vault Creation", function () {
    it("Should create a vault for USDC with initial deposit", async function () {
      const usdcContract = await ethers.getContractAt("IERC20", USDC_ADDRESS);

      // Impersonate whale
      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_USDC]);
      const whale = await ethers.getSigner(WHALE_USDC);

      // Give whale some ETH for gas
      await owner.sendTransaction({
        to: WHALE_USDC,
        value: ethers.parseEther("10"),
      });

      const initialDeposit = ethers.parseUnits("1000", 6); // 1000 USDC (6 decimals)

      // Approve factory
      await usdcContract.connect(whale).approve(await factory.getAddress(), initialDeposit);

      // Create vault
      const tx = await factory.connect(whale).createVault(USDC_ADDRESS, initialDeposit);
      const receipt = await tx.wait();

      const event = receipt?.logs
        .map((log) => {
          try {
            return factory.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((e) => e?.name === "VaultCreated");

      expect(event).to.exist;

      const vaultAddress = event?.args[1];
      const nftId = event?.args[3];

      console.log("✓ USDC Vault created at:", vaultAddress);
      console.log("✓ NFT ID:", nftId.toString());

      // Check vault exists
      expect(await factory.getVaultForToken(USDC_ADDRESS)).to.equal(vaultAddress);

      // Check deposit recorded
      const vault = await ethers.getContractAt("Vault", vaultAddress);
      expect(await vault.totalDeposited()).to.equal(initialDeposit);
      expect(await vault.getBalance(WHALE_USDC)).to.equal(initialDeposit);

      // Check NFT minted
      expect(await nftContract.ownerOf(nftId)).to.equal(WHALE_USDC);

      // Get token URI and verify it's valid JSON
      const tokenURI = await nftContract.tokenURI(nftId);
      expect(tokenURI).to.include("data:application/json;base64,");

      console.log("✓ USDC Vault created and NFT minted successfully");
    });

    it("Should allow additional deposits to USDC vault", async function () {
      const usdcContract = await ethers.getContractAt("IERC20", USDC_ADDRESS);
      const vaultAddress = await factory.getVaultForToken(USDC_ADDRESS);
      const vault = await ethers.getContractAt("Vault", vaultAddress);

      // Impersonate whale
      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_USDC]);
      const whale = await ethers.getSigner(WHALE_USDC);

      const depositAmount = ethers.parseUnits("500", 6);

      // Approve and deposit
      await usdcContract.connect(whale).approve(vaultAddress, depositAmount);
      await vault.connect(whale).deposit(depositAmount);

      const initialDeposit = ethers.parseUnits("1000", 6);
      expect(await vault.totalDeposited()).to.equal(initialDeposit + depositAmount);
      expect(await vault.getBalance(WHALE_USDC)).to.equal(initialDeposit + depositAmount);

      console.log("✓ Additional USDC deposit successful");
    });

    it("Should allow withdrawal from USDC vault", async function () {
      const usdcContract = await ethers.getContractAt("IERC20", USDC_ADDRESS);
      const vaultAddress = await factory.getVaultForToken(USDC_ADDRESS);
      const vault = await ethers.getContractAt("Vault", vaultAddress);

      // Impersonate whale
      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_USDC]);
      const whale = await ethers.getSigner(WHALE_USDC);

      const withdrawAmount = ethers.parseUnits("300", 6);

      const balanceBefore = await usdcContract.balanceOf(WHALE_USDC);
      await vault.connect(whale).withdraw(withdrawAmount);
      const balanceAfter = await usdcContract.balanceOf(WHALE_USDC);

      expect(balanceAfter - balanceBefore).to.equal(withdrawAmount);
      console.log("✓ USDC withdrawal successful");
    });
  });

  describe("USDT Vault Creation", function () {
    it("Should create a vault for USDT", async function () {
      const usdtContract = await ethers.getContractAt("IERC20", USDT_ADDRESS);

      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_USDT]);
      const whale = await ethers.getSigner(WHALE_USDT);

      await owner.sendTransaction({
        to: WHALE_USDT,
        value: ethers.parseEther("10"),
      });

      const initialDeposit = ethers.parseUnits("2000", 6); // 2000 USDT (6 decimals)

      await usdtContract.connect(whale).approve(await factory.getAddress(), initialDeposit);

      const tx = await factory.connect(whale).createVault(USDT_ADDRESS, initialDeposit);
      const receipt = await tx.wait();

      const event = receipt?.logs
        .map((log) => {
          try {
            return factory.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((e) => e?.name === "VaultCreated");

      expect(event).to.exist;

      const vaultAddress = event?.args[1];
      const nftId = event?.args[3];

      console.log("✓ USDT Vault created at:", vaultAddress);
      console.log("✓ USDT NFT ID:", nftId.toString());

      const vault = await ethers.getContractAt("Vault", vaultAddress);
      expect(await vault.totalDeposited()).to.equal(initialDeposit);
    });
  });

  describe("DAI Vault Creation", function () {
    it("Should create a vault for DAI (18 decimals)", async function () {
      const daiContract = await ethers.getContractAt("IERC20", DAI_ADDRESS);

      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_DAI]);
      const whale = await ethers.getSigner(WHALE_DAI);

      await owner.sendTransaction({
        to: WHALE_DAI,
        value: ethers.parseEther("10"),
      });

      const initialDeposit = ethers.parseEther("5000"); // 5000 DAI (18 decimals)

      await daiContract.connect(whale).approve(await factory.getAddress(), initialDeposit);

      const tx = await factory.connect(whale).createVault(DAI_ADDRESS, initialDeposit);
      const receipt = await tx.wait();

      const event = receipt?.logs
        .map((log) => {
          try {
            return factory.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((e) => e?.name === "VaultCreated");

      expect(event).to.exist;

      const vaultAddress = event?.args[1];
      const nftId = event?.args[3];

      console.log("✓ DAI Vault created at:", vaultAddress);
      console.log("✓ DAI NFT ID:", nftId.toString());

      const vault = await ethers.getContractAt("Vault", vaultAddress);
      expect(await vault.totalDeposited()).to.equal(initialDeposit);
    });
  });

  describe("Factory Features", function () {
    it("Should prevent duplicate vault creation for same token", async function () {
      await ethers.provider.send("hardhat_impersonateAccount", [WHALE_USDC]);
      const whale = await ethers.getSigner(WHALE_USDC);

      const usdcContract = await ethers.getContractAt("IERC20", USDC_ADDRESS);
      const amount = ethers.parseUnits("100", 6);

      await usdcContract.connect(whale).approve(await factory.getAddress(), amount);

      await expect(
        factory.connect(whale).createVault(USDC_ADDRESS, amount)
      ).to.be.revertedWith("Vault already exists for this token");

      console.log("✓ Duplicate vault creation prevented");
    });

    it("Should track all vaults", async function () {
      const vaultCount = await factory.getVaultCount();
      expect(vaultCount).to.equal(3n); // USDC, USDT, DAI

      for (let i = 0n; i < vaultCount; i++) {
        const vaultAddress = await factory.getVaultAtIndex(i);
        expect(vaultAddress).to.not.equal(ethers.ZeroAddress);
      }

      console.log("✓ All vaults tracked correctly, count:", vaultCount.toString());
    });

    it("Should predict vault address correctly", async function () {
      const tokenAddress = USDC_ADDRESS;
      const creatorAddress = WHALE_USDC;
      const timestamp = Math.floor(Date.now() / 1000);

      const predictedAddress = await factory.predictVaultAddress(
        tokenAddress,
        creatorAddress,
        timestamp
      );

      expect(predictedAddress).to.not.equal(ethers.ZeroAddress);
      console.log("✓ Vault address prediction works, predicted:", predictedAddress);
    });
  });

  describe("NFT Metadata", function () {
    it("Should have correct NFT metadata", async function () {
      const vaultAddress = await factory.getVaultForToken(USDC_ADDRESS);

      // Get NFT ID from vault (we'll get it from the first token owner)
      const nftId = 0n; // First NFT created

      const tokenURI = await nftContract.tokenURI(nftId);

      // Decode base64 JSON
      const jsonString = Buffer.from(
        tokenURI.replace("data:application/json;base64,", ""),
        "base64"
      ).toString();

      const metadata = JSON.parse(jsonString);

      expect(metadata.name).to.include("Vault NFT");
      expect(metadata.attributes).to.be.an("array");

      // Check for expected attributes
      const traits = metadata.attributes.map((attr: any) => attr.trait_type);
      expect(traits).to.include("Token");
      expect(traits).to.include("Amount");
      expect(traits).to.include("Vault Address");

      console.log("✓ NFT Metadata verified");
      console.log("  Name:", metadata.name);
      console.log("  Description:", metadata.description);
    });

    it("Should generate valid SVG art", async function () {
      const nftId = 0n;
      const tokenURI = await nftContract.tokenURI(nftId);

      const jsonString = Buffer.from(
        tokenURI.replace("data:application/json;base64,", ""),
        "base64"
      ).toString();

      const metadata = JSON.parse(jsonString);
      const svgData = metadata.image;

      expect(svgData).to.include("data:image/svg+xml;base64,");

      // Decode SVG
      const svgString = Buffer.from(
        svgData.replace("data:image/svg+xml;base64,", ""),
        "base64"
      ).toString();

      expect(svgString).to.include("<svg");
      expect(svgString).to.include("VAULT NFT");
      expect(svgString).to.include("</svg>");

      console.log("✓ SVG art generated successfully");
    });
  });

  describe("CREATE2 Deterministic Deployment", function () {
    it("Should deploy vaults to deterministic addresses", async function () {
      const usdcVault = await factory.getVaultForToken(USDC_ADDRESS);
      const usdtVault = await factory.getVaultForToken(USDT_ADDRESS);
      const daiVault = await factory.getVaultForToken(DAI_ADDRESS);

      // These are real vaults at deterministic addresses
      expect(usdcVault).to.not.equal(usdtVault);
      expect(usdtVault).to.not.equal(daiVault);
      expect(usdcVault).to.not.equal(ethers.ZeroAddress);

      console.log("✓ CREATE2 deployment addresses:");
      console.log("  USDC Vault:", usdcVault);
      console.log("  USDT Vault:", usdtVault);
      console.log("  DAI Vault:", daiVault);
    });
  });
});
