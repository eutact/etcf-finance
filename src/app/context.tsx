import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import { ZodError } from "zod";
import type {
  AuthorizedUser,
  FinanceCommand,
  FinanceState,
  Role,
} from "../domain/models";
import { repositories } from "../repositories";
import { configurationError, mode } from "./config";
export const errorMessage = (error: unknown) =>
  error instanceof ZodError
    ? error.issues[0]?.message || "Check the form."
    : error instanceof Error
      ? /failed to fetch|networkerror|load failed/i.test(error.message)
        ? "We couldn’t reach the secure service. Check your connection and review the ledger before retrying a payment."
        : error.message
      : "We could not complete this action. Please try again.";
interface AuthValue {
  user: AuthorizedUser | null;
  loading: boolean;
  error: string;
  login: (role?: Role) => Promise<void>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthValue | null>(null);
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15000, retry: 1, refetchOnWindowFocus: true },
    mutations: { retry: false },
  },
});
export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthorizedUser | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const sessionUser = useRef<AuthorizedUser | null>(null);
  useEffect(() => {
    if (configurationError) {
      setError(configurationError);
      setLoading(false);
      return;
    }
    let active = true;
    void repositories.auth
      .session()
      .then((u) => {
        if (active) {
          sessionUser.current = u;
          setUser(u);
        }
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const unsubscribe = repositories.auth.subscribe((u) => {
      const previous = sessionUser.current;
      const accessChanged =
        previous?.id !== u?.id ||
        previous?.role !== u?.role ||
        previous?.active !== u?.active ||
        previous?.canReopen !== u?.canReopen ||
        previous?.email !== u?.email;
      sessionUser.current = u;
      setUser(u);
      // Refresh the same account without unmounting forms. A change of account
      // or access still discards cached private state immediately.
      if (accessChanged) queryClient.clear();
      else void queryClient.invalidateQueries();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const login = async (role?: Role) => {
    setError("");
    try {
      const u = await repositories.auth.login(role);
      sessionUser.current = u;
      setUser(u);
    } catch (e) {
      setError(errorMessage(e));
      throw e;
    }
  };
  const logout = async () => {
    await repositories.auth.logout();
    sessionUser.current = null;
    setUser(null);
    setError("");
    queryClient.clear();
  };
  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user, loading, error, login, logout }}>
        {children}
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Authentication provider is missing.");
  return value;
}
interface WorkspaceValue {
  state: FinanceState;
  user: AuthorizedUser;
  execute: (command: FinanceCommand) => Promise<FinanceState>;
  busy: boolean;
  notify: (text: string) => void;
  notice: string;
  clearNotice: () => void;
  reload: () => void;
}
const WorkspaceContext = createContext<WorkspaceValue | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const auth = useAuth(),
    client = useQueryClient();
  const [notice, setNotice] = useState("");
  const key = ["finance", auth.user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: () => repositories.finance.read(auth.user!.id),
    enabled: !!auth.user,
  });
  const mutation = useMutation({
    mutationFn: (command: FinanceCommand) =>
      repositories.finance.execute(auth.user!.id, command),
    onSuccess: (state) => {
      client.setQueryData(key, state);
    },
    onError: (e) => setNotice(errorMessage(e)),
  });
  const refresh = useCallback(() => {
    void client.invalidateQueries({ queryKey: ["finance"] });
  }, [client]);
  useEffect(() => repositories.finance.subscribe(refresh), [refresh]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  if (query.isPending)
    return (
      <div className="full-state" role="status">
        <span className="spinner" />
        Opening your finance workspace…
      </div>
    );
  if (query.isError)
    return (
      <div className="full-state">
        <h1>We couldn’t open the workspace</h1>
        <p>{errorMessage(query.error)}</p>
        <button className="button" onClick={() => query.refetch()}>
          Try again
        </button>
        <button className="button secondary" onClick={() => auth.logout()}>
          Sign out
        </button>
      </div>
    );
  if (!auth.user || !query.data) return null;
  const current =
    query.data.users.find((u) => u.id === auth.user?.id) || auth.user;
  return (
    <WorkspaceContext.Provider
      value={{
        state: query.data,
        user: current,
        execute: mutation.mutateAsync,
        busy: mutation.isPending,
        notice,
        notify: setNotice,
        clearNotice: () => setNotice(""),
        reload: refresh,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useFinance() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("Finance workspace is missing.");
  return context;
}
export { mode };
