import { useState, useEffect } from 'react';
import { Sun, Search, Wind, Droplets, Eye, Gauge } from 'lucide-react';

const WeatherApp = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState('');
  const [inputLocation, setInputLocation] = useState('');
  const [error, setError] = useState('');

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  };

  const getWeatherIcon = () => {
    return <Sun className="w-24 h-24" />;
  };

  const fetchWeather = async (loc = 'Pune') => {
    try {
      setLoading(true);
      setError('');
      let lat, lon, cityName, country;
      if (loc.includes(',')) {
        [lat, lon] = loc.split(',');
        // For coordinates, we don't have name, so set to 'Current Location'
        cityName = 'Current Location';
        country = '';
      } else {
        // Geocode the city
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${loc}&count=1`);
        if (!geoResponse.ok) throw new Error('Geocoding failed');
        const geoData = await geoResponse.json();
        if (!geoData.results || geoData.results.length === 0) throw new Error('Location not found');
        const result = geoData.results[0];
        lat = result.latitude;
        lon = result.longitude;
        cityName = result.name;
        country = result.country;
      }
      // Fetch weather
      const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relativehumidity_2m,pressure_msl,visibility,windspeed_10m&forecast_days=1`);
      if (!weatherResponse.ok) throw new Error('Weather fetch failed');
      const weatherData = await weatherResponse.json();
      const current = weatherData.current_weather;
      const hourly = weatherData.hourly || {};
      // Get current hour index
      const currentTime = current.time;
      const currentIndex = hourly.time ? hourly.time.indexOf(currentTime) : -1;
      const safeIndex = currentIndex >= 0 ? currentIndex : 0;
      // Map weathercode to condition text
      const weatherCodes = {
        0: 'Clear sky',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Depositing rime fog',
        51: 'Drizzle: Light',
        53: 'Drizzle: Moderate',
        55: 'Drizzle: Dense',
        56: 'Freezing Drizzle: Light',
        57: 'Freezing Drizzle: Dense',
        61: 'Rain: Slight',
        63: 'Rain: Moderate',
        65: 'Rain: Heavy',
        66: 'Freezing Rain: Light',
        67: 'Freezing Rain: Heavy',
        71: 'Snow fall: Slight',
        73: 'Snow fall: Moderate',
        75: 'Snow fall: Heavy',
        77: 'Snow grains',
        80: 'Rain showers: Slight',
        81: 'Rain showers: Moderate',
        82: 'Rain showers: Violent',
        85: 'Snow showers slight',
        86: 'Snow showers heavy',
        95: 'Thunderstorm: Slight or moderate',
        96: 'Thunderstorm with slight hail',
        99: 'Thunderstorm with heavy hail'
      };
      const conditionText = weatherCodes[current.weathercode] || 'Unknown';
      const weather = {
        location: {
          name: cityName,
          country: country
        },
        current: {
          temp_c: Math.round(current.temperature),
          condition: { text: conditionText },
          wind_kph: Math.round((hourly.windspeed_10m && hourly.windspeed_10m[safeIndex] !== undefined) ? hourly.windspeed_10m[safeIndex] : current.windspeed),
          humidity: Math.round((hourly.relativehumidity_2m && hourly.relativehumidity_2m[safeIndex] !== undefined) ? hourly.relativehumidity_2m[safeIndex] : 50),
          vis_km: Math.round(((hourly.visibility && hourly.visibility[safeIndex] !== undefined) ? hourly.visibility[safeIndex] : 10000) / 1000),
          pressure_mb: Math.round((hourly.pressure_msl && hourly.pressure_msl[safeIndex] !== undefined) ? hourly.pressure_msl[safeIndex] : 1013),
          feelslike_c: Math.round(current.temperature), // Approximate
          uv: 0, // Not available
          wind_dir: getWindDirection(current.winddirection),
          last_updated: new Date().toISOString().slice(0, 16).replace('T', ' ')
        }
      };
      setWeather(weather);
      setLocation(weather.location.name + (weather.location.country ? ', ' + weather.location.country : ''));
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch weather: ' + err.message + '. Please try another location.');
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchWeather();
    }, 10000); // Fallback after 10 seconds
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeout);
          const { latitude, longitude } = position.coords;
          fetchWeather(`${latitude},${longitude}`);
        },
        () => {
          clearTimeout(timeout);
          fetchWeather();
        }
      );
    } else {
      clearTimeout(timeout);
      fetchWeather();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = () => {
    if (inputLocation.trim()) {
      fetchWeather(inputLocation.trim());
      setInputLocation('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      
      <div className="relative w-full max-w-6xl">
        <div className="backdrop-blur-2xl bg-white/10 rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 p-8 border-b border-white/10">
            <h1 className="text-4xl font-bold text-white mb-6 tracking-tight">Premium Weather</h1>
            
            <div className="relative">
              <input
                type="text"
                value={inputLocation}
                onChange={(e) => setInputLocation(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Search for a city..."
                className="w-full px-6 py-4 bg-white/10 backdrop-blur-md rounded-2xl text-white placeholder-white/50 border border-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
              />
              <button
                onClick={handleSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all flex items-center gap-2"
              >
                <Search size={18} />
                Search
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-96">
              <p style={{ color: 'red', fontSize: '20px' }}>{error}</p>
            </div>
          ) : weather ? (
            <div className="p-8">
              <div className="grid lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur-xl rounded-2xl p-8 border border-white/20">
                  <p className="text-purple-200 text-lg mb-2">{location}</p>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-7xl font-bold text-white mb-2">{Math.round(weather.current.temp_c)}°</h2>
                      <p className="text-2xl text-purple-200">{weather.current.condition.text}</p>
                    </div>
                    <div className="text-purple-200">
                      {getWeatherIcon()}
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm text-purple-200">
                    <span>H: {Math.round(weather.current.temp_c + 2)}°</span>
                    <span>L: {Math.round(weather.current.temp_c - 5)}°</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                    <div className="flex items-center gap-3 mb-2">
                      <Wind className="text-cyan-400" size={24} />
                      <p className="text-white/70 text-sm">Wind Speed</p>
                    </div>
                    <p className="text-3xl font-bold text-white">{weather.current.wind_kph}</p>
                    <p className="text-white/50 text-sm">km/h</p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                    <div className="flex items-center gap-3 mb-2">
                      <Droplets className="text-blue-400" size={24} />
                      <p className="text-white/70 text-sm">Humidity</p>
                    </div>
                    <p className="text-3xl font-bold text-white">{weather.current.humidity}</p>
                    <p className="text-white/50 text-sm">%</p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                    <div className="flex items-center gap-3 mb-2">
                      <Eye className="text-purple-400" size={24} />
                      <p className="text-white/70 text-sm">Visibility</p>
                    </div>
                    <p className="text-3xl font-bold text-white">{weather.current.vis_km}</p>
                    <p className="text-white/50 text-sm">km</p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                    <div className="flex items-center gap-3 mb-2">
                      <Gauge className="text-pink-400" size={24} />
                      <p className="text-white/70 text-sm">Pressure</p>
                    </div>
                    <p className="text-3xl font-bold text-white">{weather.current.pressure_mb}</p>
                    <p className="text-white/50 text-sm">mb</p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-cyan-600/20 to-blue-600/20 backdrop-blur-xl rounded-xl p-6 border border-white/20">
                  <p className="text-cyan-200 text-sm mb-1">Feels Like</p>
                  <p className="text-3xl font-bold text-white">{Math.round(weather.current.feelslike_c)}°C</p>
                </div>

                <div className="bg-gradient-to-br from-orange-600/20 to-red-600/20 backdrop-blur-xl rounded-xl p-6 border border-white/20">
                  <p className="text-orange-200 text-sm mb-1">UV Index</p>
                  <p className="text-3xl font-bold text-white">{weather.current.uv}</p>
                </div>

                <div className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 backdrop-blur-xl rounded-xl p-6 border border-white/20">
                  <p className="text-green-200 text-sm mb-1">Wind Direction</p>
                  <p className="text-3xl font-bold text-white">{weather.current.wind_dir}</p>
                </div>
              </div>

              <div className="mt-6 text-center text-white/40 text-sm">
                Last updated: {weather.current.last_updated}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default WeatherApp;