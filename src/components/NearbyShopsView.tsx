import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Clock,
  Crosshair,
  ExternalLink,
  MapPin,
  Navigation,
  Search,
  Star,
} from 'lucide-react';
import {
  countOpenSlotsToday,
  formatDistance,
  getTodayISO,
  haversineKm,
  MEDELLIN_SECTORS,
} from '../data/atelierData';
import { Appointment, BarberAccount, Barbershop } from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface NearbyShopsViewProps {
  barbers: BarberAccount[];
  appointments: Appointment[];
  onSelectShop: (shop: Barbershop) => void;
}

interface ShopMarkerProps {
  shop: Barbershop;
  selected: boolean;
  openBlocks: number;
  travelMin: number | null;
  onSelect: (shop: Barbershop) => void;
  onReserve: (shop: Barbershop) => void;
}

const ShopMarker: React.FC<ShopMarkerProps> = ({
  shop,
  selected,
  openBlocks,
  travelMin,
  onSelect,
  onReserve,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: shop.lat, lng: shop.lng }}
        title={shop.name}
        onClick={() => onSelect(shop)}
        zIndex={selected ? 50 : 10}
      >
        <div
          className={`flex items-center justify-center rounded-full border px-2.5 py-1 text-[11px] font-mono font-semibold shadow-lg transition-transform ${
            selected
              ? 'scale-110 border-[#F3E3B3] bg-[#D4AF37] text-[#0A0A0A]'
              : 'border-[#D4AF37]/80 bg-[#121210] text-[#F3E3B3]'
          }`}
        >
          {shop.distanceKm != null ? formatDistance(shop.distanceKm) : 'Roser'}
        </div>
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => onSelect({ ...shop, id: '__clear__' })}
        >
          <div className="bg-[#121210] text-[#F5F2EB] p-1">
            <p className="font-semibold text-sm text-[#F5F2EB] leading-snug">{shop.name}</p>
            <p className="mt-1 text-xs text-[#A8A297] leading-snug">{shop.address}</p>
            <p className="mt-1.5 text-[11px] font-mono text-[#D4AF37]">
              {openBlocks} bloques libres hoy · {formatDistance(shop.distanceKm)}
              {travelMin != null ? ` · ~${travelMin} min` : ''}
            </p>
            {shop.source === 'atelier_hub' && typeof shop.isOpen === 'boolean' && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className={`h-2 w-2 rounded-full ${
                    shop.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-[#6E685C]'
                  }`}
                />
                <span className={shop.isOpen ? 'text-emerald-300' : 'text-[#8F897D]'}>
                  {shop.isOpen ? 'Abierta ahora · Disponible' : 'Cerrada'}
                </span>
              </p>
            )}
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onReserve(shop)}
                className="flex-1 min-h-[34px] rounded-lg bg-[#D4AF37] px-3 text-xs font-semibold text-[#0A0A0A] hover:bg-[#E2C258] transition-colors cursor-pointer"
              >
                Reservar aquí
              </button>
              {shop.googleMapsURI && (
                <a
                  href={shop.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] inline-flex items-center justify-center rounded-lg border border-[#2C2820] px-2.5 text-xs text-[#E5E0D5] hover:border-[#D4AF37]"
                  aria-label="Abrir en Google Maps"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface RouteDurationTrackerProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  onMinutes: (mins: number | null) => void;
}

const RouteDurationTracker: React.FC<RouteDurationTrackerProps> = ({
  originLat,
  originLng,
  destLat,
  destLng,
  onMinutes,
}) => {
  const routesLib = useMapsLibrary('routes');
  const lastKeyRef = useRef<string | null>(null);
  const onMinutesRef = useRef(onMinutes);
  onMinutesRef.current = onMinutes;

  useEffect(() => {
    if (!routesLib) return;
    const key = `${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
    if (lastKeyRef.current === key) return;
    let cancelled = false;
    routesLib.Route.computeRoutes({
      origin: { lat: originLat, lng: originLng },
      destination: { lat: destLat, lng: destLng },
      travelMode: 'DRIVING',
      fields: ['durationMillis'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        lastKeyRef.current = key;
        const ms = routes?.[0]?.durationMillis;
        if (typeof ms === 'number') {
          onMinutesRef.current(Math.max(1, Math.round(ms / 60000)));
        } else {
          const km = haversineKm(originLat, originLng, destLat, destLng);
          onMinutesRef.current(Math.max(1, Math.round(km / 0.42)));
        }
      })
      .catch(() => {
        if (cancelled) return;
        lastKeyRef.current = key;
        const km = haversineKm(originLat, originLng, destLat, destLng);
        onMinutesRef.current(Math.max(1, Math.round(km / 0.42)));
      });
    return () => {
      cancelled = true;
    };
  }, [routesLib, originLat, originLng, destLat, destLng]);

  return null;
};

interface MapControllerProps {
  centerLat: number;
  centerLng: number;
  queryText: string;
  onResults: (shops: Barbershop[], sourceNote: string) => void;
  onLoading: (loading: boolean) => void;
  onError: (msg: string) => void;
}

const PlacesSearcher: React.FC<MapControllerProps> = ({
  centerLat,
  centerLng,
  queryText,
  onResults,
  onLoading,
  onError,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastFetchedKeyRef = useRef<string>('');
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const callbacksRef = useRef({ onResults, onLoading, onError });
  callbacksRef.current = { onResults, onLoading, onError };

  // Smooth pan when center changes
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: centerLat, lng: centerLng });
  }, [map, centerLat, centerLng]);

  useEffect(() => {
    if (!placesLib) return;
    const requestKey = `${centerLat.toFixed(3)},${centerLng.toFixed(3)}|${queryText.trim().toLowerCase()}`;
    if (lastFetchedKeyRef.current === requestKey) return;
    if (inFlightRef.current?.key === requestKey) return;

    let cancelled = false;
    callbacksRef.current.onLoading(true);
    callbacksRef.current.onError('');

    const run = async () => {
      try {
        const PlaceClass = placesLib.Place;
        const RankPref = placesLib.SearchNearbyRankPreference;
        let places: google.maps.places.Place[] = [];

        if (queryText.trim()) {
          const resp = await PlaceClass.searchByText({
            textQuery: `barbería ${queryText.trim()} Medellín`,
            fields: [
              'id',
              'displayName',
              'location',
              'formattedAddress',
              'rating',
              'userRatingCount',
              'businessStatus',
              'googleMapsURI',
            ],
            locationBias: { lat: centerLat, lng: centerLng },
            maxResultCount: 10,
            language: 'es',
            region: 'CO',
          });
          places = resp.places || [];
        } else {
          const resp = await PlaceClass.searchNearby({
            fields: [
              'id',
              'displayName',
              'location',
              'formattedAddress',
              'rating',
              'userRatingCount',
              'businessStatus',
              'googleMapsURI',
            ],
            locationRestriction: {
              center: { lat: centerLat, lng: centerLng },
              radius: 3500,
            },
            includedPrimaryTypes: ['barber_shop'],
            maxResultCount: 10,
            rankPreference: RankPref.DISTANCE,
            language: 'es',
            region: 'CO',
          });
          places = resp.places || [];

          if (places.length === 0) {
            const textFallback = await PlaceClass.searchByText({
              textQuery: 'barbería Medellín',
              fields: [
                'id',
                'displayName',
                'location',
                'formattedAddress',
                'rating',
                'userRatingCount',
                'businessStatus',
                'googleMapsURI',
              ],
              locationBias: { lat: centerLat, lng: centerLng },
              maxResultCount: 10,
              language: 'es',
              region: 'CO',
            });
            places = textFallback.places || [];
          }
        }

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        const mapped: Barbershop[] = places
          .filter((p) => p.location != null)
          .map((p, idx) => {
            const loc = p.location!;
            const lat = typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as { lat: number }).lat;
            const lng = typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as { lng: number }).lng;
            return {
              id: p.id || `gmp-shop-${idx}`,
              placeId: p.id,
              name: p.displayName || 'Barbería en Medellín',
              address: p.formattedAddress || 'Medellín, Antioquia',
              lat,
              lng,
              rating: p.rating ?? undefined,
              userRatingCount: p.userRatingCount ?? undefined,
              businessStatus: p.businessStatus ? String(p.businessStatus) : undefined,
              googleMapsURI: p.googleMapsURI ?? undefined,
              source: 'google_maps' as const,
              distanceKm: haversineKm(centerLat, centerLng, lat, lng),
            };
          })
          .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));

        callbacksRef.current.onResults(
          mapped,
          mapped.length > 0
            ? `${mapped.length} barberías encontradas cerca de tu ubicación en Google Maps.`
            : 'No se encontraron resultados en este radio. Prueba otro sector de Medellín.'
        );
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        callbacksRef.current.onError(
          'No fue posible consultar Google Places en este momento. Puedes seguir reservando en las estaciones Roser de Medellín.'
        );
      } finally {
        if (!cancelled) {
          callbacksRef.current.onLoading(false);
        }
        inFlightRef.current = null;
      }
    };

    const p = run();
    inFlightRef.current = { key: requestKey, promise: p };

    return () => {
      cancelled = true;
    };
  }, [placesLib, centerLat, centerLng, queryText]);

  return null;
};

export const NearbyShopsView: React.FC<NearbyShopsViewProps> = ({
  barbers,
  appointments,
  onSelectShop,
}) => {
  const [selectedSectorId, setSelectedSectorId] = useState(MEDELLIN_SECTORS[0].id);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [geoLoading, setGeoLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [committedQuery, setCommittedQuery] = useState('');
  const [placesShops, setPlacesShops] = useState<Barbershop[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState('');
  const [sourceNote, setSourceNote] = useState('Elige un sector de Medellín o activa tu GPS para ver las barberías más cercanas.');
  const [activeShopId, setActiveShopId] = useState<string | null>(null);
  const [activeTravelMin, setActiveTravelMin] = useState<number | null>(null);

  const activeSector = useMemo(
    () => MEDELLIN_SECTORS.find((s) => s.id === selectedSectorId) ?? MEDELLIN_SECTORS[0],
    [selectedSectorId]
  );

  const centerLat = userCoords ? userCoords.lat : activeSector.lat;
  const centerLng = userCoords ? userCoords.lng : activeSector.lng;

  const barberShops = useMemo<Barbershop[]>(() => {
    return barbers
      .filter((b) => b.shopLat != null && b.shopLng != null)
      .map((b) => ({
        id: `atelier-barber-${b.id}`,
        placeId: b.shopPlaceId,
        name: b.shopName,
        address: b.shopAddress || `${b.sector}, Medellín, Antioquia`,
        lat: b.shopLat as number,
        lng: b.shopLng as number,
        googleMapsURI: b.shopMapsURI,
        source: 'atelier_hub' as const,
        distanceKm: haversineKm(centerLat, centerLng, b.shopLat as number, b.shopLng as number),
        isOpen: Boolean(b.isAvailable),
      }));
  }, [barbers, centerLat, centerLng]);

  const combinedShops = useMemo<Barbershop[]>(() => {
    return [...barberShops, ...placesShops].sort(
      (a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99)
    );
  }, [barberShops, placesShops]);

  const activeShop = useMemo(
    () => combinedShops.find((s) => s.id === activeShopId) ?? null,
    [combinedShops, activeShopId]
  );

  const todayISO = getTodayISO();

  const totalOpenToday = useMemo(
    () => countOpenSlotsToday(barbers.map((b) => b.id), todayISO, appointments, 30),
    [barbers, todayISO, appointments]
  );

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Tu navegador no admite geolocalización. Elige un sector de Medellín.');
      return;
    }
    setGeoLoading(true);
    setGeoStatus('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoLoading(false);
        setGeoStatus('Ubicación GPS activa. Mostrando barberías ordenadas por cercanía.');
        setCommittedQuery('');
        setSearchInput('');
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('Permiso de ubicación denegado. Puedes explorar los sectores de Medellín.');
        } else {
          setGeoStatus('No pudimos obtener tu ubicación precisa. Mostrando sector seleccionado.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSectorSelect = (sectorId: string) => {
    setSelectedSectorId(sectorId);
    setUserCoords(null);
    setGeoStatus('');
    setCommittedQuery('');
    setSearchInput('');
    setActiveShopId(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCommittedQuery(searchInput.trim());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#D4AF37]">
            Geolocalización · Medellín, Colombia
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F5F2EB] text-balance">
            Barberías más cercanas a ti
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#A8A297] leading-relaxed">
            Activa tu ubicación o elige tu barrio en Medellín para consultar disponibilidad en Google Maps y reservar con bloqueo anti-choques (09:00 a 19:00).
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseLocation}
          disabled={geoLoading}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Crosshair className="w-4 h-4 shrink-0" />
          <span>{geoLoading ? 'Localizando...' : userCoords ? 'Actualizar mi ubicación' : 'Usar mi ubicación'}</span>
        </button>
      </div>

      {/* Controls toolbar */}
      <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-y border-[#26231D] py-4">
        <div className="flex flex-wrap items-center gap-2">
          {MEDELLIN_SECTORS.map((sector) => {
            const active = !userCoords && selectedSectorId === sector.id;
            return (
              <button
                key={sector.id}
                type="button"
                onClick={() => handleSectorSelect(sector.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#0A0A0A]'
                    : 'bg-[#141310] text-[#C8C2B6] border border-[#26231D] hover:border-[#D4AF37]/50 hover:text-[#F5F2EB]'
                }`}
              >
                {sector.name}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-[#7E786C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Barrio o nombre en Medellín"
              className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#121210] pl-9 pr-3 text-xs sm:text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl border border-[#D4AF37]/40 bg-[#141310] text-xs font-medium text-[#D4AF37] hover:bg-[#1D1A13] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </div>

      {geoStatus && (
        <p className="mt-3 text-xs text-[#D4AF37] flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 shrink-0" />
          <span>{geoStatus}</span>
        </p>
      )}

      {/* Split Map + List */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Map Column */}
        <div className="lg:col-span-7 min-h-[380px] lg:min-h-[540px] rounded-2xl overflow-hidden border border-[#26231D] bg-[#121210] relative">
          {MAPS_API_KEY ? (
            <APIProvider apiKey={MAPS_API_KEY} language="es" region="CO" libraries={['places', 'marker', 'routes']}>
              <GoogleMap
                mapId="DEMO_MAP_ID"
                colorScheme="DARK"
                defaultCenter={{ lat: centerLat, lng: centerLng }}
                defaultZoom={14}
                gestureHandling="greedy"
                disableDefaultUI={false}
                streetViewControl={false}
                mapTypeControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="w-full h-full min-h-[380px] lg:min-h-[540px]"
              >
                <PlacesSearcher
                  centerLat={centerLat}
                  centerLng={centerLng}
                  queryText={committedQuery}
                  onResults={(list, note) => {
                    setPlacesShops(list);
                    setSourceNote(note);
                  }}
                  onLoading={setLoadingPlaces}
                  onError={setPlacesError}
                />

                {userCoords && activeShop && (
                  <RouteDurationTracker
                    originLat={userCoords.lat}
                    originLng={userCoords.lng}
                    destLat={activeShop.lat}
                    destLng={activeShop.lng}
                    onMinutes={setActiveTravelMin}
                  />
                )}

                {/* User / reference center marker */}
                <AdvancedMarker
                  position={{ lat: centerLat, lng: centerLng }}
                  title={userCoords ? 'Tu ubicación' : activeSector.name}
                  zIndex={60}
                >
                  <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#F5F2EB] shadow-md">
                    <div className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
                  </div>
                </AdvancedMarker>

                {combinedShops.map((shop) => {
                  const shopBarberId = shop.id.startsWith('atelier-barber-')
                    ? shop.id.replace('atelier-barber-', '')
                    : null;
                  const shopOpenBlocks = shopBarberId
                    ? countOpenSlotsToday([shopBarberId], todayISO, appointments, 30)
                    : totalOpenToday;
                  return (
                    <ShopMarker
                      key={shop.id}
                      shop={shop}
                      selected={activeShopId === shop.id}
                      openBlocks={shopOpenBlocks}
                      travelMin={activeShopId === shop.id ? activeTravelMin : null}
                    onSelect={(s) => {
                      setActiveTravelMin(null);
                      setActiveShopId(s.id === '__clear__' ? null : s.id);
                    }}
                      onReserve={onSelectShop}
                    />
                  );
                })}
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center p-8 text-center">
              <MapPin className="w-8 h-8 text-[#D4AF37]" />
              <p className="mt-3 font-display text-2xl text-[#F5F2EB]">
                Mapa de Medellín no disponible
              </p>
              <p className="mt-2 max-w-sm text-xs text-[#A8A297]">
                Configura la clave de Google Maps para cargar los pines en tiempo real. Mientras tanto puedes reservar con nuestros maestros barberos.
              </p>
            </div>
          )}
        </div>

        {/* List Column */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#26231D]">
            <p className="text-xs text-[#A8A297]">
              {loadingPlaces ? 'Buscando barberías cercanas...' : sourceNote}
            </p>
            <span className="font-mono tabular-nums text-xs text-[#D4AF37] whitespace-nowrap shrink-0">
              {barbers.length} barberos
            </span>
          </div>

          {placesError && (
            <div className="mt-3 rounded-xl border border-[#D4AF37]/30 bg-[#1B170F] px-3.5 py-3 text-xs text-[#F3E3B3]">
              {placesError}
            </div>
          )}

          <div className="mt-3 space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {combinedShops.map((shop) => {
              const isSelected = activeShopId === shop.id;
              return (
                <article
                  key={shop.id}
                  onClick={() => {
                    setActiveTravelMin(null);
                    setActiveShopId(shop.id);
                  }}
                  className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#171510]'
                      : 'border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {shop.source === 'atelier_hub' && (
                        <p className="text-[10px] font-semibold text-[#D4AF37] mb-0.5 flex items-center gap-1.5">
                          <span>Sede Barbería Roser</span>
                          {typeof shop.isOpen === 'boolean' && (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                shop.isOpen ? 'text-emerald-300' : 'text-[#8F897D]'
                              }`}
                            >
                              ·
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  shop.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-[#6E685C]'
                                }`}
                              />
                              {shop.isOpen ? 'Abierta ahora' : 'Cerrada'}
                            </span>
                          )}
                        </p>
                      )}
                      <h3 className="font-display text-xl font-semibold text-[#F5F2EB] leading-snug">
                        {shop.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#A8A297] leading-relaxed">
                        {shop.address}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                      {formatDistance(shop.distanceKm)}
                      {isSelected && activeTravelMin != null && (
                        <span className="mt-0.5 flex items-center justify-end gap-0.5 text-[10px] text-[#F3E3B3]">
                          <Clock className="w-2.5 h-2.5" />~{activeTravelMin} min
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8A297]">
                    {shop.rating != null && (
                      <>
                        <span className="inline-flex items-center gap-1 text-[#F5F2EB] font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]" />
                          {shop.rating.toFixed(1)}
                          {shop.userRatingCount ? ` (${shop.userRatingCount})` : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="font-mono tabular-nums text-[#E5E0D5]">
                      {shop.id.startsWith('atelier-barber-')
                        ? countOpenSlotsToday(
                            [shop.id.replace('atelier-barber-', '')],
                            todayISO,
                            appointments,
                            30
                          )
                        : totalOpenToday}{' '}
                      turnos hoy
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>09:00–19:00</span>
                  </div>

                  <div className="mt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectShop(shop);
                      }}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                    >
                      Ver barberos y horarios
                    </button>
                    {shop.googleMapsURI && (
                      <a
                        href={shop.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#2C2820] text-[#E5E0D5] hover:border-[#D4AF37] transition-colors"
                        aria-label={`Abrir ${shop.name} en Google Maps`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}

            {!loadingPlaces && combinedShops.length === 0 && (
              <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5">
                <p className="font-display text-xl text-[#F5F2EB]">
                  Estación Roser · {activeSector.name}
                </p>
                <p className="mt-1 text-xs text-[#A8A297]">
                  {activeSector.subtitle} — Agenda directa con los maestros barberos activos de la red en Medellín.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onSelectShop({
                      id: `atelier-${activeSector.id}`,
                      name: `Red Roser · ${activeSector.name}`,
                      address: `${activeSector.name}, Medellín, Antioquia`,
                      lat: activeSector.lat,
                      lng: activeSector.lng,
                      source: 'atelier_hub',
                      distanceKm: 0,
                    })
                  }
                  className="mt-4 w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                >
                  Reservar con maestro en {activeSector.name}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Google Maps attribution & privacy reminder */}
      <p className="mt-5 text-[11px] text-[#7E786C]">
        Los nombres, direcciones, calificaciones y coordenadas de barberías cercanas provienen en vivo de Google Maps Platform. Tu ubicación solo se consulta cuando pulsas «Usar mi ubicación».
      </p>
    </div>
  );
};
