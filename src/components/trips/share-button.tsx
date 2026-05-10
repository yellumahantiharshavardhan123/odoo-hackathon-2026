"use client";

import { useState, useTransition } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { shareTripAction } from "@/lib/actions/trips";
import { absoluteUrl } from "@/lib/utils";

export function ShareButton({ tripId, token }: { tripId: string; token?: string }) {
  const [shareUrl, setShareUrl] = useState(token ? absoluteUrl(`/share/${token}`) : "");
  const [pending, startTransition] = useTransition();

  function createOrCopy() {
    if (shareUrl) {
      void navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied.");
      return;
    }

    startTransition(async () => {
      const result = await shareTripAction(tripId);
      if (!result.ok || !result.data) {
        toast.error(result.message);
        return;
      }
      setShareUrl(result.data.url);
      await navigator.clipboard.writeText(result.data.url);
      toast.success("Share link copied.");
    });
  }

  return (
    <Button variant="outline" onClick={createOrCopy} loading={pending}>
      {shareUrl ? <Copy /> : <Share2 />}
      {shareUrl ? "Copy Link" : "Share"}
    </Button>
  );
}
