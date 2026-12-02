import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { KeyRound, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { errMsg } from "@/lib/format";
import type { OkResponse, PinChange, Settings } from "@/lib/types";

function ChangePin() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const change = useMutation({
    mutationFn: (b: PinChange) => apiPost<OkResponse>("/owner/pin", b),
    onSuccess: () => {
      setCur("");
      setNext("");
      setAgain("");
      toast.success("PIN changed. Other devices need the new PIN to log in.");
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const valid = cur.length > 0 && /^\d{4,6}$/.test(next) && next === again;
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 6);
  return (
    <section className="rounded-3xl border border-[#2C2825] bg-[#181715] p-5 print:hidden" data-testid="change-pin-section">
      <div className="flex items-center gap-2">
        <KeyRound className="size-5 text-[#C85A32]" />
        <h3 className="font-heading text-xl font-bold">Change owner PIN</h3>
      </div>
      <p className="text-sm text-[#A89F91]">4 to 6 digits. You stay logged in here; other devices are logged out.</p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) change.mutate({ current_pin: cur, new_pin: next });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="pin-cur">Current PIN</Label>
          <Input id="pin-cur" type="password" inputMode="numeric" data-testid="pin-current-input" value={cur} onChange={(e) => setCur(digits(e.target.value))} className="h-11 font-mono tracking-[0.4em]" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pin-new">New PIN</Label>
          <Input id="pin-new" type="password" inputMode="numeric" data-testid="pin-new-input" value={next} onChange={(e) => setNext(digits(e.target.value))} className="h-11 font-mono tracking-[0.4em]" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pin-again">Repeat new PIN</Label>
          <Input id="pin-again" type="password" inputMode="numeric" data-testid="pin-repeat-input" value={again} onChange={(e) => setAgain(digits(e.target.value))} className="h-11 font-mono tracking-[0.4em]" />
        </div>
        <Button type="submit" data-testid="pin-change-button" disabled={!valid || change.isPending} className="h-11 rounded-full bg-[#C85A32] px-6 text-white hover:bg-[#A9482A]">
          {change.isPending ? "Saving…" : "Change PIN"}
        </Button>
      </form>
      {again.length > 0 && next !== again && <p className="mt-2 text-xs text-[#EF476F]">New PINs don't match.</p>}
    </section>
  );
}

function QrCard({ url, title, testId }: { url: string; title: string; testId: string }) {
  return (
    <div data-testid={testId} className="flex break-inside-avoid flex-col items-center rounded-3xl border border-[#E3D5CA] bg-[#F5EFEB] p-5 text-center text-[#1A1513]">
      <p className="font-heading text-2xl font-bold">Crave Club</p>
      <p className="text-[10px] uppercase tracking-[0.35em] text-[#C85A32]">Scan · Order · Pay at counter</p>
      <div className="mt-3 rounded-2xl bg-white p-3">
        <QRCodeSVG value={url} size={140} fgColor="#1A1513" />
      </div>
      <p className="mt-3 text-lg font-semibold uppercase tracking-[0.2em]">{title}</p>
    </div>
  );
}

export default function OwnerSettings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["owner", "settings"], queryFn: () => apiGet<Settings>("/owner/settings") });
  const [draft, setDraft] = useState<Settings | null>(null);
  const form: Settings = draft ?? (q.isError ? undefined : q.data) ?? { table_count: 10 };

  const save = useMutation({
    mutationFn: (s: Settings) => apiPut<Settings>("/owner/settings", s),
    onSuccess: (s) => {
      setDraft(null);
      qc.setQueryData(["owner", "settings"], s);
      void qc.invalidateQueries({ queryKey: ["settings"] });
      toast.success(`Settings saved — ${s.table_count} tables`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const origin = window.location.origin;
  const tables = Array.from({ length: Math.min(form.table_count || 0, 200) }, (_, i) => i + 1);

  return (
    <div className="space-y-8" data-testid="owner-settings">
      <section className="rounded-3xl border border-[#2C2825] bg-[#181715] p-5 print:hidden">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          <div>
            <h3 className="font-heading text-xl font-bold">Tables</h3>
            <p className="text-sm text-[#A89F91]">Customers pay at the counter. Orders wait as “Pay at counter” until you mark them paid.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-tables">Number of tables</Label>
            <Input
              id="s-tables"
              data-testid="settings-tables-input"
              inputMode="numeric"
              value={String(form.table_count)}
              onChange={(e) => setDraft({ table_count: Number(e.target.value.replace(/\D/g, "")) || 0 })}
              className="h-11 w-32 font-mono"
            />
          </div>
          <Button type="submit" data-testid="settings-save-button" disabled={save.isPending || !draft} className="h-11 rounded-full bg-[#C85A32] px-6 text-white hover:bg-[#A9482A]">
            {save.isPending ? "Saving…" : "Save settings"}
          </Button>
        </form>
      </section>

      <ChangePin />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <div>
            <h3 className="font-heading text-xl font-bold">Table QR codes</h3>
            <p className="text-sm text-[#A89F91]">Each QR opens the 3D menu with the table number filled in.</p>
          </div>
          <Button variant="outline" data-testid="print-qr-button" onClick={() => window.print()}>
            <Printer className="size-4" /> Print QR cards
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-3" data-testid="table-qr-grid">
          <QrCard url={`${origin}/`} title="Takeaway" testId="qr-card-takeaway" />
          {tables.map((n) => (
            <QrCard key={n} url={`${origin}/?table=${n}`} title={`Table ${n}`} testId={`qr-card-table-${n}`} />
          ))}
        </div>
      </section>
    </div>
  );
}
