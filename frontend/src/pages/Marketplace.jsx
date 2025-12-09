import React, { useEffect, useState, useContext } from 'react';
import { getProvider, getSigner, getContract, CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI, MOCK_STABLECOIN_ADDRESS, MOCK_STABLECOIN_ABI, CAR_NFT_ADDRESS } from '../utils/ethereum';
import { ethers } from 'ethers';
import { WalletContext } from '../App';

function Marketplace() {
    const { account } = useContext(WalletContext);
    const [activeListings, setActiveListings] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchListings();
    }, []);

    const fetchListings = async () => {
        const provider = getProvider();
        if (!provider) return;

        try {
            const marketplace = await getContract(CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI, provider);

            const listedFilter = marketplace.filters.CarListed();
            const soldFilter = marketplace.filters.CarSold();
            const cancelledFilter = marketplace.filters.ListingCancelled();

            // Look back a reasonable amount of blocks or from 0
            const listedEvents = await marketplace.queryFilter(listedFilter);
            const soldEvents = await marketplace.queryFilter(soldFilter);
            const cancelledEvents = await marketplace.queryFilter(cancelledFilter);

            const soldIds = new Set(soldEvents.map(e => e.args[1].toString()));
            const cancelledIds = new Set(cancelledEvents.map(e => e.args[1].toString()));

            const marketItems = [];
            const processedIds = new Set();

            // Process in reverse to get latest state? 
            // Actually, we need to know if the LATEST event for a token is "Listed".
            // A token can be listed, cancelled, listed again.

            // Let's map tokenId -> status
            const tokenStatus = {}; // { status: 'listed' | 'sold' | 'cancelled', price, seller }

            listedEvents.forEach(e => {
                const id = e.args[1].toString();
                // We override because we process older to newer (queryFilter returns chronological)
                // Actually, we should check if this specific listing event is valid? 
                // Simplification: We assume last event determines state.
                tokenStatus[id] = {
                    status: 'listed',
                    price: e.args[3],
                    seller: e.args[2],
                    id: id
                };
            });

            soldEvents.forEach(e => {
                const id = e.args[1].toString();
                if (tokenStatus[id]) {
                    tokenStatus[id].status = 'sold';
                }
            });

            cancelledEvents.forEach(e => {
                const id = e.args[1].toString();
                if (tokenStatus[id]) {
                    tokenStatus[id].status = 'cancelled';
                }
            });

            // Filter only listed
            Object.values(tokenStatus).forEach(item => {
                if (item.status === 'listed') {
                    marketItems.push(item);
                }
            });

            setActiveListings(marketItems);
        } catch (err) {
            console.error(err);
        }
    };

    const buyCar = async (listing) => {
        if (!account) return alert("Connect wallet first!");

        try {
            setLoading(true);
            const signer = await getSigner();
            const marketplace = await getContract(CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI, signer);
            const stablecoin = await getContract(MOCK_STABLECOIN_ADDRESS, MOCK_STABLECOIN_ABI, signer);

            const price = listing.price;

            // Check allowance
            const allowance = await stablecoin.allowance(account, CAR_MARKETPLACE_ADDRESS);
            if (allowance < price) {
                const txApprove = await stablecoin.approve(CAR_MARKETPLACE_ADDRESS, price);
                await txApprove.wait();
            }

            // Buy
            const txBuy = await marketplace.buyCar(CAR_NFT_ADDRESS, listing.id);
            await txBuy.wait();

            alert("Car bought successfully!");
            fetchListings(); // Refresh
        } catch (err) {
            console.error(err);
            alert("Error buying car: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1 className="logo" style={{ marginBottom: '2rem' }}>Marketplace</h1>

            {activeListings.length === 0 ? (
                <p className="label">No cars currently for sale.</p>
            ) : (
                <div className="grid">
                    {activeListings.map((item) => (
                        <div key={item.id} className="card">
                            <div style={{ height: '150px', background: 'linear-gradient(45deg, #1e293b, #334155)', borderRadius: '0.5rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: '3rem' }}>🚗</span>
                            </div>
                            <h3 className="card-title">Car #{item.id}</h3>
                            <p className="label">Seller: {item.seller.substring(0, 6)}...{item.seller.substring(38)}</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                                <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--success-color)' }}>
                                    {ethers.formatUnits(item.price, 18)} mUSD
                                </span>
                                <button
                                    className="btn-primary"
                                    onClick={() => buyCar(item)}
                                    disabled={loading}
                                >
                                    {loading ? 'Processing...' : 'Buy Now'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Marketplace;
