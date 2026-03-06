// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IVaultFactory {
    function owner() external view returns (address);
}

contract Vault is Ownable{
    IERC20 public token;
    address public factory;
    address _initialOwner = msg.sender;
    uint256 public totalDeposited;
    
    mapping(address => uint256) public deposits;
    
    event Deposit(address indexed user, uint256 amount);
    event Withdrawal(address indexed user, uint256 amount);
    

    
    constructor(address _token, address _factory) Ownable(_initialOwner) {
        token = IERC20(_token);
        factory = _factory;
        _transferOwnership(_factory);
    }
    
    function deposit(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        
        require(
            token.transferFrom(msg.sender, address(this), amount),
            "Transfer failed"
        );
        
        deposits[msg.sender] += amount;
        totalDeposited += amount;
        
        emit Deposit(msg.sender, amount);
    }





    
    
    function recordDeposit(address user, uint256 amount) external  {
        require(amount > 0, "Amount must be greater than 0");
        deposits[user] += amount;
        totalDeposited += amount;
        emit Deposit(user, amount);
    }
    
    function withdraw(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        require(deposits[msg.sender] >= amount, "Insufficient balance");
        
        deposits[msg.sender] -= amount;
        totalDeposited -= amount;
        
        require(token.transfer(msg.sender, amount), "Transfer failed");
        
        emit Withdrawal(msg.sender, amount);
    }
    
    function getBalance(address user) external view returns (uint256) {
        return deposits[user];
    }
}

