import React, { useState, useEffect, useCallback } from 'react';
import {
    Cloud, Droplets, Wind, Sun, CloudRain, Gauge, Thermometer,
    Sprout, AlertCircle, WifiOff, Sunrise, Sunset, Waves, Info,
    CloudLightning, Compass, Zap, Search, MapPin, RefreshCw,
    CloudSun, Snowflake, CloudFog
} from 'lucide-react';
import { cn } from '../lib/utils';

const WMO_CODES = {
    0: { label: 'Clear Sky', type: 'clear' },
    1: { label: 'Mainly Clear', type: 'partly' },
    2: { label: 'Partly Cloudy', type: 'partly' },
    3: { label: 'Overcast', type: 'cloudy' },
    45: { label: 'Fog', type: 'fog' },
    48: { label: 'Rime Fog', type: 'fog' },
    51: { label: 'Light Drizzle', type: 'rain' },
    53: { label: 'Drizzle', type: 'rain' },
    55: { label: 'Dense Drizzle', type: 'rain' },
    61: { label: 'Light Rain', type: 'rain' },
    63: { label: 'Moderate Rain', type: 'rain' },
    65: { label: 'Heavy Rain', type: 'rain' },
    71: { label: 'Light Snow', type: 'snow' },
    73: { label: 'Snow', type: 'snow' },
    75: { label: 'Heavy Snow', type: 'snow' },
    80: { label: 'Rain Showers', type: 'rain' },
    81: { label: 'Heavy Showers', type: 'rain' },
    82: { label: 'Violent Showers', type: 'storm' },
    95: { label: 'Thunderstorm', type: 'storm' },
    96: { label: 'Thunderstorm + Hail', type: 'storm' },
    99: { label: 'Severe Thunderstorm', type: 'storm' }
};

const degToCompass = (deg = 0) => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(((deg % 360) / 45)) % 8];
};

const getAqiStatus = (aqi) => {
    if (aqi === null || aqi === undefined) return { label: 'Unavailable', color: 'gray' };
    if (aqi <= 50) return { label: 'Good', color: 'green' };
    if (aqi <= 100) return { label: 'Moderate', color: 'amber' };
    if (aqi <= 150) return { label: 'Sensitive', color: 'orange' };
    return { label: 'Unhealthy', color: 'red' };
};

const getUvStatus = (uv) => {
    if (uv < 3) return 'Low';
    if (uv < 6) return 'Moderate';
    if (uv < 8) return 'High';
    if (uv < 11) return 'Very High';
    return 'Extreme';
};

const WeatherIcon = ({ type, className }) => {
    switch (type) {
        case 'clear': return <Sun className={className} />;
        case 'partly': return <CloudSun className={className} />;
        case 'rain': return <CloudRain className={className} />;
        case 'storm': return <CloudLightning className={className} />;
        case 'snow': return <Snowflake className={className} />;
        case 'fog': return <CloudFog className={className} />;
        default: return <Cloud className={className} />;
    }
};

const WeatherPage = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSyncing, setIsSyncing] = useState(true);
    const [lastSynced, setLastSynced] = useState(null);
    const [syncError, setSyncError] = useState('');
    const [showDetailedLog, setShowDetailedLog] = useState(false);

    const [weather, setWeather] = useState(null);
    const [hourlyForecast, setHourlyForecast] = useState([]);
    const [dailyForecast, setDailyForecast] = useState([]);

    const [forecastRange, setForecastRange] = useState('7d'); // '24h' | '7d' | '14d'
    const [activeMetric, setActiveMetric] = useState('temp'); // 'temp' | 'rainfall' | 'wind' | 'humidity'
    const [hoveredIndex, setHoveredIndex] = useState(null);

    const fetchOpenMeteo = useCallback(async ({ lat, lon, cityLabel }) => {
        setIsSyncing(true);
        setSyncError('');
        try {
            let targetLat = lat;
            let targetLon = lon;
            let locationName = cityLabel;

            // Geocode city if name provided
            if (cityLabel && (targetLat === undefined || targetLon === undefined)) {
                const geoRes = await fetch(
                    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityLabel)}&count=1&language=en&format=json`
                );
                if (!geoRes.ok) throw new Error('City lookup failed');
                const geoJson = await geoRes.json();
                const hit = geoJson.results?.[0];
                if (!hit) throw new Error(`City "${cityLabel}" not found. Try a nearby town or district.`);
                targetLat = hit.latitude;
                targetLon = hit.longitude;
                locationName = [hit.name, hit.admin1].filter(Boolean).join(', ');
            }

            // Reverse geocode if we only have coordinates
            if (!locationName && targetLat !== undefined && targetLon !== undefined) {
                try {
                    const revRes = await fetch(
                        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${targetLat}&longitude=${targetLon}&localityLanguage=en`
                    );
                    if (revRes.ok) {
                        const rev = await revRes.json();
                        locationName = [rev.city || rev.locality, rev.principalSubdivision].filter(Boolean).join(', ');
                    }
                } catch {
                    // Fallback to coordinates label
                }
                if (!locationName) locationName = `${targetLat.toFixed(2)}°N, ${targetLon.toFixed(2)}°E`;
            }

            // Fetch real forecast + soil + solar + ET0 + AQI in parallel
            const forecastUrl =
                `https://api.open-meteo.com/v1/forecast?latitude=${targetLat}&longitude=${targetLon}` +
                `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m` +
                `&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,uv_index,shortwave_radiation,soil_temperature_0cm,soil_moisture_0_to_1cm` +
                `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration` +
                `&forecast_days=14&timezone=auto`;

            const aqiUrl =
                `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${targetLat}&longitude=${targetLon}` +
                `&current=us_aqi,pm2_5,pm10&timezone=auto`;

            const [wRes, aqiRes] = await Promise.all([
                fetch(forecastUrl),
                fetch(aqiUrl).catch(() => null)
            ]);

            if (!wRes.ok) throw new Error(`Weather API responded with HTTP ${wRes.status}`);
            const wData = await wRes.json();
            const aqiData = aqiRes && aqiRes.ok ? await aqiRes.json() : null;

            const cur = wData.current || {};
            const hr = wData.hourly || {};
            const dy = wData.daily || {};

            // Find current hour index in hourly array
            const nowIsoPrefix = (cur.time || '').slice(0, 13);
            let nowHourIdx = Array.isArray(hr.time) ? hr.time.findIndex(t => t.startsWith(nowIsoPrefix)) : 0;
            if (nowHourIdx < 0) nowHourIdx = 0;

            const wmo = WMO_CODES[cur.weather_code] || { label: 'Clear', type: 'partly' };
            const temp = Math.round(cur.temperature_2m ?? 0);
            const humidity = Math.round(cur.relative_humidity_2m ?? 0);
            const dewPoint = Math.round(temp - (100 - humidity) / 5);
            const soilMoistureRaw = hr.soil_moisture_0_to_1cm?.[nowHourIdx];
            const soilMoisturePct = Number.isFinite(soilMoistureRaw) ? Math.min(100, Math.round(soilMoistureRaw * 200)) : null;
            const soilTemp = hr.soil_temperature_0cm?.[nowHourIdx];
            const solarRad = hr.shortwave_radiation?.[nowHourIdx];
            const uvNow = hr.uv_index?.[nowHourIdx] ?? dy.uv_index_max?.[0] ?? 0;

            const currentSummary = {
                locationName,
                lat: targetLat,
                lon: targetLon,
                temp,
                feelsLike: Math.round(cur.apparent_temperature ?? temp),
                minTemp: Math.round(dy.temperature_2m_min?.[0] ?? temp - 4),
                maxTemp: Math.round(dy.temperature_2m_max?.[0] ?? temp + 4),
                condition: wmo.label,
                conditionType: wmo.type,
                humidity,
                dewPoint,
                windSpeed: Math.round(cur.wind_speed_10m ?? 0),
                windDeg: Math.round(cur.wind_direction_10m ?? 0),
                windDirection: degToCompass(cur.wind_direction_10m ?? 0),
                pressure: Math.round(cur.surface_pressure ?? 1013),
                cloudCover: Math.round(cur.cloud_cover ?? 0),
                precipProb: Math.round(dy.precipitation_probability_max?.[0] ?? 0),
                uvIndex: Number(uvNow.toFixed(1)),
                uvLevel: getUvStatus(uvNow),
                solarRadiation: Number.isFinite(solarRad) ? Math.round(solarRad) : 0,
                soilTemp: Number.isFinite(soilTemp) ? Number(soilTemp.toFixed(1)) : null,
                soilMoisture: soilMoisturePct,
                et0: Number.isFinite(dy.et0_fao_evapotranspiration?.[0]) ? Number(dy.et0_fao_evapotranspiration[0].toFixed(1)) : null,
                sunrise: dy.sunrise?.[0] ? new Date(dy.sunrise[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
                sunset: dy.sunset?.[0] ? new Date(dy.sunset[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
                aqi: aqiData?.current?.us_aqi ?? null,
                pm25: aqiData?.current?.pm2_5 ?? null
            };

            // Build 24-hour slice (every 2 hours = 12 crisp points)
            const next24 = [];
            for (let i = nowHourIdx; i < Math.min(nowHourIdx + 24, (hr.time || []).length); i += 2) {
                const dt = new Date(hr.time[i]);
                next24.push({
                    label: dt.toLocaleTimeString([], { hour: 'numeric', hour12: true }),
                    fullDate: dt.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }),
                    temp: Math.round(hr.temperature_2m?.[i] ?? 0),
                    rainfall: Number((hr.precipitation?.[i] ?? 0).toFixed(1)),
                    wind: Math.round(hr.wind_speed_10m?.[i] ?? 0),
                    humidity: Math.round(hr.relative_humidity_2m?.[i] ?? 0)
                });
            }

            // Build 14-day daily forecast
            const next14 = (dy.time || []).map((t, i) => {
                const dt = new Date(t + 'T12:00:00');
                const dayWmo = WMO_CODES[dy.weather_code?.[i]] || { label: 'Clear', type: 'partly' };
                const avgHum = hr.relative_humidity_2m
                    ? Math.round(
                        hr.relative_humidity_2m.slice(i * 24, (i + 1) * 24).reduce((a, b) => a + b, 0) /
                        Math.max(1, hr.relative_humidity_2m.slice(i * 24, (i + 1) * 24).length)
                    )
                    : humidity;
                return {
                    label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
                    fullDate: dt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
                    temp: Math.round(((dy.temperature_2m_max?.[i] ?? 0) + (dy.temperature_2m_min?.[i] ?? 0)) / 2),
                    minTemp: Math.round(dy.temperature_2m_min?.[i] ?? 0),
                    maxTemp: Math.round(dy.temperature_2m_max?.[i] ?? 0),
                    rainfall: Number((dy.precipitation_sum?.[i] ?? 0).toFixed(1)),
                    precipProb: Math.round(dy.precipitation_probability_max?.[i] ?? 0),
                    wind: Math.round(dy.wind_speed_10m_max?.[i] ?? 0),
                    humidity: avgHum,
                    et0: Number((dy.et0_fao_evapotranspiration?.[i] ?? 0).toFixed(1)),
                    condition: dayWmo.label,
                    conditionType: dayWmo.type
                };
            });

            setWeather(currentSummary);
            setHourlyForecast(next24);
            setDailyForecast(next14);
            const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            setLastSynced(nowStr);

            // Cache for offline use
            try {
                localStorage.setItem('farmconnect_weather_v2', JSON.stringify({
                    weather: currentSummary,
                    hourlyForecast: next24,
                    dailyForecast: next14,
                    savedAt: new Date().toLocaleString()
                }));
            } catch {}
        } catch (err) {
            console.error('Weather sync failed:', err);
            setSyncError(err.message || 'Unable to sync live weather right now.');
            // Load offline cache if available
            try {
                const cached = JSON.parse(localStorage.getItem('farmconnect_weather_v2') || 'null');
                if (cached?.weather) {
                    setWeather(cached.weather);
                    setHourlyForecast(cached.hourlyForecast || []);
                    setDailyForecast(cached.dailyForecast || []);
                    setLastSynced(`${cached.savedAt} (Offline Cache)`);
                }
            } catch {}
        } finally {
            setIsSyncing(false);
        }
    }, []);

    const syncByGPS = useCallback(() => {
        if (!navigator.geolocation) {
            fetchOpenMeteo({ cityLabel: 'New Delhi' });
            return;
        }
        setIsSyncing(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchOpenMeteo({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
            () => fetchOpenMeteo({ cityLabel: 'New Delhi' }),
            { enableHighAccuracy: true, timeout: 7000 }
        );
    }, [fetchOpenMeteo]);

    useEffect(() => {
        // Hydrate immediately from cache if present so UI is never blank, then live-sync
        try {
            const cached = JSON.parse(localStorage.getItem('farmconnect_weather_v2') || 'null');
            if (cached?.weather) {
                setWeather(cached.weather);
                setHourlyForecast(cached.hourlyForecast || []);
                setDailyForecast(cached.dailyForecast || []);
                setLastSynced(cached.savedAt);
            }
        } catch {}
        syncByGPS();
    }, [syncByGPS]);

    const handleCitySearch = (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        fetchOpenMeteo({ cityLabel: searchQuery.trim() });
    };

    // Active chart dataset
    const chartData = forecastRange === '24h'
        ? hourlyForecast
        : forecastRange === '7d'
            ? dailyForecast.slice(0, 7)
            : dailyForecast.slice(0, 14);

    const metricConfig = {
        temp: { label: 'Temperature', unit: '°C', color: '#ea580c', fill: 'rgba(234, 88, 12, 0.14)', badge: 'bg-orange-100 text-orange-700' },
        rainfall: { label: 'Rainfall', unit: ' mm', color: '#2563eb', fill: 'rgba(37, 99, 235, 0.16)', badge: 'bg-blue-100 text-blue-700' },
        wind: { label: 'Wind Speed', unit: ' km/h', color: '#0d9488', fill: 'rgba(13, 148, 136, 0.16)', badge: 'bg-teal-100 text-teal-700' },
        humidity: { label: 'Humidity', unit: '%', color: '#4f46e5', fill: 'rgba(79, 70, 229, 0.14)', badge: 'bg-indigo-100 text-indigo-700' }
    }[activeMetric];

    // Dynamic farming advisories from real telemetry
    const advisories = (() => {
        if (!weather) return [];
        const items = [];
        const upcomingRain = dailyForecast.slice(0, 3).reduce((sum, d) => sum + (d.rainfall || 0), 0);

        if (weather.windSpeed >= 18) {
            items.push({
                id: 'wind',
                tag: 'Spraying Alert',
                icon: Wind,
                tone: 'amber',
                message: `Wind is ${weather.windSpeed} km/h (${weather.windDirection}). Avoid pesticide/foliar spraying to prevent drift.`
            });
        } else {
            items.push({
                id: 'spray',
                tag: 'Spraying Window',
                icon: Sprout,
                tone: 'green',
                message: `Calm wind (${weather.windSpeed} km/h ${weather.windDirection}). Good conditions for foliar spray or fertilizer application.`
            });
        }

        if (upcomingRain >= 10) {
            items.push({
                id: 'rain',
                tag: 'Drainage & Rain',
                icon: CloudRain,
                tone: 'red',
                message: `${upcomingRain.toFixed(1)} mm rainfall forecast over the next 3 days. Clear drainage channels and pause irrigation.`
            });
        } else if (weather.soilMoisture !== null && weather.soilMoisture < 25) {
            items.push({
                id: 'irrig',
                tag: 'Irrigation Needed',
                icon: Droplets,
                tone: 'amber',
                message: `Topsoil moisture is low (${weather.soilMoisture}%) with ${weather.et0 ?? '—'} mm/day water loss. Schedule irrigation.`
            });
        } else if (weather.temp >= 36) {
            items.push({
                id: 'heat',
                tag: 'Heat Stress',
                icon: Sun,
                tone: 'amber',
                message: `High temperature (${weather.temp}°C, UV ${weather.uvIndex}). Irrigate early morning or late evening to minimize evaporation.`
            });
        } else {
            items.push({
                id: 'normal',
                tag: 'Field Conditions',
                icon: Droplets,
                tone: 'green',
                message: `Balanced conditions (${weather.temp}°C, ${weather.humidity}% humidity, ET₀ ${weather.et0 ?? '—'} mm/day). Normal farm schedule applies.`
            });
        }
        return items;
    })();

    const aqiInfo = getAqiStatus(weather?.aqi);

    // SVG Chart geometry
    const renderDynamicChart = () => {
        if (!chartData || chartData.length === 0) {
            return (
                <div className="h-64 flex flex-col items-center justify-center text-gray-400">
                    <Cloud className="h-10 w-10 mb-2 opacity-50" />
                    <p className="text-sm font-semibold">
                        {isSyncing ? 'Loading live forecast chart...' : 'No forecast data available'}
                    </p>
                </div>
            );
        }

        const values = chartData.map(d => Number(d[activeMetric]) || 0);
        const rawMax = Math.max(...values);
        const rawMin = Math.min(...values);
        const yMax = activeMetric === 'humidity'
            ? 100
            : activeMetric === 'rainfall'
                ? Math.max(10, Math.ceil(rawMax * 1.25))
                : Math.max(rawMax + 4, 10);
        const yMin = activeMetric === 'temp' ? Math.max(0, Math.floor(rawMin - 4)) : 0;
        const ySpan = Math.max(1, yMax - yMin);

        const W = 760;
        const H = 250;
        const padL = 44;
        const padR = 24;
        const padT = 28;
        const padB = 38;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const getX = (i) => chartData.length === 1 ? padL + plotW / 2 : padL + (i / (chartData.length - 1)) * plotW;
        const getY = (val) => padT + plotH - ((val - yMin) / ySpan) * plotH;

        const gridTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => {
            const v = Math.round(yMin + ratio * ySpan);
            return { v, y: getY(v) };
        });

        const linePoints = chartData.map((d, i) => `${getX(i)},${getY(Number(d[activeMetric]) || 0)}`).join(' ');
        const areaPath = `M ${getX(0)},${padT + plotH} ` +
            chartData.map((d, i) => `L ${getX(i)},${getY(Number(d[activeMetric]) || 0)}`).join(' ') +
            ` L ${getX(chartData.length - 1)},${padT + plotH} Z`;

        const isBar = activeMetric === 'rainfall';
        const barW = Math.max(14, Math.min(36, (plotW / chartData.length) * 0.55));

        return (
            <div className="w-full overflow-x-auto">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[540px] h-64 select-none">
                    {/* Horizontal Gridlines & Y-Axis Labels */}
                    {gridTicks.map((tick, idx) => (
                        <g key={idx}>
                            <line
                                x1={padL}
                                y1={tick.y}
                                x2={W - padR}
                                y2={tick.y}
                                stroke="#e5e7eb"
                                strokeDasharray="4 4"
                            />
                            <text
                                x={padL - 8}
                                y={tick.y + 4}
                                textAnchor="end"
                                className="fill-gray-400 text-[10px] font-semibold"
                            >
                                {tick.v}
                            </text>
                        </g>
                    ))}

                    {isBar ? (
                        chartData.map((d, i) => {
                            const val = Number(d[activeMetric]) || 0;
                            const x = getX(i) - barW / 2;
                            const y = getY(val);
                            const h = Math.max(2, padT + plotH - y);
                            const active = hoveredIndex === i;
                            return (
                                <g
                                    key={i}
                                    className="cursor-pointer"
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                >
                                    <rect
                                        x={x}
                                        y={y}
                                        width={barW}
                                        height={h}
                                        rx="6"
                                        fill={metricConfig.color}
                                        opacity={active ? 1 : 0.8}
                                    />
                                    <text
                                        x={getX(i)}
                                        y={y - 6}
                                        textAnchor="middle"
                                        className="fill-gray-700 text-[10px] font-bold"
                                    >
                                        {val > 0 ? `${val}` : ''}
                                    </text>
                                </g>
                            );
                        })
                    ) : (
                        <>
                            <path d={areaPath} fill={metricConfig.fill} />
                            <polyline
                                fill="none"
                                stroke={metricConfig.color}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                points={linePoints}
                            />
                            {chartData.map((d, i) => {
                                const val = Number(d[activeMetric]) || 0;
                                const cx = getX(i);
                                const cy = getY(val);
                                const active = hoveredIndex === i;
                                return (
                                    <g
                                        key={i}
                                        className="cursor-pointer"
                                        onMouseEnter={() => setHoveredIndex(i)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                    >
                                        <circle cx={cx} cy={cy} r={active ? 7 : 4.5} fill="#ffffff" stroke={metricConfig.color} strokeWidth="3" />
                                        <text
                                            x={cx}
                                            y={cy - 10}
                                            textAnchor="middle"
                                            className="fill-gray-700 text-[10px] font-bold"
                                        >
                                            {val}{activeMetric === 'temp' ? '°' : ''}
                                        </text>
                                    </g>
                                );
                            })}
                        </>
                    )}

                    {/* X-Axis Labels */}
                    {chartData.map((d, i) => (
                        <text
                            key={`x-${i}`}
                            x={getX(i)}
                            y={H - 12}
                            textAnchor="middle"
                            className="fill-gray-500 text-[10px] font-bold"
                        >
                            {d.label}
                        </text>
                    ))}
                </svg>

                {/* Active Hover Summary Strip */}
                {hoveredIndex !== null && chartData[hoveredIndex] && (
                    <div className="mt-2 px-4 py-2 bg-nature-900 text-white rounded-xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
                        <span>{chartData[hoveredIndex].fullDate}</span>
                        <span>
                            Temp: {chartData[hoveredIndex].temp}°C · Rain: {chartData[hoveredIndex].rainfall} mm · Wind: {chartData[hoveredIndex].wind} km/h · Humidity: {chartData[hoveredIndex].humidity}%
                        </span>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto py-6 space-y-6">
            {/* Top Header & Location Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-nature-900 flex items-center gap-2.5">
                        <MapPin className="h-7 w-7 text-nature-600 shrink-0" />
                        <span>{weather?.locationName || 'Loading Weather...'}</span>
                    </h1>
                    <p className="text-sm text-gray-500 font-medium mt-1">
                        {lastSynced ? `Updated at ${lastSynced}` : 'Loading local weather and soil data...'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <form onSubmit={handleCitySearch} className="flex items-center bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
                        <Search className="h-4 w-4 text-gray-400 mr-2" />
                        <input
                            type="text"
                            placeholder="Search city (e.g. Pune, Ludhiana)"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="text-sm font-medium text-gray-800 outline-none w-52 bg-transparent"
                        />
                        <button
                            type="submit"
                            className="ml-2 px-3 py-1 bg-nature-700 hover:bg-nature-800 text-white rounded-lg text-xs font-bold transition-colors"
                        >
                            Search
                        </button>
                    </form>

                    <button
                        onClick={syncByGPS}
                        disabled={isSyncing}
                        className="flex items-center gap-2 px-4 py-2.5 bg-nature-900 hover:bg-nature-800 text-white rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-50"
                    >
                        <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
                        {isSyncing ? 'Syncing...' : 'Sync GPS'}
                    </button>
                </div>
            </div>

            {syncError && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 text-sm font-medium flex items-center gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                    <span>{syncError}</span>
                </div>
            )}

            {/* Main Hero + Farm Advisor */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Primary Weather Card */}
                <div className="lg:col-span-8 bg-gradient-to-br from-nature-800 via-nature-900 to-emerald-950 rounded-3xl p-7 text-white shadow-xl flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                        <div className="flex items-center gap-5">
                            <div className="p-4 bg-white/10 rounded-2xl border border-white/15">
                                <WeatherIcon type={weather?.conditionType} className="h-12 w-12 text-amber-300" />
                            </div>
                            <div>
                                <div className="flex items-baseline gap-3">
                                    <span className="text-6xl font-black tracking-tight">
                                        {weather ? `${weather.temp}°C` : '--°'}
                                    </span>
                                    <span className="text-sm font-semibold text-emerald-200">
                                        Feels {weather ? `${weather.feelsLike}°` : '--'}
                                    </span>
                                </div>
                                <p className="text-lg font-bold text-emerald-100 mt-1">
                                    {weather?.condition || 'Loading conditions...'}
                                </p>
                                <p className="text-xs text-emerald-200/80 font-medium">
                                    High {weather ? `${weather.maxTemp}°` : '--'} · Low {weather ? `${weather.minTemp}°` : '--'}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 bg-white/10 rounded-2xl p-4 border border-white/10">
                            <div className="flex items-center gap-2.5">
                                <Sunrise className="h-5 w-5 text-amber-300" />
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-emerald-200">Sunrise</p>
                                    <p className="text-sm font-bold">{weather?.sunrise || '—'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <Sunset className="h-5 w-5 text-orange-300" />
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-emerald-200">Sunset</p>
                                    <p className="text-sm font-bold">{weather?.sunset || '—'}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-7 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Wind</p>
                            <p className="text-lg font-black flex items-center gap-1.5 mt-0.5">
                                <Compass className="h-4 w-4 text-amber-300" style={{ transform: `rotate(${weather?.windDeg || 0}deg)` }} />
                                {weather ? `${weather.windSpeed} km/h ${weather.windDirection}` : '—'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Humidity</p>
                            <p className="text-lg font-black mt-0.5">{weather ? `${weather.humidity}%` : '—'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Rain Chance</p>
                            <p className="text-lg font-black mt-0.5">{weather ? `${weather.precipProb}%` : '—'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Pressure</p>
                            <p className="text-lg font-black mt-0.5">{weather ? `${weather.pressure} hPa` : '—'}</p>
                        </div>
                    </div>
                </div>

                {/* Farm Weather Advisor */}
                <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-amber-50 rounded-xl">
                                <Zap className="h-5 w-5 text-amber-600" />
                            </div>
                            <h2 className="text-lg font-black text-gray-900">Farm Weather Advisor</h2>
                        </div>

                        <div className="space-y-3">
                            {advisories.length > 0 ? advisories.map((adv) => {
                                const Icon = adv.icon;
                                return (
                                    <div
                                        key={adv.id}
                                        className={cn(
                                            "p-4 rounded-2xl border flex items-start gap-3",
                                            adv.tone === 'green' && "bg-green-50/70 border-green-100 text-green-900",
                                            adv.tone === 'amber' && "bg-amber-50/70 border-amber-100 text-amber-900",
                                            adv.tone === 'red' && "bg-red-50/70 border-red-100 text-red-900"
                                        )}
                                    >
                                        <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-wider opacity-70">{adv.tag}</p>
                                            <p className="text-xs font-semibold leading-relaxed mt-0.5">{adv.message}</p>
                                        </div>
                                    </div>
                                );
                            }) : (
                                <p className="text-sm text-gray-400">Syncing advisories...</p>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={() => setShowDetailedLog(prev => !prev)}
                        className="w-full py-3 bg-nature-900 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-nature-800 transition-colors"
                    >
                        <Info className="h-4 w-4" />
                        {showDetailedLog ? 'Hide Forecast Table' : 'View Detailed Forecast Table'}
                    </button>
                </div>
            </div>

            {/* 4-Card Agricultural Telemetry Strip (100% Real Data) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Solar & UV */}
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <span className="p-2 bg-amber-50 rounded-xl"><Sun className="h-5 w-5 text-amber-600" /></span>
                        <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 uppercase">
                            UV {weather?.uvLevel || '—'}
                        </span>
                    </div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Solar Radiation & UV</p>
                    <p className="text-2xl font-black text-gray-900 mt-1">
                        {weather ? `${weather.solarRadiation} W/m²` : '—'}
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                        UV Index: <strong className="text-gray-800">{weather ? weather.uvIndex : '—'}</strong> · Cloud cover {weather ? `${weather.cloudCover}%` : '—'}
                    </p>
                    <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${Math.min(100, ((weather?.solarRadiation || 0) / 1000) * 100)}%` }} />
                    </div>
                </div>

                {/* Air Quality */}
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <span className="p-2 bg-green-50 rounded-xl"><Waves className="h-5 w-5 text-green-600" /></span>
                        <span className={cn(
                            "text-[10px] font-black px-2.5 py-1 rounded-full uppercase",
                            aqiInfo.color === 'green' && "bg-green-100 text-green-700",
                            aqiInfo.color === 'amber' && "bg-amber-100 text-amber-700",
                            aqiInfo.color === 'orange' && "bg-orange-100 text-orange-700",
                            aqiInfo.color === 'red' && "bg-red-100 text-red-700",
                            aqiInfo.color === 'gray' && "bg-gray-100 text-gray-600"
                        )}>
                            {aqiInfo.label}
                        </span>
                    </div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Air Quality Index</p>
                    <p className="text-2xl font-black text-gray-900 mt-1">
                        {weather?.aqi !== null && weather?.aqi !== undefined ? `${weather.aqi} AQI` : '—'}
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                        PM2.5: <strong className="text-gray-800">{weather?.pm25 !== null && weather?.pm25 !== undefined ? `${weather.pm25} µg/m³` : '—'}</strong>
                    </p>
                    <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${Math.min(100, ((weather?.aqi || 0) / 200) * 100)}%` }} />
                    </div>
                </div>

                {/* Soil Moisture & Temp */}
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <span className="p-2 bg-nature-50 rounded-xl"><Sprout className="h-5 w-5 text-nature-700" /></span>
                        <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-nature-100 text-nature-700 uppercase">
                            Topsoil 0–1cm
                        </span>
                    </div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Soil Moisture & Temp</p>
                    <p className="text-2xl font-black text-gray-900 mt-1">
                        {weather?.soilMoisture !== null && weather?.soilMoisture !== undefined ? `${weather.soilMoisture}%` : '—'}
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                        Soil Temp: <strong className="text-gray-800">{weather?.soilTemp !== null && weather?.soilTemp !== undefined ? `${weather.soilTemp}°C` : '—'}</strong>
                    </p>
                    <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-nature-600 rounded-full transition-all" style={{ width: `${weather?.soilMoisture || 0}%` }} />
                    </div>
                </div>

                {/* Evapotranspiration & Dew Point */}
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <span className="p-2 bg-blue-50 rounded-xl"><Droplets className="h-5 w-5 text-blue-600" /></span>
                        <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 uppercase">
                            Crop Water Loss
                        </span>
                    </div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Evapotranspiration (ET₀)</p>
                    <p className="text-2xl font-black text-gray-900 mt-1">
                        {weather?.et0 !== null && weather?.et0 !== undefined ? `${weather.et0} mm/day` : '—'}
                    </p>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                        Dew Point: <strong className="text-gray-800">{weather ? `${weather.dewPoint}°C` : '—'}</strong>
                    </p>
                    <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${Math.min(100, ((weather?.et0 || 0) / 8) * 100)}%` }} />
                    </div>
                </div>
            </div>

            {/* Dynamic Interactive Forecast Chart */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900">Forecast Analytics</h2>
                        <p className="text-sm text-gray-500 font-medium">
                            Interactive {metricConfig.label.toLowerCase()} trends ({forecastRange === '24h' ? 'Next 24 Hours' : forecastRange === '7d' ? 'Next 7 Days' : 'Next 14 Days'})
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Range Toggle */}
                        <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
                            {[
                                { id: '24h', label: '24 Hours' },
                                { id: '7d', label: '7 Days' },
                                { id: '14d', label: '14 Days' }
                            ].map((r) => (
                                <button
                                    key={r.id}
                                    onClick={() => { setForecastRange(r.id); setHoveredIndex(null); }}
                                    className={cn(
                                        "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                                        forecastRange === r.id
                                            ? "bg-nature-900 text-white shadow-sm"
                                            : "text-gray-600 hover:bg-white"
                                    )}
                                >
                                    {r.label}
                                </button>
                            ))}
                        </div>

                        {/* Metric Toggle */}
                        <div className="flex bg-nature-50 p-1 rounded-xl gap-1">
                            {[
                                { id: 'temp', label: 'Temp', icon: Thermometer },
                                { id: 'rainfall', label: 'Rain', icon: CloudRain },
                                { id: 'wind', label: 'Wind', icon: Wind },
                                { id: 'humidity', label: 'Humidity', icon: Droplets }
                            ].map((m) => (
                                <button
                                    key={m.id}
                                    onClick={() => { setActiveMetric(m.id); setHoveredIndex(null); }}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
                                        activeMetric === m.id
                                            ? "bg-nature-800 text-white shadow-sm"
                                            : "text-nature-700 hover:bg-white"
                                    )}
                                >
                                    <m.icon className="h-3.5 w-3.5" /> {m.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100">
                    {renderDynamicChart()}
                </div>
            </div>

            {/* Detailed 7-Day Forecast Table (Collapsible) */}
            {showDetailedLog && dailyForecast.length > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-black text-gray-900">14-Day Agricultural Forecast Log</h3>
                        <span className="text-xs font-semibold text-gray-400">
                            Coords: {weather?.lat?.toFixed(3)}, {weather?.lon?.toFixed(3)}
                        </span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b text-gray-400 text-xs uppercase">
                                    <th className="py-2 pr-4">Date</th>
                                    <th className="py-2 pr-4">Condition</th>
                                    <th className="py-2 pr-4">Low / High</th>
                                    <th className="py-2 pr-4">Rain</th>
                                    <th className="py-2 pr-4">Wind Max</th>
                                    <th className="py-2">ET₀ (mm/d)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dailyForecast.map((row, idx) => (
                                    <tr key={idx} className="border-b last:border-0 hover:bg-gray-50">
                                        <td className="py-2.5 pr-4 font-bold text-gray-900">{row.weekday}, {row.label}</td>
                                        <td className="py-2.5 pr-4 text-gray-600">{row.condition}</td>
                                        <td className="py-2.5 pr-4 font-semibold">{row.minTemp}° / {row.maxTemp}°C</td>
                                        <td className="py-2.5 pr-4 text-blue-700 font-semibold">{row.rainfall} mm ({row.precipProb}%)</td>
                                        <td className="py-2.5 pr-4">{row.wind} km/h</td>
                                        <td className="py-2.5">{row.et0}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Offline Cache Footer */}
            <div className="bg-nature-900 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white/10 rounded-2xl">
                        <WifiOff className="h-6 w-6 text-emerald-300" />
                    </div>
                    <div>
                        <h4 className="font-black text-lg">Offline Weather Cache Active</h4>
                        <p className="text-xs text-emerald-200">
                            {lastSynced ? `Last synced: ${lastSynced} — available offline in low-network zones.` : 'Syncing weather data for offline access...'}
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => searchQuery.trim() ? fetchOpenMeteo({ cityLabel: searchQuery.trim() }) : syncByGPS()}
                    disabled={isSyncing}
                    className="px-6 py-3 bg-white text-nature-900 rounded-2xl font-bold text-sm hover:bg-emerald-50 transition-colors disabled:opacity-50"
                >
                    {isSyncing ? 'Syncing...' : 'Refresh Now'}
                </button>
            </div>
        </div>
    );
};

export default WeatherPage;
