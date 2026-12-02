import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, ImagePlus, Images, Loader2, Pencil, Plus, Trash2, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ItemCard3D from "@/components/ItemCard3D";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { errMsg, money } from "@/lib/format";
import { imageUrl, type CutoutResponse, type MenuItem, type MenuItemInput, type OkResponse } from "@/lib/types";

interface FormState {
  name: string;
  category: string;
  description: string;
  tag: string;
  image_id: string | null;
  variants: { label: string; price: string }[];
  optionsText: string;
  option_label: string;
  available: boolean;
}

const toForm = (it?: MenuItem): FormState => ({
  name: it?.name ?? "",
  category: it?.category ?? "",
  description: it?.description ?? "",
  tag: it?.tag ?? "",
  image_id: it?.image_id ?? null,
  variants: it?.variants.map((v) => ({ label: v.label, price: String(v.price) })) ?? [{ label: "Regular", price: "" }],
  optionsText: it?.options.join(", ") ?? "",
  option_label: it?.option_label ?? "",
  available: it?.available ?? true,
});

const toInput = (f: FormState): MenuItemInput => ({
  name: f.name.trim(),
  category: f.category.trim(),
  description: f.description.trim(),
  tag: f.tag.trim(),
  image_id: f.image_id,
  variants: f.variants
    .filter((v) => v.label.trim() && Number(v.price) > 0)
    .map((v) => ({ label: v.label.trim(), price: Math.round(Number(v.price)) })),
  options: f.optionsText.split(",").map((s) => s.trim()).filter(Boolean),
  option_label: f.option_label.trim(),
  available: f.available,
});

// Downscale big phone photos before upload.
function fileToDataUrl(file: File, max = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.92));
    };
    img.onerror = () => reject(new Error("bad image"));
    img.src = URL.createObjectURL(file);
  });
}

function ItemDialog({ item, categories, onClose }: { item?: MenuItem; categories: string[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<FormState>(() => toForm(item));
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const input = toInput(f);
  const valid = input.name && input.category && input.variants.length > 0 && input.image_id;

  const cutout = useMutation({
    mutationFn: async (file: File) => apiPost<CutoutResponse>("/owner/cutout", { data_url: await fileToDataUrl(file) }),
    onSuccess: (r) => {
      set("image_id", r.image_id);
      toast.success("Background removed — looking good!");
    },
    onError: (e) => toast.error(errMsg(e, "Could not process this photo")),
  });

  const save = useMutation({
    mutationFn: (body: MenuItemInput) => (item ? apiPut<MenuItem>(`/owner/menu/${item.id}`, body) : apiPost<MenuItem>("/owner/menu", body)),
    onSuccess: (m) => {
      toast.success(`${m.name} ${item ? "updated" : "added to the menu"}`);
      void qc.invalidateQueries({ queryKey: ["owner", "menu"] });
      void qc.invalidateQueries({ queryKey: ["menu"] });
      onClose();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl" data-testid="menu-item-dialog">
      <DialogHeader>
        <DialogTitle className="font-heading text-2xl">{item ? "Edit item" : "Add new menu item"}</DialogTitle>
        <DialogDescription>Upload any photo — AI cuts out the item and it gets the same 3D card as the rest of the menu.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div>
            <Label>Photo</Label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <label
                data-testid="menu-upload-gallery-button"
                className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-3 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-[#A9482A] active:scale-95"
              >
                <Images className="size-4" /> Choose from gallery
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  data-testid="menu-gallery-input"
                  disabled={cutout.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) cutout.mutate(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <label
                data-testid="menu-upload-camera-button"
                className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3A3531] bg-[#24211E] px-3 text-sm font-semibold transition-[border-color,transform] duration-200 hover:border-[#C85A32] active:scale-95"
              >
                <Camera className="size-4" /> Take photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  data-testid="menu-camera-input"
                  disabled={cutout.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) cutout.mutate(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <label
              data-testid="menu-image-upload"
              className="mt-2 flex min-h-[88px] cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[#3A3531] bg-[#24211E] p-4 transition-colors duration-200 hover:border-[#C85A32]"
            >
              {cutout.isPending ? (
                <>
                  <Loader2 className="size-6 animate-spin text-[#C85A32]" />
                  <div>
                    <p className="font-medium">AI is cutting out your item…</p>
                    <p className="text-xs text-[#A89F91]">Usually takes 10–30 seconds</p>
                  </div>
                </>
              ) : (
                <>
                  {f.image_id ? <Wand2 className="size-6 text-[#52B788]" /> : <ImagePlus className="size-6 text-[#A89F91]" />}
                  <div>
                    <p className="font-medium">{f.image_id ? "Cut-out ready · tap to replace" : "Or drop / pick any image file"}</p>
                    <p className="text-xs text-[#A89F91]">JPG or PNG from your gallery. Background is removed automatically.</p>
                  </div>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                data-testid="menu-image-input"
                disabled={cutout.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) cutout.mutate(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mi-name">Name</Label>
              <Input id="mi-name" data-testid="menu-name-input" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Caramel Iced Latte" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mi-cat">Category</Label>
              <Input id="mi-cat" list="mi-cats" data-testid="menu-category-input" value={f.category} onChange={(e) => set("category", e.target.value)} placeholder="Coffee Series" />
              <datalist id="mi-cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mi-desc">Description</Label>
            <Textarea id="mi-desc" data-testid="menu-description-input" value={f.description} onChange={(e) => set("description", e.target.value)} rows={2} />
          </div>

          <div className="space-y-2">
            <Label>Sizes & prices (₹)</Label>
            {f.variants.map((v, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  data-testid={`menu-variant-label-${i}`}
                  value={v.label}
                  onChange={(e) => set("variants", f.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  placeholder="Regular"
                />
                <Input
                  data-testid={`menu-variant-price-${i}`}
                  inputMode="numeric"
                  value={v.price}
                  onChange={(e) => set("variants", f.variants.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/[^\d]/g, "") } : x)))}
                  placeholder="129"
                  className="w-28 font-mono"
                />
                {f.variants.length > 1 && (
                  <Button variant="ghost" size="icon" aria-label="Remove size" onClick={() => set("variants", f.variants.filter((_, j) => j !== i))}>
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {f.variants.length < 6 && (
              <Button variant="outline" size="sm" data-testid="menu-add-variant-button" onClick={() => set("variants", [...f.variants, { label: f.variants.length === 1 ? "Jumbo" : "", price: "" }])}>
                <Plus className="size-3.5" /> Add size
              </Button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mi-opts">Choices (optional, comma separated)</Label>
              <Input id="mi-opts" data-testid="menu-options-input" value={f.optionsText} onChange={(e) => set("optionsText", e.target.value)} placeholder="Blueberry, Strawberry" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mi-tag">Badge (optional)</Label>
              <Input id="mi-tag" data-testid="menu-tag-input" value={f.tag} onChange={(e) => set("tag", e.target.value)} placeholder="New" />
            </div>
          </div>
          {f.optionsText.trim() && (
            <div className="space-y-1.5">
              <Label htmlFor="mi-optl">Choice heading</Label>
              <Input id="mi-optl" value={f.option_label} onChange={(e) => set("option_label", e.target.value)} placeholder="Choose your latte" />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm">
            <Checkbox data-testid="menu-available-checkbox" checked={f.available} onCheckedChange={(c) => set("available", c === true)} />
            Show on the customer menu
          </label>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-3xl bg-[#F5EFEB] p-5" style={{ perspective: 1200 }}>
          <p className="self-start text-[11px] font-semibold uppercase tracking-[0.25em] text-[#C85A32]">Live 3D preview</p>
          <ItemCard3D item={input.variants.length ? input : { ...input, variants: [{ label: "Regular", price: 0 }] }} testId="menu-preview-card" />
        </div>
      </div>

      <div className="mt-2 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} data-testid="menu-cancel-button">Cancel</Button>
        <Button data-testid="menu-save-button" disabled={!valid || save.isPending || cutout.isPending} onClick={() => save.mutate(input)} className="bg-[#C85A32] text-white hover:bg-[#A9482A]">
          {save.isPending ? "Saving…" : item ? "Save changes" : "Add to menu"}
        </Button>
      </div>
      {!f.image_id && <p className="text-right text-xs text-[#A89F91]">Upload a photo to enable saving.</p>}
    </DialogContent>
  );
}

export default function MenuManager() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["owner", "menu"], queryFn: () => apiGet<MenuItem[]>("/owner/menu") });
  const items = q.isError ? [] : (q.data ?? []);
  const categories = [...new Set(items.map((i) => i.category))];
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["owner", "menu"] });
    void qc.invalidateQueries({ queryKey: ["menu"] });
  };
  const toggle = useMutation({
    mutationFn: (it: MenuItem) => apiPut<MenuItem>(`/owner/menu/${it.id}`, { ...it, available: !it.available }),
    onSuccess: (m) => {
      toast.success(`${m.name} is now ${m.available ? "visible" : "hidden"}`);
      refresh();
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiDelete<OkResponse>(`/owner/menu/${id}`),
    onSuccess: () => {
      toast.success("Item removed");
      refresh();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  return (
    <div data-testid="menu-manager">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#A89F91]">{items.length} items · changes show on the customer menu instantly</p>
        <Button data-testid="add-menu-item-button" onClick={() => setEditing("new")} className="h-11 rounded-full bg-[#C85A32] px-5 text-white hover:bg-[#A9482A]">
          <Plus className="size-4" /> Add new item
        </Button>
      </div>

      {q.isPending && <div className="mt-4 h-40 animate-pulse rounded-2xl bg-[#181715]" />}

      {categories.map((c) => (
        <section key={c} className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-[0.35em] text-[#C85A32]">{c}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items
              .filter((i) => i.category === c)
              .map((it) => (
                <div key={it.id} data-testid={`owner-menu-item-${it.id}`} className="flex items-center gap-3 rounded-2xl border border-[#2C2825] bg-[#181715] p-3" style={{ opacity: it.available ? 1 : 0.5 }}>
                  <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-[#F5EFEB]">
                    <img src={imageUrl(it.image_id)} alt="" className="max-h-14 max-w-14 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.name}</p>
                    <p className="truncate font-mono text-xs text-[#A89F91]">{it.variants.map((v) => `${v.label} ${money(v.price)}`).join(" · ")}</p>
                    <label className="mt-1 flex items-center gap-1.5 text-xs text-[#A89F91]">
                      <Checkbox data-testid={`menu-item-visible-${it.id}`} checked={it.available} onCheckedChange={() => toggle.mutate(it)} /> Visible
                    </label>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Edit" data-testid={`menu-item-edit-${it.id}`} onClick={() => setEditing(it)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete"
                    data-testid={`menu-item-delete-${it.id}`}
                    onClick={() => {
                      if (window.confirm(`Remove ${it.name} from the menu?`)) remove.mutate(it.id);
                    }}
                    className="text-[#EF476F] hover:text-[#EF476F]"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
          </div>
        </section>
      ))}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <ItemDialog key={editing === "new" ? "new" : editing.id} item={editing === "new" ? undefined : editing} categories={categories} onClose={() => setEditing(null)} />
        )}
      </Dialog>
    </div>
  );
}
