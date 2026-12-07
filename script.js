const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const svg = (inner) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const icons = {
    sun: svg('<circle cx="12" cy="12" r="4.5"></circle><line x1="12" y1="1.5" x2="12" y2="3.5"></line><line x1="12" y1="20.5" x2="12" y2="22.5"></line><line x1="4.6" y1="4.6" x2="6" y2="6"></line><line x1="18" y1="18" x2="19.4" y2="19.4"></line><line x1="1.5" y1="12" x2="3.5" y2="12"></line><line x1="20.5" y1="12" x2="22.5" y2="12"></line><line x1="4.6" y1="19.4" x2="6" y2="18"></line><line x1="18" y1="6" x2="19.4" y2="4.6"></line>'),
    moon: svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>'),
    partly: svg('<circle cx="17" cy="7.5" r="3"></circle><line x1="17" y1="1.5" x2="17" y2="2.7"></line><line x1="22.5" y1="7.5" x2="21.3" y2="7.5"></line><line x1="12.3" y1="3" x2="13.1" y2="3.9"></line><line x1="21.7" y1="3" x2="20.9" y2="3.9"></line><path d="M7 21.5h8.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 6.3 15.4 3.1 3.1 0 0 0 7 21.5z"></path>'),
    cloud: svg('<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path>'),
    rain: svg('<line x1="16" y1="13" x2="16" y2="21"></line><line x1="8" y1="13" x2="8" y2="21"></line><line x1="12" y1="15" x2="12" y2="23"></line><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path>'),
    snow: svg('<path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"></path><line x1="8" y1="16" x2="8.01" y2="16"></line><line x1="8" y1="20" x2="8.01" y2="20"></line><line x1="12" y1="18" x2="12.01" y2="18"></line><line x1="12" y1="22" x2="12.01" y2="22"></line><line x1="16" y1="16" x2="16.01" y2="16"></line><line x1="16" y1="20" x2="16.01" y2="20"></line>')
};

// Коды WMO (Open-Meteo): https://open-meteo.com/en/docs
function getVisualsByCode(code, isDay = true) {
    if (code === 0) return isDay ? { desc: 'Sunny', type: 'sun' } : { desc: 'Clear', type: 'moon' };
    if (code === 1) return isDay ? { desc: 'Mostly sunny', type: 'partly' } : { desc: 'Mostly clear', type: 'moon' };
    if (code === 2) return { desc: 'Partly cloudy', type: isDay ? 'partly' : 'cloud' };
    if (code === 3) return { desc: 'Overcast', type: 'cloud' };
    if (code === 45 || code === 48) return { desc: 'Fog', type: 'cloud' };
    if (code >= 51 && code <= 57) return { desc: 'Drizzle', type: 'rain' };
    if (code >= 61 && code <= 67) return { desc: 'Rain', type: 'rain' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { desc: 'Snow', type: 'snow' };
    if (code >= 80 && code <= 82) return { desc: 'Showers', type: 'rain' };
    if (code >= 95 && code <= 99) return { desc: 'Thunderstorm', type: 'rain' };
    return { desc: 'Cloudy', type: 'cloud' };
}

function $(id) { return document.getElementById(id); }

function showError(msg) {
    const el = $('error-msg');
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
}

function showDay(day) {
    $('day-name').textContent = day.fullDayName;
    $('full-date').textContent = day.dateLabel;
    $('temperature').textContent = `${day.temp} °C`;
    $('weather-desc').textContent = day.desc;
    $('main-icon-box').innerHTML = icons[day.type] || icons.sun;
    $('precipitation').textContent = `${day.precip}%`;
    $('humidity').textContent = day.humidity === null ? '—' : `${day.humidity}%`;
    $('wind').textContent = `${day.wind} km/h`;
    updateTip(day);
}

// ---------- Подсказка: что надеть и брать ли зонт ----------
function getAdvice(day) {
    const t = day.temp;
    let icon, clothes;

    if (t <= -10)      { icon = '🥶'; clothes = 'Very cold: down jacket, hat, gloves and scarf.'; }
    else if (t <= 0)   { icon = '🧣'; clothes = 'Freezing: winter coat, hat and gloves.'; }
    else if (t <= 10)  { icon = '🧥'; clothes = 'Chilly: warm jacket and a sweater.'; }
    else if (t <= 16)  { icon = '🧥'; clothes = 'Cool: light jacket or hoodie.'; }
    else if (t <= 22)  { icon = '👕'; clothes = 'Mild: long sleeves or a light layer.'; }
    else if (t <= 28)  { icon = '😎'; clothes = 'Warm: T-shirt and light pants.'; }
    else               { icon = '☀️'; clothes = 'Hot: light clothes, water and a hat.'; }

    const extras = [];
    if (day.type === 'rain' || day.precip >= 40) { icon = '☂️'; extras.push('Take an umbrella.'); }
    else if (day.type === 'snow') { extras.push('Wear waterproof boots.'); }
    if (day.wind >= 30) extras.push('Strong wind — a windbreaker helps.');
    if (day.type === 'sun' && t >= 25) extras.push('Use sunscreen.');

    return { icon, text: [clothes, ...extras].join(' ') };
}

function updateTip(day) {
    const advice = getAdvice(day);
    $('tip-icon').textContent = advice.icon;
    $('tip-text').textContent = advice.text;
}

// ---------- Избранное ----------
const FAV_KEY = 'weather-favorites';
const MAX_FAVS = 8;
let currentPlace = null;

function loadFavorites() {
    try {
        const list = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

function saveFavorites(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) { /* хранилище недоступно */ }
}

function placeKey(p) { return `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`; }

function isFavorite(p) {
    return !!p && loadFavorites().some(f => placeKey(f) === placeKey(p));
}

function renderFavorites() {
    const box = $('fav-list');
    box.innerHTML = '';
    loadFavorites().forEach(place => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fav-chip';
        chip.textContent = place.name;
        chip.title = `Show weather in ${place.name}`;
        chip.addEventListener('click', () => loadWeather(place));
        box.appendChild(chip);
    });

    const btn = $('fav-btn');
    const active = isFavorite(currentPlace);
    btn.classList.toggle('active', active);
    btn.title = active ? 'Remove from favorites' : 'Add to favorites';
}

function toggleFavorite() {
    if (!currentPlace) return;
    let list = loadFavorites();
    if (isFavorite(currentPlace)) {
        list = list.filter(f => placeKey(f) !== placeKey(currentPlace));
    } else {
        if (list.length >= MAX_FAVS) {
            showError(`You can keep up to ${MAX_FAVS} favorite cities`);
            return;
        }
        list.push(currentPlace);
    }
    saveFavorites(list);
    renderFavorites();
}

function renderUI(w) {
    $('location').textContent = w.country ? `${w.name}, ${w.country}` : w.name;
    showDay(w.forecast[0]);
    renderFavorites();

    const weekList = $('week-list');
    weekList.innerHTML = '';

    w.forecast.forEach((day, index) => {
        const li = document.createElement('li');
        if (index === 0) li.classList.add('active');
        li.innerHTML = `
            <div class="wk-icon">${icons[day.cardType] || icons.sun}</div>
            <span class="day-name">${day.dayName}</span>
            <span class="day-temp">${day.cardTemp} °C</span>
        `;

        li.addEventListener('click', () => {
            document.querySelectorAll('#week-list li').forEach(el => el.classList.remove('active'));
            li.classList.add('active');
            showDay(day);
        });

        weekList.appendChild(li);
    });
}

let requestId = 0;

// Поиск города по названию
async function fetchWeather(city) {
    const myRequest = ++requestId;
    showError('');
    try {
        const geoRes = await fetch(`${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        if (!geoRes.ok) throw new Error('Geocoding error');
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            if (myRequest === requestId) showError(`City "${city}" not found`);
            return;
        }

        const { latitude, longitude, name, country_code } = geoData.results[0];
        await loadWeather({ name, country: country_code || '', lat: latitude, lon: longitude }, myRequest);
    } catch (error) {
        console.error(error);
        if (myRequest === requestId) showError('Could not load weather. Check your internet connection.');
    }
}

// Погода по координатам (время и дни — в часовом поясе самого города)
async function loadWeather(place, existingRequest) {
    const myRequest = existingRequest || ++requestId;
    if (!existingRequest) showError('');

    try {
        const params = new URLSearchParams({
            latitude: place.lat,
            longitude: place.lon,
            current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
            daily: 'weather_code,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max',
            wind_speed_unit: 'kmh',
            temperature_unit: 'celsius',
            timezone: 'auto',
            forecast_days: 4
        });
        const weatherRes = await fetch(`${FORECAST_URL}?${params}`);
        if (!weatherRes.ok) throw new Error('Weather API error');
        const data = await weatherRes.json();

        if (myRequest !== requestId) return; // пришёл более новый запрос

        const cur = data.current;
        const curVis = getVisualsByCode(cur.weather_code, cur.is_day === 1);

        const forecast = data.daily.time.map((dateStr, idx) => {
            // dateStr вида "2026-12-04" — это дата в городе, поэтому форматируем в UTC без сдвигов
            const d = new Date(dateStr + 'T00:00:00Z');
            const dayVis = getVisualsByCode(data.daily.weather_code[idx], true);
            const maxTemp = Math.round(data.daily.temperature_2m_max[idx]);
            const isToday = idx === 0;

            return {
                dayName: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
                fullDayName: d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
                dateLabel: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }),
                // Сегодня — текущая погода, остальные дни — дневной максимум
                temp: isToday ? Math.round(cur.temperature_2m) : maxTemp,
                desc: isToday ? curVis.desc : dayVis.desc,
                type: isToday ? curVis.type : dayVis.type,
                precip: data.daily.precipitation_probability_max[idx] ?? 0,
                humidity: isToday ? Math.round(cur.relative_humidity_2m) : null,
                wind: Math.round(isToday ? cur.wind_speed_10m : data.daily.wind_speed_10m_max[idx]),
                cardTemp: maxTemp,
                cardType: dayVis.type
            };
        });

        currentPlace = place;
        renderUI({ name: place.name, country: place.country, forecast });
    } catch (error) {
        console.error(error);
        if (myRequest === requestId) showError('Could not load weather. Check your internet connection.');
    }
}

// ---------- Моё местоположение ----------
async function getPlaceName(lat, lon) {
    try {
        const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
        if (!res.ok) throw new Error('reverse geocode');
        const g = await res.json();
        return { name: g.city || g.locality || 'My location', country: g.countryCode || '' };
    } catch (e) {
        return { name: 'My location', country: '' };
    }
}

function useMyLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    showError('');
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const { latitude, longitude } = pos.coords;
            const info = await getPlaceName(latitude, longitude);
            loadWeather({ name: info.name, country: info.country, lat: latitude, lon: longitude });
        },
        (err) => {
            showError(err.code === 1
                ? 'Location access denied. Allow it in browser settings.'
                : 'Could not determine your location.');
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
}

// Кнопка Change location
const changeLocBtn = $('change-loc-btn');
const searchForm = $('search-form');
const cityInput = $('city-input');
const submitBtn = $('submit-btn');

changeLocBtn.addEventListener('click', () => {
    searchForm.classList.toggle('hidden');
    if (!searchForm.classList.contains('hidden')) cityInput.focus();
});

function handleCitySearch() {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeather(city);
        searchForm.classList.add('hidden');
        cityInput.value = '';
    }
}

submitBtn.addEventListener('click', handleCitySearch);
cityInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleCitySearch();
});

$('fav-btn').addEventListener('click', toggleFavorite);
$('geo-btn').addEventListener('click', useMyLocation);

renderFavorites();
fetchWeather('Bishkek');
