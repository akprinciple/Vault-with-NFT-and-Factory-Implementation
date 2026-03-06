const { ethers } = require("hardhat");
const helpers = require("@nomicfoundation/hardhat-network-helpers");

async function mainnet() {
    // 1. Addresses & Constants
    const USDT_ADDRESS = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
    const tokenHolder = "0x187fE1a8B76c60b85c00A2819152ff00Ff642386"; 
    const VAULT_ADDR = "0x6a1Fe84a93F87973AC9632260F4F4338dDFb2f0C";
    
    const [deployer] = await ethers.getSigners();
    console.log("Testing with account:", deployer.address);

    // 2. Setup USDT Whale (The "Money" part)
    await helpers.impersonateAccount(tokenHolder);
    const Signer = await ethers.getSigner(tokenHolder);
    
    // // Give the whale some ETH for gas if needed
    // await helpers.setBalance(tokenHolder, ethers.parseEther("10"));

    const usdt = await ethers.getContractAt("IERC20", USDT_ADDRESS);

    // 3. Deploy VaultNFT
    console.log("Deploying VaultNFT...");
    const VaultNFT = await ethers.getContractFactory("VaultNFT");
    const nft = await VaultNFT.deploy();
    await nft.waitForDeployment();
    const nftAddress = await nft.getAddress();
    console.log("VaultNFT deployed to:", nftAddress);

    // 4. Send USDT to your deployer account
    const amountToMint = 100000000n; // 100 USDT (6 decimals)
    await usdt.connect(Signer).transfer(deployer.address, amountToMint);
    console.log("Transferred 100 USDT from whale to deployer.");

    // 5. Mint the NFT
    console.log("Minting Vault NFT...");
    const mintTx = await nft.mintVaultNFT(
        USDT_ADDRESS,
        VAULT_ADDR,
        amountToMint,
        deployer.address
    );
    const receipt = await mintTx.wait();

    // 6. Verify and Log Results
    const tokenId = 0; // First token
    const metadata = await nft.vaultMetadata(tokenId);
    
    console.log("------------------------------------------");
    console.log("NFT Metadata successfully stored:");
    console.log("- Token Name:", metadata.tokenName);
    console.log("- Token Symbol:", metadata.tokenSymbol);
    console.log("- Decimals recorded:", metadata.decimals);
    console.log("- Amount recorded:", metadata.amount.toString());
    
    // 7. Get the TokenURI (The JSON Data)
    const uri = await nft.tokenURI(tokenId);
    console.log("------------------------------------------");
    console.log("TokenURI (Base64 JSON):");
    console.log(uri); // Truncated for readability
}

mainnet().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});