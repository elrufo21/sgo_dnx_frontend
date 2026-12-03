import { Outlet, Link, useLocation, useNavigate } from "react-router";
import {
  UserCheck,
  Menu,
  X,
  Settings2,
  SlidersHorizontal,
  StoreIcon,
  ChevronDown,
  CopySlashIcon,
  Landmark,
  ReceiptText,
  FileInput,
  Bell,
  TableProperties,
  WalletCards,
  Printer,
  Truck,
  BarChart3,
  PackageSearch,
  ClipboardCheck,
  Warehouse,
  FileOutput,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { toast } from "@/shared/ui/toast";
import UserFormBase from "@/app/maintenance/users/components/UserFormBase";
import { PagoVariosModal } from "@/app/sales/components/PagoVariosModal";
import { PASSWORD_EXPIRATION_LOCK_ENABLED } from "@/shared/config/api";
import { useDialogStore } from "@/app/store/dialog.store";
import { useAuthStore } from "@/app/auth/store/auth.store";
import { useBoletaBatchConfigStore } from "@/app/configuration/store/boletaBatchConfig.store";
import { useUsersStore } from "@/app/maintenance/users/store/users.store";
import type { User } from "@/app/maintenance/users/store/users.store";
import { hasPermission } from "@/shared/security/permissions";

const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
const PASSWORD_POLICY_MESSAGE =
  "La contrasena debe tener minimo 6 caracteres, una mayuscula, una minuscula y un numero";
const DAY_MS = 24 * 60 * 60 * 1000;

const parseDateOnly = (value: string) => {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
};

const dateDayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

type NavLinkItem = {
  label: string;
  to: string;
  icon: ReactNode;
  state?: Record<string, boolean>;
};
type NavGroupItem = {
  label: string;
  id: string;
  icon: ReactNode;
  children: NavLinkItem[];
};
type NavItem = NavLinkItem | NavGroupItem;

export default function MainLayout() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  const [openMenuGroup, setOpenMenuGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pagoVariosCount, setPagoVariosCount] = useState(0);
  const [pagoVariosModalOpen, setPagoVariosModalOpen] = useState(false);
  const userMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState(""); // 🔍 buscador
  const location = useLocation();
  const { pathname } = location;
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("pagoVarios") !== "1") return;
    setPagoVariosModalOpen(true);
    params.delete("pagoVarios");
    const search = params.toString();
    navigate(
      { pathname, search: search ? `?${search}` : "", hash: location.hash },
      { replace: true, state: location.state },
    );
  }, [location.search, location.hash, location.state, navigate, pathname]);
  useEffect(() => {
    const desktopSidebar = window.matchMedia("(min-width: 1300px)");
    const syncSidebarWithViewport = () => setOpen(desktopSidebar.matches);

    syncSidebarWithViewport();
    desktopSidebar.addEventListener("change", syncSidebarWithViewport);
    return () =>
      desktopSidebar.removeEventListener("change", syncSidebarWithViewport);
  }, []);

  useEffect(() => {
    const inCash = [
      "/cash_flow_control",
      "/cash-final-report",
      "/cash-general-movements",
      "/petty-cash-movements",
      "/sales/obs_capture",
      "/depositos-centro",
    ].some((path) => pathname === path || pathname.startsWith(`${path}/`));
    setOpenMenuGroup(
      inCash
        ? "caja"
        : pathname === "/warehouse" || pathname.startsWith("/logistica/")
          ? "logistica"
          : pathname.startsWith("/reports") && pathname !== "/reports/pvs"
            ? "reportes"
            : null,
    );
  }, [pathname]);
  const openDialog = useDialogStore((state) => state.openDialog);

  const user = useAuthStore((state) => state.user);
  const passwordExpiresAt = useAuthStore((state) => state.passwordExpiresAt);
  const isPasswordExpired = useAuthStore((state) => state.isPasswordExpired);
  const logout = useAuthStore((state) => state.logout);
  const flagCaja = useBoletaBatchConfigStore((state) => state.flagCaja);
  const fetchCajaConfig = useBoletaBatchConfigStore(
    (state) => state.fetchConfig,
  );

  const users = useUsersStore((state) => state.users);
  const fetchUsers = useUsersStore((state) => state.fetchUsers);
  const updateUser = useUsersStore((state) => state.updateUser);

  const passwordDialogOpenedRef = useRef(false);
  const renewalNoticeOpenedRef = useRef("");
  const resolvingUserRef = useRef(false);
  const userLoadErrorNotifiedRef = useRef(false);
  useEffect(() => {
    void fetchCajaConfig();
  }, [fetchCajaConfig]);

  useEffect(() => {
    if (!user) return;
    if (!user.renovacionesCargadas) {
      toast.error(
        "No se cargaron las fechas de renovación. Inicia sesión nuevamente.",
      );
      logout();
      navigate("/login", { replace: true });
      return;
    }

    const today = new Date();
    const todayNumber = dateDayNumber(today);
    const renewals = [
      ["OSE", user.renovacionOse],
      ["Firma digital", user.renovacionFirma],
      ["Hosting SOME", user.renovacionSome],
    ] as const;
    if (renewals.some(([, raw]) => raw.trim() !== "" && !parseDateOnly(raw))) {
      toast.error(
        "No se pudieron leer las fechas de renovación. Inicia sesión nuevamente.",
      );
      logout();
      navigate("/login", { replace: true });
      return;
    }
    const expiring = renewals.flatMap(([label, raw]) => {
      const date = parseDateOnly(raw);
      if (!date) return [];
      const days = Math.round((dateDayNumber(date) - todayNumber) / DAY_MS);
      return days <= 7 ? [{ label, date, days }] : [];
    });
    if (!expiring.length) return;

    const noticeKey = `${user.id}:${user.renovacionOse}:${user.renovacionFirma}:${user.renovacionSome}`;
    if (renewalNoticeOpenedRef.current === noticeKey) return;
    renewalNoticeOpenedRef.current = noticeKey;

    const mustLogout = expiring.some(({ days }) => days <= 0);
    openDialog({
      title: "Aviso de renovación",
      content: (
        <div className="space-y-3 text-sm text-slate-700">
          <p>Revisa las fechas de vencimiento de las licencias:</p>
          <ul className="list-disc space-y-1 pl-5">
            {expiring.map(({ label, date, days }) => (
              <li key={label}>
                <span className="font-semibold">{label}:</span>{" "}
                {date.toLocaleDateString("es-PE")} —{" "}
                {days < 0
                  ? `vencida hace ${Math.abs(days)} día${Math.abs(days) === 1 ? "" : "s"}`
                  : days === 0
                    ? "vence hoy"
                    : `vence en ${days} día${days === 1 ? "" : "s"}`}
              </li>
            ))}
          </ul>
          {mustLogout && (
            <p className="font-semibold text-red-700">
              Hay una licencia vencida o que vence hoy. Al aceptar se cerrará la
              sesión.
            </p>
          )}
        </div>
      ),
      confirmText: "Aceptar",
      hideCancelButton: true,
      disableBackdropClose: true,
      disableClose: true,
      onConfirm: () => {
        if (mustLogout) {
          logout();
          navigate("/login", { replace: true });
        }
      },
    });
  }, [logout, navigate, openDialog, user]);

  const authSessionUserIdentity = useMemo(() => {
    const toPositiveNumber = (value: unknown) => {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const normalizeId = (value: unknown) => String(value ?? "").trim();

    const normalizeAlias = (value: unknown) =>
      String(value ?? "")
        .trim()
        .toLowerCase();

    const stateUserIdRaw = normalizeId(user?.id);
    const statePersonalIdRaw = normalizeId(user?.personalId);
    const stateUserId = toPositiveNumber(user?.id);
    const statePersonalId = toPositiveNumber(user?.personalId);
    const stateAlias = normalizeAlias(user?.username);

    if (typeof window === "undefined") {
      return {
        userIdRaw: stateUserIdRaw,
        personalIdRaw: statePersonalIdRaw,
        userId: stateUserId,
        personalId: statePersonalId,
        alias: stateAlias,
      };
    }

    try {
      const raw = window.localStorage.getItem("sgo.auth.session");
      if (!raw) {
        return {
          userIdRaw: stateUserIdRaw,
          personalIdRaw: statePersonalIdRaw,
          userId: stateUserId,
          personalId: statePersonalId,
          alias: stateAlias,
        };
      }
      const parsed = JSON.parse(raw) as {
        id?: unknown;
        usuarioID?: unknown;
        user?: {
          id?: unknown;
          userId?: unknown;
          usuarioID?: unknown;
          personalId?: unknown;
          username?: unknown;
          UsuarioAlias?: unknown;
        };
      } | null;

      const storageUserId =
        toPositiveNumber(parsed?.user?.id) ||
        toPositiveNumber(parsed?.user?.userId) ||
        toPositiveNumber(parsed?.user?.usuarioID) ||
        toPositiveNumber(parsed?.usuarioID) ||
        toPositiveNumber(parsed?.id);
      const storageUserIdRaw =
        normalizeId(parsed?.user?.id) ||
        normalizeId(parsed?.user?.userId) ||
        normalizeId(parsed?.user?.usuarioID) ||
        normalizeId(parsed?.usuarioID) ||
        normalizeId(parsed?.id);
      const storagePersonalId = toPositiveNumber(parsed?.user?.personalId);
      const storagePersonalIdRaw = normalizeId(parsed?.user?.personalId);
      const storageAlias =
        normalizeAlias(parsed?.user?.username) ||
        normalizeAlias(parsed?.user?.UsuarioAlias);

      return {
        userIdRaw: stateUserIdRaw || storageUserIdRaw,
        personalIdRaw: statePersonalIdRaw || storagePersonalIdRaw,
        userId: stateUserId || storageUserId,
        personalId: statePersonalId || storagePersonalId,
        alias: stateAlias || storageAlias,
      };
    } catch {
      return {
        userIdRaw: stateUserIdRaw,
        personalIdRaw: statePersonalIdRaw,
        userId: stateUserId,
        personalId: statePersonalId,
        alias: stateAlias,
      };
    }
  }, [user?.id, user?.personalId, user?.username]);

  const hasSessionIdentity = useMemo(() => {
    const identity = authSessionUserIdentity;
    return Boolean(
      identity.userId ||
      identity.personalId ||
      identity.userIdRaw ||
      identity.personalIdRaw ||
      identity.alias,
    );
  }, [authSessionUserIdentity]);
  const userInitial =
    user?.displayName?.charAt(0)?.toUpperCase() ||
    user?.username?.charAt(0)?.toUpperCase() ||
    "?";
  const userSessionLabel = useMemo(() => {
    const record = user as Record<string, unknown> | null | undefined;
    const role = String(record?.role ?? "").trim();
    return role || "Sesión activa";
  }, [user]);
  const usuarioId = Number(user?.id ?? 0) || 0;

  useEffect(() => {
    if (!usuarioId) {
      setPagoVariosCount(0);
      return;
    }

    let cancelled = false;
    let latestCountRequest = 0;
    const fetchCount = async () => {
      const requestId = ++latestCountRequest;
      const query = new URLSearchParams({
        usuarioId: String(usuarioId),
        usuario: user?.displayName ?? user?.username ?? "",
      });
      const result = (await apiRequest<{ count?: number }>({
        url: buildApiUrl(`/Nota/pago-varios/count?${query.toString()}`),
        fallback: { count: 0 },
      })) as { count?: number };
      if (!cancelled && requestId === latestCountRequest) {
        setPagoVariosCount(Number(result?.count ?? 0) || 0);
      }
    };

    void fetchCount();
    const timer = window.setInterval(fetchCount, 30000);
    window.addEventListener("sgo:pago-varios-updated", fetchCount);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("sgo:pago-varios-updated", fetchCount);
    };
  }, [usuarioId, user?.displayName, user?.username]);

  const passwordExpirationDateLabel = useMemo(() => {
    if (!passwordExpiresAt) return "fecha no disponible";
    const parsed = Date.parse(passwordExpiresAt);
    if (Number.isNaN(parsed)) return passwordExpiresAt;
    return new Date(parsed).toLocaleDateString("es-PE");
  }, [passwordExpiresAt]);

  const currentUserForPasswordUpdate = useMemo<User | null>(() => {
    const { userId, personalId, alias } = authSessionUserIdentity;
    if (!userId && !personalId && !alias) return null;

    return (
      users.find((item) => Number(item.UsuarioID) === userId) ??
      users.find((item) => Number(item.PersonalId) === personalId) ??
      users.find(
        (item) =>
          String(item.UsuarioAlias ?? "")
            .trim()
            .toLowerCase() === alias,
      ) ??
      null
    );
  }, [authSessionUserIdentity, users]);

  const resolveCurrentUserFromStore = useCallback((): User | null => {
    const { userId, personalId, alias, userIdRaw, personalIdRaw } =
      authSessionUserIdentity;
    if (!userId && !personalId && !alias && !userIdRaw && !personalIdRaw)
      return null;

    const rows = useUsersStore.getState().users;
    const normalizeId = (value: unknown) => String(value ?? "").trim();
    const rowMatchesRawId = (row: User) =>
      normalizeId(row.UsuarioID) === userIdRaw ||
      normalizeId(row.PersonalId) === personalIdRaw ||
      normalizeId(row.UsuarioID) === personalIdRaw ||
      normalizeId(row.PersonalId) === userIdRaw;

    return (
      rows.find((item) => Number(item.UsuarioID) === userId) ??
      rows.find((item) => Number(item.PersonalId) === personalId) ??
      rows.find((item) => Number(item.UsuarioID) === personalId) ??
      rows.find((item) => Number(item.PersonalId) === userId) ??
      rows.find((item) => rowMatchesRawId(item)) ??
      rows.find(
        (item) =>
          String(item.UsuarioAlias ?? "")
            .trim()
            .toLowerCase() === alias,
      ) ??
      null
    );
  }, [authSessionUserIdentity]);

  const ensureCurrentUserLoaded =
    useCallback(async (): Promise<User | null> => {
      const inMemory = resolveCurrentUserFromStore();
      if (inMemory) return inMemory;

      const attempts: Array<"" | "ACTIVO" | "INACTIVO"> = [
        "",
        "ACTIVO",
        "INACTIVO",
      ];
      for (const estado of attempts) {
        await fetchUsers(estado);
        const found = resolveCurrentUserFromStore();
        if (found) return found;
      }

      return null;
    }, [fetchUsers, resolveCurrentUserFromStore]);

  const openPasswordExpiredDialog = useCallback(
    (row: User) => {
      openDialog({
        title: "Cambiar la contraseña",
        content: (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">
              Tu clave ha vencido. Debes cambiar la contraseña para continuar
              usando el sistema.
            </p>
            <p className="text-sm text-slate-700">
              Fecha de vencimiento:{" "}
              <span className="font-semibold">
                {passwordExpirationDateLabel}
              </span>
            </p>
            <UserFormBase
              variant="modal"
              mode="edit"
              fieldsMode="password-only"
              initialData={row}
              onSave={() => true}
            />
          </div>
        ),
        confirmText: "Guardar contraseña",
        cancelText: "Cerrar sesión",
        maxWidth: "sm",
        fullWidth: true,
        disableBackdropClose: true,
        onCancel: () => {
          logout();
          navigate("/login", { replace: true });
        },
        onConfirm: async (rawData) => {
          const data = (rawData ?? {}) as Partial<User> & {
            ConfirmClave?: string;
          };

          const password = data.UsuarioClave ?? "";
          const confirmPassword = data.ConfirmClave ?? "";

          if (!password || !confirmPassword || password !== confirmPassword) {
            toast.error("Las contrasenas no coinciden");
            return false;
          }

          if (!PASSWORD_POLICY_REGEX.test(password)) {
            toast.error(PASSWORD_POLICY_MESSAGE);
            return false;
          }

          const updated = await updateUser(row.UsuarioID, {
            PersonalId: Number(data.PersonalId ?? row.PersonalId ?? 0),
            UsuarioAlias: (
              data.UsuarioAlias ??
              row.UsuarioAlias ??
              user?.username ??
              ""
            ).trim(),
            UsuarioClave: password,
            UsuarioFechaReg:
              data.UsuarioFechaReg ??
              row.UsuarioFechaReg ??
              new Date().toISOString(),
            UsuarioEstado: data.UsuarioEstado ?? row.UsuarioEstado ?? "ACTIVO",
            UsuarioSerie: data.UsuarioSerie ?? row.UsuarioSerie ?? "B001",
            EnviaBoleta: data.EnviaBoleta ?? row.EnviaBoleta ?? 0,
            EnviarFactura: data.EnviarFactura ?? row.EnviarFactura ?? 0,
            EnviaNC: data.EnviaNC ?? row.EnviaNC ?? 0,
            EnviaND: data.EnviaND ?? row.EnviaND ?? 0,
            Administrador: data.Administrador ?? row.Administrador ?? 0,
            area: row.area,
          });

          if (!updated) {
            toast.error("No se pudo actualizar la contraseña.");
            return false;
          }

          await fetchUsers("ACTIVO");
          toast.success("Contrasena actualizada correctamente");
          logout();
          navigate("/login", { replace: true });
          return true;
        },
      });
    },
    [
      fetchUsers,
      openDialog,
      logout,
      navigate,
      passwordExpirationDateLabel,
      updateUser,
      user?.username,
    ],
  );

  useEffect(() => {
    if (!PASSWORD_EXPIRATION_LOCK_ENABLED || !isPasswordExpired) {
      passwordDialogOpenedRef.current = false;
      resolvingUserRef.current = false;
      userLoadErrorNotifiedRef.current = false;
      return;
    }

    if (!hasSessionIdentity) return;
    if (passwordDialogOpenedRef.current) return;
    if (resolvingUserRef.current) return;

    let cancelled = false;
    resolvingUserRef.current = true;

    const run = async () => {
      const row =
        currentUserForPasswordUpdate ?? (await ensureCurrentUserLoaded());
      if (cancelled) return;

      if (!row) {
        if (!userLoadErrorNotifiedRef.current) {
          userLoadErrorNotifiedRef.current = true;
          toast.error(
            "No se pudo cargar el usuario completo para cambiar la contraseña.",
          );
        }
        return;
      }

      userLoadErrorNotifiedRef.current = false;
      passwordDialogOpenedRef.current = true;
      openPasswordExpiredDialog(row);
    };

    void run().finally(() => {
      if (!cancelled) {
        resolvingUserRef.current = false;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    currentUserForPasswordUpdate,
    ensureCurrentUserLoaded,
    hasSessionIdentity,
    isPasswordExpired,
    openPasswordExpiredDialog,
  ]);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen || typeof document === "undefined") return;
    const originalOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!userMenuOpen || typeof document === "undefined") return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (userMenuContainerRef.current?.contains(target)) return;
      setUserMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  const navItems = useMemo(() => {
    const caja: NavGroupItem = {
      label: "Caja",
      id: "caja",
      icon: <WalletCards size={18} />,
      children: [
        {
          label: "Control de flujo de caja",
          to: "/cash_flow_control",
          icon: <StoreIcon />,
          state: { resetSearchFilter: true },
        },
        {
          label: "Caja Chica",
          to: "/petty-cash-movements",
          icon: <WalletCards size={18} />,
          state: { resetSearchFilter: true },
        },
        {
          label: "Extraer Ventas OBS",
          to: "/sales/obs_capture",
          icon: <TableProperties size={18} />,
          state: { resetSearchFilter: true },
        },
        ...(flagCaja
          ? [
              {
                label: "Generar informe final",
                to: "/cash-final-report",
                icon: <Printer size={18} />,
                state: { resetSearchFilter: true },
              },
            ]
          : []),
        {
          label: "Depósitos centros",
          to: "/depositos-centro",
          icon: <Landmark size={18} />,
          state: { resetSearchFilter: true },
        },
        {
          label: "Ingresos y salidas generales",
          to: "/cash-general-movements",
          icon: <ReceiptText size={18} />,
        },
      ],
    };
    const reportes: NavGroupItem = {
      label: "Reportes",
      id: "reportes",
      icon: <TableProperties size={18} />,
      children: [
        {
          label: "Reporte de ventas",
          to: "/reports/sales",
          icon: <BarChart3 size={18} />,
        },
        {
          label: "Ventas que no se capturaron",
          to: "/reports/uncaptured-sales",
          icon: <TableProperties size={18} />,
        },
        {
          label: "Reporte de productos",
          to: "/reports/products",
          icon: <PackageSearch size={18} />,
        },
        {
          label: "Ventas vs. Compras",
          to: "/reports/sales-vs-purchases",
          icon: <BarChart3 size={18} />,
        },

        {
          label: "Reporte de asistencia Web",
          to: "/reports/attendance",
          icon: <ClipboardCheck size={18} />,
        },
      ],
    };
    const logistica: NavGroupItem = {
      label: "Logística",
      id: "logistica",
      icon: <Warehouse size={18} />,
      children: [
        {
          label: "Apertura y cierre de almacén",
          to: "/warehouse",
          icon: <StoreIcon size={18} />,
        },
        {
          label: "Guía de salida",
          to: "/logistica/guia-salida",
          icon: <FileOutput size={18} />,
        },
        {
          label: "Guía de ingreso",
          to: "/logistica/guia-ingreso",
          icon: <FileInput size={18} />,
        },
      ],
    };
    const items: NavItem[] = [
      /*  {
        label: "Ventas",
        to: "/sales/pos",
        icon: <DollarSign size={18} />,
      },
      */ {
        label: "Ventas",
        to: "/sales/html_capture/new",
        icon: <FileInput size={18} />,
        state: { resetSearchFilter: true },
      },

      {
        label: "Lista de ventas ",
        to: "/sales/order_notes",
        icon: <CopySlashIcon size={18} />,
        state: { resetOrderNotesFilters: true, resetSearchFilter: true },
      },

      caja,
      {
        label: "Contabilidad",
        to: "/accounting",
        icon: <Landmark size={18} />,
        state: { resetSearchFilter: true },
      },
      {
        label: "Cliente",
        to: "/customers",
        icon: <UserCheck size={18} />,
        state: { resetSearchFilter: true },
      },
      logistica,

      {
        label: "Facturas servicio",
        to: "/service-invoices",
        icon: <ReceiptText size={18} />,
        state: { resetSearchFilter: true },
      },
      reportes,
      {
        label: "Resumen PVS",
        to: "/reports/pvs",
        icon: <BarChart3 size={18} />,
      },
      {
        label: "Compras",
        to: "/shopping",
        icon: <CopySlashIcon size={18} />,
        state: { resetSearchFilter: true },
      },

      {
        label: "Mantenimiento",
        to: "/maintenance",
        icon: <Settings2 />,
        state: { resetSearchFilter: true },
      },
      {
        label: "Configuración",
        to: "/configuration",
        icon: <SlidersHorizontal size={18} />,
        state: { resetSearchFilter: true },
      },
    ];

    const permissionByRoute: Record<string, string> = {
      "/sales/pos": "VENTAS.POS",
      "/sales/html_capture/new": "VENTAS.CAPTURAR",
      "/sales/order_notes": "VENTAS.LISTA",
      "/reports": "VENTAS.VER",
      "/reports/sales": "VENTAS.VER",
      "/reports/uncaptured-sales": "VENTAS.VER",
      "/reports/products": "VENTAS.VER",
      "/reports/sales-vs-purchases": "VENTAS.VER",
      "/reports/attendance": "VENTAS.VER",
      "/reports/pvs": "VENTAS.VER",
      "/sales/obs_capture": "VENTAS.OBS",
      "/cash_flow_control": "CAJA.CONTROL",
      "/cash-final-report": "CAJA.INFORME_FINAL",
      "/cash-general-movements": "CAJA.VER",
      "/warehouse": "MANTENIMIENTO.PRODUCTOS",
      "/logistica/guia-salida": "MANTENIMIENTO.PRODUCTOS",
      "/logistica/guia-ingreso": "MANTENIMIENTO.PRODUCTOS",
      "/petty-cash-movements": "CAJA.CHICA",
      "/depositos-centro": "CAJA.VER",
      "/shopping": "COMPRAS.GESTIONAR",
      "/service-invoices": "FACTURAS_SERVICIO.GESTIONAR",
      "/customers": "CLIENTES.GESTIONAR",
      "/accounting": "CONTABILIDAD.VER",
      "/maintenance": "MANTENIMIENTO.VER",
      "/configuration": "CONFIGURACION.VER",
    };

    return items
      .map((item) => {
        if (!("children" in item)) {
          const permission = permissionByRoute[item.to];
          return !permission || hasPermission(user, permission) ? item : null;
        }
        const children = item.children.filter((child) => {
          const permission = permissionByRoute[child.to];
          return !permission || hasPermission(user, permission);
        });
        return children.length ? { ...item, children } : null;
      })
      .filter((item): item is NavItem => item !== null);
  }, [flagCaja, user]);

  const filteredItems: NavItem[] = navItems.flatMap<NavItem>(
    (item): NavItem[] => {
      if (!("children" in item))
        return item.label.toUpperCase().includes(search.toUpperCase())
          ? [item]
          : [];
      const groupMatches = item.label
        .toUpperCase()
        .includes(search.toUpperCase());
      const children = groupMatches
        ? item.children
        : item.children.filter((child) =>
            child.label.toUpperCase().includes(search.toUpperCase()),
          );
      return children.length ? [{ ...item, children }] : [];
    },
  );

  const pageTitle = useMemo(() => {
    const overrides = [
      { path: "/reports/sales", title: "Reporte de ventas" },
      { path: "/warehouse", title: "Apertura y cierre de almacén" },
      { path: "/reports/products", title: "Reporte de productos" },
      { path: "/reports/sales-vs-purchases", title: "Ventas vs. Compras" },
      { path: "/reports/attendance", title: "Reporte de asistencia Web" },
      { path: "/reports/pvs", title: "Resumen PVS" },
      { path: "/sales/order_notes", title: "Nota Pedido" },
    ];
    const override = overrides.find(
      (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
    );
    if (override) return override.title;

    const activeItem = navItems
      .reduce<NavLinkItem[]>((links, item) => {
        links.push(...("children" in item ? item.children : [item]));
        return links;
      }, [])
      .sort((a, b) => b.to.length - a.to.length)
      .find(
        (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
      );
    return activeItem?.label.trim() || "";
  }, [navItems, pathname]);

  // Render de items del menú
  const renderNavItem = (item: NavLinkItem, alwaysShowLabel = false) => {
    const active = pathname === item.to || pathname.startsWith(item.to + "/");

    return (
      <Link
        key={item.to}
        to={item.to}
        state={item.state}
        className={`group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
          !open && !alwaysShowLabel ? "justify-center" : "justify-start"
        } ${
          active
            ? "bg-slate-700 text-white shadow-sm"
            : "text-slate-200 hover:bg-slate-700/70 hover:text-white"
        }`}
        title={!open && !alwaysShowLabel ? item.label : undefined}
        onClick={() => setMobileOpen(false)}
      >
        {item.icon}
        {(open || alwaysShowLabel) && (
          <span className="truncate">{item.label}</span>
        )}
      </Link>
    );
  };

  const renderSidebarItems = (alwaysShowLabel = false) =>
    (search ? filteredItems : navItems).map((item) => {
      if (!("children" in item)) return renderNavItem(item, alwaysShowLabel);
      const active = item.children.some(
        (child) => pathname === child.to || pathname.startsWith(`${child.to}/`),
      );
      const expanded =
        (open || alwaysShowLabel) &&
        (search.length > 0 || openMenuGroup === item.id);
      return (
        <div key={item.id}>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              if (!open && !alwaysShowLabel) {
                setOpen(true);
                setOpenMenuGroup(item.id);
              } else {
                setOpenMenuGroup((value) =>
                  value === item.id ? null : item.id,
                );
              }
            }}
            className={`group flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${!open && !alwaysShowLabel ? "justify-center" : "justify-start"} ${active ? "bg-slate-700 text-white shadow-sm" : "text-slate-200 hover:bg-slate-700/70 hover:text-white"}`}
            title={!open && !alwaysShowLabel ? item.label : undefined}
          >
            {item.icon}
            {(open || alwaysShowLabel) && (
              <>
                <span className="flex-1 truncate text-left">{item.label}</span>
                <ChevronDown
                  size={16}
                  className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </>
            )}
          </button>
          {expanded && (open || alwaysShowLabel) && (
            <div className="ml-3 mt-1 space-y-1 border-l border-slate-600 pl-2">
              {item.children.map((child) =>
                renderNavItem(child, alwaysShowLabel),
              )}
            </div>
          )}
        </div>
      );
    });

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-slate-100">
      <aside
        className={`hidden md:flex shrink-0 flex-col bg-[#1f2b30] shadow-xl transition-all duration-300 ${
          open
            ? "w-[var(--app-shell-sidebar-open)]"
            : "w-[var(--app-shell-sidebar-collapsed)]"
        }`}
      >
        <div className="relative flex items-center border-b border-slate-700/70 px-3 py-3">
          <h1
            className={`truncate text-base font-semibold text-white transition-opacity duration-300 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          >
            DXN VENTAS
          </h1>

          <button
            onClick={() => setOpen(!open)}
            aria-label={open ? "Contraer menú" : "Expandir menú"}
            className={`ml-auto rounded-md p-2 text-white transition-colors hover:bg-slate-700 ${
              !open ? "absolute right-2 top-1/2 -translate-y-1/2" : ""
            }`}
          >
            <Menu size={20} />
          </button>
        </div>

        {open && (
          <div className="mt-3 px-3">
            <input
              type="text"
              placeholder="Buscar módulo..."
              data-no-uppercase="true"
              className="h-10 w-full rounded-md border border-slate-600 bg-slate-800 px-3 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {/* Navegación */}
        <nav className="sidebar-scroll mt-4 flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-3">
          {renderSidebarItems()}
        </nav>

        <div className="border-t border-slate-700/70 px-3 py-3 text-center text-xs text-slate-400">
          {open && "© 2025 Mi Empresa"}
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#222d32]/55 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[var(--app-shell-sidebar-open)] flex-col bg-[#1f2b30] text-white shadow-xl transition-transform duration-300 md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3">
          <h1 className="text-base font-semibold text-white">DXN VENTAS</h1>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
            className="rounded-md p-2 transition-colors hover:bg-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-3 px-3">
          <input
            type="text"
            placeholder="Buscar módulo..."
            data-no-uppercase="true"
            className="h-11 w-full rounded-md border border-slate-600 bg-slate-800 px-3 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <nav className="sidebar-scroll mt-4 flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4">
          {renderSidebarItems(true)}
        </nav>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="h-[var(--app-shell-header-h)] shrink-0 bg-[#96312a] px-2 text-white shadow sm:px-4 lg:px-5 xl:px-6">
          <div className="mx-auto flex h-full w-full max-w-[var(--app-shell-content-max)] items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                className="rounded-md p-2 transition-colors hover:bg-slate-500 md:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Abrir menú"
              >
                <Menu size={20} />
              </button>
              <h2 className="line-clamp-1 text-base font-semibold sm:text-lg lg:text-xl">
                {pageTitle}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-white/20"
                onClick={() => navigate("/sales/delivery-guide")}
                title="Guía de remisión"
              >
                <Truck size={17} />
                <span className="hidden sm:inline">Guía</span>
              </button>

              <button
                type="button"
                className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-white/20"
                onClick={() => setPagoVariosModalOpen(true)}
                title="Pago varios"
              >
                <Bell size={17} />
                <span className="hidden sm:inline">Pago V</span>
                {pagoVariosCount > 0 ? (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[11px] leading-none text-white">
                    {pagoVariosCount}
                  </span>
                ) : null}
              </button>

              <div ref={userMenuContainerRef} className="relative shrink-0">
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-2 py-1.5 shadow-sm backdrop-blur-sm transition-colors hover:bg-white/20 sm:gap-3 sm:px-3 sm:py-2"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-900 sm:h-9 sm:w-9">
                    {userInitial}
                  </div>
                  <div className="hidden min-w-0 sm:flex flex-col text-left leading-tight text-white">
                    <span className="max-w-[18ch] truncate text-sm font-semibold">
                      {user?.displayName ?? user?.username ?? "Usuario"}
                    </span>
                    <span className="text-[11px] text-slate-200">
                      {userSessionLabel}
                    </span>
                  </div>
                  <ChevronDown size={16} className="text-white/80" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-44 rounded-lg border border-slate-100 bg-white text-slate-800 shadow-lg">
                    <button
                      className="w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate("/login", { replace: true });
                      }}
                    >
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <PagoVariosModal
          open={pagoVariosModalOpen}
          onClose={() => setPagoVariosModalOpen(false)}
        />
        <main className="app-main-scroll min-w-0 flex-1 overflow-y-auto bg-slate-100 px-[var(--app-shell-main-px)] py-[var(--app-shell-main-py)] min-h-0">
          <div className="mx-auto min-w-0 w-full max-w-[var(--app-shell-content-max)]">
            <Outlet context={{ pagoVariosModalOpen }} />
          </div>
        </main>
      </div>
    </div>
  );
}
