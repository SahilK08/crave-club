import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Delete, LogOut, Lock } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import LiveOrders from "@/components/owner/LiveOrders";
import MenuManager from "@/components/owner/MenuManager";
import OwnerSettings from "@/components/owner/OwnerSettings";
import { apiGet, apiPost } from "@/lib/api";
import { errMsg, money } from "@/lib/format";
import type { OkResponse, OwnerStats } from "@/lib/types";

function PinGate() {
  const qc = useQueryClient();
  const [pin, setPin] = useState("");
  const login = useMutation({
    mutationFn: (p: string) => apiPost<OkResponse>("/owner/login", { pin: p }),
    onSuccess: () => {
      toast.success("Welcome back");
      void qc.invalidateQueries({ queryKey: ["owner"] });
    },
    onError: (e) => {
      setPin("");
      toast.error(errMsg(e, "Wrong PIN"));
    },
  });
  const press = (d: string) => {
    if (login.isPending) return;
    setPin((pin + d).slice(0, 6));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F0E0D] px-4 text-[#F5EFEB]">
      <div className="w-full max-w-xs" data-testid="owner-pin-gate">
        <Lock className="size-6 text-[#C85A32]" />
        <h1 className="mt-3 font-heading text-3xl font-bold">Owner dashboard</h1>
        <p className="text-sm text-[#A89F91]">Enter your owner PIN and tap Unlock</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pin) login.mutate(pin);
          }}
        >
          <Input
            data-testid="owner-pin-input"
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-5 h-14 border-[#2C2825] bg-[#181715] text-center font-mono text-2xl tracking-[0.6em]"
            aria-label="PIN"
          />
          <div className="mt-4 grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} type="button" data-testid={`pin-key-${d}`} onClick={() => press(d)} className="h-14 rounded-2xl bg-[#181715] font-mono text-xl transition-[background-color,transform] duration-150 hover:bg-[#2C2825] active:scale-95">
                {d}
              </button>
            ))}
            <button type="button" data-testid="pin-key-clear" onClick={() => setPin("")} className="h-14 rounded-2xl text-xs uppercase tracking-wider text-[#A89F91] hover:bg-[#181715]">
              Clear
            </button>
            <button type="button" data-testid="pin-key-0" onClick={() => press("0")} className="h-14 rounded-2xl bg-[#181715] font-mono text-xl transition-[background-color,transform] duration-150 hover:bg-[#2C2825] active:scale-95">
              0
            </button>
            <button type="button" aria-label="Backspace" data-testid="pin-key-back" onClick={() => setPin(pin.slice(0, -1))} className="grid h-14 place-items-center rounded-2xl text-[#A89F91] hover:bg-[#181715]">
              <Delete className="size-5" />
            </button>
          </div>
          <Button type="submit" data-testid="owner-login-button" disabled={!pin || login.isPending} className="mt-4 h-12 w-full rounded-full bg-[#C85A32] text-white hover:bg-[#A9482A]">
            {login.isPending ? "Checking…" : "Unlock"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent, testId }: { label: string; value: string; accent?: string; testId: string }) {
  return (
    <div className="rounded-2xl border border-[#2C2825] bg-[#181715] p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#A89F91]">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold" style={{ color: accent }} data-testid={testId}>
        {value}
      </p>
    </div>
  );
}

export default function OwnerPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("orders");
  useEffect(() => {
    document.documentElement.classList.add("dark");
    return () => document.documentElement.classList.remove("dark");
  }, []);

  const me = useQuery({ queryKey: ["owner", "me"], queryFn: () => apiGet<OkResponse>("/owner/me"), retry: false });
  const authed = me.isSuccess && !me.isError;
  const stats = useQuery({
    queryKey: ["owner", "stats"],
    queryFn: () => apiGet<OwnerStats>("/owner/stats"),
    enabled: authed,
    refetchInterval: 8000,
  });
  const logout = useMutation({
    mutationFn: () => apiPost<OkResponse>("/owner/logout"),
    onSettled: () => {
      qc.removeQueries({ queryKey: ["owner"] });
      void qc.invalidateQueries({ queryKey: ["owner", "me"] });
    },
  });

  if (me.isPending) return <div className="min-h-screen bg-[#0F0E0D]" />;
  if (!authed) return <PinGate />;
  const s = stats.isError ? undefined : stats.data;

  return (
    <div className="min-h-screen bg-[#0F0E0D] text-[#F5EFEB] print:bg-white print:text-black">
      <header className="sticky top-0 z-30 border-b border-[#2C2825] bg-[#0F0E0D]/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-baseline gap-3">
            <span className="font-heading text-2xl font-bold">Crave Club</span>
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#C85A32]">Owner</span>
          </div>
          <Button variant="ghost" data-testid="owner-logout-button" onClick={() => logout.mutate()} className="text-[#A89F91] hover:text-white">
            <LogOut className="size-4" /> Log out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4 print:hidden">
          <StatCard label="Pay at counter" value={String(s?.to_verify ?? "–")} accent="#E0A96D" testId="stat-to-verify" />
          <StatCard label="In kitchen" value={String(s?.in_kitchen ?? "–")} accent="#70A9FF" testId="stat-in-kitchen" />
          <StatCard label="Orders today" value={String(s?.orders_today ?? "–")} testId="stat-orders-today" />
          <StatCard label="Paid revenue today" value={s ? money(s.revenue_today) : "–"} accent="#52B788" testId="stat-revenue-today" />
        </section>

        <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mt-6">
          <TabsList className="print:hidden">
            <TabsTrigger value="orders" data-testid="owner-tab-orders">Live orders</TabsTrigger>
            <TabsTrigger value="menu" data-testid="owner-tab-menu">Menu</TabsTrigger>
            <TabsTrigger value="settings" data-testid="owner-tab-settings">Tables & QR</TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="mt-4">
            <LiveOrders />
          </TabsContent>
          <TabsContent value="menu" className="mt-4">
            <MenuManager />
          </TabsContent>
          <TabsContent value="settings" className="mt-4">
            <OwnerSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
