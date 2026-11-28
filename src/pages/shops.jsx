import React, { useState, useEffect } from 'react';
import {
    Search, MapPin, Phone, Store, Navigation, Sparkles, X,
    Filter, Map as MapIcon, Clock, RefreshCw, Plus, AlertCircle, ExternalLink
} from 'lucide-react';
import { cn } from '../lib/utils';
import { apiFetch } from '../lib/api-config';
import { useAuth } from '../context/auth-context';
import SearchBarWithAutocomplete from '../components/search-bar-autocomplete.jsx';

const ShopsPage = () => {
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [cityQuery, setCityQuery] = useState('');
    const [radiusKm, setRadiusKm] = useState(25);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [sortBy, setSortBy] = useState('Distance'); // Distance, Name
    const [shopsData, setShopsData] = useState([]);
    const [status, setStatus] = useState('locating'); // locating, loading, ready, error
    const [errorMsg, setErrorMsg] = useState('');
    const [centerInfo, setCenterInfo] = useState({ lat: null, lon: null, label: '' });
    const [fetchedAt, setFetchedAt] = useState('');

    // Register Shop Modal
    const [showAddModal, setShowAddModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [newShop, setNewShop] = useState({
        name: '',
        category: 'Seeds & Fertilizers',
        location: '',
        phone: '',
        products: '',
        hours: '8:00 AM - 8:00 PM'
    });

    const categories = [
        'All',
        'Seeds & Fertilizers',
        'Equipment & Tools',
        'Organic Inputs',
        'Irrigation',
        'Animal Feed',
        'Pesticides',
        'General Store'
    ];

    const fetchLiveShops = async ({ lat, lon, q, radius = radiusKm } = {}) => {
        setStatus('loading');
        setErrorMsg('');
        try {
            const params = new URLSearchParams();
            if (q && q.trim()) {
                params.set('q', q.trim());
            } else if (lat !== undefined && lon !== undefined && lat !== null && lon !== null) {
                params.set('lat', String(lat));
                params.set('lon', String(lon));
            }
            params.set('radius', String(radius * 1000));

            const res = await apiFetch(`/api/shops?${params.toString()}`);
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || 'Failed to load nearby agriculture shops');
            }

            setShopsData(Array.isArray(data.shops) ? data.shops : []);
            if (data.center) setCenterInfo(data.center);
            setFetchedAt(data.fetchedAt || new Date().toISOString());
            setStatus('ready');
        } catch (err) {
            console.error('Shops fetch error:', err);
            setShopsData([]);
            setErrorMsg(err.message || 'Could not reach nearby shops service');
            setStatus('error');
        }
    };

    const detectAndLoad = (customRadius = radiusKm) => {
        setStatus('locating');
        if (!navigator.geolocation) {
            fetchLiveShops({ q: 'New Delhi, India', radius: customRadius });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                fetchLiveShops({
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude,
                    radius: customRadius
                });
            },
            () => {
                // Fallback to regional search if GPS denied
                fetchLiveShops({ q: 'New Delhi, India', radius: customRadius });
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    };

    useEffect(() => {
        detectAndLoad(25);
    }, []);

    const handleCitySearch = (e) => {
        e.preventDefault();
        if (!cityQuery.trim()) return;
        fetchLiveShops({ q: cityQuery.trim(), radius: radiusKm });
    };

    const handleRadiusChange = (newRadius) => {
        setRadiusKm(newRadius);
        if (cityQuery.trim()) {
            fetchLiveShops({ q: cityQuery.trim(), radius: newRadius });
        } else if (centerInfo.lat !== null && centerInfo.lon !== null) {
            fetchLiveShops({ lat: centerInfo.lat, lon: centerInfo.lon, radius: newRadius });
        } else {
            detectAndLoad(newRadius);
        }
    };

    const handleRegisterShop = async (e) => {
        e.preventDefault();
        if (!user) {
            alert('Please login to register an agriculture shop.');
            return;
        }
        if (!newShop.name.trim() || !newShop.location.trim()) {
            alert('Shop name and location are required.');
            return;
        }
        setSubmitting(true);
        try {
            const payload = {
                name: newShop.name.trim(),
                category: newShop.category,
                location: newShop.location.trim(),
                phone: newShop.phone.trim(),
                hours: newShop.hours.trim() || 'Hours not listed',
                products: newShop.products.split(',').map(p => p.trim()).filter(Boolean),
                lat: centerInfo.lat,
                lng: centerInfo.lon
            };
            const res = await apiFetch('/api/shops', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to register shop');

            setShowAddModal(false);
            setNewShop({ name: '', category: 'Seeds & Fertilizers', location: '', phone: '', products: '', hours: '8:00 AM - 8:00 PM' });
            alert('Shop added to the AgriQion Directory!');
            if (centerInfo.lat !== null && centerInfo.lon !== null) {
                fetchLiveShops({ lat: centerInfo.lat, lon: centerInfo.lon, radius: radiusKm });
            }
        } catch (err) {
            alert(err.message || 'Failed to register shop.');
        } finally {
            setSubmitting(false);
        }
    };

    // Filtering and sorting
    const filteredAndSortedShops = shopsData
        .filter(shop => {
            const q = searchQuery.toLowerCase();
            const matchesSearch = !q ||
                (shop.name || '').toLowerCase().includes(q) ||
                (shop.category || '').toLowerCase().includes(q) ||
                (shop.location || '').toLowerCase().includes(q) ||
                (shop.products || []).some(p => p.toLowerCase().includes(q));
            const matchesCategory = selectedCategory === 'All' || shop.category === selectedCategory;
            return matchesSearch && matchesCategory;
        })
        .sort((a, b) => {
            if (sortBy === 'Distance') return (a.distanceNum ?? 9999) - (b.distanceNum ?? 9999);
            if (sortBy === 'Name') return (a.name || '').localeCompare(b.name || '');
            return 0;
        });

    const getSuggestions = () => {
        if (searchQuery.length < 2) return [];
        const suggestions = new Set();
        shopsData.forEach(shop => {
            if ((shop.name || '').toLowerCase().includes(searchQuery.toLowerCase())) {
                suggestions.add(shop.name);
            }
            (shop.products || []).forEach(product => {
                if (product.toLowerCase().includes(searchQuery.toLowerCase())) {
                    suggestions.add(product);
                }
            });
        });
        return Array.from(suggestions).slice(0, 5);
    };

    const suggestions = getSuggestions();

    const handleCall = (phone) => {
        window.location.href = `tel:${phone}`;
    };

    const handleDirections = (lat, lng, name) => {
        if (lat && lng) {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
        } else {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`, '_blank');
        }
    };

    const openInteractiveMap = () => {
        const query = encodeURIComponent('agriculture seeds fertilizer equipment shop');
        if (centerInfo.lat !== null && centerInfo.lon !== null) {
            window.open(`https://www.google.com/maps/search/${query}/@${centerInfo.lat},${centerInfo.lon},12z`, '_blank');
        } else {
            window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
        }
    };

    return (
        <div className="max-w-7xl mx-auto py-6 space-y-8">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-nature-100 rounded-2xl">
                        <Store className="h-8 w-8 text-nature-700" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-nature-900">Agriculture Shops</h1>
                        <p className="text-gray-600 text-sm">
                            {centerInfo.label
                                ? `Live stores within ${radiusKm} km of ${centerInfo.label}`
                                : 'Find nearest real seeds, fertilizers, and equipment stores'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={() => detectAndLoad(radiusKm)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-nature-400 text-gray-700 rounded-xl text-sm font-bold shadow-sm transition-all"
                    >
                        <MapPin className="h-4 w-4 text-nature-600" />
                        Use GPS
                    </button>

                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
                        <span className="text-xs font-bold text-gray-400 uppercase">Radius</span>
                        <select
                            value={radiusKm}
                            onChange={(e) => handleRadiusChange(Number(e.target.value))}
                            className="text-sm font-bold text-gray-700 focus:outline-none bg-transparent"
                        >
                            <option value={10}>10 km</option>
                            <option value={25}>25 km</option>
                            <option value={50}>50 km</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
                        <Filter className="h-4 w-4 text-gray-400" />
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="text-sm font-bold text-gray-700 focus:outline-none bg-transparent"
                        >
                            <option value="Distance">Nearby First</option>
                            <option value="Name">Alphabetical</option>
                        </select>
                    </div>

                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-nature-700 hover:bg-nature-800 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        List Your Shop
                    </button>
                </div>
            </div>

            {/* Location & Product Search Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form onSubmit={handleCitySearch} className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-gray-200 shadow-sm">
                    <MapPin className="h-5 w-5 text-nature-600 ml-2 shrink-0" />
                    <input
                        type="text"
                        value={cityQuery}
                        onChange={(e) => setCityQuery(e.target.value)}
                        placeholder="Search by city, town, or district (e.g. Pune, Ludhiana, Nashik)..."
                        className="flex-1 text-sm font-medium text-gray-800 outline-none bg-transparent px-1"
                    />
                    <button
                        type="submit"
                        className="px-4 py-2 bg-nature-700 hover:bg-nature-800 text-white rounded-xl text-sm font-bold transition-colors"
                    >
                        Find Area
                    </button>
                </form>

                <SearchBarWithAutocomplete
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Filter results by shop name, address, or product..."
                    suggestions={suggestions}
                    className="shadow-sm"
                />
            </div>

            {/* Category Filter */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider ml-1">Shop Categories</h3>
                    {fetchedAt && status === 'ready' && (
                        <span className="text-xs text-gray-400">
                            {filteredAndSortedShops.length} stores found nearby
                        </span>
                    )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                    {categories.map((category) => (
                        <button
                            key={category}
                            onClick={() => setSelectedCategory(category)}
                            className={cn(
                                "px-6 py-3 rounded-2xl text-sm font-bold whitespace-nowrap transition-all border",
                                selectedCategory === category
                                    ? "bg-nature-700 border-nature-700 text-white shadow-lg scale-105"
                                    : "bg-white border-gray-200 text-gray-600 hover:border-nature-300 hover:bg-nature-50"
                            )}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {/* Loading / Locating States */}
            {(status === 'locating' || status === 'loading') && (
                <div className="py-20 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
                    <RefreshCw className="h-10 w-10 text-nature-600 mx-auto mb-3 animate-spin" />
                    <p className="text-gray-700 font-bold">
                        {status === 'locating' ? 'Detecting your GPS location...' : 'Searching live agriculture stores nearby...'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Checking nearby agriculture stores...</p>
                </div>
            )}

            {/* Error State */}
            {status === 'error' && (
                <div className="py-16 px-6 text-center bg-white rounded-3xl border border-amber-200 space-y-3">
                    <AlertCircle className="h-12 w-12 text-amber-500 mx-auto" />
                    <h3 className="text-xl font-bold text-gray-900">Unable to load live shop data</h3>
                    <p className="text-sm text-gray-500 max-w-md mx-auto">{errorMsg}</p>
                    <div className="flex justify-center gap-3 pt-2">
                        <button
                            onClick={() => detectAndLoad(radiusKm)}
                            className="px-5 py-2.5 bg-nature-700 text-white rounded-xl font-bold text-sm hover:bg-nature-800 inline-flex items-center gap-2"
                        >
                            <RefreshCw className="h-4 w-4" /> Retry
                        </button>
                        <button
                            onClick={openInteractiveMap}
                            className="px-5 py-2.5 bg-gray-100 text-gray-800 rounded-xl font-bold text-sm hover:bg-gray-200 inline-flex items-center gap-2"
                        >
                            <ExternalLink className="h-4 w-4" /> Search on Google Maps
                        </button>
                    </div>
                </div>
            )}

            {/* Shops Grid */}
            {status === 'ready' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredAndSortedShops.length > 0 ? (
                        filteredAndSortedShops.map((shop, index) => (
                            <div
                                key={shop.id}
                                className={cn(
                                    "group bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-6 hover:shadow-xl transition-all duration-300 relative overflow-hidden",
                                    index === 0 && sortBy === 'Distance' && searchQuery === '' && "border-nature-300 ring-1 ring-nature-100"
                                )}
                            >
                                {index === 0 && sortBy === 'Distance' && (
                                    <div className="absolute top-0 right-0 bg-nature-600 text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                                        <Sparkles className="h-3 w-3" />
                                        Nearest
                                    </div>
                                )}

                                <div className="flex-shrink-0">
                                    <div className="w-20 h-20 bg-gradient-to-br from-nature-50 to-green-100 rounded-3xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 shadow-inner">
                                        <Store className="h-10 w-10 text-nature-700" />
                                    </div>
                                    <div className="mt-2 text-center">
                                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-nature-50 text-nature-700">
                                            {shop.source === 'AgriQion Directory' ? 'Verified' : 'Nearby'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="mb-2 pr-14">
                                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-nature-700 transition-colors truncate">{shop.name}</h3>
                                        <span className="inline-block mt-1 px-2.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-[10px] font-bold">
                                            {shop.category}
                                        </span>
                                    </div>

                                    <div className="space-y-1.5 mb-4">
                                        <div className="flex items-start gap-2 text-sm text-gray-600">
                                            <MapPin className="h-4 w-4 text-nature-600 mt-0.5 shrink-0" />
                                            <span>
                                                <span className="font-bold text-nature-700">{shop.distance}</span>
                                                {shop.location ? ` • ${shop.location}` : ''}
                                            </span>
                                        </div>
                                        {shop.hours && (
                                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                                <Clock className="h-4 w-4 text-gray-400 shrink-0" />
                                                <span>{shop.hours}</span>
                                            </div>
                                        )}
                                    </div>

                                    {shop.products && shop.products.length > 0 && (
                                        <div className="mb-5 flex flex-wrap gap-1.5">
                                            {shop.products.slice(0, 4).map((product, pIndex) => (
                                                <span key={pIndex} className="px-2 py-1 bg-gray-50 text-gray-600 rounded-lg text-[10px] font-medium border border-gray-100">
                                                    {product}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex gap-3">
                                        {shop.phone ? (
                                            <button
                                                onClick={() => handleCall(shop.phone)}
                                                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-nature-700 text-white rounded-2xl font-bold text-sm hover:bg-nature-800 transition-all shadow-sm"
                                            >
                                                <Phone className="h-4 w-4" />
                                                Call Store
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name} ${shop.location || ''}`)}`, '_blank')}
                                                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 text-gray-700 rounded-2xl font-bold text-sm hover:bg-gray-200 transition-all"
                                            >
                                                <ExternalLink className="h-4 w-4" />
                                                View Info
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleDirections(shop.lat, shop.lng, shop.name)}
                                            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white border-2 border-nature-700 text-nature-700 rounded-2xl font-bold text-sm hover:bg-nature-50 transition-all"
                                        >
                                            <Navigation className="h-4 w-4" />
                                            Directions
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full py-20 px-6 text-center bg-white rounded-3xl border-2 border-dashed border-gray-200 space-y-3">
                            <Store className="h-12 w-12 text-gray-300 mx-auto" />
                            <h3 className="text-xl font-bold text-gray-900">No mapped agriculture shops found here</h3>
                            <p className="text-gray-500 text-sm max-w-md mx-auto">
                                Try expanding the radius to 50 km, searching a nearby district town, or listing a local store you know.
                            </p>
                            <div className="flex flex-wrap justify-center gap-3 pt-2">
                                {radiusKm < 50 && (
                                    <button
                                        onClick={() => handleRadiusChange(50)}
                                        className="px-6 py-2.5 bg-nature-700 text-white rounded-xl font-bold text-sm hover:bg-nature-800"
                                    >
                                        Expand to 50 km
                                    </button>
                                )}
                                <button
                                    onClick={() => setShowAddModal(true)}
                                    className="px-6 py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700"
                                >
                                    + Add a Local Shop
                                </button>
                                <button
                                    onClick={openInteractiveMap}
                                    className="px-6 py-2.5 bg-gray-100 text-gray-800 rounded-xl font-bold text-sm hover:bg-gray-200"
                                >
                                    Search Google Maps
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Interactive Map Banner */}
            <div className="bg-gradient-to-br from-nature-600 to-green-700 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute right-0 top-0 opacity-10 scale-150">
                    <MapIcon className="w-64 h-64" />
                </div>
                <div className="relative z-10 max-w-lg">
                    <h2 className="text-3xl font-bold mb-4">View All Shops on Map</h2>
                    <p className="text-green-100 text-lg mb-6">
                        Explore agricultural suppliers around {centerInfo.label || 'your location'} on Google Maps and get turn-by-turn directions.
                    </p>
                    <button
                        onClick={openInteractiveMap}
                        className="px-8 py-4 bg-white text-nature-700 rounded-2xl font-bold hover:bg-green-50 transition-all shadow-xl flex items-center gap-2 active:scale-95"
                    >
                        <MapIcon className="h-5 w-5" />
                        Open Interactive Map
                    </button>
                </div>
            </div>

            {/* List Your Shop Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-xl font-bold text-gray-900">Register Agriculture Shop</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                                <X className="h-5 w-5 text-gray-500" />
                            </button>
                        </div>
                        <form onSubmit={handleRegisterShop} className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={newShop.name}
                                    onChange={e => setNewShop(prev => ({ ...prev, name: e.target.value }))}
                                    placeholder="e.g. Kisan Beej Bhandar"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    value={newShop.category}
                                    onChange={e => setNewShop(prev => ({ ...prev, category: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                >
                                    {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address / Town *</label>
                                <input
                                    type="text"
                                    required
                                    value={newShop.location}
                                    onChange={e => setNewShop(prev => ({ ...prev, location: e.target.value }))}
                                    placeholder="Market Road, District, State"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                    <input
                                        type="tel"
                                        value={newShop.phone}
                                        onChange={e => setNewShop(prev => ({ ...prev, phone: e.target.value }))}
                                        placeholder="+91 98765 43210"
                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                                    <input
                                        type="text"
                                        value={newShop.hours}
                                        onChange={e => setNewShop(prev => ({ ...prev, hours: e.target.value }))}
                                        placeholder="8 AM - 8 PM"
                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Products (comma-separated)</label>
                                <input
                                    type="text"
                                    value={newShop.products}
                                    onChange={e => setNewShop(prev => ({ ...prev, products: e.target.value }))}
                                    placeholder="Wheat Seeds, Urea, DAP, Sprayers"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2.5 bg-nature-700 text-white rounded-lg text-sm font-bold hover:bg-nature-800 disabled:opacity-50"
                                >
                                    {submitting ? 'Saving...' : 'Save Shop'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ShopsPage;
