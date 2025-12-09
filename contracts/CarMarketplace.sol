// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract CarMarketplace is ReentrancyGuard {
    struct Listing {
        address seller;
        uint256 price;
    }

    // Mapping from NFT contract -> tokenId -> Listing
    mapping(address => mapping(uint256 => Listing)) public listings;
    
    // Suporte apenas para uma stablecoin específica neste exemplo, ou poderia ser por listagem
    IERC20 public paymentToken;

    event CarListed(address indexed nftContract, uint256 indexed tokenId, address indexed seller, uint256 price);
    event CarSold(address indexed nftContract, uint256 indexed tokenId, address seller, address buyer, uint256 price);
    event ListingCancelled(address indexed nftContract, uint256 indexed tokenId, address indexed seller);

    constructor(address _paymentToken) {
        paymentToken = IERC20(_paymentToken);
    }

    function listCar(address nftContract, uint256 tokenId, uint256 price) external nonReentrant {
        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "Not the owner");
        require(nft.isApprovedForAll(msg.sender, address(this)) || nft.getApproved(tokenId) == address(this), "Marketplace not approved");
        require(price > 0, "Price must be greater than zero");

        listings[nftContract][tokenId] = Listing(msg.sender, price);

        emit CarListed(nftContract, tokenId, msg.sender, price);
    }

    function buyCar(address nftContract, uint256 tokenId) external nonReentrant {
        Listing memory listing = listings[nftContract][tokenId];
        require(listing.price > 0, "Car not listed");

        // Checks-Effects-Interactions pattern
        delete listings[nftContract][tokenId];

        // Transferir pagamento do comprador para o vendedor
        require(paymentToken.transferFrom(msg.sender, listing.seller, listing.price), "Payment transfer failed");

        // Transferir NFT do vendedor para o comprador
        IERC721(nftContract).safeTransferFrom(listing.seller, msg.sender, tokenId);

        emit CarSold(nftContract, tokenId, listing.seller, msg.sender, listing.price);
    }

    function cancelListing(address nftContract, uint256 tokenId) external nonReentrant {
        Listing memory listing = listings[nftContract][tokenId];
        require(listing.seller == msg.sender, "Not the seller");

        delete listings[nftContract][tokenId];

        emit ListingCancelled(nftContract, tokenId, msg.sender);
    }
}
