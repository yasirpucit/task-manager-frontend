import { MouseEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckSquare,
  ClipboardList,
  Clock,
  LayoutDashboard,
  ListChecks,
  LogIn,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { TASK_STATUS_LABELS, TaskStatus } from "@/constants/enum";
import { cn } from "@/lib/utils";

const PAGE_TITLE = "TaskManager – Organize your team's work";

const LOGIN_PATH = "/login";

const SECTION_LINKS = [
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How it works" },
];

// Same bar colours as the Dashboard's status distribution.
const STATUS_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING]: "bg-muted-foreground",
  [TaskStatus.IN_PROGRESS]: "bg-warning",
  [TaskStatus.COMPLETED]: "bg-accent",
  [TaskStatus.CANCELLED]: "bg-destructive dark:bg-red-500",
};

const STATUS_FLOW: TaskStatus[] = [
  TaskStatus.PENDING,
  TaskStatus.IN_PROGRESS,
  TaskStatus.COMPLETED,
];

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: CheckSquare,
    title: "Manage tasks",
    description: "Create, edit and delete tasks with a title, description, priority and assignee.",
  },
  {
    icon: ListChecks,
    title: "Track statuses",
    description: "Move work through Pending, In progress, Completed and Cancelled.",
  },
  {
    icon: LayoutDashboard,
    title: "Dashboard overview",
    description: "See totals, the completion rate and a breakdown of tasks by status.",
  },
  {
    icon: Clock,
    title: "Recent tasks",
    description: "Spot the latest updated tasks at a glance from the dashboard.",
  },
  {
    icon: Users,
    title: "User management",
    description: "Add, edit and manage the people on your team.",
  },
  {
    icon: Settings,
    title: "Account settings",
    description: "Review your account details in one place.",
  },
];

const STEPS = [
  {
    title: "Log in",
    description: "Sign in to your TaskManager account.",
  },
  {
    title: "Create and assign tasks",
    description: "Add tasks, set their priority and assign them to teammates.",
  },
  {
    title: "Track progress on the dashboard",
    description: "Follow totals, completion rate and status breakdown as work moves.",
  },
];

// Illustrative numbers for the static preview card only.
const PREVIEW_ROWS = [
  { status: TaskStatus.PENDING, percent: 30 },
  { status: TaskStatus.IN_PROGRESS, percent: 45 },
  { status: TaskStatus.COMPLETED, percent: 70 },
  { status: TaskStatus.CANCELLED, percent: 10 },
];

const scrollToSection = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const AppPreview = () => (
  <Card aria-hidden="true" className="w-full max-w-md shadow-lg">
    <CardContent className="space-y-5 p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">Dashboard</span>
        <span className="h-2 w-16 rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total", tone: "text-primary" },
          { label: "Done", tone: "text-accent" },
          { label: "Active", tone: "text-warning" },
        ].map((item) => (
          <div key={item.label} className="rounded-md border bg-background p-3">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <div className={cn("mt-2 h-3 w-8 rounded bg-current", item.tone)} />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        {PREVIEW_ROWS.map((row) => (
          <div key={row.status} className="space-y-1">
            <p className="text-xs text-muted-foreground">
              {TASK_STATUS_LABELS[row.status]}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", STATUS_COLORS[row.status])}
                style={{ width: `${row.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

const Landing = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const handleSectionClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    setMenuOpen(false);
    scrollToSection(id);
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-foreground">
            <CheckSquare className="h-6 w-6 text-primary" aria-hidden="true" />
            TaskManager
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(event) => handleSectionClick(event, link.id)}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild className="hidden md:inline-flex">
              <Link to={LOGIN_PATH}>Log in</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            className="border-t px-4 py-4 md:hidden"
          >
            <ul className="space-y-1">
              {SECTION_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(event) => handleSectionClick(event, link.id)}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li className="pt-2">
                <Button asChild className="w-full">
                  <Link to={LOGIN_PATH}>Log in</Link>
                </Button>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main>
        <section
          aria-labelledby="hero-heading"
          className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2"
        >
          <div className="space-y-6 text-center lg:text-left">
            <h1
              id="hero-heading"
              className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Organize your team's tasks in one place
            </h1>
            <p className="text-lg text-muted-foreground">
              Create tasks, assign them to teammates and follow every status
              change from a single dashboard.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" className="transition-shadow hover:shadow-md">
                <Link to={LOGIN_PATH}>
                  Get started
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => scrollToSection("features")}
              >
                See features
              </Button>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <AppPreview />
          </div>
        </section>

        <section
          id="features"
          aria-labelledby="features-heading"
          className="scroll-mt-16 bg-muted/40 py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 id="features-heading" className="text-3xl font-bold tracking-tight">
                Features
              </h2>
              <p className="mt-3 text-muted-foreground">
                Everything you need to plan, assign and follow your team's work.
              </p>
            </div>
            <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <li key={feature.title}>
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardContent className="space-y-3 p-6">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <feature.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="text-lg font-semibold">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="scroll-mt-16 py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2
              id="how-it-works-heading"
              className="text-center text-3xl font-bold tracking-tight"
            >
              How it works
            </h2>
            <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardContent className="space-y-3 p-6">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
                        {index + 1}
                      </span>
                      <h3 className="text-lg font-semibold">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="status-flow-heading" className="bg-muted/40 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2
              id="status-flow-heading"
              className="text-center text-3xl font-bold tracking-tight"
            >
              The task lifecycle
            </h2>
            <ol className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              {STATUS_FLOW.map((status, index) => (
                <li key={status} className="flex flex-col items-center gap-4 sm:flex-row">
                  <span className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium shadow-sm">
                    <span
                      className={cn("h-3 w-3 rounded-full", STATUS_COLORS[status])}
                      aria-hidden="true"
                    />
                    {TASK_STATUS_LABELS[status]}
                  </span>
                  {index < STATUS_FLOW.length - 1 && (
                    <ArrowRight
                      className="h-5 w-5 rotate-90 text-muted-foreground sm:rotate-0"
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="cta-heading" className="py-16 md:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="flex flex-col items-center gap-6 rounded-lg bg-primary px-6 py-12 text-center text-primary-foreground">
              <h2 id="cta-heading" className="text-2xl font-bold sm:text-3xl">
                Ready to get organized?
              </h2>
              <Button asChild size="lg" variant="secondary">
                <Link to={LOGIN_PATH}>
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  Log in
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="font-semibold text-foreground">TaskManager</span>
          </div>
          <p>© {currentYear} TaskManager</p>
          <nav aria-label="Footer" className="flex gap-6">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(event) => handleSectionClick(event, link.id)}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
