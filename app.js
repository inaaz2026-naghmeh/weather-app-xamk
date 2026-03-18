// Map Initialization
const map = L.map('map', {
    zoomControl: false, // Hidden via CSS anyway, keeps it clean
}).setView([64.9, 26.0], 5); // Center on Finland

// Limit map bounds to Finland and surrounds to keep focus
const southWest = L.latLng(59.0, 19.0);
const northEast = L.latLng(71.0, 32.0);
const bounds = L.latLngBounds(southWest, northEast);

map.setMaxBounds(bounds);
map.on('drag', function() {
    map.panInsideBounds(bounds, { animate: false });
});

map.setMinZoom(5);
map.setMaxZoom(10);

// Add Dark Matter CartoDB tile layer for a premium dark aesthetics
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
}).addTo(map);

// RainViewer Integration State
let timestamps = [];
let radarLayers = {};
let currentFrameIndex = 0;
let isPlaying = false;
let playInterval = null;

// UI Elements
const slider = document.getElementById('timeline-slider');
const playPauseBtn = document.getElementById('play-pause-btn');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const timestampDisplay = document.getElementById('timestamp-display');

async function fetchRainViewerData() {
    try {
        const response = await fetch('https://api.rainviewer.com/public/weather-maps.json');
        const data = await response.json();
        
        timestamps = data.radar.past;
        if (data.radar.nowcast && data.radar.nowcast.length > 0) {
            timestamps = timestamps.concat(data.radar.nowcast.slice(0, 1)); 
        }

        initializeSlider();
        preloadRadarLayers();
        showFrame(timestamps.length - 1); 
        
    } catch (error) {
        console.error("Error fetching RainViewer data:", error);
        timestampDisplay.innerText = "Error loading radar data";
    }
}

function initializeSlider() {
    slider.min = 0;
    slider.max = timestamps.length - 1;
    slider.value = timestamps.length - 1;
    
    slider.addEventListener('input', (e) => {
        stopAnimation();
        showFrame(parseInt(e.target.value));
    });
}

function preloadRadarLayers() {
    timestamps.forEach((ts) => {
        // color=2 is standard colors. smooth=1 enables smoothing. snow=1 enables snow coloring.
        const url = `https://tilecache.rainviewer.com/v2/radar/${ts.time}/256/{z}/{x}/{y}/2/1_1.png`;
        
        const layer = L.tileLayer(url, {
            opacity: 0,
            zIndex: 10,
            className: 'radar-layer'
        });
        
        layer.addTo(map);
        radarLayers[ts.time] = layer;
    });
}

function showFrame(index) {
    if (index < 0 || index >= timestamps.length) return;
    
    // Hide old layers
    timestamps.forEach((ts, i) => {
        const layer = radarLayers[ts.time];
        if (layer) {
            // Apply slight transition opacity logic.
            layer.setOpacity(i === index ? 0.7 : 0);
        }
    });

    currentFrameIndex = index;
    slider.value = index;
    
    // Format timestamp
    const date = new Date(timestamps[index].time * 1000);
    const timeString = date.toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' });
    const dateString = date.toLocaleDateString('fi-FI');
    
    timestampDisplay.innerText = `${dateString} klo ${timeString}`;
}

// Animation Controls
function startAnimation() {
    isPlaying = true;
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
    
    if (currentFrameIndex >= timestamps.length - 1) {
        currentFrameIndex = 0;
    }
    
    playInterval = setInterval(() => {
        let nextIndex = currentFrameIndex + 1;
        if (nextIndex >= timestamps.length) {
            nextIndex = 0;
        }
        showFrame(nextIndex);
    }, 600); 
}

function stopAnimation() {
    isPlaying = false;
    iconPause.style.display = 'none';
    iconPlay.style.display = 'block';
    
    if (playInterval) {
        clearInterval(playInterval);
        playInterval = null;
    }
}

playPauseBtn.addEventListener('click', () => {
    if (isPlaying) {
        stopAnimation();
    } else {
        startAnimation();
    }
});

// Initialize the app fetching
fetchRainViewerData();
