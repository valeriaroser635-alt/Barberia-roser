import { useEffect, useState } from 'react';
import {
  Calendar,
  Home,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import { formatMinutes, getTodayISO, OWNER_EMAIL, OWNER_NAME, OWNER_WHATSAPP } from './data/atelierData';
import { useAtelierStore } from './hooks/useAtelierStore';
import { Barbershop, PlanId, UserRole, ViewKey } from './types';
import { AuthModal } from './components/AuthModal';
import { BarberAgendaView } from './components/BarberAgendaView';
import { BarberStoriesView } from './components/BarberStoriesView';
import { BookingFlowView } from './components/BookingFlowView';
import { ClientAccountView } from './components/ClientAccountView';
import { LandingView } from './components/LandingView';
import { NearbyShopsView } from './components/NearbyShopsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OwnerPanelView } from './components/OwnerPanelView';
import { PlansView } from './components/PlansView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import roserLogo from './assets/images/barberia_roser_modern_logo_1798439995942.jpg';

export default function App() {
  const store = useAtelierStore();
  const [view, setView] = useState<ViewKey>('inicio');
  const [selectedShop, setSelectedShop] = useState<Barbershop | null>(null);
  const [gmpQuotaReached, setGmpQuotaReached] = useState(false);

  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'register';
    role: UserRole;
    planId?: PlanId;
  }>({
    open: false,
    mode: 'register',
    role: 'client',
    planId: 'inicio',
  });

  useEffect(() => {
    const onQuota = () => setGmpQuotaReached(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const navigate = (next: ViewKey) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    store.reportView(view);
  }, [view, store.reportView]);

  const handleSelectShop = (shop: Barbershop) => {
    setSelectedShop(shop);
    navigate('reservar');
  };

  const handleBookBarber = (barberId: string) => {
    const found = store.barbers.find((b) => b.id === barberId);
    if (found) {
      setSelectedShop({
        id: `atelier-barber-${found.id}`,
        name: found.shopName,
        address: found.shopAddress || `Sector ${found.sector}, Medellín`,
        lat: found.shopLat ?? 6.2088,
        lng: found.shopLng ?? -75.5681,
        googleMapsURI: found.shopMapsURI,
        source: 'atelier_hub',
        isOpen: found.isAvailable,
      });
    }
    navigate('reservar');
  };

  const activeBarbers = store.barbers.filter((b) => b.planStatus === 'active');
  const unreadOwnerAlerts = store.notifications.filter((n) => !n.read).length;
  const unreadBarberAlerts =
    store.session?.role === 'barber'
      ? store.notifications.filter(
          (n) =>
            (n.type === 'new_booking' || n.type === 'appointment_confirmed') &&
            n.barberId === store.session?.id &&
            !n.read
        ).length
      : 0;
  const [clientReminderBanner, setClientReminderBanner] = useState<string | null>(null);

  // Automatic client reminder 5–10 minutes before a confirmed appointment (while app is open)
  useEffect(() => {
    const checkReminders = () => {
      if (store.session?.role !== 'client') return;
      const today = getTodayISO();
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const phoneKey = store.session.phone.replace(/\s+/g, '');

      for (const apt of store.appointments) {
        if (apt.status !== 'confirmed' || apt.date !== today) continue;
        const belongsToClient =
          apt.clientId === store.session.ownerUid ||
          apt.clientId === store.session.id ||
          (phoneKey.length > 0 && apt.clientPhone.replace(/\s+/g, '') === phoneKey);
        if (!belongsToClient) continue;

        const minsLeft = apt.startMin - nowMin;
        const sentKey = `atelier_reminded_${apt.id}`;
        if (minsLeft > 0 && minsLeft <= 10 && !window.localStorage.getItem(sentKey)) {
          window.localStorage.setItem(sentKey, '1');
          const msg = `Tu cita de ${apt.serviceName} con ${apt.barberName} comienza en ${minsLeft} min (${formatMinutes(apt.startMin)}).`;
          setClientReminderBanner(msg);
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification('Recordatorio Barbería Roser', { body: msg });
            } catch {}
          }
          break;
        }
      }
    };
    checkReminders();
    const id = window.setInterval(checkReminders, 20000);
    return () => window.clearInterval(id);
  }, [store.appointments, store.session]);

  const handleEnterPlan = (planId: PlanId) => {
    if (store.session?.role === 'barber') {
      if (store.session.planStatus === 'pending_payment') {
        navigate('cuenta');
        return;
      }
      const nextStatus =
        store.launchPhase === 'fase1' || planId === 'inicio' ? 'active' : 'pending_payment';
      store.updateBarberPlan(store.session.id, planId, nextStatus);
      navigate('cuenta');
      return;
    }
    setAuthModal({
      open: true,
      mode: 'register',
      role: 'barber',
      planId,
    });
  };

  const openAuth = (mode: 'login' | 'register', role: UserRole, planId?: PlanId) => {
    setAuthModal({ open: true, mode, role, planId: planId ?? 'inicio' });
  };

  const handleConfigurePayments = () => {
    if (store.session?.role === 'owner') {
      setView('cuenta');
      window.setTimeout(() => {
        document.getElementById('medios-pago-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      openAuth('login', 'owner');
    }
  };

  const handlePrimaryRightAction = () => {
    if (store.session) {
      navigate('cuenta');
      return;
    }
    openAuth('register', 'client');
  };

  const navItems: { key: ViewKey; label: string; icon: typeof Home }[] = [
    { key: 'inicio', label: 'Inicio', icon: Home },
    { key: 'historias', label: 'Historias', icon: Sparkles },
    { key: 'cercanas', label: 'Cercanas', icon: MapPin },
    { key: 'reservar', label: 'Reservar', icon: Calendar },
    {
      key: 'cuenta',
      label: store.session
        ? store.session.role === 'barber'
          ? 'Agenda'
          : store.session.role === 'owner'
            ? 'Panel'
            : 'Mi Cuenta'
        : 'Acceso',
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#F5F2EB]">
      {/* Google Maps Platform quota notice (shown only if quota reached) */}
      {gmpQuotaReached && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#242018] bg-[#0A0A0A]/92 backdrop-blur-md no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Modern Roser logo + single-line display wordmark */}
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F5F2EB] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={roserLogo}
              alt="Logo Barbería Roser"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg object-cover border border-[#D4AF37]/45 shrink-0"
            />
            <span>
              Barbería <span className="text-[#D4AF37]">Roser</span>
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links (desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A8A297]">
            <button
              type="button"
              onClick={() => navigate('inicio')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'inicio'
                  ? 'text-[#D4AF37] border-b border-[#D4AF37] pb-0.5'
                  : 'hover:text-[#F5F2EB]'
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => navigate('historias')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'historias'
                  ? 'text-[#D4AF37] border-b border-[#D4AF37] pb-0.5'
                  : 'hover:text-[#F5F2EB]'
              }`}
            >
              Historias
            </button>
            <button
              type="button"
              onClick={() => navigate('cercanas')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'cercanas'
                  ? 'text-[#D4AF37] border-b border-[#D4AF37] pb-0.5'
                  : 'hover:text-[#F5F2EB]'
              }`}
            >
              Cercanas
            </button>
            <button
              type="button"
              onClick={() => navigate('reservar')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'reservar'
                  ? 'text-[#D4AF37] border-b border-[#D4AF37] pb-0.5'
                  : 'hover:text-[#F5F2EB]'
              }`}
            >
              Reservar
            </button>
            <button
              type="button"
              onClick={() => navigate('planes')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'planes'
                  ? 'text-[#D4AF37] border-b border-[#D4AF37] pb-0.5'
                  : 'hover:text-[#F5F2EB]'
              }`}
            >
              Planes
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handlePrimaryRightAction}
            className="min-h-[38px] sm:min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {store.session
              ? store.session.role === 'barber'
                ? unreadBarberAlerts > 0
                  ? `Agenda (${unreadBarberAlerts})`
                  : 'Mi Agenda'
                : store.session.role === 'owner'
                  ? unreadOwnerAlerts > 0
                    ? `Panel (${unreadOwnerAlerts})`
                    : 'Panel Propietaria'
                  : 'Mis Reservas'
              : 'Registrarme'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">
        {view === 'inicio' && (
          <LandingView
            barbers={activeBarbers}
            barberCount={activeBarbers.length}
            storyCount={store.stories.length}
            launchPhase={store.launchPhase}
            session={store.session}
            paymentMethods={store.paymentMethods}
            bankAccount={store.bankAccount}
            onExploreNearby={() => navigate('cercanas')}
            onOpenStories={() => navigate('historias')}
            onStartBooking={() => navigate('reservar')}
            onEnterPlan={handleEnterPlan}
            onOpenRegisterClient={() => openAuth('register', 'client')}
            onOpenRegisterBarber={() => openAuth('register', 'barber', 'estudio')}
            onOpenLogin={() => openAuth('login', 'client')}
            onOpenPlans={() => navigate('planes')}
            onConfigurePayments={handleConfigurePayments}
          />
        )}

        {view === 'historias' && (
          <BarberStoriesView
            stories={store.stories}
            barbers={activeBarbers}
            session={store.session}
            onCreateStory={store.createStory}
            onDeleteStory={store.deleteStory}
            onBookBarber={handleBookBarber}
            onExploreNearby={() => navigate('cercanas')}
            onOpenRegisterBarber={() => openAuth('register', 'barber', 'estudio')}
          />
        )}

        {view === 'cercanas' && (
          <NearbyShopsView
            barbers={activeBarbers}
            appointments={store.appointments}
            onSelectShop={handleSelectShop}
          />
        )}

        {view === 'reservar' && (
          <BookingFlowView
            selectedShop={selectedShop}
            barbers={activeBarbers}
            appointments={store.appointments}
            session={store.session}
            onChangeShopClick={() => navigate('cercanas')}
            onCreateAppointment={store.createAppointment}
            onCancelAppointment={(id) => store.updateAppointmentStatus(id, 'cancelled')}
            onPromptRegisterClient={() => openAuth('register', 'client')}
          />
        )}

        {view === 'planes' && (
          <PlansView
            launchPhase={store.launchPhase}
            session={store.session}
            paymentMethods={store.paymentMethods}
            bankAccount={store.bankAccount}
            onEnterPlan={handleEnterPlan}
            onRegisterClient={() => openAuth('register', 'client')}
            onConfigurePayments={handleConfigurePayments}
          />
        )}

        {view === 'cuenta' && (
          <>
            {!store.session ? (
              <div className="mx-auto max-w-2xl px-4 py-14 text-center animate-fade-up">
                <p className="text-xs font-medium text-[#D4AF37]">Acceso por rol · Medellín</p>
                <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
                  Ingresa a tu espacio Roser
                </h1>
                <p className="mt-3 text-sm text-[#A8A297]">
                  Regístrate como usuario para guardar tus citas, o como barbero para gestionar tu estación. El panel de propietaria es exclusivo para {OWNER_NAME}.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAuth('register', 'client')}
                    className="min-h-[46px] px-5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                  >
                    Registrarme como usuario
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('register', 'barber', 'inicio')}
                    className="min-h-[46px] px-5 rounded-xl border border-[#D4AF37]/45 text-sm font-medium text-[#F3E3B3] hover:border-[#D4AF37] transition-colors cursor-pointer"
                  >
                    Registrarme como barbero
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('login', 'owner')}
                    className="min-h-[46px] px-5 rounded-xl border border-[#2C2820] text-sm text-[#C8C2B6] hover:border-[#D4AF37] transition-colors cursor-pointer"
                  >
                    Ya tengo cuenta / Propietaria
                  </button>
                </div>
              </div>
            ) : store.session.role === 'client' ? (
              <ClientAccountView
                client={store.session}
                appointments={store.appointments}
                notifications={store.notifications}
                onMarkNotificationRead={store.markNotificationRead}
                onConfirmAppointment={(id) => store.confirmAppointment(id, 'client')}
                onCancelAppointment={(id) => store.updateAppointmentStatus(id, 'cancelled')}
                onUpdateSector={store.updateClientSector}
                onUpdateProfile={store.updateClientProfile}
                onGoBook={() => navigate('reservar')}
                onLogout={store.logout}
              />
            ) : store.session.role === 'barber' ? (
              <BarberAgendaView
                barber={store.session}
                appointments={store.appointments}
                notifications={store.notifications}
                launchPhase={store.launchPhase}
                onMarkNotificationRead={store.markNotificationRead}
                onConfirmAppointment={(id) => store.confirmAppointment(id, 'barber')}
                onToggleAvailability={store.toggleBarberAvailability}
                onUpdateStatus={store.updateAppointmentStatus}
                onBlockSlot={store.createAppointment}
                onUpdatePlan={store.updateBarberPlan}
                onUpdateProfile={store.updateBarberProfile}
                onOpenStories={() => navigate('historias')}
                onLogout={store.logout}
              />
            ) : (
              <OwnerPanelView
                barbers={store.barbers}
                clients={store.clients}
                presenceList={store.presenceList}
                appointments={store.appointments}
                launchPhase={store.launchPhase}
                paymentMethods={store.paymentMethods}
                bankAccount={store.bankAccount}
                notifications={store.notifications}
                cloudSyncError={store.cloudSyncError}
                lastSyncAt={store.lastSyncAt}
                onSetLaunchPhase={store.setLaunchPhase}
                onUpdateBarberPlan={store.updateBarberPlan}
                onUpdatePaymentMethod={store.updatePaymentMethod}
                onUpdateBankAccount={store.updateBankAccount}
                onMarkNotificationRead={store.markNotificationRead}
                onMarkAllNotificationsRead={store.markAllNotificationsRead}
                onLogout={store.logout}
              />
            )}
          </>
        )}
      </main>

      {/* Clean Footer crediting Jazmín Valeria Ortiz Roser & Medellín */}
      <footer className="hidden md:block border-t border-[#242018] bg-[#0A0A0A] py-8 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8F897D]">
          <p>
            © 2026 <strong className="text-[#E5E0D5]">Barbería Roser</strong> · Creada y dirigida por{' '}
            <strong className="text-[#D4AF37]">{OWNER_NAME}</strong> ·{' '}
            <a href={`mailto:${OWNER_EMAIL}`} className="text-[#C8C2B6] hover:text-[#D4AF37] transition-colors">
              {OWNER_EMAIL}
            </a>{' '}
            · Medellín, Colombia
          </p>
          <div className="flex items-center gap-5">
            <PWAInstallButton variant="subtle" label="Instalar PWA" />
            <button
              type="button"
              onClick={() => openAuth('login', 'owner')}
              className="hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              Acceso propietaria
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (56px height keeps total sticky < 15%) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#242018] bg-[#0A0A0A]/95 backdrop-blur-md pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {navItems.map(({ key, label, icon: Icon }) => {
            const active = view === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === 'cuenta' && !store.session) {
                    openAuth('login', 'client');
                  } else {
                    navigate(key);
                  }
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-[#8F897D]'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Dual Registration / Role Login Modal */}
      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        initialRole={authModal.role}
        initialPlanId={authModal.planId}
        launchPhase={store.launchPhase}
        fbUser={store.fbUser}
        paymentMethods={store.paymentMethods}
        bankAccount={store.bankAccount}
        onConfigurePayments={handleConfigurePayments}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSignInGoogle={async (options) => {
          const res = await store.signInWithGoogle(options);
          if (res.ok && (res.isOwner || (authModal.mode === 'login' && authModal.role !== 'owner'))) {
            navigate('cuenta');
          }
          return res;
        }}
        onRegisterClient={async (payload) => {
          const res = await store.registerClient(payload);
          if (res.ok) navigate('cuenta');
          return res;
        }}
        onRegisterBarber={async (payload) => {
          const res = await store.registerBarber(payload);
          if (res.ok) navigate('cuenta');
          return res;
        }}
      />

      {/* Live alert toast when a new subscriber/user/booking arrives */}
      {(clientReminderBanner || store.latestToast) && (
        <div
          role="status"
          className="fixed top-18 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-xl border border-[#D4AF37]/60 bg-[#17150F] px-4 py-3 text-xs text-[#F5F2EB] shadow-2xl flex items-start justify-between gap-3 no-print"
        >
          <p className="leading-snug">{clientReminderBanner || store.latestToast}</p>
          <button
            type="button"
            onClick={() => {
              setClientReminderBanner(null);
              store.dismissToast();
            }}
            className="text-[11px] font-semibold text-[#D4AF37] shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Floating WhatsApp Receipt Button (always visible) */}
      <a
        href={`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
          'Hola Jazmín, te escribo desde Barbería Roser para enviar mi comprobante de pago o consultar un plan.'
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Enviar comprobante por WhatsApp (304 348 3129)"
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#06180D] p-3.5 md:px-4 md:py-3 shadow-xl hover:bg-[#32DE72] active:scale-[0.97] transition-all no-print"
      >
        <WhatsAppIcon className="w-6 h-6 shrink-0" />
        <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
          WhatsApp comprobantes
        </span>
      </a>

      <OfflineIndicator />
    </div>
  );
}
