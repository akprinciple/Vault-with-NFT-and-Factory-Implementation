// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./Vault.sol";
import "./VaultNFT.sol";

contract VaultFactory {
    address public owner;
    VaultNFT public nftContract;
    
    mapping(address => address) public tokenToVault;
    mapping(address => bool) public vaultExists;
    address[] public vaults;
    
    event VaultCreated(address indexed token, address indexed vault, address indexed creator, uint256 nftId
    );
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    
    
    constructor() {
        owner = msg.sender;
        nftContract = new VaultNFT();
        nftContract.transferOwnership(address(this));
    }
    
    function createVault(address token, uint256 initialDeposit) external returns (address, uint256) {
        require(token != address(0), "Invalid token address");
        require(initialDeposit > 0, "Initial deposit must be greater than 0");
        require(tokenToVault[token] == address(0), "Vault already exists for this token");
        
        // Create deterministic salt for CREATE2
        bytes32 salt = keccak256(abi.encodePacked(token, msg.sender, block.timestamp));
        
        // Deploy vault using CREATE2
        bytes memory bytecode = abi.encodePacked(
            type(Vault).creationCode,
            abi.encode(token, address(this))
        );
        
        address vault;
        assembly {
            vault := create2(0, add(bytecode, 32), mload(bytecode), salt)
            if iszero(vault) {
                revert(0, 0)
            }
        }
        
        require(vault != address(0), "Vault creation failed");
        
        tokenToVault[token] = vault;
        vaultExists[vault] = true;
        vaults.push(vault);
        
        // Transfer initial deposit
        require(
            IERC20(token).transferFrom(msg.sender, vault, initialDeposit),
            "Initial deposit transfer failed"
        );
        
        // Update vault deposit tracking
        Vault(vault).recordDeposit(msg.sender, initialDeposit);
        
        // Mint NFT
        uint256 nftId = nftContract.mintVaultNFT(
            token,
            vault,
            initialDeposit,
            msg.sender
        );
        
        emit VaultCreated(token, vault, msg.sender, nftId);
        
        return (vault, nftId);
    }
    
    function getVaultForToken(address token) external view returns (address) {
        return tokenToVault[token];
    }
    
    function getVaultCount() external view returns (uint256) {
        return vaults.length;
    }
    
    function getVaultAtIndex(uint256 index) external view returns (address) {
        require(index < vaults.length, "Index out of bounds");
        return vaults[index];
    }
    
    function predictVaultAddress(
        address token,
        address creator,
        uint256 timestamp
    ) external view returns (address) {
        bytes32 salt = keccak256(abi.encodePacked(token, creator, timestamp));
        
        bytes memory bytecode = abi.encodePacked(
            type(Vault).creationCode,
            abi.encode(token, address(this))
        );
        
        bytes32 bytecodeHash = keccak256(bytecode);
        bytes32 predictedHash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, bytecodeHash)
        );
        
        return address(uint160(uint256(predictedHash)));
    }
    
    function getNFTContract() external view returns (address) {
        return address(nftContract);
    }
}
