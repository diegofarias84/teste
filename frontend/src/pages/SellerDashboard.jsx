import React, { useEffect, useState, useContext } from 'react';
import { getSigner, getContract, CAR_NFT_ADDRESS, CAR_NFT_ABI, CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI } from '../utils/ethereum';
import { ethers } from 'ethers';
import { WalletContext } from '../App';

function SellerDashboard() {
    const { account } = useContext(WalletContext);
    const [myCars, setMyCars] = useState([]);
    const [loading, setLoading] = useState(false);
    const [listingPrice, setListingPrice] = useState("");
    const [selectedCar, setSelectedCar] = useState(null);

    useEffect(() => {
        if (account) {
            fetchMyCars();
        }
    }, [account]);

    const fetchMyCars = async () => {
        const signer = await getSigner();
        if (!signer) return;

        try {
            const carNFT = await getContract(CAR_NFT_ADDRESS, CAR_NFT_ABI, signer);
            const balance = await carNFT.balanceOf(account);

            const cars = [];
            for (let i = 0; i < balance; i++) {
                const tokenId = await carNFT.tokenOfOwnerByIndex(account, i);
                cars.push(tokenId.toString());
            }
            setMyCars(cars);
        } catch (err) {
            console.error("Error fetching my cars:", err);
        }
    };

    const mintCar = async () => {
        if (!account) return alert("Connect wallet!");
        try {
            setLoading(true);
            const signer = await getSigner();
            const carNFT = await getContract(CAR_NFT_ADDRESS, CAR_NFT_ABI, signer);

            const tx = await carNFT.mint(account);
            await tx.wait();

            alert("Car minted successfully!");
            fetchMyCars();
        } catch (err) {
            console.error("Error minting car:", err);
            alert("Error minting car: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    const listCar = async () => {
        if (!selectedCar || !listingPrice) return alert("Select a car and set a price");

        try {
            setLoading(true);
            const signer = await getSigner();
            const carNFT = await getContract(CAR_NFT_ADDRESS, CAR_NFT_ABI, signer);
            const marketplace = await getContract(CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI, signer);

            const priceWei = ethers.parseUnits(listingPrice, 18); // Assuming 18 decimals

            // Approve
            const isApproved = await carNFT.isApprovedForAll(account, CAR_MARKETPLACE_ADDRESS);
            if (!isApproved) {
                const txApprove = await carNFT.setApprovalForAll(CAR_MARKETPLACE_ADDRESS, true);
                await txApprove.wait();
            }

            // List
            const txList = await marketplace.listCar(CAR_NFT_ADDRESS, selectedCar, priceWei);
            await txList.wait();

            alert("Car listed successfully!");
            // TODO: could refresh list and remove the listed item if we check marketplace status too
            // simplifying
            setListingPrice("");
            setSelectedCar(null);
        } catch (err) {
            console.error("Error listing car:", err);
            alert("Error listing car: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (!account) return <div className="stat-card"><p>Please connect your wallet to view dashboard.</p></div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 className="logo">Seller Dashboard</h1>
                <button className="btn-primary" onClick={mintCar} disabled={loading}>
                    {loading ? 'Processing...' : 'Mint New Car'}
                </button>
            </div>

            <div className="grid" style={{ marginBottom: '2rem' }}>
                <div className="card">
                    <h2 className="card-title">List a Car</h2>
                    <div className="form-group">
                        <label className="label">Select Car ID</label>
                        <select
                            className="input"
                            value={selectedCar || ""}
                            onChange={(e) => setSelectedCar(e.target.value)}
                        >
                            <option value="">-- Select a Car --</option>
                            {myCars.map(id => (
                                <option key={id} value={id}>Car #{id}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="label">Price (mUSD)</label>
                        <input
                            type="number"
                            className="input"
                            placeholder="100"
                            value={listingPrice}
                            onChange={(e) => setListingPrice(e.target.value)}
                        />
                    </div>
                    <button
                        className="btn-primary"
                        onClick={listCar}
                        disabled={loading || !selectedCar || !listingPrice}
                        style={{ width: '100%' }}
                    >
                        List for Sale
                    </button>
                </div>

                <div className="card" style={{ gridColumn: 'span 2' }}>
                    <h2 className="card-title">My Garage</h2>
                    {myCars.length === 0 ? (
                        <p className="label">You don't own any cars yet. Mint one!</p>
                    ) : (
                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                            {myCars.map(id => (
                                <div key={id} style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}>
                                    <div style={{ fontSize: '2rem', textAlign: 'center' }}>🚗</div>
                                    <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>#{id}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SellerDashboard;
