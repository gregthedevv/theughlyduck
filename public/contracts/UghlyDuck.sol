// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title The Ughly Duck
/// @notice Fixed-supply ERC-721 collection on Elysium. Public mint at a fixed HYPE price,
///         a per-wallet cap, and metadata that starts hidden and is revealed by the owner.
/// @dev Token ids run from 1 to MAX_SUPPLY. The owner can open/close the mint, reveal and
///      (once) lock metadata, and withdraw mint proceeds. The owner can never raise the supply.
contract UghlyDuck is ERC721, Ownable {
    using Strings for uint256;

    uint256 public immutable MAX_SUPPLY;

    uint256 public price;          // wei per token
    uint256 public maxPerWallet;   // public-mint cap per address
    bool public mintOpen;
    bool public metadataLocked;

    uint256 public totalSupply;
    mapping(address => uint256) public mintedBy; // public mints per address

    string private _baseTokenURI;  // revealed: baseURI + id + ".json"
    string private _hiddenURI;     // before reveal: one URI for every token

    event MintOpenSet(bool open);
    event PriceSet(uint256 price);
    event MaxPerWalletSet(uint256 maxPerWallet);
    event Revealed(string baseURI);
    event HiddenURISet(string uri);
    event MetadataLocked();
    event Withdrawn(address to, uint256 amount);

    error MintClosed();
    error ZeroQuantity();
    error SoldOut();
    error WalletLimit();
    error WrongPayment();
    error Locked();
    error NothingToWithdraw();
    error WithdrawFailed();

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 maxSupply_,
        uint256 price_,
        uint256 maxPerWallet_,
        string memory hiddenURI_
    ) ERC721(name_, symbol_) Ownable(msg.sender) {
        require(maxSupply_ > 0 && maxPerWallet_ > 0, "bad config");
        MAX_SUPPLY = maxSupply_;
        price = price_;
        maxPerWallet = maxPerWallet_;
        _hiddenURI = hiddenURI_;
    }

    /* ---------------- public mint ---------------- */

    function mint(uint256 quantity) external payable {
        if (!mintOpen) revert MintClosed();
        if (quantity == 0) revert ZeroQuantity();
        if (totalSupply + quantity > MAX_SUPPLY) revert SoldOut();
        if (mintedBy[msg.sender] + quantity > maxPerWallet) revert WalletLimit();
        if (msg.value != price * quantity) revert WrongPayment();

        mintedBy[msg.sender] += quantity;
        _mintMany(msg.sender, quantity);
    }

    /* ---------------- owner ---------------- */

    /// @notice Mint to any address for free (team, giveaways). Still capped by MAX_SUPPLY.
    function ownerMint(address to, uint256 quantity) external onlyOwner {
        if (quantity == 0) revert ZeroQuantity();
        if (totalSupply + quantity > MAX_SUPPLY) revert SoldOut();
        _mintMany(to, quantity);
    }

    function setMintOpen(bool open) external onlyOwner {
        mintOpen = open;
        emit MintOpenSet(open);
    }

    function setPrice(uint256 newPrice) external onlyOwner {
        price = newPrice;
        emit PriceSet(newPrice);
    }

    function setMaxPerWallet(uint256 newMax) external onlyOwner {
        require(newMax > 0, "bad max");
        maxPerWallet = newMax;
        emit MaxPerWalletSet(newMax);
    }

    function setHiddenURI(string calldata uri) external onlyOwner {
        if (metadataLocked) revert Locked();
        _hiddenURI = uri;
        emit HiddenURISet(uri);
    }

    /// @notice Reveal (or move) metadata: tokenURI becomes baseURI + id + ".json". Must end with "/".
    function setBaseURI(string calldata baseURI_) external onlyOwner {
        if (metadataLocked) revert Locked();
        _baseTokenURI = baseURI_;
        emit Revealed(baseURI_);
    }

    /// @notice Freeze metadata forever. Can only be called after reveal.
    function lockMetadata() external onlyOwner {
        require(bytes(_baseTokenURI).length > 0, "reveal first");
        metadataLocked = true;
        emit MetadataLocked();
    }

    function withdraw(address payable to) external onlyOwner {
        uint256 amount = address(this).balance;
        if (amount == 0) revert NothingToWithdraw();
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert WithdrawFailed();
        emit Withdrawn(to, amount);
    }

    /* ---------------- views ---------------- */

    function revealed() public view returns (bool) {
        return bytes(_baseTokenURI).length > 0;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (!revealed()) return _hiddenURI;
        return string.concat(_baseTokenURI, tokenId.toString(), ".json");
    }

    /* ---------------- internal ---------------- */

    function _mintMany(address to, uint256 quantity) private {
        uint256 next = totalSupply;
        totalSupply = next + quantity;
        for (uint256 i = 1; i <= quantity; ++i) {
            _safeMint(to, next + i);
        }
    }
}
