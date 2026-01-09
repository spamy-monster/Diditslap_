
import React, { useEffect, useRef } from 'react';
import { TheaterLocation } from '../types';

interface TheaterMapProps {
  locations: TheaterLocation[];
}

const TheaterMap: React.FC<TheaterMapProps> = ({ locations }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<any>(null);
  const markers = useRef<any[]>([]);

  useEffect(() => {
    // FIX: Cast window to any to access the global Leaflet object 'L' which is loaded via CDN
    const L = (window as any).L;
    if (!mapRef.current || !L) return;

    // Initialize map if not already done
    if (!leafletMap.current) {
      leafletMap.current = L.map(mapRef.current).setView([40.7128, -74.0060], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(leafletMap.current);
    }

    // Clear existing markers
    markers.current.forEach(m => m.remove());
    markers.current = [];

    if (locations.length > 0) {
      const latLngs: [number, number][] = [];
      
      locations.forEach(loc => {
        const marker = L.marker([loc.lat, loc.lng])
          .addTo(leafletMap.current)
          .bindPopup(`
            <div class="p-1">
              <h4 class="font-bold text-sm mb-1">${loc.name}</h4>
              <p class="text-xs text-slate-400 mb-2">${loc.address || 'Theater Location'}</p>
              ${loc.showtimes ? `<div class="flex flex-wrap gap-1">${loc.showtimes.map((s: string) => `<span class="bg-violet-600/20 text-violet-400 px-1 rounded text-[10px] border border-violet-500/30">${s}</span>`).join('')}</div>` : ''}
            </div>
          `);
        markers.current.push(marker);
        latLngs.push([loc.lat, loc.lng]);
      });

      // Fit map to markers
      if (latLngs.length > 1) {
        leafletMap.current.fitBounds(latLngs, { padding: [50, 50] });
      } else {
        leafletMap.current.setView(latLngs[0], 13);
      }
    }

    return () => {
      // Don't destroy map on every re-render to avoid flashing, 
      // just updating markers is usually enough.
    };
  }, [locations]);

  return (
    <div className="w-full h-full relative group">
      <div ref={mapRef} className="w-full h-full z-0" />
      {locations.length === 0 && (
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-xl">
           <p className="text-slate-500 font-medium">No theater locations pinned yet.</p>
        </div>
      )}
    </div>
  );
};

export default TheaterMap;
