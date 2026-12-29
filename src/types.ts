export type UserRole = 'client' | 'barber' | 'owner';

export type PlanId = 'inicio' | 'estudio' | 'sede_pro' | 'multi_sede';

export type LaunchPhaseId = 'fase1' | 'fase2' | 'fase3';

export type GatewayId = 'mercado_pago' | 'wompi' | 'davipay';

export type AppointmentStatus = 'confirmed' | 'attended' | 'cancelled' | 'blocked';

export type ClientPaymentMethod =
  | 'efectivo'
  | 'nequi'
  | 'daviplata'
  | 'transferencia'
  | 'tarjeta';

export type ViewKey =
  | 'inicio'
  | 'historias'
  | 'cercanas'
  | 'reservar'
  | 'planes'
  | 'cuenta';

export interface MedellínSector {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
}

export interface Barbershop {
  id: string;
  placeId?: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  googleMapsURI?: string;
  source: 'google_maps' | 'atelier_hub';
  distanceKm?: number;
  isOpen?: boolean;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceCop: number;
  category: string;
}

export interface PlanTier {
  id: PlanId;
  name: string;
  badge?: string;
  capacityLabel: string;
  idealFor?: string;
  minBarbers: number;
  maxBarbers: number | null;
  netTargetCop: number | null;
  initialPriceCop: number;
  publicPriceCop: number | null;
  priceDisplay: string;
  netDisplay: string;
  summary: string;
  features: string[];
  upcomingPerks?: string[];
  popular?: boolean;
}

export interface PlanComparisonRow {
  label: string;
  note?: string;
  inicio: string;
  estudio: string;
  sede_pro: string;
  multi_sede: string;
}

export interface LaunchPhase {
  id: LaunchPhaseId;
  label: string;
  commercialState: string;
  activationCondition: string;
  objective: string;
}

export interface PaymentGateway {
  id: GatewayId;
  name: string;
  percentFee: number;
  fixedFeeCop: number;
  ivaOnFee: number;
  notes: string;
}

export interface OwnerPaymentMethod {
  id: string;
  name: string;
  category: 'billetera' | 'banco' | 'pasarela';
  holderName: string;
  detail: string;
  link: string;
  enabled: boolean;
}

export interface OwnerBankAccount {
  bankName: string;
  accountType: 'Ahorros' | 'Corriente' | 'Llave Bre-B' | 'Nequi' | 'Daviplata';
  accountNumber: string;
  holderName: string;
  documentId: string;
}

export interface OwnerNotification {
  id: string;
  type: 'new_barber' | 'new_client' | 'plan_change' | 'new_booking' | 'appointment_confirmed';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  barberId?: string;
  barberOwnerUid?: string;
  clientUid?: string;
  appointmentId?: string;
  clientName?: string;
  clientPhone?: string;
  timeLabel?: string;
  serviceName?: string;
  paymentMethod?: ClientPaymentMethod;
}

export interface BarberCatalogPhoto {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: string;
}

export interface BarberTeamMember {
  id: string;
  name: string;
  specialty: string;
  stationLabel: string;
}

export interface BarberAccount {
  id: string;
  ownerUid?: string;
  role: 'barber';
  name: string;
  email: string;
  phone: string;
  pin: string;
  specialty: string;
  bio?: string;
  experienceYears: number;
  stationLabel: string;
  shopName: string;
  shopId: string;
  sector: string;
  shopAddress?: string;
  shopPlaceId?: string;
  shopLat?: number;
  shopLng?: number;
  shopMapsURI?: string;
  planId: PlanId;
  planStatus: 'active' | 'paused' | 'pending_payment' | 'pending_cancellation';
  paymentReference?: string;
  founderBenefit: boolean;
  chairCount: number;
  createdAt: string;
  nextBillingDate: string;
  catalogPhotos?: BarberCatalogPhoto[];
  customServices?: ServiceItem[];
  teamMembers?: BarberTeamMember[];
  acceptedPaymentMethods?: ClientPaymentMethod[];
  barberPaymentDetail?: string;
  isAvailable?: boolean;
  availabilityUpdatedAt?: string;
  isDemo?: boolean;
}

export interface ClientAccount {
  id: string;
  ownerUid?: string;
  role: 'client';
  name: string;
  email: string;
  phone: string;
  pin: string;
  sector: string;
  createdAt: string;
}

export interface OwnerAccount {
  id: string;
  role: 'owner';
  name: string;
  email: string;
}

export interface UserPresence {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  online: boolean;
  lastSeenMs: number;
  lastSeenLabel: string;
  view: string;
  shopName?: string;
  sector?: string;
}

export interface BarberStory {
  id: string;
  barberId: string;
  ownerUid: string;
  barberName: string;
  shopName: string;
  sector: string;
  title: string;
  caption: string;
  promoTag?: string;
  imageDataUrl: string;
  createdAtMs: number;
  createdAtLabel: string;
  expiresAtMs: number;
}

export type SessionAccount = ClientAccount | BarberAccount | OwnerAccount;

export interface Appointment {
  id: string;
  code: string;
  shopId: string;
  shopName: string;
  shopAddress: string;
  shopMapsURI?: string;
  barberId: string;
  barberOwnerUid?: string;
  barberName: string;
  stationLabel: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  priceCop: number;
  date: string; // YYYY-MM-DD
  startMin: number; // minutes from midnight (e.g. 540 = 09:00)
  endMin: number;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  paymentMethod?: ClientPaymentMethod;
  clientConfirmed?: boolean;
  barberConfirmed?: boolean;
  status: AppointmentStatus;
  createdAt: string;
}

export interface BookingDraft {
  shop: Barbershop | null;
  barberId: string;
  serviceId: string;
  date: string;
  startMin: number | null;
  clientName: string;
  clientPhone: string;
}
