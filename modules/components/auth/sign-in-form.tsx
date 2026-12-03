"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { signIn } from "@/modules/server/actions/auth";
import { loginSchema, type LoginFormData } from "@/modules/schemas/auth.schema";
import { Button } from "@/modules/components/ui/button";
import { Input } from "@/modules/components/ui/input";
import { Label } from "@/modules/components/ui/label";
import { Alert, AlertDescription } from "@/modules/components/ui/alert";

interface SignInFormProps {
  onSwitchToSignUp?: () => void;
}

export function SignInForm({ onSwitchToSignUp }: SignInFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [serverError, setServerError] = useState<{
    field?: "email" | "password";
    message: string;
  } | null>(null);

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    } as LoginFormData,
    onSubmit: async ({ value }) => {
      setServerError(null);

      setEmailLoading(true);
      try {
        const result = await signIn(value.email, value.password);

        if (!result.ok) {
          const field =
            result.field === "email" || result.field === "password"
              ? result.field
              : undefined;

          setServerError({ message: result.message, field });
          setEmailLoading(false);
          return;
        }

        setEmailLoading(false);
        router.push("/dashboard");
      } catch (err) {
        setServerError({ message: "Invalid email or password" });
        setEmailLoading(false);
      }
    },
  });

  const generalError = serverError && !serverError.field ? serverError : null;

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-2 text-foreground font-sans">
          Sign In
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter your email and password to access your flashcards
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="space-y-4"
      >
        {generalError && (
          <Alert variant="destructive">
            <AlertDescription>{generalError.message}</AlertDescription>
          </Alert>
        )}

        <form.Field
          name="email"
          validators={{
            onChange: ({ value }) => {
              const result = loginSchema.shape.email.safeParse(value);
              return result.success
                ? undefined
                : result.error.issues[0].message;
            },
          }}
        >
          {(field) => (
            <div className="space-y-2">
              <Label
                htmlFor={field.name}
                className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground"
              >
                Email
              </Label>
              {(() => {
                const inlineError =
                  field.state.meta.errors[0] ??
                  (serverError?.field === "email"
                    ? serverError.message
                    : undefined);

                return (
                  <>
                    <Input
                      id={field.name}
                      type="email"
                      placeholder="enter your email"
                      autoComplete="email"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      disabled={emailLoading}
                      aria-required="true"
                      aria-invalid={Boolean(inlineError)}
                      aria-describedby={
                        inlineError ? `${field.name}-error` : undefined
                      }
                      className={inlineError ? "border-destructive" : ""}
                    />
                    {inlineError && (
                      <p
                        id={`${field.name}-error`}
                        className="text-sm text-destructive"
                      >
                        {inlineError}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </form.Field>

        <form.Field
          name="password"
          validators={{
            onChange: ({ value }) => {
              const result = loginSchema.shape.password.safeParse(value);
              return result.success
                ? undefined
                : result.error.issues[0].message;
            },
          }}
        >
          {(field) => (
            <div className="space-y-2">
              <Label
                htmlFor={field.name}
                className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground"
              >
                Password
              </Label>
              {(() => {
                const inlineError =
                  field.state.meta.errors[0] ??
                  (serverError?.field === "password"
                    ? serverError.message
                    : undefined);

                return (
                  <>
                    <div className="relative">
                      <Input
                        id={field.name}
                        type={showPassword ? "text" : "password"}
                        placeholder="enter your password"
                        autoComplete="current-password"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        disabled={emailLoading}
                        aria-required="true"
                        aria-invalid={Boolean(inlineError)}
                        aria-describedby={
                          inlineError ? `${field.name}-error` : undefined
                        }
                        className={inlineError ? "border-destructive" : ""}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={emailLoading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? "Hide password" : "Show password"}
                      </button>
                    </div>
                    {inlineError && (
                      <p
                        id={`${field.name}-error`}
                        className="text-sm text-destructive"
                      >
                        {inlineError}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </form.Field>

        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting]}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              type="submit"
              className="w-full"
              disabled={!canSubmit || emailLoading || isSubmitting}
            >
              {emailLoading || isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          )}
        </form.Subscribe>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          {onSwitchToSignUp ? (
            <button
              onClick={onSwitchToSignUp}
              disabled={emailLoading}
              className="text-foreground hover:underline underline-offset-4 font-medium"
            >
              Sign up here
            </button>
          ) : (
            <Link
              href="/signup"
              className="text-foreground hover:underline underline-offset-4 font-medium"
            >
              Sign up here
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
