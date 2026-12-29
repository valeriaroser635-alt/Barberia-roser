import React, { useRef, useState } from 'react';
import { Check, Download, ImagePlus, Plus, Trash2 } from 'lucide-react';
import {
  CLIENT_PAYMENT_OPTIONS,
  DEFAULT_ACCEPTED_PAYMENTS,
  formatCOP,
  getTodayISO,
  PLAN_TIERS,
  SERVICES,
} from '../data/atelierData';
import {
  BarberAccount,
  BarberCatalogPhoto,
  BarberTeamMember,
  ClientPaymentMethod,
  ServiceItem,
} from '../types';
import { BarberLocationPicker } from './BarberLocationPicker';

interface BarberCatalogEditorProps {
  barber: BarberAccount;
  onUpdateProfile: (
    barberId: string,
    patch: Partial<
      Pick<
        BarberAccount,
        | 'name'
        | 'phone'
        | 'specialty'
        | 'bio'
        | 'experienceYears'
        | 'shopName'
        | 'sector'
        | 'shopAddress'
        | 'shopPlaceId'
        | 'shopLat'
        | 'shopLng'
        | 'shopMapsURI'
        | 'catalogPhotos'
        | 'customServices'
        | 'teamMembers'
        | 'acceptedPaymentMethods'
        | 'barberPaymentDetail'
        | 'isAvailable'
        | 'availabilityUpdatedAt'
      >
    >
  ) => void;
  onToggleAvailability?: (barberId: string, nextAvailable: boolean) => void;
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
      img.onload = () => {
        const maxSide = 860;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let output = canvas.toDataURL('image/jpeg', 0.76);
        if (output.length > 560000) {
          output = canvas.toDataURL('image/jpeg', 0.55);
        }
        if (output.length > 560000) {
          output = canvas.toDataURL('image/jpeg', 0.38);
        }
        resolve(output);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const BarberCatalogEditor: React.FC<BarberCatalogEditorProps> = ({
  barber,
  onUpdateProfile,
  onToggleAvailability,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploadError, setUploadError] = useState('');

  // Profile fields
  const [specialty, setSpecialty] = useState(barber.specialty);
  const [shopName, setShopName] = useState(barber.shopName);
  const [phone, setPhone] = useState(barber.phone);
  const [experienceYears, setExperienceYears] = useState(barber.experienceYears);
  const [bio, setBio] = useState(barber.bio ?? '');

  // Photo caption for next upload
  const [photoTitle, setPhotoTitle] = useState('');
  const [uploading, setUploading] = useState(false);

  // New service form
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcDuration, setSvcDuration] = useState(40);
  const [svcPrice, setSvcPrice] = useState(40000);
  const [svcCategory, setSvcCategory] = useState('Corte');

  // Accepted payment methods (paid after cut is completed)
  const [acceptedPayments, setAcceptedPayments] = useState<ClientPaymentMethod[]>(
    barber.acceptedPaymentMethods && barber.acceptedPaymentMethods.length > 0
      ? barber.acceptedPaymentMethods
      : DEFAULT_ACCEPTED_PAYMENTS
  );
  const [barberPaymentDetail, setBarberPaymentDetail] = useState(
    barber.barberPaymentDetail ?? ''
  );

  // Team member form (up to plan limit, e.g., 12 on Sede Pro)
  const [memberName, setMemberName] = useState('');
  const [memberSpecialty, setMemberSpecialty] = useState('Degradado y barba');

  const photos = barber.catalogPhotos ?? [];
  const teamMembers = barber.teamMembers ?? [];
  const plan = PLAN_TIERS.find((p) => p.id === barber.planId);
  const maxTeam = plan?.maxBarbers ?? 30;
  const services =
    barber.customServices && barber.customServices.length > 0
      ? barber.customServices
      : SERVICES;

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    window.setTimeout(() => setSavedMsg(''), 2000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(barber.id, {
      specialty: specialty.trim() || barber.specialty,
      shopName: shopName.trim() || barber.shopName,
      phone: phone.trim() || barber.phone,
      experienceYears: Math.max(1, Number(experienceYears) || 1),
      bio: bio.trim(),
    });
    flashSaved('Perfil guardado');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError('');
    setUploading(true);
    try {
      const nextPhotos: BarberCatalogPhoto[] = [...photos];
      for (const file of Array.from(files)) {
        if (nextPhotos.length >= 12) {
          setUploadError('Límite de 12 fotos por catálogo en la nube.');
          break;
        }
        const dataUrl = await compressImage(file);
        nextPhotos.unshift({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, '') || 'Trabajo de barbería',
          dataUrl,
          createdAt: getTodayISO(),
        });
      }
      onUpdateProfile(barber.id, { catalogPhotos: nextPhotos });
      setPhotoTitle('');
      flashSaved('Foto(s) agregada(s) al catálogo');
    } catch {
      setUploadError('No pudimos subir alguna imagen. Intenta con una foto JPG o PNG más liviana.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = (photoId: string) => {
    const updated = photos.filter((p) => p.id !== photoId);
    onUpdateProfile(barber.id, { catalogPhotos: updated });
    flashSaved('Foto eliminada');
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    const newSvc: ServiceItem = {
      id: `svc-${Date.now()}`,
      name: svcName.trim(),
      description: svcDesc.trim() || 'Servicio personalizado en estación.',
      durationMin: Math.max(10, Number(svcDuration) || 30),
      priceCop: Math.max(1000, Number(svcPrice) || 30000),
      category: svcCategory.trim() || 'General',
    };
    const nextServices = [...services, newSvc];
    onUpdateProfile(barber.id, { customServices: nextServices });
    setSvcName('');
    setSvcDesc('');
    flashSaved('Servicio agregado');
  };

  const handleDeleteService = (svcId: string) => {
    if (services.length <= 1) return;
    const nextServices = services.filter((s) => s.id !== svcId);
    onUpdateProfile(barber.id, { customServices: nextServices });
    flashSaved('Servicio eliminado');
  };

  const handleAddTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || teamMembers.length >= maxTeam) return;
    const nextMember: BarberTeamMember = {
      id: `tm-${Date.now()}`,
      name: memberName.trim(),
      specialty: memberSpecialty.trim() || 'Barbería clásica y fade',
      stationLabel: `Estación ${String(teamMembers.length + 1).padStart(2, '0')}`,
    };
    onUpdateProfile(barber.id, { teamMembers: [...teamMembers, nextMember] });
    setMemberName('');
    flashSaved('Barbero agregado al equipo');
  };

  const handleDeleteTeamMember = (id: string) => {
    onUpdateProfile(barber.id, {
      teamMembers: teamMembers.filter((m) => m.id !== id),
    });
    flashSaved('Perfil eliminado del equipo');
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {savedMsg && (
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#1B170E] px-4 py-2 text-xs font-semibold text-[#D4AF37]">
          <Check className="w-3.5 h-3.5" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Profile info form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-[#26231D] bg-[#121210] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37]">Tu perfil público</p>
            <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
              Presentación de {barber.name}
            </h2>
          </div>
          {onToggleAvailability && (
            <button
              type="button"
              onClick={() => onToggleAvailability(barber.id, !barber.isAvailable)}
              className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                barber.isAvailable
                  ? 'border border-emerald-400/50 bg-emerald-950/35 text-emerald-300'
                  : 'bg-emerald-500 text-[#041A0F] hover:bg-emerald-400'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  barber.isAvailable ? 'bg-emerald-400 animate-pulse' : 'bg-[#041A0F]'
                }`}
                aria-hidden="true"
              />
              <span>
                {barber.isAvailable ? 'Conectado · Abierta ahora' : 'Ponerme disponible'}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A8A297] mb-1">Nombre de tu barbería</label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A8A297] mb-1">Especialidad</label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A8A297] mb-1">WhatsApp / Celular</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A8A297] mb-1">Años de experiencia</label>
            <input
              type="number"
              min={1}
              max={50}
              value={experienceYears}
              onChange={(e) => setExperienceYears(Number(e.target.value))}
              className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#A8A297] mb-1">Biografía corta / estilo</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Cuéntale a tus clientes tu estilo, cortes fuertes y experiencia..."
            className="w-full rounded-xl border border-[#2C2820] bg-[#0A0A0A] p-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
        >
          Guardar perfil
        </button>
      </form>

      {/* Google Maps Shop Site & Location Picker */}
      <BarberLocationPicker
        barber={barber}
        onSaveLocation={(patch) => {
          onUpdateProfile(barber.id, patch);
          flashSaved('Ubicación de la barbería guardada');
        }}
      />

      {/* Accepted Payment Methods (paid when the cut is finished) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onUpdateProfile(barber.id, {
            acceptedPaymentMethods:
              acceptedPayments.length > 0 ? acceptedPayments : DEFAULT_ACCEPTED_PAYMENTS,
            barberPaymentDetail: barberPaymentDetail.trim(),
          });
          flashSaved('Medios de pago guardados');
        }}
        className="rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-5 sm:p-6 space-y-4"
      >
        <div>
          <p className="text-xs font-semibold text-[#D4AF37]">
            Cobro directo al terminar el corte
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
            Medios de pago que aceptas
          </h2>
          <p className="mt-1 text-xs text-[#A8A297]">
            El cliente elige aquí cómo te pagará cuando termines el corte (no se cobra nada por adelantado).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {CLIENT_PAYMENT_OPTIONS.map((opt) => {
            const active = acceptedPayments.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAcceptedPayments((prev) => {
                    if (prev.includes(opt.id)) {
                      return prev.length > 1 ? prev.filter((m) => m !== opt.id) : prev;
                    }
                    return [...prev, opt.id];
                  });
                }}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                    : 'border-[#2C2820] bg-[#0A0A0A] text-[#8F897D] hover:border-[#D4AF37]/50'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                <span>{opt.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs text-[#A8A297] mb-1">
            Número Nequi / Daviplata / cuenta o nota (opcional)
          </label>
          <input
            type="text"
            maxLength={120}
            value={barberPaymentDetail}
            onChange={(e) => setBarberPaymentDetail(e.target.value)}
            placeholder="Ej: Nequi 300 123 4567 a nombre de Carlos"
            className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
        >
          Guardar medios de pago
        </button>
      </form>

      {/* Photo Catalog Uploader */}
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37]">Catálogo visual</p>
            <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
              Mis fotos de cortes y barba ({photos.length}/12)
            </h2>
            <p className="mt-1 text-xs text-[#A8A297]">
              Sube tus mejores trabajos. Los clientes y la propietaria podrán verlas y descargarlas desde tu perfil.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={photoTitle}
            onChange={(e) => setPhotoTitle(e.target.value)}
            placeholder="Título de la foto (Ej: Skin Fade + Barba)"
            className="flex-1 min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>{uploading ? 'Subiendo...' : 'Subir fotos'}</span>
          </button>
        </div>

        {uploadError && (
          <p className="mt-3 text-xs text-red-300">{uploadError}</p>
        )}

        {photos.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#2C2820] bg-[#0D0C0A] p-8 text-center text-xs text-[#8F897D]">
            Aún no has subido fotos. Pulsa «Subir fotos» para armar tu catálogo.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-xl border border-[#26231D] bg-[#0D0C0A] flex flex-col"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#17150F]">
                  <img
                    src={photo.dataUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2.5 space-y-2">
                  <p className="text-[11px] font-medium text-[#F5F2EB] truncate">
                    {photo.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <a
                      href={photo.dataUrl}
                      download={`${barber.name.toLowerCase().replace(/\s+/g, '-')}-foto-${idx + 1}.jpg`}
                      className="flex-1 inline-flex items-center justify-center gap-1 min-h-[30px] rounded-lg border border-[#D4AF37]/40 text-[10px] font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Descargar</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      aria-label={`Eliminar ${photo.title}`}
                      className="inline-flex items-center justify-center min-h-[30px] min-w-[30px] rounded-lg border border-red-500/35 text-red-300 hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Services CRUD */}
      <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5 sm:p-6">
        <p className="text-xs font-semibold text-[#D4AF37]">Servicios y precios (COP)</p>
        <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
          Servicios que ofreces ({services.length})
        </h2>
        <p className="mt-1 text-xs text-[#A8A297]">
          Los servicios que agregues aquí aparecerán automáticamente cuando un cliente reserve contigo.
        </p>

        <form
          onSubmit={handleAddService}
          className="mt-4 rounded-xl border border-[#2C2820] bg-[#0D0C0A] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            value={svcName}
            onChange={(e) => setSvcName(e.target.value)}
            placeholder="Nombre (Ej: Mullet + Diseño)"
            className="min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none lg:col-span-2"
          />
          <input
            type="number"
            min={10}
            max={180}
            step={5}
            value={svcDuration}
            onChange={(e) => setSvcDuration(Number(e.target.value))}
            placeholder="Minutos"
            className="min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="number"
            min={5000}
            step={1000}
            value={svcPrice}
            onChange={(e) => setSvcPrice(Number(e.target.value))}
            placeholder="Precio COP"
            className="min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            value={svcCategory}
            onChange={(e) => setSvcCategory(e.target.value)}
            placeholder="Categoría"
            className="min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            value={svcDesc}
            onChange={(e) => setSvcDesc(e.target.value)}
            placeholder="Descripción breve (opcional)"
            className="min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none sm:col-span-2 lg:col-span-4"
          />
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </form>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F5F2EB]">{svc.name}</p>
                <p className="mt-1 text-[11px] text-[#A8A297]">{svc.description}</p>
                <p className="mt-1.5 font-mono tabular-nums text-[11px] text-[#D4AF37]">
                  {formatCOP(svc.priceCop)} · {svc.durationMin} min · {svc.category}
                </p>
              </div>
              {services.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteService(svc.id)}
                  aria-label={`Eliminar ${svc.name}`}
                  className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-red-500/30 text-red-300 hover:bg-red-950/40 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Team Profiles up to Plan Capacity */}
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-5 sm:p-6">
        <p className="text-xs font-semibold text-[#D4AF37]">
          Equipo de tu barbería · {plan?.capacityLabel ?? 'Según tu plan'}
        </p>
        <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
          Perfiles de barberos ({teamMembers.length}/{plan?.maxBarbers ?? '∞'})
        </h2>
        <p className="mt-1 text-xs text-[#A8A297]">
          Agrega los perfiles de cada barbero que trabaja en tu sede. La propietaria y los clientes podrán verlos en tu perfil.
        </p>

        {teamMembers.length < maxTeam ? (
          <form
            onSubmit={handleAddTeamMember}
            className="mt-4 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Nombre del barbero (Ej: Carlos Ríos)"
              className="flex-1 min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={memberSpecialty}
              onChange={(e) => setMemberSpecialty(e.target.value)}
              placeholder="Especialidad"
              className="flex-1 min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar barbero</span>
            </button>
          </form>
        ) : (
          <p className="mt-3 text-xs text-[#F3E3B3]">
            Alcanzaste el límite de {maxTeam} barberos de tu plan {plan?.name}.
          </p>
        )}

        {teamMembers.length > 0 && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {teamMembers.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-3.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] text-[#D4AF37]">{m.stationLabel}</p>
                  <p className="text-xs font-semibold text-[#F5F2EB] truncate">{m.name}</p>
                  <p className="text-[11px] text-[#8F897D] truncate">{m.specialty}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTeamMember(m.id)}
                  aria-label={`Eliminar ${m.name}`}
                  className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg border border-red-500/30 text-red-300 hover:bg-red-950/40 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
