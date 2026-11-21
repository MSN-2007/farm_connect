import React, { useState, useEffect } from 'react';
import { smartFetch } from '../lib/api-config';

const MarketPricesWidget = () => {
    const [prices, setPrices] = useState([]);
    const [unavailable, setUnavailable] = useState(false);

    // Real modal prices from the backend Agmarknet proxy; no generated values
    useEffect(() => {
        let cancelled = false;
        const loadPrices = async () => {
            try {
                const data = await smartFetch('market', { crop: 'Wheat' });
                if (cancelled) return;
                if (data && data.status === 'ok' && Array.isArray(data.prices) && data.prices.length > 0) {
                    setPrices(data.prices.slice(0, 3));
                    setUnavailable(false);
                } else {
                    setPrices([]);
                    setUnavailable(true);
                }
            } catch (e) {
                if (cancelled) return;
                setPrices([]);
                setUnavailable(true);
            }
        };

        loadPrices();
        return () => { cancelled = true; };
    }, []);

    return (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 h-full">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Today's Market Prices</h3>
            <div className="space-y-4">
                {unavailable && (
                    <p className="text-gray-500 text-sm">Unavailable</p>
                )}
                {prices.map((item, index) => (
                    <div key={`${item.market}-${index}`} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors px-2 -mx-2 rounded-lg">
                        <span className="font-medium text-gray-700">{item.commodity} · {item.market}</span>
                        <div className="flex items-center gap-4">
                            <span className="font-bold text-gray-900">₹{item.modalPrice.toLocaleString()}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MarketPricesWidget;
