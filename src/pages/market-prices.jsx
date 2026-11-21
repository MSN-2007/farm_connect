import React, { useState, useEffect } from 'react';
import {
    ChevronDown, ArrowUpRight, ArrowRight, MapPin, Search,
    BarChart2, Navigation, Phone, ExternalLink, RefreshCw, AlertCircle
} from 'lucide-react';
import { smartFetch } from '../lib/api-config';

const MarketPricesPage = () => {
    const [selectedCrop, setSelectedCrop] = useState('Wheat');
    const [userLocation, setUserLocation] = useState(null);
    const [status, setStatus] = useState('locating'); // locating, loading_data, ready, error
    const [nearbyMarkets, setNearbyMarkets] = useState([]);
    const [marketMeta, setMarketMeta] = useState({ source: '', fetchedAt: '', reason: '' });
    const [district, setDistrict] = useState('');
    const [state, setState] = useState('');

    const crops = [
        'Wheat', 'Rice', 'Cotton', 'Maize', 'Tomato', 'Potato', 'Onion',
        'Soybean', 'Mustard', 'Groundnut', 'Chickpea', 'Turmeric'
    ];

    // 1. Get User Location & Reverse Geocode
    useEffect(() => {
        if (!navigator.geolocation) {
            useFallbackLocation();
            return;
        }

        const timeoutId = setTimeout(() => {
            console.warn("GPS Timeout - Using fallback");
            useFallbackLocation();
        }, 8000); // 8 second timeout

        function useFallbackLocation() {
            clearTimeout(timeoutId);
            if (status === 'ready') return; // Don't override if already loaded
            console.log("📍 Using fallback location: Zaheerabad");
            setUserLocation({ lat: 17.65, lng: 77.61 });
            setDistrict('Zaheerabad');
            setState('Telangana');
            fetchMarketData('Zaheerabad');
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                clearTimeout(timeoutId);
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                setStatus('loading_data');

                try {
                    const geoRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
                    const geoData = await geoRes.json();

                    const detectedDistrict = geoData.city || geoData.locality || 'Ludhiana';
                    const detectedState = geoData.principalSubdivision || 'Punjab';

                    setDistrict(detectedDistrict);
                    setState(detectedState);
                    fetchMarketData(detectedDistrict);
                } catch (e) {
                    useFallbackLocation();
                }
            },
            (err) => {
                useFallbackLocation();
            },
            { timeout: 10000 }
        );

        return () => clearTimeout(timeoutId);
    }, []);

    // 2. Fetch Market Data (real Agmarknet data via backend; no generated fallback)
    const fetchMarketData = async (dist) => {
        try {
            setStatus('loading_data');

            const data = await smartFetch('market', { district: dist, crop: selectedCrop });

            if (data && data.status === 'ok' && Array.isArray(data.prices) && data.prices.length > 0) {
                setNearbyMarkets(data.prices);
                setMarketMeta({ source: data.source, fetchedAt: data.fetchedAt, reason: '' });
                setStatus('ready');
            } else {
                setNearbyMarkets([]);
                setMarketMeta({
                    source: data?.source || '',
                    fetchedAt: data?.fetchedAt || '',
                    reason: data?.reason || 'No response from market data service'
                });
                setStatus('unavailable');
            }
        } catch (e) {
            console.error("Market data failed", e);
            setNearbyMarkets([]);
            setMarketMeta({ source: '', fetchedAt: '', reason: 'Could not reach the market data service' });
            setStatus('unavailable');
        }
    };

    // Refetch when crop changes
    useEffect(() => {
        if (status === 'ready' && district) {
            fetchMarketData(district);
        }
    }, [selectedCrop]);

    // Google Maps search for the mandi (Agmarknet gives no coordinates)
    const openDirections = (market) => {
        const query = encodeURIComponent(`${market.market}, ${market.district}, ${market.state}`);
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    };

    return (
        <div className="max-w-7xl mx-auto py-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-nature-900 mb-2">Smart Market Finder</h1>
                    <p className="text-gray-600 flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-nature-600" />
                        {status === 'locating' ? 'Locating you...' : `Markets near ${district}, ${state}`}
                    </p>
                </div>

                {/* Crop Selector */}
                <div className="bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-sm flex items-center gap-3">
                    <span className="text-gray-500 font-bold text-sm uppercase">Crop:</span>
                    <select
                        value={selectedCrop}
                        onChange={e => setSelectedCrop(e.target.value)}
                        className="font-black text-nature-800 bg-transparent outline-none cursor-pointer"
                    >
                        {crops.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            {/* Status States */}
            {status === 'locating' && (
                <div className="py-20 text-center bg-gray-50 rounded-3xl animate-pulse">
                    <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-bold">Triangulating your location via GPS...</p>
                </div>
            )}

            {status === 'loading_data' && (
                <div className="py-20 text-center bg-gray-50 rounded-3xl">
                    <RefreshCw className="h-12 w-12 text-nature-600 mx-auto mb-4 animate-spin" />
                    <p className="text-nature-700 font-bold">Fetching live {selectedCrop} prices from {district}...</p>
                </div>
            )}

            {(status === 'unavailable' || status === 'error') && (
                <div className="py-20 text-center bg-gray-50 rounded-3xl">
                    <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-700 font-bold">Live mandi prices are unavailable right now</p>
                    {marketMeta.reason && <p className="text-gray-500 text-sm mt-2">Reason: {marketMeta.reason}</p>}
                </div>
            )}

            {status === 'ready' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Best Price Card */}
                    <div className="lg:col-span-2 bg-gradient-to-br from-nature-800 to-green-900 rounded-[32px] p-8 text-white relative overflow-hidden shadow-2xl">
                        <div className="relative z-10">
                            <p className="text-nature-300 font-bold uppercase tracking-widest text-sm mb-1">Best Market Price</p>
                            <div className="flex items-baseline gap-2 mb-2">
                                <h2 className="text-6xl font-black">₹{Math.max(...nearbyMarkets.map(m => m.modalPrice)).toLocaleString()}</h2>
                                <span className="text-xl opacity-80">/ Quintal</span>
                            </div>
                            <p className="text-green-100 flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {nearbyMarkets.reduce((prev, curr) => prev.modalPrice > curr.modalPrice ? prev : curr).market}
                            </p>
                        </div>
                        <div className="absolute right-0 bottom-0 p-8 opacity-10">
                            <BarChart2 className="h-48 w-48" />
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm flex flex-col justify-center space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 font-bold">Average</span>
                            <span className="text-xl font-black text-gray-900">
                                ₹{Math.round(nearbyMarkets.reduce((s, m) => s + m.modalPrice, 0) / nearbyMarkets.length).toLocaleString()}
                            </span>
                        </div>
                        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-nature-500 w-3/4"></div>
                        </div>
                        <p className="text-xs text-gray-400 font-bold">
                            Based on {nearbyMarkets.length} active mandis in {district}
                        </p>
                    </div>

                    {/* List of Markets */}
                    <div className="lg:col-span-3 space-y-4">
                        <h3 className="text-xl font-black text-gray-900 ml-2">Nearby Mandis</h3>
                        <p className="text-xs text-gray-500 ml-2">
                            Source: {marketMeta.source} · Last fetched: {marketMeta.fetchedAt ? new Date(marketMeta.fetchedAt).toLocaleString() : '—'}
                        </p>
                        {nearbyMarkets.map((market, index) => (
                            <div key={`${market.market}-${market.variety}-${index}`} className="bg-white p-6 rounded-2xl border border-gray-100 hover:shadow-lg transition-all flex flex-col md:flex-row items-center justify-between gap-6 group">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h4 className="text-xl font-black text-gray-900 group-hover:text-nature-700 transition-colors">{market.market}</h4>
                                    </div>
                                    <p className="text-gray-500 font-bold text-sm flex items-center gap-1">
                                        <MapPin className="h-3 w-3" /> {market.district}, {market.state} · {market.variety} · {market.priceDate}
                                    </p>
                                </div>

                                <div className="text-right">
                                    <p className="text-2xl font-black text-gray-900">₹{market.modalPrice.toLocaleString()} <span className="text-xs font-bold text-gray-500">{market.unit}</span></p>
                                    <p className="text-xs font-bold text-gray-500">
                                        Min ₹{market.minPrice.toLocaleString()} · Max ₹{market.maxPrice.toLocaleString()}
                                    </p>
                                </div>

                                <button
                                    onClick={() => openDirections(market)}
                                    className="px-6 py-3 bg-nature-50 hover:bg-nature-100 text-nature-800 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors"
                                >
                                    <Navigation className="h-4 w-4" /> Get Directions
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MarketPricesPage;
