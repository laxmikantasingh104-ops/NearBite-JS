'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_LOCATION } from '@nearbite/shared';

const STORAGE_KEY = 'nearbite_selected_location_v1';
const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [location, setLocation] = useState({
    label: DEFAULT_LOCATION.label,
    city: DEFAULT_LOCATION.city,
    area: DEFAULT_LOCATION.area,
    coordinates: DEFAULT_LOCATION.coordinates, // [lng, lat]
    source: 'preset', // 'preset' | 'gps' | 'manual'
  });
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable' | 'timeout'
  const [gpsMessage, setGpsMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.coordinates) && parsed.coordinates.length === 2) {
          setLocation(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistLocation = useCallback((nextLoc) => {
    setLocation(nextLoc);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLoc));
    } catch {
      // ignore
    }
  }, []);

  const selectPresetLocation = useCallback(
    (preset) => {
      persistLocation({
        label: preset.label,
        city: preset.city || '',
        area: preset.area || '',
        coordinates: preset.coordinates, // [lng, lat]
        source: 'manual',
      });
      setGpsStatus('idle');
      setGpsMessage('');
      setModalOpen(false);
    },
    [persistLocation]
  );

  const requestCurrentLocation = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      setGpsMessage('Geolocation is not supported by this browser. Please select your area manually.');
      return;
    }

    setGpsStatus('locating');
    setGpsMessage('Detecting your current location...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        persistLocation({
          label: 'Current Location',
          city: '',
          area: '',
          coordinates: [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))], // GeoJSON [lng, lat]
          source: 'gps',
        });
        setGpsStatus('granted');
        setGpsMessage('Using your current GPS location.');
        setModalOpen(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGpsStatus('denied');
          setGpsMessage('Location permission was denied. Pick a city or area manually — NearBite works great without GPS.');
        } else if (error.code === error.TIMEOUT) {
          setGpsStatus('timeout');
          setGpsMessage('Location request timed out. Try again or choose your area manually.');
        } else {
          setGpsStatus('unavailable');
          setGpsMessage('Your location is currently unavailable. Choose an area manually.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }, [persistLocation]);

  return (
    <LocationContext.Provider
      value={{
        location,
        lat: location.coordinates[1],
        lng: location.coordinates[0],
        gpsStatus,
        gpsMessage,
        modalOpen,
        openLocationModal: () => setModalOpen(true),
        closeLocationModal: () => setModalOpen(false),
        selectPresetLocation,
        requestCurrentLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation must be used inside LocationProvider');
  return ctx;
}
