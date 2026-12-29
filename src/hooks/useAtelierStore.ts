import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  addDaysToISO,
  computeSlotsForBarber,
  createInitialBankAccount,
  createInitialPaymentMethods,
  formatMinutes,
  generateVIPCode,
  getClientPaymentLabel,
  getTodayISO,
  OWNER_EMAIL,
  OWNER_NAME,
  PLAN_TIERS,
} from '../data/atelierData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase';
import {
  Appointment,
  BarberAccount,
  BarberCatalogPhoto,
  BarberStory,
  ClientAccount,
  ClientPaymentMethod,
  LaunchPhaseId,
  OwnerBankAccount,
  OwnerNotification,
  OwnerPaymentMethod,
  PlanId,
  SessionAccount,
  UserPresence,
  ViewKey,
} from '../types';

function cleanUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export async function fetchBarberPhotosFromCloud(barberId: string): Promise<BarberCatalogPhoto[]> {
  try {
    const snap = await getDocs(query(collection(db, 'barbers', barberId, 'photos'), limit(12)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || 'Trabajo de barbería'),
        dataUrl: String(data.dataUrl || ''),
        createdAt: String(data.createdAt || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `barbers/${barberId}/photos`);
    return [];
  }
}

export function useAtelierStore() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);

  const [barbersPublic, setBarbersPublic] = useState<BarberAccount[]>([]);
  const [barbersPrivate, setBarbersPrivate] = useState<BarberAccount[]>([]);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [presenceList, setPresenceList] = useState<UserPresence[]>([]);
  const [stories, setStories] = useState<BarberStory[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [busySlots, setBusySlots] = useState<Appointment[]>([]);
  const [launchPhase, setLaunchPhaseState] = useState<LaunchPhaseId>('fase1');
  const [paymentMethods, setPaymentMethods] = useState<OwnerPaymentMethod[]>(
    createInitialPaymentMethods()
  );
  const [bankAccount, setBankAccount] = useState<OwnerBankAccount>(createInitialBankAccount());
  const [notifications, setNotifications] = useState<OwnerNotification[]>([]);
  const [session, setSession] = useState<SessionAccount | null>(null);
  const [latestToast, setLatestToast] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  const prevNotifCountRef = useRef<number>(0);
  const activeViewRef = useRef<ViewKey>('inicio');
  const lastPresenceKeyRef = useRef<string>('');
  const persistTimerRef = useRef<number | null>(null);
  const pendingSettingsRef = useRef<{
    bankAccount: OwnerBankAccount;
    paymentMethods: OwnerPaymentMethod[];
    launchPhase: LaunchPhaseId;
  } | null>(null);

  const isOwnerUser = Boolean(
    fbUser?.emailVerified &&
      fbUser.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()
  );

  // Startup connectivity check + auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (!user) {
        setSession(null);
        setBarbersPrivate([]);
        setClients([]);
        setPresenceList([]);
        setAppointments([]);
        setNotifications([]);
      }
    });
    return unsub;
  }, []);

  // Public PII-free live listeners: barbers_public, busy_slots, settings/payment
  useEffect(() => {
    const unsubBarbers = onSnapshot(
      query(collection(db, 'barbers_public'), limit(100)),
      (snap) => {
        const list: BarberAccount[] = snap.docs.map((d) => {
          const x = d.data();
          return {
            id: String(x.id || d.id),
            ownerUid: x.ownerUid ? String(x.ownerUid) : undefined,
            role: 'barber',
            name: String(x.name || ''),
            email: '',
            phone: '',
            pin: '',
            specialty: String(x.specialty || 'Barbería clásica'),
            bio: x.bio ? String(x.bio) : undefined,
            experienceYears: Number(x.experienceYears || 1),
            stationLabel: String(x.stationLabel || 'Estación 01'),
            shopName: String(x.shopName || 'Barbería Roser'),
            shopId: String(x.shopId || d.id),
            sector: String(x.sector || 'Medellín'),
            shopAddress: x.shopAddress ? String(x.shopAddress) : undefined,
            shopPlaceId: x.shopPlaceId ? String(x.shopPlaceId) : undefined,
            shopLat: typeof x.shopLat === 'number' ? x.shopLat : undefined,
            shopLng: typeof x.shopLng === 'number' ? x.shopLng : undefined,
            shopMapsURI: x.shopMapsURI ? String(x.shopMapsURI) : undefined,
            planId: (x.planId as PlanId) || 'inicio',
            planStatus: (x.planStatus as BarberAccount['planStatus']) || 'active',
            founderBenefit: true,
            chairCount: Number(x.chairCount || 1),
            createdAt: '',
            nextBillingDate: '',
            customServices: Array.isArray(x.customServices) ? x.customServices : undefined,
            teamMembers: Array.isArray(x.teamMembers) ? x.teamMembers : undefined,
            acceptedPaymentMethods: Array.isArray(x.acceptedPaymentMethods)
              ? (x.acceptedPaymentMethods as ClientPaymentMethod[])
              : undefined,
            barberPaymentDetail: x.barberPaymentDetail
              ? String(x.barberPaymentDetail)
              : undefined,
            isAvailable: Boolean(x.isAvailable),
            availabilityUpdatedAt: x.availabilityUpdatedAt
              ? String(x.availabilityUpdatedAt)
              : undefined,
            catalogPhotos:
              typeof x.photoCount === 'number' && x.photoCount > 0
                ? Array.from({ length: x.photoCount }).map((_, idx) => ({
                    id: `placeholder-${idx}`,
                    title: '',
                    dataUrl: '',
                    createdAt: '',
                  }))
                : [],
          };
        });
        setBarbersPublic(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'barbers_public')
    );

    const unsubBusy = onSnapshot(
      query(collection(db, 'busy_slots'), limit(300)),
      (snap) => {
        const list: Appointment[] = snap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            code: '',
            shopId: '',
            shopName: '',
            shopAddress: '',
            barberId: String(x.barberId || ''),
            barberName: '',
            stationLabel: '',
            serviceId: '',
            serviceName: '',
            durationMin: Number(x.endMin || 0) - Number(x.startMin || 0),
            priceCop: 0,
            date: String(x.date || ''),
            startMin: Number(x.startMin || 0),
            endMin: Number(x.endMin || 0),
            clientName: '',
            clientPhone: '',
            status: (x.status as Appointment['status']) || 'confirmed',
            createdAt: '',
          };
        });
        setBusySlots(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'busy_slots')
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'payment'),
      (snap) => {
        if (!snap.exists()) return;
        const x = snap.data();
        if (x.bankAccount) setBankAccount(x.bankAccount as OwnerBankAccount);
        if (Array.isArray(x.paymentMethods)) {
          setPaymentMethods(x.paymentMethods as OwnerPaymentMethod[]);
        }
        if (x.launchPhase) setLaunchPhaseState(x.launchPhase as LaunchPhaseId);
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/payment')
    );

    const unsubStories = onSnapshot(
      query(collection(db, 'stories'), limit(60)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as BarberStory), id: d.id }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setStories(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'stories')
    );

    return () => {
      unsubBarbers();
      unsubBusy();
      unsubSettings();
      unsubStories();
    };
  }, []);

  // Resolve signed-in user session & attach role-scoped real-time listeners
  useEffect(() => {
    if (!authReady || !fbUser) return;

    if (isOwnerUser) {
      setSession({
        id: fbUser.uid,
        role: 'owner',
        name: OWNER_NAME,
        email: fbUser.email || OWNER_EMAIL,
      });

      const markSynced = () => {
        setCloudSyncError(null);
        setLastSyncAt(
          new Date().toLocaleTimeString('es-CO', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      };

      const unsubBarbers = onSnapshot(
        query(collection(db, 'barbers'), limit(100)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as BarberAccount), id: d.id, role: 'barber' as const }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setBarbersPrivate(list);
          markSynced();
        },
        (err) => {
          setCloudSyncError('No se pudo leer la lista de barberos en vivo.');
          handleFirestoreError(err, OperationType.LIST, 'barbers');
        }
      );

      const unsubClients = onSnapshot(
        query(collection(db, 'clients'), limit(200)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as ClientAccount), id: d.id, role: 'client' as const }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setClients(list);
          markSynced();
        },
        (err) => {
          setCloudSyncError('No se pudo leer la lista de usuarios en vivo.');
          handleFirestoreError(err, OperationType.LIST, 'clients');
        }
      );

      const unsubApts = onSnapshot(
        query(collection(db, 'appointments'), limit(200)),
        (snap) => {
          setAppointments(
            snap.docs.map((d) => ({ ...(d.data() as Appointment), id: d.id }))
          );
          markSynced();
        },
        (err) => {
          setCloudSyncError('No se pudo leer la lista de reservas en vivo.');
          handleFirestoreError(err, OperationType.LIST, 'appointments');
        }
      );

      const unsubNotifs = onSnapshot(
        query(collection(db, 'notifications'), limit(50)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as OwnerNotification), id: d.id }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          if (list.length > prevNotifCountRef.current && prevNotifCountRef.current > 0) {
            const newest = list.find((n) => !n.read);
            if (newest) setLatestToast(`${newest.title}: ${newest.message}`);
          }
          prevNotifCountRef.current = list.length;
          setNotifications(list);
          markSynced();
        },
        (err) => {
          setCloudSyncError('No se pudieron leer las alertas en vivo.');
          handleFirestoreError(err, OperationType.LIST, 'notifications');
        }
      );

      const unsubPresence = onSnapshot(
        query(collection(db, 'presence'), limit(200)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as UserPresence), uid: d.id }))
            .sort((a, b) => (b.lastSeenMs || 0) - (a.lastSeenMs || 0));
          setPresenceList(list);
          markSynced();
        },
        (err) => {
          setCloudSyncError('No se pudo leer la lista de usuarios conectados en vivo.');
          handleFirestoreError(err, OperationType.LIST, 'presence');
        }
      );

      return () => {
        unsubBarbers();
        unsubClients();
        unsubApts();
        unsubNotifs();
        unsubPresence();
      };
    }

    // Non-owner authenticated user: check if barber or client
    const unsubMyBarber = onSnapshot(
      query(collection(db, 'barbers'), where('ownerUid', '==', fbUser.uid), limit(1)),
      (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          const b: BarberAccount = {
            ...(d.data() as BarberAccount),
            id: d.id,
            role: 'barber',
          };
          setBarbersPrivate([b]);
          setSession(b);
          // Load real catalog photos for the logged-in barber
          void fetchBarberPhotosFromCloud(b.id).then((photos) => {
            setSession((prev) =>
              prev && prev.role === 'barber' && prev.id === b.id
                ? { ...prev, catalogPhotos: photos }
                : prev
            );
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'barbers')
    );

    const unsubMyClient = onSnapshot(
      query(collection(db, 'clients'), where('ownerUid', '==', fbUser.uid), limit(1)),
      (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          const c: ClientAccount = {
            ...(d.data() as ClientAccount),
            id: d.id,
            role: 'client',
          };
          setClients([c]);
          setSession((prev) => (prev?.role === 'barber' ? prev : c));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
    );

    const unsubClientApts = onSnapshot(
      query(collection(db, 'appointments'), where('clientId', '==', fbUser.uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Appointment), id: d.id }));
        setAppointments((prev) => {
          const others = prev.filter((a) => a.clientId !== fbUser.uid);
          const map = new Map<string, Appointment>();
          for (const a of [...others, ...list]) map.set(a.id, a);
          return Array.from(map.values());
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    const unsubBarberApts = onSnapshot(
      query(collection(db, 'appointments'), where('barberOwnerUid', '==', fbUser.uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Appointment), id: d.id }));
        setAppointments((prev) => {
          const others = prev.filter((a) => a.barberOwnerUid !== fbUser.uid);
          const map = new Map<string, Appointment>();
          for (const a of [...others, ...list]) map.set(a.id, a);
          return Array.from(map.values());
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    const unsubBarberNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('barberOwnerUid', '==', fbUser.uid), limit(40)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as OwnerNotification), id: d.id }));
        setNotifications((prev) => {
          const others = prev.filter((n) => n.barberOwnerUid !== fbUser.uid);
          const map = new Map<string, OwnerNotification>();
          for (const n of [...others, ...list]) map.set(n.id, n);
          return Array.from(map.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const unsubClientNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('clientUid', '==', fbUser.uid), limit(40)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as OwnerNotification), id: d.id }));
        setNotifications((prev) => {
          const others = prev.filter((n) => n.clientUid !== fbUser.uid);
          const map = new Map<string, OwnerNotification>();
          for (const n of [...others, ...list]) map.set(n.id, n);
          const merged = Array.from(map.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
          if (merged.length > prevNotifCountRef.current && prevNotifCountRef.current > 0) {
            const newest = merged.find((n) => !n.read);
            if (newest) setLatestToast(`${newest.title}: ${newest.message}`);
          }
          prevNotifCountRef.current = merged.length;
          return merged;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubMyBarber();
      unsubMyClient();
      unsubClientApts();
      unsubBarberApts();
      unsubBarberNotifs();
      unsubClientNotifs();
    };
  }, [authReady, fbUser, isOwnerUser]);

  // Live presence heartbeat (quota-friendly: 60s while visible, immediate on sign-in / view change / offline on exit)
  const writePresence = useCallback(
    async (online: boolean, force = false) => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified || !user.email) return;

      const email = user.email.trim().toLowerCase();
      const role: UserPresence['role'] =
        email === OWNER_EMAIL.toLowerCase()
          ? 'owner'
          : session?.role === 'barber'
            ? 'barber'
            : 'client';
      const rawName =
        session?.name?.trim() || user.displayName?.trim() || email.split('@')[0] || 'Usuario';
      const now = Date.now();
      const timeLabel = new Date(now).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const lastSeenLabel = `${getTodayISO()} ${timeLabel}`.slice(0, 40);
      const view = (activeViewRef.current || 'inicio').slice(0, 40);

      const dedupeKey = `${user.uid}|${role}|${online}|${view}|${rawName}`;
      if (!force && online && dedupeKey === lastPresenceKeyRef.current) return;
      lastPresenceKeyRef.current = dedupeKey;

      const payload = cleanUndefined({
        uid: user.uid,
        email: email.slice(0, 160),
        name: rawName.slice(0, 120),
        role,
        online,
        lastSeenMs: now,
        lastSeenLabel,
        view,
        shopName:
          session?.role === 'barber' && session.shopName
            ? session.shopName.slice(0, 120)
            : undefined,
        sector:
          session && 'sector' in session && session.sector
            ? session.sector.slice(0, 60)
            : undefined,
      });

      try {
        await setDoc(doc(db, 'presence', user.uid), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `presence/${user.uid}`);
      }
    },
    [session]
  );

  const reportView = useCallback(
    (nextView: ViewKey) => {
      if (activeViewRef.current === nextView) return;
      activeViewRef.current = nextView;
      void writePresence(true, false);
    },
    [writePresence]
  );

  useEffect(() => {
    if (!authReady || !fbUser || !fbUser.emailVerified || !fbUser.email) return;

    void writePresence(true, true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void writePresence(true, true);
      }
    }, 60000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void writePresence(true, true);
      }
    };
    const onPageHide = () => {
      void writePresence(false, true);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [authReady, fbUser, writePresence]);

  // Combined barbers view: Owner gets full private records (with real email/phone/paymentRef)
  const barbers = isOwnerUser ? barbersPrivate : barbersPublic;

  // Slots source for booking clash check: PII-free busySlots merged with visible appointments
  const slotsForCheck = busySlots.length > 0 ? busySlots : appointments;

  const ensureGoogleUser = useCallback(async (): Promise<FirebaseUser | null> => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return res.user;
    } catch {
      return null;
    }
  }, []);

  const pushNotificationToCloud = useCallback(
    async (payload: Omit<OwnerNotification, 'id' | 'createdAt' | 'read'>) => {
      const timeLabel = new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const entry = cleanUndefined({
        id,
        ...payload,
        createdAt: `${getTodayISO()} ${timeLabel}`,
        read: false,
      });
      try {
        await setDoc(doc(db, 'notifications', id), entry);
        setLatestToast(`${payload.title}: ${payload.message}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
      }
    },
    []
  );

  const signInWithGoogle = useCallback(
    async (options?: { autoCreateClientIfMissing?: boolean }) => {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        const user = res.user;
        const isOwner = Boolean(
          user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase() && user.emailVerified
        );
        if (isOwner) {
          return { ok: true as const, isOwner: true, user };
        }
        if (options?.autoCreateClientIfMissing && user.email) {
          try {
            const [barberSnap, clientSnap] = await Promise.all([
              getDocs(query(collection(db, 'barbers'), where('ownerUid', '==', user.uid), limit(1))),
              getDocs(query(collection(db, 'clients'), where('ownerUid', '==', user.uid), limit(1))),
            ]);
            if (barberSnap.empty && clientSnap.empty) {
              const id = `client-${user.uid}`;
              const realEmail = user.email.trim().toLowerCase();
              const clientName =
                user.displayName?.trim() || realEmail.split('@')[0] || 'Cliente Roser';
              const createdAt = getTodayISO();
              const clientData: ClientAccount = {
                id,
                ownerUid: user.uid,
                role: 'client',
                name: clientName,
                email: realEmail,
                phone: '',
                pin: '',
                sector: 'Medellín',
                createdAt,
              };
              await setDoc(doc(db, 'clients', id), {
                id,
                ownerUid: user.uid,
                name: clientData.name,
                email: clientData.email,
                phone: '',
                sector: 'Medellín',
                createdAt,
              });
              setSession(clientData);
              await pushNotificationToCloud({
                type: 'new_client',
                title: 'Nuevo usuario registrado (Google)',
                message: `${clientData.name} (${clientData.email})`,
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `clients/client-${user.uid}`);
          }
        }
        return { ok: true as const, isOwner: false, user };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return {
          ok: false as const,
          error: msg.includes('popup-closed')
            ? 'Se cerró la ventana de Google antes de iniciar sesión.'
            : 'No se pudo iniciar sesión con Google. Intenta de nuevo.',
        };
      }
    },
    [pushNotificationToCloud]
  );

  const registerClient = useCallback(
    async (payload: { name: string; email: string; phone: string; sector: string }) => {
      const user = await ensureGoogleUser();
      if (!user) {
        return { ok: false as const, error: 'Inicia sesión con tu cuenta de Google para registrarte.' };
      }
      const id = `client-${user.uid}`;
      const realEmail = (user.email || payload.email).trim().toLowerCase();
      const clientData: ClientAccount = {
        id,
        ownerUid: user.uid,
        role: 'client',
        name: payload.name.trim() || user.displayName || 'Cliente Roser',
        email: realEmail,
        phone: payload.phone.trim(),
        pin: '',
        sector: payload.sector,
        createdAt: getTodayISO(),
      };
      try {
        await setDoc(
          doc(db, 'clients', id),
          cleanUndefined({
            id,
            ownerUid: user.uid,
            name: clientData.name,
            email: clientData.email,
            phone: clientData.phone,
            sector: clientData.sector,
            createdAt: clientData.createdAt,
          })
        );
        setSession(clientData);
        await pushNotificationToCloud({
          type: 'new_client',
          title: 'Nuevo usuario registrado',
          message: `${clientData.name} (${clientData.email}) · ${clientData.sector}`,
        });
        return { ok: true as const, account: clientData };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `clients/${id}`);
        return { ok: false as const, error: 'No se pudo guardar tu cuenta en la nube.' };
      }
    },
    [ensureGoogleUser, pushNotificationToCloud]
  );

  const registerBarber = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      specialty: string;
      experienceYears: number;
      shopName: string;
      sector: string;
      planId: PlanId;
      chairCount: number;
      paymentReference?: string;
    }) => {
      const user = await ensureGoogleUser();
      if (!user) {
        return { ok: false as const, error: 'Inicia sesión con tu cuenta de Google para registrarte.' };
      }
      const id = `barber-${user.uid}`;
      const realEmail = (user.email || payload.email).trim().toLowerCase();
      const requiresApproval = launchPhase !== 'fase1' && payload.planId !== 'inicio';
      const stationNumber = String(barbersPublic.length + 1).padStart(2, '0');
      const createdAt = getTodayISO();
      const nextBillingDate = addDaysToISO(30);

      const privateDoc = cleanUndefined({
        id,
        ownerUid: user.uid,
        name: payload.name.trim() || user.displayName || 'Barbero Roser',
        email: realEmail,
        phone: payload.phone.trim(),
        specialty: payload.specialty.trim() || 'Corte clásico y barba',
        experienceYears: Math.max(1, Number(payload.experienceYears) || 1),
        stationLabel: `Estación ${stationNumber}`,
        shopName: payload.shopName.trim() || `Barbería Roser · ${payload.sector}`,
        shopId: `shop-${user.uid.slice(0, 8)}`,
        sector: payload.sector,
        planId: payload.planId,
        planStatus: requiresApproval ? 'pending_payment' : 'active',
        paymentReference: payload.paymentReference?.trim() || undefined,
        founderBenefit: launchPhase === 'fase1',
        chairCount: Math.max(1, Number(payload.chairCount) || 1),
        createdAt,
        nextBillingDate,
      });

      const publicDoc = cleanUndefined({
        id,
        ownerUid: user.uid,
        name: privateDoc.name,
        specialty: privateDoc.specialty,
        experienceYears: privateDoc.experienceYears,
        stationLabel: privateDoc.stationLabel,
        shopName: privateDoc.shopName,
        shopId: privateDoc.shopId,
        sector: privateDoc.sector,
        planId: privateDoc.planId,
        planStatus: privateDoc.planStatus,
        chairCount: privateDoc.chairCount,
        photoCount: 0,
        updatedAt: createdAt,
      });

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'barbers', id), privateDoc);
        batch.set(doc(db, 'barbers_public', id), publicDoc);
        await batch.commit();

        const barberAccount: BarberAccount = {
          ...(privateDoc as unknown as BarberAccount),
          role: 'barber',
          pin: '',
          catalogPhotos: [],
        };
        setSession(barberAccount);

        const planLabel = PLAN_TIERS.find((p) => p.id === payload.planId)?.name ?? payload.planId;
        await pushNotificationToCloud({
          type: 'new_barber',
          title: requiresApproval
            ? 'Suscriptor nuevo por aprobar'
            : launchPhase === 'fase1'
              ? 'Nuevo barbero fundador ($0 Fase 1)'
              : 'Nuevo barbero registrado',
          message: `${barberAccount.name} (${barberAccount.email}) se unió en ${planLabel}${
            launchPhase === 'fase1' ? ' · Acceso gratis Fase 1' : ''
          }${barberAccount.paymentReference ? ` · Ref: ${barberAccount.paymentReference}` : ''}`,
          barberId: id,
          barberOwnerUid: user.uid,
        });
        return { ok: true as const, account: barberAccount };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `barbers/${id}`);
        return { ok: false as const, error: 'No se pudo registrar el barbero en la nube.' };
      }
    },
    [barbersPublic.length, ensureGoogleUser, launchPhase, pushNotificationToCloud]
  );

  const logout = useCallback(async () => {
    await writePresence(false, true);
    lastPresenceKeyRef.current = '';
    try {
      await signOut(auth);
    } catch {}
    setSession(null);
  }, [writePresence]);

  const createAppointment = useCallback(
    async (payload: {
      shopId: string;
      shopName: string;
      shopAddress: string;
      shopMapsURI?: string;
      barberId: string;
      barberName: string;
      stationLabel: string;
      serviceId: string;
      serviceName: string;
      durationMin: number;
      priceCop: number;
      date: string;
      startMin: number;
      clientName: string;
      clientPhone: string;
      paymentMethod?: ClientPaymentMethod;
      clientId?: string;
      status?: 'confirmed' | 'blocked';
    }) => {
      const user = await ensureGoogleUser();
      if (!user) {
        return {
          ok: false as const,
          error: 'Inicia sesión con tu cuenta de Google para confirmar la reserva en vivo.',
        };
      }

      const slots = computeSlotsForBarber(
        payload.barberId,
        payload.date,
        payload.durationMin,
        slotsForCheck
      );
      const target = slots.find((s) => s.startMin === payload.startMin);
      if (!target || !target.available) {
        return {
          ok: false as const,
          error:
            target?.reason === 'closing'
              ? 'La duración del servicio supera el cierre de las 19:00.'
              : 'Este bloque horario acaba de cruzarse con otra reserva. Elige otro horario libre.',
        };
      }

      const barberMeta = barbersPublic.find((b) => b.id === payload.barberId);
      const barberOwnerUid = barberMeta?.ownerUid || user.uid;
      const aptId = `apt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const status = payload.status ?? 'confirmed';

      const aptDoc = cleanUndefined({
        id: aptId,
        code: generateVIPCode(),
        shopId: payload.shopId,
        shopName: payload.shopName,
        shopAddress: payload.shopAddress,
        shopMapsURI: payload.shopMapsURI,
        barberId: payload.barberId,
        barberOwnerUid,
        barberName: payload.barberName,
        stationLabel: payload.stationLabel,
        serviceId: payload.serviceId,
        serviceName: payload.serviceName,
        durationMin: payload.durationMin,
        priceCop: payload.priceCop,
        date: payload.date,
        startMin: payload.startMin,
        endMin: payload.startMin + payload.durationMin,
        clientId: user.uid,
        clientName: payload.clientName.trim(),
        clientPhone: payload.clientPhone.trim(),
        paymentMethod: payload.paymentMethod ?? 'efectivo',
        clientConfirmed: true,
        barberConfirmed: status === 'blocked',
        status,
        createdAt: new Date().toISOString(),
      });

      const busyDoc = {
        id: aptId,
        barberId: payload.barberId,
        barberOwnerUid,
        clientId: user.uid,
        date: payload.date,
        startMin: payload.startMin,
        endMin: payload.startMin + payload.durationMin,
        status,
      };

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'appointments', aptId), aptDoc);
        batch.set(doc(db, 'busy_slots', aptId), busyDoc);
        await batch.commit();

        const apt = aptDoc as unknown as Appointment;
        if (status === 'confirmed') {
          const rangeLabel = `${apt.date} · ${formatMinutes(apt.startMin)}–${formatMinutes(apt.endMin)}`;
          const payLabel = getClientPaymentLabel(apt.paymentMethod);
          await pushNotificationToCloud({
            type: 'new_booking',
            title: 'Nueva reserva por confirmar',
            message: `${apt.clientName} (${apt.clientPhone}) reservó ${apt.serviceName} para ${rangeLabel} con ${apt.barberName} · Pago al terminar: ${payLabel}`,
            barberId: apt.barberId,
            barberOwnerUid,
            clientUid: user.uid,
            appointmentId: aptId,
            clientName: apt.clientName,
            clientPhone: apt.clientPhone,
            timeLabel: rangeLabel,
            serviceName: apt.serviceName,
            paymentMethod: apt.paymentMethod,
          });
        }
        return { ok: true as const, appointment: apt };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `appointments/${aptId}`);
        return { ok: false as const, error: 'No se pudo confirmar el turno en la nube.' };
      }
    },
    [barbersPublic, ensureGoogleUser, pushNotificationToCloud, slotsForCheck]
  );

  const confirmAppointment = useCallback(
    async (appointmentId: string, actor: 'client' | 'barber') => {
      const target = appointments.find((a) => a.id === appointmentId);
      try {
        const patch = actor === 'barber' ? { barberConfirmed: true } : { clientConfirmed: true };
        await updateDoc(doc(db, 'appointments', appointmentId), patch);
        if (target) {
          const rangeLabel = `${target.date} · ${formatMinutes(target.startMin)}–${formatMinutes(target.endMin)}`;
          await pushNotificationToCloud({
            type: 'appointment_confirmed',
            title:
              actor === 'barber'
                ? 'Tu barbero confirmó tu cita'
                : 'El cliente confirmó su asistencia',
            message:
              actor === 'barber'
                ? `${target.barberName} confirmó tu turno de ${target.serviceName} (${rangeLabel}) en ${target.shopName}.`
                : `${target.clientName} confirmó que asistirá a ${target.serviceName} (${rangeLabel}).`,
            barberId: target.barberId,
            barberOwnerUid: target.barberOwnerUid,
            clientUid: target.clientId,
            appointmentId: target.id,
            clientName: target.clientName,
            clientPhone: target.clientPhone,
            timeLabel: rangeLabel,
            serviceName: target.serviceName,
            paymentMethod: target.paymentMethod,
          });
        }
        setLatestToast(
          actor === 'barber'
            ? 'Cita confirmada. Ya le avisamos al cliente.'
            : 'Asistencia confirmada. Ya le avisamos a tu barbero.'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointmentId}`);
      }
    },
    [appointments, pushNotificationToCloud]
  );

  const updateAppointmentStatus = useCallback(
    async (appointmentId: string, status: Appointment['status']) => {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'appointments', appointmentId), { status });
        batch.update(doc(db, 'busy_slots', appointmentId), { status });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointmentId}`);
      }
    },
    []
  );

  const updateBarberPlan = useCallback(
    async (barberId: string, planId: PlanId, planStatus?: BarberAccount['planStatus']) => {
      const target = barbers.find((b) => b.id === barberId);
      const nextStatus = planStatus ?? target?.planStatus ?? 'active';
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'barbers', barberId), { planId, planStatus: nextStatus });
        batch.update(doc(db, 'barbers_public', barberId), { planId, planStatus: nextStatus });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `barbers/${barberId}`);
      }
    },
    [barbers]
  );

  const updateBarberProfile = useCallback(
    async (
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
    ) => {
      const ownerUid = fbUser?.uid || '';
      const { catalogPhotos, ...metaPatch } = patch;
      const cleanMeta = cleanUndefined(metaPatch as Record<string, unknown>);
      const publicKeys = [
        'name', 'specialty', 'bio', 'experienceYears', 'shopName', 'sector',
        'shopAddress', 'shopPlaceId', 'shopLat', 'shopLng', 'shopMapsURI',
        'customServices', 'teamMembers', 'acceptedPaymentMethods', 'barberPaymentDetail',
        'isAvailable', 'availabilityUpdatedAt',
      ];
      const publicPatch: Record<string, unknown> = { updatedAt: getTodayISO() };
      for (const k of publicKeys) {
        if (k in cleanMeta) publicPatch[k] = cleanMeta[k];
      }

      try {
        if (Object.keys(cleanMeta).length > 0) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'barbers', barberId), cleanMeta);
          batch.update(doc(db, 'barbers_public', barberId), publicPatch);
          await batch.commit();
        }

        if (catalogPhotos && ownerUid) {
          const currentSnap = await getDocs(
            query(collection(db, 'barbers', barberId, 'photos'), limit(12))
          );
          const nextIds = new Set(catalogPhotos.map((p) => p.id));
          for (const d of currentSnap.docs) {
            if (!nextIds.has(d.id)) {
              await deleteDoc(doc(db, 'barbers', barberId, 'photos', d.id));
            }
          }
          const existingIds = new Set(currentSnap.docs.map((d) => d.id));
          for (const photo of catalogPhotos) {
            if (!existingIds.has(photo.id) && photo.dataUrl) {
              await setDoc(doc(db, 'barbers', barberId, 'photos', photo.id), {
                id: photo.id,
                barberId,
                ownerUid,
                title: photo.title.slice(0, 120),
                dataUrl: photo.dataUrl,
                createdAt: photo.createdAt || getTodayISO(),
              });
            }
          }
          await updateDoc(doc(db, 'barbers_public', barberId), {
            photoCount: catalogPhotos.length,
          });
          setSession((prev) =>
            prev && prev.role === 'barber' && prev.id === barberId
              ? { ...prev, catalogPhotos }
              : prev
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `barbers/${barberId}`);
      }
      return { ok: true as const };
    },
    [fbUser]
  );

  const toggleBarberAvailability = useCallback(
    async (barberId: string, nextAvailable: boolean) => {
      const timeLabel = new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const stamp = `${getTodayISO()} ${timeLabel}`;
      const patch = { isAvailable: nextAvailable, availabilityUpdatedAt: stamp };

      setSession((prev) =>
        prev && prev.role === 'barber' && prev.id === barberId
          ? { ...prev, ...patch }
          : prev
      );

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'barbers', barberId), patch);
        batch.update(doc(db, 'barbers_public', barberId), {
          ...patch,
          updatedAt: getTodayISO(),
        });
        await batch.commit();
        setLatestToast(
          nextAvailable
            ? '¡Barbería abierta! Los clientes ya te ven disponible en vivo.'
            : 'Estado actualizado a no disponible / cerrada.'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `barbers/${barberId}`);
      }
    },
    []
  );

  const updateClientSector = useCallback(async (clientId: string, sector: string) => {
    setSession((prev) =>
      prev && prev.role === 'client' && prev.id === clientId ? { ...prev, sector } : prev
    );
    try {
      await updateDoc(doc(db, 'clients', clientId), { sector });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `clients/${clientId}`);
    }
  }, []);

  const updateClientProfile = useCallback(
    async (clientId: string, patch: { name?: string; phone?: string; sector?: string }) => {
      const clean = cleanUndefined({
        name: patch.name?.trim() || undefined,
        phone: patch.phone !== undefined ? patch.phone.trim() : undefined,
        sector: patch.sector || undefined,
      });
      if (Object.keys(clean).length === 0) return;
      setSession((prev) =>
        prev && prev.role === 'client' && prev.id === clientId
          ? { ...prev, ...(clean as Partial<ClientAccount>) }
          : prev
      );
      try {
        await updateDoc(doc(db, 'clients', clientId), clean);
        setLatestToast('Datos de tu cuenta actualizados.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `clients/${clientId}`);
      }
    },
    []
  );

  const schedulePersistSettings = useCallback(
    (
      next: {
        bankAccount?: OwnerBankAccount;
        paymentMethods?: OwnerPaymentMethod[];
        launchPhase?: LaunchPhaseId;
      },
      immediate = false
    ) => {
      const merged = {
        bankAccount: next.bankAccount ?? pendingSettingsRef.current?.bankAccount ?? bankAccount,
        paymentMethods:
          next.paymentMethods ?? pendingSettingsRef.current?.paymentMethods ?? paymentMethods,
        launchPhase: next.launchPhase ?? pendingSettingsRef.current?.launchPhase ?? launchPhase,
      };
      pendingSettingsRef.current = merged;

      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }

      const flush = async () => {
        const snapshot = pendingSettingsRef.current;
        if (!snapshot) return;
        pendingSettingsRef.current = null;
        try {
          await setDoc(doc(db, 'settings', 'payment'), {
            ...snapshot,
            updatedAt: getTodayISO(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/payment');
        }
      };

      if (immediate) {
        void flush();
      } else {
        persistTimerRef.current = window.setTimeout(() => {
          persistTimerRef.current = null;
          void flush();
        }, 700);
      }
    },
    [bankAccount, launchPhase, paymentMethods]
  );

  useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, []);

  const setLaunchPhase = useCallback(
    (phase: LaunchPhaseId) => {
      setLaunchPhaseState(phase);
      schedulePersistSettings({ launchPhase: phase }, true);
    },
    [schedulePersistSettings]
  );

  const updatePaymentMethod = useCallback(
    (
      id: string,
      patch: Partial<Pick<OwnerPaymentMethod, 'enabled' | 'holderName' | 'detail' | 'link'>>
    ) => {
      const base = pendingSettingsRef.current?.paymentMethods ?? paymentMethods;
      const next = base.map((m) => (m.id === id ? { ...m, ...patch } : m));
      setPaymentMethods(next);
      schedulePersistSettings({ paymentMethods: next }, 'enabled' in patch && Object.keys(patch).length === 1);
    },
    [paymentMethods, schedulePersistSettings]
  );

  const updateBankAccount = useCallback(
    (patch: Partial<OwnerBankAccount>) => {
      const base = pendingSettingsRef.current?.bankAccount ?? bankAccount;
      const next = { ...base, ...patch };
      setBankAccount(next);
      schedulePersistSettings({ bankAccount: next }, false);
    },
    [bankAccount, schedulePersistSettings]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      const unread = notifications.filter((n) => !n.read);
      for (const n of unread) {
        await updateDoc(doc(db, 'notifications', n.id), { read: true });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  }, [notifications]);

  const dismissToast = useCallback(() => setLatestToast(null), []);

  useEffect(() => {
    if (!latestToast) return;
    const t = window.setTimeout(() => setLatestToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [latestToast]);

  const createStory = useCallback(
    async (payload: {
      barberId: string;
      barberName: string;
      shopName: string;
      sector: string;
      title: string;
      caption: string;
      promoTag?: string;
      imageDataUrl: string;
    }) => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) {
        return {
          ok: false as const,
          error: 'Inicia sesión con tu cuenta de Google verificada para publicar una historia.',
        };
      }
      if (!payload.imageDataUrl || payload.imageDataUrl.length > 590000) {
        return {
          ok: false as const,
          error: 'La imagen es demasiado pesada. Intenta elegir otra foto.',
        };
      }

      const now = Date.now();
      const timeLabel = new Date(now).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const id = `story-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const docData = cleanUndefined({
        id,
        barberId: payload.barberId.slice(0, 128),
        ownerUid: user.uid,
        barberName: payload.barberName.trim().slice(0, 120) || 'Barbería Roser',
        shopName: payload.shopName.trim().slice(0, 120) || 'Barbería Roser',
        sector: payload.sector.trim().slice(0, 60) || 'Medellín',
        title: payload.title.trim().slice(0, 120),
        caption: payload.caption.trim().slice(0, 280),
        promoTag: payload.promoTag?.trim() ? payload.promoTag.trim().slice(0, 40) : undefined,
        imageDataUrl: payload.imageDataUrl,
        createdAtMs: now,
        createdAtLabel: `${getTodayISO()} ${timeLabel}`.slice(0, 40),
        expiresAtMs: now + 7 * 24 * 60 * 60 * 1000,
      });

      try {
        await setDoc(doc(db, 'stories', id), docData);
        setLatestToast('¡Historia publicada! Ya se ve en la sección de publicidad.');
        return { ok: true as const };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stories/${id}`);
        return { ok: false as const, error: 'No se pudo publicar la historia en la nube.' };
      }
    },
    []
  );

  const deleteStory = useCallback(async (storyId: string) => {
    try {
      await deleteDoc(doc(db, 'stories', storyId));
      setLatestToast('Historia eliminada.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
    }
  }, []);

  return {
    authReady,
    fbUser,
    barbers,
    clients,
    presenceList,
    stories,
    appointments: appointments.length > 0 ? appointments : busySlots,
    rawAppointments: appointments,
    launchPhase,
    session,
    paymentMethods,
    bankAccount,
    notifications,
    latestToast,
    cloudSyncError,
    lastSyncAt,
    signInWithGoogle,
    reportView,
    setLaunchPhase,
    registerClient,
    registerBarber,
    logout,
    createAppointment,
    confirmAppointment,
    updateAppointmentStatus,
    updateBarberPlan,
    updateBarberProfile,
    toggleBarberAvailability,
    updateClientSector,
    updateClientProfile,
    updatePaymentMethod,
    updateBankAccount,
    markNotificationRead,
    markAllNotificationsRead,
    createStory,
    deleteStory,
    dismissToast,
  };
}
