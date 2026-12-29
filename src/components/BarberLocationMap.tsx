import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Car, Clock, Crosshair, ExternalLink, Footprints, MapPin } from 'lucide-react';
import { haversineKm, MEDELLIN_SECTORS } from '../data/atelierData';
import { BarberAccount } from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

type TravelModeKey = 'DRIVING' | 'WALKING';

interface RouteInfo {
  durationMin: number;
  distanceKm: number;
  approximate: boolean;
}

interface RouteOverlayProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  travelMode: TravelModeKey;
  onRouteComputed: (info: RouteInfo) => void;
  onLoading: (loading: boolean) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

const RouteOverlay: React.FC<RouteOverlayProps> = ({
  originLat,
  originLng,
  destLat,
  destLng,
  travelMode,
  onRouteComputed,
  onLoading,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const cbRef = useRef({ onRouteComputed, onLoading });
  cbRef.current = { onRouteComputed, onLoading };

  useEffect(() => {
    if (!map || !routesLib) return;

    const requestKey = `${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      cbRef.current.onLoading(true);

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };
      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        cbRef.current.onLoading(false);

        const route = routes?.[0];
        if (!route) {
          const fallbackKm = haversineKm(originLat, originLng, destLat, destLng);
          const speedKmPerMin = travelMode === 'WALKING' ? 0.08 : 0.42;
          cbRef.current.onRouteComputed({
            durationMin: Math.max(1, Math.round(fallbackKm / speedKmPerMin)),
            distanceKm: fallbackKm,
            approximate: true,
          });
          return;
        }

        const newPolylines = route.createPolylines();
        newPolylines.forEach((poly: google.maps.Polyline) => {
          poly.setOptions({
            strokeColor: '#D4AF37',
            strokeOpacity: 0.95,
            strokeWeight: 5,
          });
          poly.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (route.viewport) {
          map.fitBounds(route.viewport, 44);
        }

        const distKm =
          typeof route.distanceMeters === 'number'
            ? route.distanceMeters / 1000
            : haversineKm(originLat, originLng, destLat, destLng);
        const durMin =
          typeof route.durationMillis === 'number'
            ? Math.max(1, Math.round(route.durationMillis / 60000))
            : Math.max(1, Math.round(distKm / (travelMode === 'WALKING' ? 0.08 : 0.42)));

        cbRef.current.onRouteComputed({
          durationMin: durMin,
          distanceKm: distKm,
          approximate: false,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        cbRef.current.onLoading(false);

        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        const fallbackKm = haversineKm(originLat, originLng, destLat, destLng);
        const speedKmPerMin = travelMode === 'WALKING' ? 0.08 : 0.42;
        cbRef.current.onRouteComputed({
          durationMin: Math.max(1, Math.round(fallbackKm / speedKmPerMin)),
          distanceKm: fallbackKm,
          approximate: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, originLat, originLng, destLat, destLng, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

interface BarberLocationMapProps {
  barber: BarberAccount;
}

export const BarberLocationMap: React.FC<BarberLocationMapProps> = ({ barber }) => {
  const sectorFallback = useMemo(
    () => MEDELLIN_SECTORS.find((s) => s.name === barber.sector) ?? MEDELLIN_SECTORS[0],
    [barber.sector]
  );

  const hasExactPin = barber.shopLat != null && barber.shopLng != null;
  const destLat = barber.shopLat ?? sectorFallback.lat;
  const destLng = barber.shopLng ?? sectorFallback.lng;
  const displayAddress = barber.shopAddress || `${barber.sector}, Medellín, Antioquia`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [travelMode, setTravelMode] = useState<TravelModeKey>('DRIVING');
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Tu navegador no admite geolocalización.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoLoading(false);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Permiso de ubicación denegado. Actívalo en tu navegador para ver los minutos de distancia.');
        } else {
          setGeoError('No pudimos obtener tu ubicación en este momento.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="mt-6 rounded-2xl border border-[#D4AF37]/30 bg-[#0D0C0A] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Ubicación en Google Maps</span>
          </p>
          <p className="mt-0.5 text-xs text-[#E5E0D5] leading-snug">
            {displayAddress}
          </p>
          {!hasExactPin && (
            <p className="mt-0.5 text-[11px] text-[#8F897D]">
              Referencia aproximada del sector ({barber.sector}). El barbero puede fijar el pin exacto en su perfil.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRequestLocation}
          disabled={geoLoading}
          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>
            {geoLoading
              ? 'Ubicando...'
              : userCoords
                ? 'Actualizar mi ubicación'
                : 'Aceptar ubicación y ver minutos'}
          </span>
        </button>
      </div>

      {geoError && <p className="text-xs text-[#F3E3B3]">{geoError}</p>}

      {userCoords && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#17150F] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[#F5F2EB]">
            <Clock className="w-4 h-4 text-[#D4AF37] shrink-0" />
            {routeLoading ? (
              <span className="text-[#A8A297]">Calculando tiempo de llegada...</span>
            ) : routeInfo ? (
              <span>
                Estás a{' '}
                <strong className="font-mono tabular-nums text-[#D4AF37]">
                  {routeInfo.durationMin} min
                </strong>{' '}
                ({routeInfo.distanceKm < 1
                  ? `${Math.round(routeInfo.distanceKm * 1000)} m`
                  : `${routeInfo.distanceKm.toFixed(1)} km`}
                {routeInfo.approximate ? ', estimado' : ''})
              </span>
            ) : (
              <span className="text-[#A8A297]">Listo para calcular tu ruta.</span>
            )}
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-[#2C2820] bg-[#0A0A0A] p-0.5">
            <button
              type="button"
              onClick={() => setTravelMode('DRIVING')}
              className={`min-h-[28px] inline-flex items-center gap-1 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                travelMode === 'DRIVING'
                  ? 'bg-[#D4AF37] text-[#0A0A0A]'
                  : 'text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              <Car className="w-3 h-3" />
              <span>Carro</span>
            </button>
            <button
              type="button"
              onClick={() => setTravelMode('WALKING')}
              className={`min-h-[28px] inline-flex items-center gap-1 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                travelMode === 'WALKING'
                  ? 'bg-[#D4AF37] text-[#0A0A0A]'
                  : 'text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              <Footprints className="w-3 h-3" />
              <span>A pie</span>
            </button>
          </div>
        </div>
      )}

      {MAPS_API_KEY ? (
        <div className="h-[240px] w-full overflow-hidden rounded-xl border border-[#26231D] bg-[#121210]">
          <APIProvider
            apiKey={MAPS_API_KEY}
            language="es"
            region="CO"
            libraries={['marker', 'routes']}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              colorScheme="DARK"
              defaultCenter={{ lat: destLat, lng: destLng }}
              defaultZoom={15}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="h-full w-full"
            >
              <AdvancedMarker position={{ lat: destLat, lng: destLng }} title={barber.shopName}>
                <div className="flex items-center gap-1 rounded-full border border-[#F3E3B3] bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold text-[#0A0A0A] shadow-lg">
                  <MapPin className="w-3 h-3" />
                  <span>{barber.shopName}</span>
                </div>
              </AdvancedMarker>

              {userCoords && (
                <>
                  <AdvancedMarker position={userCoords} title="Tu ubicación" zIndex={50}>
                    <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#F5F2EB] shadow-md">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#25D366]" />
                    </div>
                  </AdvancedMarker>
                  <RouteOverlay
                    originLat={userCoords.lat}
                    originLng={userCoords.lng}
                    destLat={destLat}
                    destLng={destLng}
                    travelMode={travelMode}
                    onRouteComputed={setRouteInfo}
                    onLoading={setRouteLoading}
                  />
                </>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="rounded-xl border border-[#26231D] bg-[#121210] p-4 text-xs text-[#A8A297]">
          Mapa interactivo no disponible en este momento.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8F897D]">
        <span>Tu ubicación solo se usa al pulsar el botón para calcular la ruta.</span>
        <a
          href={barber.shopMapsURI || directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37] hover:text-[#F3E3B3]"
        >
          <span>Abrir en Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
