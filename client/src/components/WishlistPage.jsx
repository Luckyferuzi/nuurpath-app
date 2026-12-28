import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';

const WishlistPage = () => {
    const [wishlistItems, setWishlistItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchWishlist();
    }, []);

    const fetchWishlist = async () => {
        try {
            const res = await axios.get(`/wishlist`);
            setWishlistItems(res.data);
            setLoading(false);
        } catch (err) {
            console.error('Error fetching wishlist:', err);
            setError('Something went wrong while loading your saved packages. Please try again.');
            setLoading(false);
        }
    };

    const removeFromWishlist = async (packageId) => {
        try {
            await axios.post(`/wishlist/${packageId}`);
            setWishlistItems((prev) => prev.filter((item) => item.packageId !== packageId));
        } catch (err) {
            console.error('Error removing from wishlist:', err);
        }
    };

    const clearWishlist = async () => {
        if (!window.confirm('Are you sure you want to clear your saved packages?')) return;

        try {
            await axios.delete(`/wishlist`);
            setWishlistItems([]);
        } catch (err) {
            console.error('Error clearing wishlist:', err);
            setError('Unable to clear your saved packages right now. Please try again.');
        }
    };

    if (loading) return <div className="text-center p-10">Loading your saved packages...</div>;
    if (error) return <div className="text-center p-10 text-red-500">{error}</div>;

    return (
        <div className="min-h-[calc(100vh-80px)] bg-[#F7F8F6] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap justify-between items-center mb-8 border-b border-[#E4E8E5] pb-5 gap-4">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7422] mb-1">Traveler Account</p>
                    <h2 className="font-display text-3xl font-semibold text-[#081B26]">Saved Packages</h2>
                </div>
                {wishlistItems.length > 0 && (
                    <button onClick={clearWishlist} className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition-colors">
                        Clear Saved Packages
                    </button>
                )}
            </div>

            {wishlistItems.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E4E8E5]">
                    <p className="text-[#4A5A53] mb-4">You have not saved any packages yet.</p>
                    <Link to="/packages" className="inline-block bg-[#081B26] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#0D2B3E] transition-colors">
                        Explore Packages
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlistItems.map((item) => {
                        const pkg = item.package;
                        if (!pkg) return null;

                        return (
                            <div key={item.id} className="border border-[#E4E8E5] rounded-2xl shadow-sm overflow-hidden bg-white relative group">
                                <div className="p-6 flex flex-col h-full">
                                    <button
                                        onClick={() => removeFromWishlist(pkg.id)}
                                        className="absolute top-4 right-4 z-10 bg-white/90 p-2 rounded-full border border-[#E4E8E5] hover:bg-white transition-all text-red-500"
                                        title="Remove saved package"
                                    >
                                        <span className="text-lg leading-none">{'\u2665'}</span>
                                    </button>
                                    <h3 className="font-display text-2xl font-semibold mb-3 text-[#081B26] pr-8">{pkg.title}</h3>
                                    <p className="text-sm text-[#4A5A53] mb-6 grow line-clamp-3">{pkg.description}</p>
                                    <div className="mt-auto pt-4 border-t border-[#E4E8E5] flex justify-between items-center">
                                        <span className="text-[#0B5D3B] font-semibold text-xl">
                                            {typeof pkg.price === 'number' ? `$${pkg.price.toLocaleString()}` : pkg.price}
                                        </span>
                                        <Link to={`/packages/${pkg.id}`} className="bg-[#081B26] text-white px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#0D2B3E]">
                                            View Package
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
        </div>
    );
};

export default WishlistPage;
