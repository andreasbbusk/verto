"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { Check, X } from "lucide-react";
import { signUp } from "@/modules/server/actions/auth";
import {
  registerSchema,
  type RegisterFormData,
} from "@/modules/schemas/auth.schema";
import { Button } from "@/modules/components/ui/button";
import { Input } from "@/modules/components/ui/input";
import { Label } from "@/modules/components/ui/label";
import { Alert, AlertDescription } from "@/modules/components/ui/alert";

interface SignUpFormProps {
  onSwitchToSignIn?: () => void;
}

interface PasswordCheck {
  label: string;
  test: boolean;
}

export function SignUpForm({ onSwitchToSignIn }: SignUpFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [serverError, setServerError] = useState<{
    field?: "name" | "email" | "password";
    message: string;
  } | null>(null);

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    } as RegisterFormData,
    onSubmit: async ({ value }) => {
      setServerError(null);
      const validation = registerSchema.safeParse(value);
      if (!validation.success) {
        const issue = validation.error.issues[0];
        const field = issue.path[0] as "name" | "email" | "password";

        setServerError({ message: issue.message, field });
        return;
      }

      setEmailLoading(true);
      try {
        const result = await signUp(value.email, value.password, value.name);

        if (!result.ok) {
          setServerError({ message: result.message, field: result.field });
          setEmailLoading(false);
          return;
        }

        setEmailLoading(false);
        router.push("/dashboard");
      } catch (err) {
        setServerError({ message: "Registration failed" });
        setEmailLoading(false);
      }
    },
  });

  const generalError = serverError && !serverError.field ? serverError : null;

  // Password strength indicator
  const getPasswordStrength = (password: string): PasswordCheck[] => {
    return [
      { label: "At least 6 characters", test: password.length >= 6 },
      { label: "Contains lowercase letter", test: /[a-z]/.test(password) },
      { label: "Contains uppercase letter", test: /[A-Z]/.test(password) },
      { label: "Contains number", test: /\d/.test(password) },
    ];
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-2 text-foreground font-sans">
          Sign Up
        </h1>
        <p className="text-sm text-muted-foreground">
          Create your account to start learning with Verto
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
          name="name"
          validators={{
            onChange: ({ value }) => {
              const result = registerSchema.shape.name.safeParse(value);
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
                Full Name
              </Label>
              {(() => {
                const inlineError =
                  field.state.meta.errors[0] ??
                  (serverError?.field === "name"
                    ? serverError.message
                    : undefined);

                return (
                  <>
                    <Input
                      id={field.name}
                      type="text"
                      placeholder="enter your full name"
                      autoComplete="name"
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
          name="email"
          validators={{
            onChange: ({ value }) => {
              const result = registerSchema.shape.email.safeParse(value);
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
              const result = registerSchema.shape.password.safeParse(value);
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
                        placeholder="create a strong password"
                        autoComplete="new-password"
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

                    {/* Password strength indicator */}
                    {field.state.value && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">
                          Password requirements:
                        </p>
                        {getPasswordStrength(field.state.value).map(
                          (check, index) => (
                            <div
                              key={index}
                              className="flex items-center space-x-2"
                            >
                              {check.test ? (
                                <Check className="h-3 w-3 text-green-500" />
                              ) : (
                                <X className="h-3 w-3 text-red-500" />
                              )}
                              <span
                                className={`text-xs ${
                                  check.test ? "text-green-600" : "text-red-600"
                                }`}
                              >
                                {check.label}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    )}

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
              {emailLoading || isSubmitting
                ? "Creating account..."
                : "Create Account"}
            </Button>
          )}
        </form.Subscribe>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          {onSwitchToSignIn ? (
            <button
              onClick={onSwitchToSignIn}
              disabled={emailLoading}
              className="text-foreground hover:underline underline-offset-4 font-medium"
            >
              Sign in here
            </button>
          ) : (
            <Link
              href="/login"
              className="text-foreground hover:underline underline-offset-4 font-medium"
            >
              Sign in here
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
