import { ethers } from 'ethers';

// TODO: Replace with deployed contract addresses
export const CAR_NFT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
export const MOCK_STABLECOIN_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
export const CAR_MARKETPLACE_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

export const CAR_NFT_ABI = [
    "function mint(address to) public returns (uint256)",
    "function balanceOf(address owner) view returns (uint256)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
    "function approve(address to, uint256 tokenId) public",
    "function getApproved(uint256 tokenId) view returns (address)",
    "function setApprovalForAll(address operator, bool approved) public",
    "function isApprovedForAll(address owner, address operator) view returns (bool)"
];

export const MOCK_STABLECOIN_ABI = [
    "function mint(address to, uint256 amount) public",
    "function balanceOf(address account) view returns (uint256)",
    "function approve(address spender, uint256 value) public returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)"
];

export const CAR_MARKETPLACE_ABI = [
    "function listCar(address nftContract, uint256 tokenId, uint256 price) external",
    "function buyCar(address nftContract, uint256 tokenId) external",
    "function cancelListing(address nftContract, uint256 tokenId) external",
    "function listings(address nftContract, uint256 tokenId) view returns (address seller, uint256 price)",
    "event CarListed(address indexed nftContract, uint256 indexed tokenId, address indexed seller, uint256 price)",
    "event CarSold(address indexed nftContract, uint256 indexed tokenId, address seller, address buyer, uint256 price)",
    "event ListingCancelled(address indexed nftContract, uint256 indexed tokenId, address indexed seller)"
];

export const getProvider = () => {
    if (window.ethereum) {
        return new ethers.BrowserProvider(window.ethereum);
    }
    return null;
};

export const getSigner = async () => {
    const provider = getProvider();
    if (provider) {
        return await provider.getSigner();
    }
    return null;
};

export const getContract = async (address, abi, signerOrProvider) => {
    return new ethers.Contract(address, abi, signerOrProvider);
};
