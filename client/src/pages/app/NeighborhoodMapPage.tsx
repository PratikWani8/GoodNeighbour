import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, List, Map as MapIcon, LocateFixed, ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage, MAP_TILE_URL } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

// Custom crisp SVG markers so Leaflet icons never fail on bundled asset paths
function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'custom-gn-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:11px;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.22);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

const REQUEST_ICON = createPinIcon('#FF671A', 'R');
const RESOURCE_ICON = createPinIcon('#171717', 'I');
const EVENT_ICON = createPinIcon('#269B65', 'E');
const VOLUNTEER_ICON = createPinIcon('#E8A23A', 'V');

interface MapMarkerRecord {
  id: string;
  kind: 'request' | 'resource' | 'event' | 'volunteer';
  title: string;
  subtitle: string;
  category: string;
  status?: string;
  areaName: string;
  distanceKm?: number;
  coordinates: [number, number]; // [lng, lat]
  link: string;
}

export const NeighborhoodMapPage: React.FC = () => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [distanceKm, setDistanceKm] = useState<'1' | '3' | '5'>('5');
  const [typeFilter, setTypeFilter] = useState<'all' | 'request' | 'resource' | 'event' | 'volunteer'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Open' | 'Available' | 'Upcoming'>('all');
  const [center, setCenter] = useState<[number, number]>(() => {
    const coords = user?.location?.coordinates || [72.8777, 19.076];
    return [coords[1], coords[0]]; // Leaflet uses [lat, lng]
  });
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [records, setRecords] = useState<MapMarkerRecord[]>([]);
  const [selected, setSelected] = useState<MapMarkerRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMapRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lng, lat] = [center[1], center[0]];
      const [reqRes, resRes, evRes, volRes] = await Promise.all([
        api.get<{ requests: Array<{ id: string; title: string; category: string; status: string; distanceKm: number; location: { coordinates: [number, number]; areaName?: string } }> }>('/requests', {
          params: { distanceKm, lng, lat, limit: 30 },
        }),
        api.get<{ resources: Array<{ id: string; title: string; category: string; exchangeType: string; status: string; distanceKm: number; location: { coordinates: [number, number]; areaName?: string } }> }>('/resources', {
          params: { distanceKm, limit: 30 },
        }),
        api.get<{ events: Array<{ id: string; title: string; category: string; date: string; status: string; distanceKm: number; location: { coordinates: [number, number]; areaName?: string } }> }>('/events', {
          params: { distanceKm },
        }),
        api.get<{ volunteers: Array<{ id: string; name: string; skills: string[]; distanceKm: number; location: { coordinates: [number, number]; areaName?: string } }> }>('/users/volunteers', {
          params: { maxDistanceKm: distanceKm },
        }),
      ]);

      const merged: MapMarkerRecord[] = [
        ...reqRes.data.requests.map((r) => ({
          id: `req-${r.id}`,
          kind: 'request' as const,
          title: r.title,
          subtitle: `Help Request · ${r.status}`,
          category: r.category,
          status: r.status,
          areaName: r.location.areaName || 'Local Neighbourhood',
          distanceKm: r.distanceKm,
          coordinates: r.location.coordinates,
          link: `/app/requests?id=${r.id}`,
        })),
        ...resRes.data.resources.map((r) => ({
          id: `res-${r.id}`,
          kind: 'resource' as const,
          title: r.title,
          subtitle: `Resource (${r.exchangeType}) · ${r.status}`,
          category: r.category,
          status: r.status,
          areaName: r.location.areaName || 'Local Neighbourhood',
          distanceKm: r.distanceKm,
          coordinates: r.location.coordinates,
          link: '/app/resources',
        })),
        ...evRes.data.events.map((e) => ({
          id: `ev-${e.id}`,
          kind: 'event' as const,
          title: e.title,
          subtitle: `Community Event · ${e.date}`,
          category: e.category,
          status: e.status,
          areaName: e.location.areaName || 'Community Space',
          distanceKm: e.distanceKm,
          coordinates: e.location.coordinates,
          link: '/app/events',
        })),
        ...volRes.data.volunteers
          .filter((v) => v.location?.coordinates && v.location.coordinates[0] !== 0)
          .map((v) => ({
            id: `vol-${v.id}`,
            kind: 'volunteer' as const,
            title: v.name,
            subtitle: `Volunteer · ${v.skills.slice(0, 2).join(', ') || 'Community Helper'}`,
            category: 'Volunteer',
            status: 'Active',
            areaName: v.location.areaName || 'Local Neighbourhood',
            distanceKm: v.distanceKm,
            coordinates: v.location.coordinates,
            link: '/app/volunteers',
          })),
      ];

      setRecords(merged);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load neighbourhood map records.'));
    } finally {
      setLoading(false);
    }
  }, [center, distanceKm]);

  useEffect(() => {
    void loadMapRecords();
  }, [loadMapRecords]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is not supported in this browser.');
      return;
    }
    setLocationNotice('Requesting one-time location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude]);
        setLocationNotice('Centered on your current area (never tracked continuously).');
      },
      () => {
        setLocationNotice('Location permission declined. Using your profile neighbourhood.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const filtered = records.filter((item) => {
    if (typeFilter !== 'all' && item.kind !== typeFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Privacy Banner */}
      <div className="rounded-2xl border border-[#F0E5DE] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#252525]">
          <ShieldCheck className="w-4 h-4 text-[#FF671A] shrink-0" />
          <span>
            Public map pins show <strong>approximate neighbourhood locations</strong> only—exact home addresses remain private until consent.
          </span>
        </div>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF0E6] px-3 py-1.5 font-semibold text-[#FF671A] hover:bg-[#FF671A] hover:text-white transition-colors cursor-pointer"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          Center Near Me
        </button>
      </div>

      {locationNotice && (
        <p className="text-xs font-medium text-[#777777] px-1">{locationNotice}</p>
      )}

      {/* Filters & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F0E5DE] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'request', 'resource', 'event', 'volunteer'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setTypeFilter(kind)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                typeFilter === kind
                  ? 'bg-[#FF671A] text-white'
                  : 'bg-[#FFF9F5] border border-[#F0E5DE] text-[#252525]'
              }`}
            >
              {kind === 'all' ? 'All Layers' : `${kind}s`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value as '1' | '3' | '5')}
            className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="1">1 km radius</option>
            <option value="3">3 km radius</option>
            <option value="5">5 km radius</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="Open">Open Requests</option>
            <option value="Available">Available Resources</option>
            <option value="Upcoming">Upcoming Events</option>
          </select>

          <div className="inline-flex rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                viewMode === 'map' ? 'bg-white text-[#FF671A] shadow-xs' : 'text-[#777777]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#FF671A] shadow-xs' : 'text-[#777777]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-white p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {viewMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-[500px] rounded-3xl overflow-hidden border border-[#F0E5DE] bg-white relative z-10">
            <MapContainer
              center={center}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url={MAP_TILE_URL}
              />
              <Circle
                center={center}
                radius={Number(distanceKm) * 1000}
                pathOptions={{ color: '#FF671A', fillColor: '#FF671A', fillOpacity: 0.08 }}
              />
              {filtered.map((item) => {
                const icon =
                  item.kind === 'request'
                    ? REQUEST_ICON
                    : item.kind === 'resource'
                      ? RESOURCE_ICON
                      : item.kind === 'event'
                        ? EVENT_ICON
                        : VOLUNTEER_ICON;

                return (
                  <Marker
                    key={item.id}
                    position={[item.coordinates[1], item.coordinates[0]]}
                    icon={icon}
                    eventHandlers={{
                      click: () => setSelected(item),
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-[#171717]">{item.title}</p>
                        <p className="text-[#777777]">{item.subtitle}</p>
                        <Link to={item.link} className="text-[#FF671A] font-semibold underline">
                          Open details →
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl border border-[#F0E5DE] bg-white p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#171717]">
                Map Legend &amp; Selected Pin
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#FF671A]" /> Help Requests</span>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#171717]" /> Resources</span>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#269B65]" /> Events</span>
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#E8A23A]" /> Volunteers</span>
              </div>

              {selected ? (
                <div className="mt-4 pt-4 border-t border-[#F0E5DE] space-y-2">
                  <span className="rounded-full bg-[#FFF0E6] px-2.5 py-0.5 text-[11px] font-bold text-[#FF671A] capitalize">
                    {selected.kind}
                  </span>
                  <h4 className="font-display text-lg font-bold text-[#171717]">
                    {selected.title}
                  </h4>
                  <p className="text-xs text-[#777777]">{selected.subtitle}</p>
                  <p className="text-xs text-[#252525] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF671A]" />
                    {selected.areaName}
                    {selected.distanceKm !== undefined ? ` (~${selected.distanceKm} km)` : ''}
                  </p>
                  <Link
                    to={selected.link}
                    className="inline-block mt-2 rounded-xl bg-[#FF671A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E9560D]"
                  >
                    View Full Details
                  </Link>
                </div>
              ) : (
                <p className="pt-4 border-t border-[#F0E5DE] text-xs text-[#777777]">
                  {loading
                    ? 'Loading map pins...'
                    : `Showing ${filtered.length} nearby items within ${distanceKm} km. Click any marker for details.`}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to={item.link}
              className="rounded-2xl border border-[#F0E5DE] bg-white p-5 hover:border-[#FF671A]/40 transition-all"
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#FF671A]">
                <span>{item.kind}</span>
                <span className="text-[#777777]">
                  {item.distanceKm !== undefined ? `~${item.distanceKm} km` : ''}
                </span>
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-[#171717]">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-[#777777]">{item.subtitle}</p>
              <p className="mt-2 text-xs text-[#252525]">{item.areaName}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
