import React, { useEffect, useState } from 'react';
import { getProvider, getContract, CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI } from '../utils/ethereum';
import { ethers } from 'ethers';

function Home() {
    const [stats, setStats] = useState({
        totalSold: 0,
        totalVolume: "0",
        activeListings: 0
    });
    const [recentSales, setRecentSales] = useState([]);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        const provider = getProvider();
        if (!provider) return;

        try {
            const marketplace = await getContract(CAR_MARKETPLACE_ADDRESS, CAR_MARKETPLACE_ABI, provider);

            // Fetch past events
            // Note: In production with many events, use a graph indexer. For demo, querying logs is fine if few.
            // But standard providers might limit block range.
            // We will try to get all events from block 0 (or recent)

            const soldFilter = marketplace.filters.CarSold();
            const listedFilter = marketplace.filters.CarListed();
            const cancelledFilter = marketplace.filters.ListingCancelled();

            // Assuming a testnet/local environment where we can query from block 0
            const soldEvents = await marketplace.queryFilter(soldFilter);
            const listedEvents = await marketplace.queryFilter(listedFilter);
            const cancelledEvents = await marketplace.queryFilter(cancelledFilter);

            const totalSold = soldEvents.length;

            let volume = BigInt(0);
            soldEvents.forEach(e => {
                // e.args[4] is price
                volume += e.args[4];
            });

            // Calculate active listings: Listed - Sold - Cancelled (simplified logic by tokenId)
            // Real implementation needs to track status per ID. 
            // Simplified: Just show number of listed events minus sold/cancelled is roughly count if no relisting.
            // Better: check current listings from contract mapping? Contract mapping isn't enumerable easily unless we try valid IDs.
            // Let's just use the event math for "Active Listings" estimation or just show "Total Listed"

            // Let's try to be more accurate:
            // Track state of each tokenId
            const carStatus = {}; // tokenId -> 'listed', 'sold', 'cancelled'

            listedEvents.forEach(e => {
                const id = e.args[1].toString();
                carStatus[id] = 'listed';
            });

            cancelledEvents.forEach(e => {
                const id = e.args[1].toString();
                carStatus[id] = 'cancelled';
            });

            soldEvents.forEach(e => {
                const id = e.args[1].toString();
                carStatus[id] = 'sold';
            });

            let activeCount = 0;
            Object.values(carStatus).forEach(status => {
                if (status === 'listed') activeCount++;
            });

            setStats({
                totalSold,
                totalVolume: ethers.formatUnits(volume, 18), // Assuming 18 decimals for stablecoin
                activeListings: activeCount
            });

            console.log('Stats loaded', { totalSold, volume, activeCount });

        } catch (error) {
            console.error("Error fetching stats:", error);
        }
    };

    return (
        <div>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem', background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Marketplace Overview
            </h1>

            <div className="grid">
                <div className="card stat-card">
                    <div className="stat-value">{stats.activeListings}</div>
                    <div className="stat-label">Cars Available</div>
                </div>

                <div className="card stat-card">
                    <div className="stat-value">{stats.totalSold}</div>
                    <div className="stat-label">Cars Sold</div>
                </div>

                <div className="card stat-card">
                    <div className="stat-value">${stats.totalVolume}</div>
                    <div className="stat-label">Total Volume (Est)</div>
                </div>
            </div>

            <div style={{ marginTop: '4rem' }}>
                <h2 className="card-title">Welcome to the Future of Car Sales</h2>
                <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                    Buy and sell cars instantly using stablecoins.
                    Ownership is transferred atomically on the blockchain.
                </p>
            </div>
        </div>
    );
}

export default Home;
