import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface LoginFormProps {
  onSubmit: (values: { email: string; password: string }) => void;
  isLoading: boolean;
  error?: string | null;
}

export function LoginForm({ onSubmit, isLoading, error }: LoginFormProps) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ email, password });
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground antialiased flex flex-col justify-between overflow-x-hidden">
      {/* Background exclusive black silk curtain texture */}
      <div
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
        aria-hidden="true"
      >
        <img
          src="/images/black_silk_curtain_bg.jpg"
          alt=""
          className="w-full h-full object-cover object-top opacity-50 transform scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
      </div>

      {/* Header bar: Minimalist, No Icon */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between">
        <span className="font-bold text-sm tracking-tight text-foreground">
          GiLabs
        </span>
        <span className="px-3 py-1 rounded-full bg-secondary/80 text-xs font-medium text-foreground backdrop-blur-md">
          Portal
        </span>
      </header>

      {/* Main Center Content Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 my-auto w-full">
        <div className="w-full max-w-sm space-y-6">
          {/* Title Header - 1 word to the point */}
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-foreground tracking-tight">
              Masuk
            </h1>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs text-center font-medium">
              {error}
            </div>
          )}

          {/* Form Inputs (Field + Input boilerplate) */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="email" required>
                  Email
                </FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 rounded-xl bg-secondary px-3.5 text-xs focus:border-primary/60 transition-colors backdrop-blur-sm"
                  required
                />
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="password" required>
                    Kata Sandi
                  </FieldLabel>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Lupa sandi?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 rounded-xl bg-secondary px-3.5 text-xs focus:border-primary/60 transition-colors backdrop-blur-sm"
                  required
                />
              </Field>
            </FieldGroup>

            <Button
              type="submit"
              variant="default"
              size="lg"
              isLoading={isLoading}
              className="w-full h-10 rounded-xl font-semibold shadow-md shadow-primary/20"
            >
              Masuk
            </Button>
          </form>
        </div>
      </main>

      {/* Footer bar: Super minimal */}
      <footer className="relative z-10 w-full px-6 py-4 text-center">
        <span className="text-xs text-muted-foreground">
          Engineering on Subscription
        </span>
      </footer>
    </div>
  );
}
