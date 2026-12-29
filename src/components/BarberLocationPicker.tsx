import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Check, Crosshair, MapPin, Search } from 'lucide-react';
import { MEDELLIN_SECTORS } from '../data/atelierData';
import { BarberAccount } from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

export interface BarberLocationPatch {
  shopAddress: string;
  shopPlaceId?: string;
  shopLat: number;
  shopLng: number;
  shopMapsURI?: string;
}

interface BarberLocationPickerProps {
  barber: BarberAccount;
  onSaveLocation: (patch: BarberLocationPatch) => void;
}

interface PickerInnerProps {
  lat: number;
  lng: number;
  address: string;
  onPick: (coords: {
    lat: number;
    lng: number;
    address?: string;
    placeId?: string;
    mapsURI?: string;
  }) => void;
}

const PickerMapAndSearch: React.FC<PickerInnerProps> = ({
  lat,
  lng,
  address,
  onPick,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState(address);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [openList, setOpenList] = useState(false);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    setQuery(address);
  }, [address]);

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);

  useEffect(() => {
    if (!placesLib || !openList) return;
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const requestKey = `${trimmed.toLowerCase()}::CO`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;
      setSearching(true);
      setSearchError('');

      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
      }

      placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        language: 'es',
        region: 'CO',
        locationBias: {
          center: { lat: 6.2442, lng: -75.5812 },
          radius: 25000,
        },
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions || []);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('429') ||
            msg.includes('Quota')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSuggestions([]);
          setSearching(false);
          setSearchError('No fue posible buscar sugerencias. Puedes escribir tu dirección y tocar el mapa.');
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, openList]);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;
    try {
      const place = pred.toPlace();
      await place.fetchFields({
        fields: ['location', 'formattedAddress', 'googleMapsURI', 'id'],
      });
      if (!place.location) return;
      const nextLat =
        typeof place.location.lat === 'function'
          ? place.location.lat()
          : (place.location as unknown as { lat: number }).lat;
      const nextLng =
        typeof place.location.lng === 'function'
          ? place.location.lng()
          : (place.location as unknown as { lng: number }).lng;
      const label = place.formattedAddress || pred.text.text;

      onPickRef.current({
        lat: nextLat,
        lng: nextLng,
        address: label,
        placeId: place.id,
        mapsURI: place.googleMapsURI ?? undefined,
      });
      setQuery(label);
      setSuggestions([]);
      setOpenList(false);
      sessionTokenRef.current = null;
      lastFetchedKeyRef.current = null;
      if (map) {
        map.panTo({ lat: nextLat, lng: nextLng });
        map.setZoom(16);
      }
    } catch {
      setSearchError('No se pudo obtener la ubicación exacta de ese lugar.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-[#7E786C] absolute left-3 top-3 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenList(true);
            onPick({ lat, lng, address: e.target.value });
          }}
          onFocus={() => {
            if (query.trim().length >= 3) setOpenList(true);
          }}
          placeholder="Buscar dirección o nombre de tu barbería en Medellín"
          className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] pl-9 pr-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
        />

        {openList && (searching || suggestions.length > 0) && (
          <ul className="absolute z-20 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-[#D4AF37]/40 bg-[#141310] shadow-xl divide-y divide-[#242018]">
            {searching && (
              <li className="px-3.5 py-2.5 text-xs text-[#A8A297]">
                Buscando en Google Maps...
              </li>
            )}
            {suggestions.map((s) => {
              const pred = s.placePrediction;
              if (!pred) return null;
              return (
                <li key={pred.placeId || pred.text.text}>
                  <button
                    type="button"
                    onClick={() => void handleSelectSuggestion(s)}
                    className="w-full text-left px-3.5 py-2.5 text-xs text-[#F5F2EB] hover:bg-[#1E1A12] transition-colors cursor-pointer"
                  >
                    {pred.text.text}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {searchError && <p className="text-[11px] text-[#F3E3B3]">{searchError}</p>}

      <div className="h-[260px] w-full overflow-hidden rounded-xl border border-[#2C2820] bg-[#0A0A0A]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          defaultCenter={{ lat, lng }}
          defaultZoom={15}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={(e) => {
            if (!e.detail.latLng) return;
            onPick({
              lat: e.detail.latLng.lat,
              lng: e.detail.latLng.lng,
            });
          }}
          className="h-full w-full"
        >
          <AdvancedMarker
            position={{ lat, lng }}
            title="Ubicación de tu barbería"
          >
            <div className="flex items-center gap-1 rounded-full border border-[#F3E3B3] bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold text-[#0A0A0A] shadow-lg">
              <MapPin className="w-3 h-3" />
              <span>Mi sede</span>
            </div>
          </AdvancedMarker>
        </GoogleMap>
      </div>
      <p className="text-[11px] text-[#8F897D]">
        Escribe y elige una sugerencia de Google Maps, pulsa «Usar mi GPS actual» o toca el mapa para ajustar el pin exacto de tu barbería.
      </p>
    </div>
  );
};

export const BarberLocationPicker: React.FC<BarberLocationPickerProps> = ({
  barber,
  onSaveLocation,
}) => {
  const sectorFallback = useMemo(
    () => MEDELLIN_SECTORS.find((s) => s.name === barber.sector) ?? MEDELLIN_SECTORS[0],
    [barber.sector]
  );

  const [lat, setLat] = useState<number>(barber.shopLat ?? sectorFallback.lat);
  const [lng, setLng] = useState<number>(barber.shopLng ?? sectorFallback.lng);
  const [address, setAddress] = useState<string>(barber.shopAddress ?? '');
  const [placeId, setPlaceId] = useState<string | undefined>(barber.shopPlaceId);
  const [mapsURI, setMapsURI] = useState<string | undefined>(barber.shopMapsURI);
  const [hasPin, setHasPin] = useState<boolean>(
    barber.shopLat != null && barber.shopLng != null
  );
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');
  const [saved, setSaved] = useState(false);

  const handleUseGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoMsg('Tu navegador no admite geolocalización.');
      return;
    }
    setGeoLoading(true);
    setGeoMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLat(nextLat);
        setLng(nextLng);
        setHasPin(true);
        setMapsURI(`https://www.google.com/maps/search/?api=1&query=${nextLat},${nextLng}`);
        setGeoLoading(false);
        setGeoMsg('Ubicación GPS fijada. Pulsa «Guardar ubicación» para publicarla en tu perfil.');
      },
      (err) => {
        setGeoLoading(false);
        setGeoMsg(
          err.code === err.PERMISSION_DENIED
            ? 'Permiso de ubicación denegado. Puedes buscar tu dirección arriba o tocar el mapa.'
            : 'No pudimos obtener tu ubicación GPS en este momento.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleSave = () => {
    const cleanAddress = address.trim() || `${barber.sector}, Medellín, Antioquia`;
    const finalMapsURI =
      mapsURI || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    onSaveLocation({
      shopAddress: cleanAddress,
      shopPlaceId: placeId,
      shopLat: lat,
      shopLng: lng,
      shopMapsURI: finalMapsURI,
    });
    setHasPin(true);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#D4AF37]">Google Maps · Sitio y lugar</p>
          <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
            Ubicación de tu barbería
          </h2>
          <p className="mt-1 text-xs text-[#A8A297]">
            Así tus clientes verán tu dirección exacta en el mapa y cuántos minutos están de lejos desde su ubicación.
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseGPS}
          disabled={geoLoading}
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#1A1710] text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>{geoLoading ? 'Obteniendo GPS...' : 'Usar mi GPS actual'}</span>
        </button>
      </div>

      {geoMsg && <p className="text-xs text-[#D4AF37]">{geoMsg}</p>}

      {MAPS_API_KEY ? (
        <APIProvider apiKey={MAPS_API_KEY} language="es" region="CO" libraries={['places', 'marker']}>
          <PickerMapAndSearch
            lat={lat}
            lng={lng}
            address={address}
            onPick={(picked) => {
              setLat(picked.lat);
              setLng(picked.lng);
              setHasPin(true);
              if (picked.address !== undefined) setAddress(picked.address);
              if (picked.placeId !== undefined) setPlaceId(picked.placeId);
              if (picked.mapsURI !== undefined) {
                setMapsURI(picked.mapsURI);
              } else {
                setMapsURI(
                  `https://www.google.com/maps/search/?api=1&query=${picked.lat},${picked.lng}`
                );
              }
            }}
          />
        </APIProvider>
      ) : (
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Dirección completa de tu barbería (Ej: Cra. 35 #8A-40, El Poblado)"
          className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] font-mono tabular-nums text-[#A8A297]">
          {hasPin
            ? `Pin fijado: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
            : `Referencia inicial: ${barber.sector} (sin pin exacto guardado)`}
        </p>

        <button
          type="button"
          onClick={handleSave}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
        >
          {saved ? <Check className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
          <span>{saved ? 'Ubicación guardada' : 'Guardar ubicación'}</span>
        </button>
      </div>
    </div>
  );
};
