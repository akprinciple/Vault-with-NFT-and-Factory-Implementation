// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

interface IERC20Metadata {
    function name() external view returns (string memory);
    function symbol() external view returns (string memory);
    function decimals() external view returns (uint8);
}

contract VaultNFT is ERC721, Ownable {
    using Strings for uint256;
    using Strings for address;
    
    uint256 public tokenIdCounter;
    
    struct VaultMetadata {
        address token;
        address vault;
        uint256 amount;
        uint256 timestamp;
        address creator;
        string tokenName;
        string tokenSymbol;
        uint8 decimals;
    }
    
    mapping(uint256 => VaultMetadata) public vaultMetadata;
    
    event VaultNFTMinted(uint256 indexed tokenId, address indexed vault, address indexed token, uint256 amount);
    

    
    constructor() ERC721("LEO NFT", "LEO") Ownable(msg.sender) {}
    
    function mintVaultNFT(address token, address vault, uint256 amount, address creator) external returns (uint256) {
        uint256 tokenId = tokenIdCounter++;
        string memory name;
        string memory symbol;
        uint8 decimals;
        
        try IERC20Metadata(token).name() returns (string memory _name) {
            name = _name;
        } catch {
            name = "Unknown Token";
        }
        
        try IERC20Metadata(token).symbol() returns (string memory _symbol) {
            symbol = _symbol;
        } catch {
            symbol = "UNK";
        }
        
        try IERC20Metadata(token).decimals() returns (uint8 _decimals) {
            decimals = _decimals;
        } catch {
            decimals = 18;
        }
        
        vaultMetadata[tokenId] = VaultMetadata({
            token: token,
            vault: vault,
            amount: amount,
            timestamp: block.timestamp,
            creator: creator,
            tokenName: name,
            tokenSymbol: symbol,
            decimals: decimals
        });
        
        _safeMint(creator, tokenId);
        
        emit VaultNFTMinted(tokenId, vault, token, amount);
        
        return tokenId;
    }
    
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        
        VaultMetadata memory meta = vaultMetadata[tokenId];
        
        string memory svg = generateSVG(tokenId, meta);
        string memory base64SVG = Base64.encode(bytes(svg));
        
        string memory json = string(
            abi.encodePacked(
                '{"name":"Vault NFT #',
                tokenId.toString(),
                '","description":"Vault deposit receipt for ',
                meta.tokenName,
                ' token","image":"data:image/svg+xml;base64,',
                base64SVG,
                '","attributes":[',
                '{"trait_type":"Token","value":"',
                meta.tokenSymbol,
                '"},',
                '{"trait_type":"Vault Address","value":"',
                addressToString(meta.vault),
                '"},',
                '{"trait_type":"Token Address","value":"',
                addressToString(meta.token),
                '"},',
                '{"trait_type":"Amount","value":"',
                formatAmount(meta.amount, meta.decimals),
                '"},',
                '{"trait_type":"Decimals","value":"',
                uint256(meta.decimals).toString(),
                '"},',
                '{"trait_type":"Created","value":"',
                uint256(meta.timestamp).toString(),
                '"}',
                ']}'
            )
        );
        
        return string(
            abi.encodePacked(
                "data:application/json;base64,",
                Base64.encode(bytes(json))
            )
        );
    }

 function generateSVG(uint256 tokenId, VaultMetadata memory meta) internal pure returns (string memory) {
        string memory amountStr = formatAmount(meta.amount, meta.decimals);
        
        return string(
            abi.encodePacked(
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">'
                '<defs>'
                '<linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">'
                '<stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />'
                '<stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />'
                '</linearGradient>'
                '<filter id="shadow">'
                '<feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity="0.3"/>'
                '</filter>'
                '</defs>'
                '<rect width="800" height="800" fill="url(#grad1)"/>'
                '<rect x="40" y="40" width="720" height="720" rx="20" fill="white" filter="url(#shadow)"/>'
                '<g font-family="Arial, sans-serif">'
                '<rect x="60" y="60" width="680" height="100" rx="10" fill="#f0f0f0"/>'
                '<text x="400" y="110" font-size="48" font-weight="bold" text-anchor="middle" fill="#333">VAULT NFT</text>'
                '<text x="70" y="200" font-size="20" font-weight="bold" fill="#667eea">TOKEN</text>'
                '<text x="70" y="240" font-size="32" font-weight="bold" fill="#333">',
                meta.tokenName,
                '</text>'
                '<text x="70" y="290" font-size="16" fill="#666">Symbol: ',
                meta.tokenSymbol,
                '</text>'
                '<text x="70" y="380" font-size="20" font-weight="bold" fill="#667eea">AMOUNT DEPOSITED</text>'
                '<text x="70" y="430" font-size="36" font-weight="bold" fill="#333">',
                amountStr,
                '</text>'
                '<text x="70" y="490" font-size="16" fill="#666">Decimals: ',
                uint256(meta.decimals).toString(),
                '</text>'
                '<line x1="60" y1="530" x2="740" y2="530" stroke="#e0e0e0" stroke-width="2"/>'
                '<text x="70" y="570" font-size="14" fill="#999">Vault: ',
                addressToString(meta.vault),
                '</text>'
                '<text x="70" y="600" font-size="14" fill="#999">Token: ',
                addressToString(meta.token),
                '</text>'
                '<text x="70" y="630" font-size="14" fill="#999">Created: ',
                formatDate(meta.timestamp),
                '</text>'
                '<text x="70" y="680" font-size="12" fill="#bbb">NFT ID: ',
                tokenId.toString(),
                '</text>'
                '</g>'
                '</svg>'
            )
        );
    }






















    
    
    function formatAmount(uint256 amount, uint8 decimals) internal pure returns (string memory) {
        if (decimals == 0) {
            return amount.toString();
        }
        
        uint256 divisor = 10 ** uint256(decimals);
        uint256 whole = amount / divisor;
        uint256 frac = amount % divisor;
        
        if (frac == 0) {
            return whole.toString();
        }
        
        string memory fracStr = frac.toString();
        while (bytes(fracStr).length < decimals) {
            fracStr = string(abi.encodePacked("0", fracStr));
        }
        
        return string(abi.encodePacked(whole.toString(), ".", fracStr));
    }
    
    function addressToString(address addr) internal pure returns (string memory) {
        bytes memory value = abi.encodePacked(addr);
        bytes memory alphabet = "0123456789abcdef";
        bytes memory str = new bytes(42);
        str[0] = "0";
        str[1] = "x";
        for (uint256 i = 0; i < 20; i++) {
            str[2 + i * 2] = alphabet[uint8(value[i] >> 4)];
            str[3 + i * 2] = alphabet[uint8(value[i] & 0x0f)];
        }
        return string(str);
    }
    
    function formatDate(uint256 timestamp) internal pure returns (string memory) {
        uint256 day = (timestamp / 86400) % 31 + 1;
        uint256 month = ((timestamp / 2592000) % 12) + 1;
        uint256 year = (timestamp / 31536000) + 1970;
        
        return string(
            abi.encodePacked(
                month.toString(),
                "/",
                day.toString(),
                "/",
                year.toString()
            )
        );
    }
}
