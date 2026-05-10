"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Mail, UserRound } from "lucide-react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/layout/logo";
import { createClient } from "@/lib/supabase/browser";
import { loginSchema, signupSchema, type LoginInput, type SignupInput } from "@/lib/schemas";

type Mode = "login" | "signup";
type AuthFormValues = SignupInput;

export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const isSignup = mode === "signup";
  const schema = useMemo(() => (isSignup ? signupSchema : loginSchema), [isSignup]);

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(schema) as unknown as Resolver<AuthFormValues>,
    defaultValues: {
      name: "",
      email: "",
      password: ""
    }
  });

  async function onSubmit(values: AuthFormValues) {
    setLoading(true);
    try {
      const supabase = createClient();

      if (isSignup) {
        const signupValues = values as SignupInput;
        const { data, error } = await supabase.auth.signUp({
          email: signupValues.email,
          password: signupValues.password,
          options: {
            data: { name: signupValues.name },
            emailRedirectTo: `${window.location.origin}/dashboard`
          }
        });
        if (error) throw error;

        if (data.session) {
          toast.success("Welcome to Traveloop.");
          router.replace("/dashboard");
          router.refresh();
        } else {
          toast.success("Account created. Check your inbox to confirm your email.");
          router.replace("/login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password
        } satisfies LoginInput);
        if (error) throw error;
        toast.success("Welcome back.");
        router.replace(next || "/dashboard");
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <Card className="glass-panel">
          <CardHeader>
            <div className="mb-3 flex size-11 items-center justify-center rounded-md bg-white/[0.06] text-cyan-100">
              {isSignup ? <UserRound className="size-5" /> : <Mail className="size-5" />}
            </div>
            <CardTitle className="text-2xl">{isSignup ? "Create your travel workspace" : "Welcome back"}</CardTitle>
            <CardDescription>
              {isSignup
                ? "Start planning intelligent, shareable itineraries in minutes."
                : "Sign in to continue building your trips."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              {isSignup ? (
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" autoComplete="name" {...form.register("name" as never)} />
                  <FieldError message={form.formState.errors.name?.message} />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
                <FieldError message={form.formState.errors.email?.message} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} {...form.register("password")} />
                <FieldError message={form.formState.errors.password?.message} />
              </div>
              <Button className="w-full" type="submit" loading={loading}>
                {isSignup ? "Create account" : "Login"}
                <ArrowRight />
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {isSignup ? "Already have an account?" : "New to Traveloop?"}{" "}
              <Link className="font-medium text-cyan-100 hover:text-cyan-200" href={isSignup ? "/login" : "/signup"}>
                {isSignup ? "Login" : "Create account"}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
