import { Loader } from '@googlemaps/js-api-loader';

export const createPopupContent = (data) => {
  if (!data) return '<div class="map-popup-no-data">Nu sunt date disponibile</div>';
  
  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString('ro-RO', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit'
    });
  };

  const getAQIClass = (aqi) => {
    const numAqi = parseFloat(aqi);
    if (isNaN(numAqi)) return 'aqi-good';
    if (numAqi <= 1) return 'aqi-good';
    if (numAqi <= 2) return 'aqi-moderate';
    if (numAqi <= 3) return 'aqi-unhealthy-sensitive';
    if (numAqi <= 4) return 'aqi-unhealthy';
    return 'aqi-hazardous';
  };

  const isMobile = window.innerWidth <= 768;
  
  if (isMobile) {
    return `
      <div class="map-popup map-popup-mobile">
        <div class="map-popup-header-mobile">
          <span class="map-popup-icon-mobile">🌡️</span>
          <strong class="map-popup-title-mobile">Calitatea Aerului</strong>
        </div>
        
        <div class="map-popup-data-mobile">
          <div class="map-popup-row-mobile">
            <span class="map-popup-label-mobile">ICA:</span>
            <span class="map-popup-value-mobile ${getAQIClass(data.aqi)}">${data.aqi}</span>
          </div>
          
          <div class="map-popup-row-mobile">
            <span class="map-popup-label-mobile">Temp:</span>
            <span class="map-popup-value-mobile text-temperature">${data.temperature}°C</span>
          </div>
          
          <div class="map-popup-row-mobile">
            <span class="map-popup-label-mobile">Umiditate:</span>
            <span class="map-popup-value-mobile text-humidity">${data.humidity}%</span>
          </div>
          
          <div class="map-popup-row-mobile">
            <span class="map-popup-label-mobile">PM2.5:</span>
            <span class="map-popup-value-mobile text-pm25">${data.pm25}</span>
          </div>
        </div>
        
        <div class="map-popup-footer-mobile">
          ${formatTime(data.timestamp)}
        </div>
      </div>
    `;
  } else {
    return `
      <div class="map-popup">
        <div class="map-popup-header">
          <div class="map-popup-icon">🌡️</div>
          <strong class="map-popup-title">Monitor Calitate Aer</strong>
        </div>
        
        <div class="map-popup-data">
          <div class="map-popup-row">
            <span class="map-popup-label">ICA:</span>
            <span class="map-popup-value ${getAQIClass(data.aqi)}">${data.aqi}</span>
          </div>
          
          <div class="map-popup-row">
            <span class="map-popup-label">Temperatură:</span>
            <span class="map-popup-value text-temperature">${data.temperature}°C</span>
          </div>
          
          <div class="map-popup-row">
            <span class="map-popup-label">Umiditate:</span>
            <span class="map-popup-value text-humidity">${data.humidity}%</span>
          </div>
          
          <div class="map-popup-row">
            <span class="map-popup-label">PM2.5:</span>
            <span class="map-popup-value text-pm25">${data.pm25} μg/m³</span>
          </div>
          
          <div class="map-popup-row">
            <span class="map-popup-label">PM10:</span>
            <span class="map-popup-value text-pm10">${data.pm10} μg/m³</span>
          </div>
        </div>
        
        <div class="map-popup-footer">
          Ultima actualizare: ${formatTime(data.timestamp)}
        </div>
      </div>
    `;
  }
};

export const initializeMap = async (mapRef, latitude, longitude, getLatestSensorData) => {
  if (!mapRef.current) return { map: null, marker: null, infoWindow: null };
  
  try {
    const loader = new Loader({
      apiKey: 'AIzaSyDpQV9gHgpn7z4klFSg3qFeK_lxPiz4iX4',
      version: 'weekly',
      libraries: ['maps']
    });

    await loader.load();

    const mapOptions = {
      center: { lat: latitude, lng: longitude },
      zoom: 16,
      mapTypeId: 'roadmap',
      styles: [
        {
          "featureType": "all",
          "elementType": "geometry.fill",
          "stylers": [
            {
              "weight": "2.00"
            }
          ]
        },
        {
          "featureType": "all",
          "elementType": "geometry.stroke",
          "stylers": [
            {
              "color": "#9c9c9c"
            }
          ]
        },
        {
          "featureType": "all",
          "elementType": "labels.text",
          "stylers": [
            {
              "visibility": "on"
            }
          ]
        },
        {
          "featureType": "landscape",
          "elementType": "all",
          "stylers": [
            {
              "color": "#f2f2f2"
            }
          ]
        },
        {
          "featureType": "landscape",
          "elementType": "geometry.fill",
          "stylers": [
            {
              "color": "#ffffff"
            }
          ]
        },
        {
          "featureType": "poi",
          "elementType": "all",
          "stylers": [
            {
              "visibility": "off"
            }
          ]
        },
        {
          "featureType": "road",
          "elementType": "all",
          "stylers": [
            {
              "saturation": -100
            },
            {
              "lightness": 45
            }
          ]
        },
        {
          "featureType": "road",
          "elementType": "geometry.fill",
          "stylers": [
            {
              "color": "#eeeeee"
            }
          ]
        },
        {
          "featureType": "road",
          "elementType": "labels.text.fill",
          "stylers": [
            {
              "color": "#7b7b7b"
            }
          ]
        },
        {
          "featureType": "road",
          "elementType": "labels.text.stroke",
          "stylers": [
            {
              "color": "#ffffff"
            }
          ]
        },
        {
          "featureType": "road.highway",
          "elementType": "all",
          "stylers": [
            {
              "visibility": "simplified"
            }
          ]
        },
        {
          "featureType": "road.arterial",
          "elementType": "labels.icon",
          "stylers": [
            {
              "visibility": "off"
            }
          ]
        },
        {
          "featureType": "transit",
          "elementType": "all",
          "stylers": [
            {
              "visibility": "off"
            }
          ]
        },
        {
          "featureType": "water",
          "elementType": "all",
          "stylers": [
            {
              "color": "#46bcec"
            },
            {
              "visibility": "on"
            }
          ]
        },
        {
          "featureType": "water",
          "elementType": "geometry.fill",
          "stylers": [
            {
              "color": "#c8d7d4"
            }
          ]
        },
        {
          "featureType": "water",
          "elementType": "labels.text.fill",
          "stylers": [
            {
              "color": "#070707"
            }
          ]
        },
        {
          "featureType": "water",
          "elementType": "labels.text.stroke",
          "stylers": [
            {
              "color": "#ffffff"
            }
          ]
        }
      ]
    };

    const newMap = new window.google.maps.Map(mapRef.current, mapOptions);

    const isMobile = window.innerWidth <= 768;
    const infoWindowInstance = new window.google.maps.InfoWindow({
      pixelOffset: new window.google.maps.Size(0, isMobile ? -30 : -40),
      disableAutoPan: false,
      maxWidth: isMobile ? 200 : 340,
      headerContent: '',
      headerDisabled: true
    });

    const newMarker = new window.google.maps.Marker({
      position: { lat: latitude, lng: longitude },
      map: newMap,
      title: 'Monitor Calitate Aer',
      icon: {
        url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${isMobile ? 28 : 32}" height="${isMobile ? 28 : 32}">
            <path fill="#EF4444" stroke="#3B82F6" stroke-width="2" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        `),
        scaledSize: new window.google.maps.Size(isMobile ? 28 : 32, isMobile ? 28 : 32),
        anchor: new window.google.maps.Point(isMobile ? 14 : 16, isMobile ? 28 : 32),
      }
    });

    newMarker.addListener('mouseover', () => {
      const sensorInfo = getLatestSensorData();
      if (infoWindowInstance && sensorInfo) {
        infoWindowInstance.setContent(createPopupContent(sensorInfo));
        infoWindowInstance.open(newMap, newMarker);
      }
    });

    newMarker.addListener('mouseout', () => {
      if (infoWindowInstance) {
        infoWindowInstance.close();
      }
    });

    newMarker.addListener('click', () => {
      newMap.setCenter(newMarker.getPosition());
      newMap.setZoom(18);
      const sensorInfo = getLatestSensorData();
      if (infoWindowInstance && sensorInfo) {
        infoWindowInstance.setContent(createPopupContent(sensorInfo));
        infoWindowInstance.open(newMap, newMarker);
      }
    });

    if (isMobile) {
      newMap.addListener('click', () => {
        if (infoWindowInstance) {
          infoWindowInstance.close();
        }
      });
    }

    return { 
      map: newMap, 
      marker: newMarker, 
      infoWindow: infoWindowInstance 
    };

  } catch (error) {
    console.error('Error loading Google Maps:', error);
    return { map: null, marker: null, infoWindow: null };
  }
};


export const updateMarkerPosition = (marker, map, latitude, longitude) => {
  if (marker && latitude && longitude) {
    const newPosition = { lat: latitude, lng: longitude };
    marker.setPosition(newPosition);
    if (map) {
      map.setCenter(newPosition);
    }
  }
};

export const mapControlActions = {
  centerOnDevice: (map, latitude, longitude) => {
    if (map) {
      map.setCenter({ lat: latitude, lng: longitude });
    }
  },
  
  resetZoom: (map) => {
    if (map) {
      map.setZoom(15);
    }
  },
  
  setSatelliteView: (map) => {
    if (map) {
      map.setMapTypeId('hybrid');
    }
  },
  
  setRoadView: (map) => {
    if (map) {
      map.setMapTypeId('roadmap');
    }
  }
};