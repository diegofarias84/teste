import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { WalletContext } from '../App';

function Navbar() {
    const { account, connectWallet } = useContext(WalletContext);
    const location = useLocation();

    const isActive = (path) => location.pathname === path ? "nav-link active" : "nav-link";

    return (
        <nav className="navbar">
            <div className="container navbar-content">
                <Link to="/" className="logo">
                    CarMarket
                </Link>

                <div className="nav-links">
                    <Link to="/" className={isActive('/')}>Stats</Link>
                    <Link to="/marketplace" className={isActive('/marketplace')}>Buy Car</Link>
                    <Link to="/dashboard" className={isActive('/dashboard')}>Sell Car</Link>
                </div>

                <div>
                    {account ? (
                        <span className="wallet-badge">
                            {account.substring(0, 6)}...{account.substring(38)}
                        </span>
                    ) : (
                        <button
                            onClick={connectWallet}
                            className="btn-primary"
                        >
                            Connect Wallet
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
