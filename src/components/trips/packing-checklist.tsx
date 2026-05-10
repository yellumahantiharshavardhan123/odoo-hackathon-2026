"use client";

import { useMemo, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, FileText, Laptop, PackageCheck, Plus, Shirt, Sparkles, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import type { PackingChecklistItem, PackingCategory } from "@/lib/types";
import { createPackingItemAction, deletePackingItemAction, togglePackingItemAction } from "@/lib/actions/trips";
import { packingCategories, packingItemSchema, type PackingItemInput } from "@/lib/schemas";

const categoryIcons: Record<PackingCategory, React.ComponentType<{ className?: string }>> = {
  Clothing: Shirt,
  Documents: FileText,
  Electronics: Laptop,
  Essentials: Sparkles,
  Misc: PackageCheck
};

export function PackingChecklist({ tripId, items }: { tripId: string; items: PackingChecklistItem[] }) {
  const [localItems, setLocalItems] = useState(items);
  const [pending, startTransition] = useTransition();
  const form = useForm<PackingItemInput>({
    resolver: zodResolver(packingItemSchema),
    defaultValues: {
      item_name: "",
      category: "Essentials"
    }
  });

  const packedCount = localItems.filter((item) => item.is_packed).length;
  const progress = localItems.length ? (packedCount / localItems.length) * 100 : 0;
  const groupedItems = useMemo(
    () =>
      packingCategories.map((category) => ({
        category,
        items: localItems.filter((item) => item.category === category)
      })),
    [localItems]
  );

  function onSubmit(values: PackingItemInput) {
    const optimisticItem: PackingChecklistItem = {
      id: `pending-${Date.now()}`,
      trip_id: tripId,
      item_name: values.item_name,
      category: values.category,
      is_packed: false,
      created_at: new Date().toISOString()
    };

    setLocalItems((current) => [...current, optimisticItem]);
    form.reset({ item_name: "", category: values.category });

    startTransition(async () => {
      const result = await createPackingItemAction(tripId, values);
      if (result.ok) toast.success(result.message);
      else {
        setLocalItems((current) => current.filter((item) => item.id !== optimisticItem.id));
        toast.error(result.message);
      }
    });
  }

  function toggleItem(item: PackingChecklistItem) {
    const nextPacked = !item.is_packed;
    setLocalItems((current) =>
      current.map((candidate) => (candidate.id === item.id ? { ...candidate, is_packed: nextPacked } : candidate))
    );

    startTransition(async () => {
      const result = await togglePackingItemAction(tripId, item.id, nextPacked);
      if (!result.ok) {
        setLocalItems((current) =>
          current.map((candidate) => (candidate.id === item.id ? { ...candidate, is_packed: item.is_packed } : candidate))
        );
        toast.error(result.message);
      }
    });
  }

  function deleteItem(item: PackingChecklistItem) {
    setLocalItems((current) => current.filter((candidate) => candidate.id !== item.id));

    startTransition(async () => {
      const result = await deletePackingItemAction(tripId, item.id);
      if (result.ok) toast.success(result.message);
      else {
        setLocalItems((current) => [...current, item].sort((a, b) => a.created_at.localeCompare(b.created_at)));
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card className="h-fit">
        <CardHeader>
          <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-accent/15 text-cyan-100">
            <PackageCheck className="size-5" />
          </div>
          <CardTitle>Packing Checklist</CardTitle>
          <CardDescription>Track essentials by category and keep packing progress visible.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Packed</span>
              <span>
                {packedCount}/{localItems.length}
              </span>
            </div>
            <Progress value={progress} />
          </div>

          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="packing-item">Item</Label>
              <Input id="packing-item" placeholder="Passport, charger, light jacket..." {...form.register("item_name")} />
              <FieldError message={form.formState.errors.item_name?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="packing-category">Category</Label>
              <NativeSelect id="packing-category" {...form.register("category")}>
                {packingCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </NativeSelect>
              <FieldError message={form.formState.errors.category?.message} />
            </div>
            <Button type="submit" loading={pending} variant="accent">
              <Plus />
              Add item
            </Button>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-4">
        {localItems.length ? (
          groupedItems.map(({ category, items: categoryItems }) => {
            const Icon = categoryIcons[category];
            return categoryItems.length ? (
              <div key={category} className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <p className="font-medium">{category}</p>
                    <p className="text-xs text-muted-foreground">{categoryItems.length} item{categoryItems.length === 1 ? "" : "s"}</p>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {categoryItems.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`group flex items-center gap-3 rounded-lg border p-3 transition ${
                        item.is_packed
                          ? "border-cyan-300/20 bg-cyan-300/10"
                          : "border-white/10 bg-background/35 hover:border-cyan-300/25 hover:bg-white/[0.055]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item)}
                        className={`focus-ring flex size-9 shrink-0 items-center justify-center rounded-md border transition ${
                          item.is_packed ? "border-cyan-300/40 bg-cyan-300/20 text-cyan-100" : "border-white/10 bg-white/[0.04] text-muted-foreground"
                        }`}
                        aria-label={item.is_packed ? "Mark unpacked" : "Mark packed"}
                      >
                        <CheckCircle2 className="size-5" />
                      </button>
                      <p className={`min-w-0 flex-1 text-sm ${item.is_packed ? "text-muted-foreground line-through" : "text-foreground"}`}>
                        {item.item_name}
                      </p>
                      <button
                        type="button"
                        onClick={() => deleteItem(item)}
                        className="focus-ring flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-80 transition hover:bg-red-500/10 hover:text-red-100 md:opacity-0 md:group-hover:opacity-100"
                        aria-label="Delete item"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : null;
          })
        ) : (
          <EmptyState icon={PackageCheck} title="No packing items yet" description="Add documents, clothes, devices, and essentials before departure." />
        )}
      </section>
    </div>
  );
}
