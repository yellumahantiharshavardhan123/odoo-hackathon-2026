"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Edit3, Plus, Save, StickyNote, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TripNote } from "@/lib/types";
import { createTripNoteAction, deleteTripNoteAction, updateTripNoteAction } from "@/lib/actions/trips";
import { tripNoteSchema, type TripNoteInput } from "@/lib/schemas";
import { formatDate } from "@/lib/utils";

export function TripNotes({ tripId, notes }: { tripId: string; notes: TripNote[] }) {
  const [localNotes, setLocalNotes] = useState(notes);
  const [pending, startTransition] = useTransition();
  const form = useForm<TripNoteInput>({
    resolver: zodResolver(tripNoteSchema),
    defaultValues: {
      title: "",
      content: ""
    }
  });

  function onSubmit(values: TripNoteInput) {
    const optimisticNote: TripNote = {
      id: `pending-${Date.now()}`,
      trip_id: tripId,
      title: values.title,
      content: values.content,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setLocalNotes((current) => [optimisticNote, ...current]);
    form.reset({ title: "", content: "" });

    startTransition(async () => {
      const result = await createTripNoteAction(tripId, values);
      if (result.ok) toast.success(result.message);
      else {
        setLocalNotes((current) => current.filter((note) => note.id !== optimisticNote.id));
        toast.error(result.message);
      }
    });
  }

  function updateLocalNote(noteId: string, updates: Partial<Pick<TripNote, "title" | "content">>) {
    setLocalNotes((current) =>
      current.map((note) => (note.id === noteId ? { ...note, ...updates, updated_at: new Date().toISOString() } : note))
    );
  }

  function persistNote(note: TripNote) {
    startTransition(async () => {
      const result = await updateTripNoteAction(note.id, tripId, {
        title: note.title,
        content: note.content
      });
      if (result.ok) toast.success("Note auto-saved.");
      else toast.error(result.message);
    });
  }

  function deleteNote(note: TripNote) {
    setLocalNotes((current) => current.filter((candidate) => candidate.id !== note.id));
    startTransition(async () => {
      const result = await deleteTripNoteAction(note.id, tripId);
      if (result.ok) toast.success(result.message);
      else {
        setLocalNotes((current) => [note, ...current].sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.75fr_1.25fr]">
      <Card className="h-fit">
        <CardHeader>
          <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-accent/15 text-cyan-100">
            <StickyNote className="size-5" />
          </div>
          <CardTitle>Trip Notes</CardTitle>
          <CardDescription>Capture ideas, confirmations, booking references, and on-trip journal entries.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="note-title">Title</Label>
              <Input id="note-title" placeholder="Hotel confirmation, food list, day one journal..." {...form.register("title")} />
              <FieldError message={form.formState.errors.title?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note-content">Content</Label>
              <Textarea id="note-content" className="min-h-40" placeholder="Write a useful note for this trip." {...form.register("content")} />
              <FieldError message={form.formState.errors.content?.message} />
            </div>
            <Button type="submit" loading={pending} variant="accent">
              <Plus />
              Add note
            </Button>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-4">
        {localNotes.length ? (
          localNotes.map((note) => (
            <motion.div
              key={note.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg border border-white/10 bg-white/[0.04] p-4 transition hover:border-cyan-300/25 hover:bg-white/[0.055]"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
                    <Edit3 className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Updated {formatDate(note.updated_at)}</p>
                    <p className="text-xs text-cyan-100">Edit fields and tab away to auto-save.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteNote(note)}
                  className="focus-ring flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-red-500/10 hover:text-red-100"
                  aria-label="Delete note"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="space-y-3">
                <Input
                  value={note.title}
                  onChange={(event) => updateLocalNote(note.id, { title: event.target.value })}
                  onBlur={() => persistNote(note)}
                  aria-label="Note title"
                />
                <Textarea
                  className="min-h-36 leading-6"
                  value={note.content}
                  onChange={(event) => updateLocalNote(note.id, { content: event.target.value })}
                  onBlur={() => persistNote(note)}
                  aria-label="Note content"
                />
              </div>
            </motion.div>
          ))
        ) : (
          <EmptyState icon={Save} title="No notes yet" description="Add confirmations, local tips, reservations, or journal entries for the trip." />
        )}
      </section>
    </div>
  );
}
