import { Database, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SetupNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-accent/15 text-cyan-100">
            <Database className="size-5" />
          </div>
          <CardTitle className="text-2xl">Connect Supabase to run Traveloop</CardTitle>
          <CardDescription>
            The app is ready, but Supabase credentials are not present in `.env.local`.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="rounded-md border border-white/10 bg-white/[0.04] p-4">
            <p className="mb-2 font-medium text-foreground">Required environment variables</p>
            <pre className="overflow-x-auto text-xs leading-6">
              NEXT_PUBLIC_SUPABASE_URL{"\n"}
              NEXT_PUBLIC_SUPABASE_ANON_KEY{"\n"}
              SUPABASE_SERVICE_ROLE_KEY{"\n"}
              MOCK_AI=true
            </pre>
          </div>
          <p className="flex items-center gap-2">
            <FileText className="size-4" />
            Run the SQL in `supabase/schema.sql`, then restart `npm run dev`.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
