import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronRight, Clock3, Gauge } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { projects, money } from "@/data/mock";
import { Status } from "@/components/miniops/core";
import { LoginDialog } from "@/features/login-dialog";
import { cn } from "@/lib/utils";

const TINTS = ["bg-tile-done", "bg-tile-good", "bg-sun"];

const capabilities = [
  [
    "Project profitability",
    "Revenue, cost, budget burn, margin, and progress in one decision-ready view.",
  ],
  ["Team utilization", "Understand available and billable capacity without ranking employees."],
  [
    "Profit leakage",
    "Spot low margins, unused capacity, recurring software, and over-budget work.",
  ],
];
const faq = [
  [
    "Is MiniOps a project management tool?",
    "No. MiniOps is a profitability and operations workspace with lightweight task coordination.",
  ],
  [
    "Who is MiniOps for?",
    "Small digital agencies and professional service teams with roughly 3–15 people.",
  ],
  [
    "Can I track team costs?",
    "Yes. Hourly cost, billable time, and capacity connect directly to project profitability.",
  ],
  [
    "Can I calculate project profitability?",
    "Yes. MiniOps combines revenue, team cost, expenses, and allocated overhead.",
  ],
  [
    "Can I track recurring expenses?",
    "Yes. Track recurring software and overhead without replacing accounting software.",
  ],
  [
    "Does MiniOps replace accounting software?",
    "No. It adds operational profitability context; it does not replace your books.",
  ],
  [
    "How is profitability calculated?",
    "Profit equals revenue minus team cost, direct expenses, and allocated overhead.",
  ],
  ["Is there a free trial?", "Yes. Every plan includes a 14-day trial."],
];

export function Landing() {
  return (
    <div className="landing bg-background">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center">
            <Brand />
          </Link>
          <div className="flex items-center gap-3 md:gap-7">
            <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
              <a className="transition-colors hover:text-foreground" href="#product">
                Product
              </a>
              <a className="transition-colors hover:text-foreground" href="#pricing">
                Pricing
              </a>
              <a className="transition-colors hover:text-foreground" href="#faq">
                FAQ
              </a>
            </nav>
            <Link
              to="/employee"
              className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
            >
              Employee sign in
            </Link>
            <LoginDialog />
            <Button asChild size="sm">
              <Link to="/app">
                Open demo <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main>
        <section className="overflow-hidden px-3">
          <div className="mx-auto grid max-w-[1500px] items-center gap-12 rounded-3xl bg-lead px-6 py-14 text-white lg:grid-cols-[minmax(0,.82fr)_minmax(560px,1.18fr)] lg:px-14 lg:py-20">
            <div className="min-w-0">
              <h1 className="max-w-2xl text-5xl font-extrabold leading-none tracking-tight sm:text-6xl xl:text-7xl">
                Run your agency's day in one simple workspace.
              </h1>
              <p className="mt-6 max-w-xl text-xl text-lead-muted">
                Plan work, assign tasks, chat with your team, track time and respond to leads —
                everything a small agency needs to run the day.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-sun text-foreground outline-white! hover:bg-white"
                >
                  <Link to="/app">
                    Start Free <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="bg-white/15 text-white outline-white! hover:bg-white/25"
                >
                  <a href="#product">See How It Works</a>
                </Button>
              </div>
              <p className="mt-5 text-sm text-lead-muted">
                14-day trial. No payment required for this demo
              </p>
            </div>
            <DashboardPreview />
          </div>
        </section>
        <section className="marketing-section">
          <div className="max-w-3xl">
            <h2 className="marketing-heading">
              Track the work. Understand the economics. Improve the margin.
            </h2>
            <p className="marketing-lead">
              MiniOps brings the few signals that matter into one focused workspace, without trying
              to replace every tool your agency already uses.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["Track", "Project activity, team time, and true delivery costs."],
              ["Understand", "Profitability, client value, and capacity in context."],
              ["Improve", "Decisions, margins, and the leaks holding growth back."],
            ].map((x, i) => (
              <div className={cn("rounded-3xl p-7", TINTS[i])} key={x[0]}>
                <h3 className="text-4xl font-extrabold tracking-tight">{x[0]}</h3>
                <p className="mt-16 max-w-xs text-lg font-medium leading-snug">{x[1]}</p>
              </div>
            ))}
          </div>
        </section>
        <section id="product">
          <div className="marketing-section">
            <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
              <div>
                <h2 className="marketing-heading">See the business behind every project.</h2>
              </div>
              <p className="marketing-lead lg:justify-self-end">
                Clear operational context for owners who need answers, not another system to
                configure.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {capabilities.map((x) => (
                <div className="rounded-3xl bg-card p-7" key={x[0]}>
                  <span className="grid size-12 place-items-center rounded-2xl bg-tile-good">
                    <Check className="size-6" strokeWidth={3} />
                  </span>
                  <h3 className="mt-8 text-2xl font-bold tracking-tight">{x[0]}</h3>
                  <p className="mt-2 max-w-md text-lg text-muted-foreground">{x[1]}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="marketing-section">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h2 className="marketing-heading">
                Real delivery economics, without enterprise overhead.
              </h2>
              <p className="marketing-lead">
                For web, product, brand, marketing, and consulting teams that need a reliable view
                of project health and profit.
              </p>
            </div>
            <div className="divide-y rounded-3xl bg-card px-7">
              {[
                "Web & product agencies",
                "Brand & creative studios",
                "Marketing teams",
                "Software consultancies",
              ].map((x) => (
                <p className="py-6 text-2xl font-bold tracking-tight" key={x}>
                  {x}
                </p>
              ))}
            </div>
          </div>
        </section>
        <section id="pricing">
          <div className="marketing-section">
            <h2 className="marketing-heading">Clarity that pays for itself.</h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                ["Starter", "$19", "For a focused team of up to 3"],
                ["Growth", "$39", "For growing agencies up to 10"],
                ["Agency", "$79", "For established teams up to 25"],
              ].map((p, i) => (
                <div
                  className={cn("rounded-3xl p-7", i === 1 ? "bg-tile-plan" : "bg-card")}
                  key={p[0]}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-bold">{p[0]}</h3>
                    {i === 1 && (
                      <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold">
                        Most popular
                      </span>
                    )}
                  </div>
                  <p className="mt-8">
                    <b className="text-6xl font-extrabold tracking-tighter">{p[1]}</b>
                    <span className="text-muted-foreground">/month</span>
                  </p>
                  <p className="mt-3 text-base text-muted-foreground">{p[2]}</p>
                  <Button asChild variant={i === 1 ? "default" : "outline"} className="mt-8 w-full">
                    <Link to="/app">Start 14-day trial</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="faq" className="marketing-section">
          <div className="grid gap-12 lg:grid-cols-[.7fr_1.3fr]">
            <div>
              <h2 className="marketing-heading">The useful details.</h2>
            </div>
            <Accordion
              type="single"
              collapsible
              className="rounded-3xl bg-card px-7 [&>*:last-child]:border-0"
            >
              {faq.map((x, i) => (
                <AccordionItem value={String(i)} key={x[0]}>
                  <AccordionTrigger>{x[0]}</AccordionTrigger>
                  <AccordionContent>{x[1]}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
        <section className="px-3">
          <div className="mx-auto flex max-w-[1500px] flex-col items-start justify-between gap-8 rounded-3xl bg-sidebar px-6 py-16 text-white md:flex-row md:items-center lg:px-14">
            <div>
              <p className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                Run a more profitable agency.
              </p>
              <p className="mt-3 text-lg text-sidebar-foreground">
                See what’s working, what’s leaking, and what needs attention.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-sun text-foreground outline-white! hover:bg-white"
            >
              <Link to="/app">
                Open MiniOps <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-9 text-sm text-muted-foreground md:flex-row lg:px-8">
        <b className="font-display text-foreground">MiniOps</b>
        <span>© 2026 MiniOps, myminiops.com</span>
        <span>Profitability intelligence for small agencies.</span>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="relative min-w-0 lg:translate-x-8">
      <div className="preview-shell overflow-hidden rounded-3xl bg-background text-foreground">
        <div className="grid h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2 shrink-0 rounded-full bg-positive" />
            <b className="truncate text-sm">Northstar Digital</b>
          </div>
          <small className="shrink-0 text-muted-foreground">September 2026</small>
        </div>
        <div className="grid md:grid-cols-[132px_minmax(0,1fr)]">
          <aside className="m-2 mt-0 hidden rounded-3xl bg-sidebar p-3 md:block">
            {["Overview", "Projects", "Tasks", "Clients", "Team", "Chat", "Expenses"].map(
              (x, i) => (
                <div
                  className={
                    i === 0
                      ? "rounded-full bg-sidebar-accent px-3 py-2 text-xs font-semibold text-sidebar-accent-foreground"
                      : "px-3 py-2 text-xs text-sidebar-foreground"
                  }
                  key={x}
                >
                  {x}
                </div>
              ),
            )}
          </aside>
          <div className="min-w-0 p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {[
                ["Revenue", "$84,500", "12.4%"],
                ["Total cost", "$48,200", "5.8%"],
                ["Profit", "$36,300", "21.6%"],
                ["Margin", "42.9%", "3.2%"],
              ].map((x, i) => (
                <div
                  className={cn("rounded-2xl p-3", i === 2 ? "bg-tile-good" : "bg-card")}
                  key={x[0]}
                >
                  <small className="text-muted-foreground">{x[0]}</small>
                  <b className="mt-1 block font-mono text-base sm:text-lg">{x[1]}</b>
                  <span className="text-[10px] font-semibold text-positive">+{x[2]}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-tile-plan p-4">
                <div className="flex items-center justify-between text-sm font-semibold">
                  Utilization <Gauge className="size-4" />
                </div>
                <b className="mt-3 block text-4xl font-extrabold tracking-tight">81.1%</b>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/70">
                  <div className="h-full w-4/5 rounded-full bg-foreground" />
                </div>
              </div>
              <div className="flex flex-col rounded-2xl bg-tile-late p-4">
                <div className="flex items-center justify-between text-sm font-semibold">
                  Overdue tasks <Clock3 className="size-4" />
                </div>
                <b className="mt-3 block text-4xl font-extrabold tracking-tight">3</b>
                <span className="mt-auto text-sm font-medium">need attention</span>
              </div>
            </div>
            <div className="mt-2 rounded-2xl bg-card px-4 py-3">
              <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(70px,.7fr)_auto] border-b pb-2 text-xs font-semibold text-muted-foreground">
                <span>Project</span>
                <span>Profit</span>
                <span>Health</span>
              </div>
              {projects.slice(0, 3).map((p) => (
                <div
                  className="grid grid-cols-[minmax(0,1.5fr)_minmax(70px,.7fr)_auto] items-center border-b py-2 text-xs last:border-0"
                  key={p.id}
                >
                  <b className="truncate pr-2">{p.name}</b>
                  <span className="font-mono">{money(p.profit)}</span>
                  <Status>{p.health}</Status>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-12 -left-6 hidden items-center gap-3 rounded-2xl bg-sun px-4 py-3 text-foreground xl:flex">
        <span className="grid size-9 place-items-center rounded-xl bg-white/60">
          <Clock3 className="size-4" />
        </span>
        <span>
          <small className="block text-sm">Needs attention</small>
          <b className="text-sm">Atlas is 92% through budget</b>
        </span>
        <ChevronRight className="size-4" />
      </div>
    </div>
  );
}
