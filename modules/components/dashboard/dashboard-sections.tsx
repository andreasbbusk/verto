"use client";

import { ArrowRight, BookOpen, Brain } from "lucide-react";
import Link from "next/link";
import { AnimatedSection } from "@/modules/components/ui/animated-section";
import { Button } from "@/modules/components/ui/button";
import { Card } from "@/modules/components/ui/card";
import { useDashboardContext } from "./dashboard-context";

export function DashboardHeader() {
  const {
    state: { user },
  } = useDashboardContext();

  return (
    <AnimatedSection>
      <div className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h1 className="font-mono text-4xl font-bold text-foreground tracking-tight text-balance">
              Welcome back, {user.name}
            </h1>
            <p className="text-muted-foreground text-sm">
              Pick up where you left off.
            </p>
          </div>
        </div>
        <div className="h-px w-full bg-border" />
      </div>
    </AnimatedSection>
  );
}

export function DashboardStats() {
  const {
    state: { profileStats },
  } = useDashboardContext();

  const totalCardsStudied = profileStats?.totalCardsStudied ?? 0;
  const totalStudySessions = profileStats?.totalStudySessions ?? 0;

  return (
    <AnimatedSection delay={0.05}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="gap-4 border-foreground/20 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-foreground/20 bg-background">
              <BookOpen className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">
                Cards studied
              </div>
              <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
                {totalCardsStudied}
              </div>
            </div>
          </div>
        </Card>
        <Card className="gap-4 border-foreground/20 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-foreground/20 bg-background">
              <Brain className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">
                Study sessions
              </div>
              <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
                {totalStudySessions}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AnimatedSection>
  );
}

export function DashboardHighlights() {
  const {
    state: { recentSet, setsLoading, formattedLastStudied },
  } = useDashboardContext();

  return (
    <AnimatedSection delay={0.1}>
      <div>
        <Card className="flex flex-col gap-6 bg-primary p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="mb-1 font-mono text-xl font-bold text-background">
              {recentSet ? "Continue your last set" : "Start a new session"}
            </h3>
            <p className="text-sm text-background/80">
              {recentSet
                ? `${recentSet.name} · ${recentSet.cardCount ?? 0} cards`
                : "Pick a set and jump back in when you are ready."}
            </p>
            <p className="mt-2 font-mono text-xs text-background/70">
              Last studied {setsLoading ? "…" : formattedLastStudied}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href={recentSet ? `/study/${recentSet.id}` : "/sets"}>
              <Button
                size="sm"
                className="w-full bg-background text-foreground hover:bg-background/90 border-background"
              >
                {recentSet ? "Continue study" : "Choose a set"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            {recentSet && (
              <Link href={`/sets/${recentSet.id}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-background text-background hover:bg-background/10"
                >
                  View set
                </Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    </AnimatedSection>
  );
}
