import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckSquare,
  ClipboardList,
  Clock,
  Plus,
  Users,
  TrendingUp,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

import {
  TaskStatus,
  TaskPriority,
  TASK_STATUS_LABELS,
} from "@/constants/enum";

import { trimText } from "@/utils/textUtils";
import { cn } from "@/lib/utils";
import { CardStatistics } from "@/types/dashboard";
import { Task } from "@/types/task";

import { dashboardApi } from "@/api/dashboardApi";

const DISTRIBUTION_ORDER: TaskStatus[] = [
  TaskStatus.PENDING,
  TaskStatus.IN_PROGRESS,
  TaskStatus.COMPLETED,
  TaskStatus.CANCELLED,
];

const DISTRIBUTION_BAR_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING]: "bg-muted-foreground",
  [TaskStatus.IN_PROGRESS]: "bg-warning",
  [TaskStatus.COMPLETED]: "bg-accent",
  [TaskStatus.CANCELLED]: "bg-destructive dark:bg-red-500",
};

// Settings for the bar chart: one entry per status, with the label shown in
// the tooltip and the bar colour. Uses the same colour meaning as
// DISTRIBUTION_BAR_COLORS, but through the HSL tokens in src/index.css so the
// colours follow light and dark mode. ChartContainer turns each entry into a
// CSS variable named `--color-<status>` (for example `--color-pending`).
const DISTRIBUTION_CHART_CONFIG: ChartConfig = {
  [TaskStatus.PENDING]: {
    label: TASK_STATUS_LABELS[TaskStatus.PENDING],
    color: "hsl(var(--muted-foreground))",
  },
  [TaskStatus.IN_PROGRESS]: {
    label: TASK_STATUS_LABELS[TaskStatus.IN_PROGRESS],
    color: "hsl(var(--warning))",
  },
  [TaskStatus.COMPLETED]: {
    label: TASK_STATUS_LABELS[TaskStatus.COMPLETED],
    color: "hsl(var(--accent))",
  },
  [TaskStatus.CANCELLED]: {
    label: TASK_STATUS_LABELS[TaskStatus.CANCELLED],
    color: "hsl(var(--destructive))",
  },
};

// Null-safe count for a status; missing or non-numeric values become 0.
// This keeps all four bars on the chart even when the API omits a status.
const toCount = (
  distribution: Record<string, number> | undefined,
  status: TaskStatus
): number => {
  const raw = Number(distribution?.[status] ?? 0);
  return Number.isFinite(raw) ? raw : 0;
};

// Whole-number share of the total, safe against 0 / missing values.
const toPercent = (count: number, total: number): number => {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const percent = Math.round((count / total) * 100);
  return Math.min(100, Math.max(0, percent));
};

const PageHeader = ({ onNewTask }: { onNewTask: () => void }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
      <p className="text-muted-foreground mt-1">
        Overview of your tasks and team
      </p>
    </div>
    <Button type="button" onClick={onNewTask} className="w-full sm:w-auto">
      <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
      New task
    </Button>
  </div>
);

const DashboardSkeleton = () => (
  <div
    role="status"
    aria-label="Loading dashboard data"
    aria-busy="true"
    className="space-y-6"
  >
    <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <Skeleton data-testid="skeleton" className="h-4 w-24" />
            <Skeleton data-testid="skeleton" className="h-10 w-10 rounded-full" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton data-testid="skeleton" className="h-10 w-16" />
            <Skeleton data-testid="skeleton" className="h-3 w-20" />
          </CardContent>
        </Card>
      ))}
    </div>
    <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
      {Array.from({ length: 2 }).map((_, panelIndex) => (
        <Card key={panelIndex}>
          <CardHeader>
            <Skeleton data-testid="skeleton" className="h-6 w-40" />
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from({ length: 4 }).map((_, rowIndex) => (
              <div key={rowIndex} className="space-y-2">
                <Skeleton data-testid="skeleton" className="h-4 w-1/2" />
                <Skeleton data-testid="skeleton" className="h-2 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
    {/* Placeholder for the Task Distribution Chart card while loading. */}
    <Card>
      <CardHeader>
        <Skeleton data-testid="skeleton" className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton data-testid="skeleton" className="h-64 w-full" />
      </CardContent>
    </Card>
  </div>
);

const NEW_TASK_PATH = "/tasks?create=1";
const RECENT_TASKS_LIMIT = 5;

export default function Dashboard() {
  const navigate = useNavigate();
  const goToNewTask = () => navigate(NEW_TASK_PATH);
  const [cardStatistics, setCardStatistics] = useState<CardStatistics>({
    totalTasks: 0,
    totalCompletedTasks: 0,
    totalInProgressTasks: 0,
    totalUsers: 0,
    totalActiveUsers: 0,
    taskCompletionPercentage: 0,
  });
  const [taskAnalytics, setTaskAnalytics] = useState<{
    latestTasks: Task[];
    taskDistribution: Record<string, number>;
  }>({
    latestTasks: [],
    taskDistribution: {},
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const cardStatRes = await dashboardApi.getCardStatistics();
        const taskAnalyticsStatsRes = await dashboardApi.getTaskAnalytics();

        setCardStatistics(cardStatRes.data);
        setTaskAnalytics(taskAnalyticsStatsRes.data);
      } catch (err) {
        setError("Failed to fetch dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading)
    return (
      <div className="space-y-6">
        <PageHeader onNewTask={goToNewTask} />
        <DashboardSkeleton />
      </div>
    );

  if (error)
    return <div className="text-center py-20 text-destructive dark:text-red-400">{error}</div>;

  const totalTasks = Number(cardStatistics?.totalTasks ?? 0) || 0;
  const hasTasks = totalTasks > 0;
  const taskDistribution = taskAnalytics?.taskDistribution;
  const latestTasks = taskAnalytics?.latestTasks ?? [];
  const recentTasks = latestTasks.slice(0, RECENT_TASKS_LIMIT);
  // Data for the bar chart: one row per status, always in DISTRIBUTION_ORDER
  // (Pending, In progress, Completed, Cancelled). `label` is the x-axis text
  // and `count` is the bar height.
  const chartData = DISTRIBUTION_ORDER.map((status) => ({
    status,
    label: TASK_STATUS_LABELS[status],
    count: toCount(taskDistribution, status),
  }));
  // Screen readers can't read the SVG bars, so the chart gets a text summary,
  // e.g. "Task distribution: Pending 2, In progress 3, Completed 5, Cancelled 0".
  const chartAriaLabel = `Task distribution: ${chartData
    .map((item) => `${item.label} ${item.count}`)
    .join(", ")}`;
  // Only draw the chart when there is data; otherwise show the empty state.
  const showChart = Boolean(taskDistribution) && hasTasks;

  const statCards = [
    {
      title: "Total Tasks",
      value: cardStatistics.totalTasks,
      icon: CheckSquare,
      description: `${cardStatistics.totalCompletedTasks} completed`,
      iconColor: "text-blue-600 dark:text-blue-400",
      circleColor: "bg-blue-100 dark:bg-blue-500/20",
    },
    {
      title: "In Progress",
      value: cardStatistics.totalInProgressTasks,
      icon: Clock,
      description: "Active tasks",
      iconColor: "text-amber-600 dark:text-amber-400",
      circleColor: "bg-amber-100 dark:bg-amber-500/20",
    },
    {
      title: "Total Users",
      value: cardStatistics.totalUsers,
      icon: Users,
      description: `${cardStatistics.totalActiveUsers} active`,
      iconColor: "text-green-600 dark:text-green-400",
      circleColor: "bg-green-100 dark:bg-green-500/20",
    },
    {
      title: "Completion Rate",
      value: `${cardStatistics.taskCompletionPercentage}%`,
      icon: TrendingUp,
      description: hasTasks ? "Overall progress" : "No tasks yet",
      // Neutral until there is something to measure.
      iconColor: hasTasks
        ? "text-purple-600 dark:text-purple-400"
        : "text-muted-foreground",
      circleColor: hasTasks
        ? "bg-purple-100 dark:bg-purple-500/20"
        : "bg-muted",
    },
  ];

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.HIGH:
        return "text-destructive dark:text-red-400";
      case TaskPriority.MEDIUM:
        return "text-warning";
      case TaskPriority.LOW:
        return "text-accent dark:text-green-400";
      default:
        return "text-muted-foreground";
    }
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.COMPLETED:
        return "bg-accent/10 text-accent dark:bg-accent/20 dark:text-green-400";
      case TaskStatus.IN_PROGRESS:
        return "bg-warning/10 text-warning dark:bg-warning/20";
      case TaskStatus.PENDING:
        return "bg-muted text-muted-foreground dark:bg-background";
      case TaskStatus.CANCELLED:
        return "bg-destructive/10 text-destructive dark:bg-red-500/20 dark:text-red-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader onNewTask={goToNewTask} />

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <Card
            key={stat.title}
            className="transition-shadow duration-200 hover:shadow-md"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                  stat.circleColor
                )}
              >
                <stat.icon
                  aria-hidden="true"
                  data-testid={`stat-icon-${stat.title}`}
                  className={cn("h-5 w-5", stat.iconColor)}
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold tracking-tight text-foreground">
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle>Recent Tasks</CardTitle>
            <Link
              to="/tasks"
              className="rounded-sm text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {!latestTasks.length ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <ClipboardList
                  aria-hidden="true"
                  className="h-10 w-10 text-muted-foreground"
                />
                <p className="text-muted-foreground">No tasks yet</p>
                <Button
                  type="button"
                  onClick={goToNewTask}
                >
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create task
                </Button>
              </div>
            ) : (
              <ul className="space-y-4" aria-label="Recent tasks">
                {recentTasks.map((task) => (
                  <li
                    key={task._id}
                    className="flex items-start justify-between gap-3 border-b pb-4 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="truncate font-medium text-foreground cursor-default">
                              {trimText(task.title, 20)}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{task.title}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`text-xs font-medium ${getPriorityColor(
                            task.priority
                          )}`}
                        >
                          {task.priority.toUpperCase()}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {task.assignedTo?.name || "Unassigned"}
                        </span>
                      </div>
                    </div>
                    <span
                      data-testid="recent-task-status"
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
                        getStatusColor(task.status)
                      )}
                    >
                      {TASK_STATUS_LABELS[task.status] ?? task.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {!taskDistribution ? (
              <div className="text-center text-muted-foreground py-4">
                No tasks to display
              </div>
            ) : (
              <div className="space-y-4">
                {DISTRIBUTION_ORDER.map((status) => {
                  const rawCount = Number(taskDistribution[status] ?? 0);
                  const count = Number.isFinite(rawCount) ? rawCount : 0;
                  const percent = toPercent(count, totalTasks);
                  const label = TASK_STATUS_LABELS[status];
                  const countText = `${count} ${
                    count === 1 ? "task" : "tasks"
                  }`;
                  return (
                    <div key={status} className="space-y-2">
                      <p className="text-sm font-medium text-foreground">
                        {`${label} · ${countText} · ${percent}%`}
                      </p>
                      <div
                        role="progressbar"
                        aria-label={`${label} tasks`}
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2 rounded-full bg-muted dark:bg-background overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full ${DISTRIBUTION_BAR_COLORS[status]}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Full-width bar chart card at the bottom of the page. It is separate
          from the progress-bar "Task Distribution" card above. */}
      <Card role="region" aria-labelledby="task-distribution-chart-title">
        <CardHeader>
          <CardTitle id="task-distribution-chart-title">
            Task Distribution Chart
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!showChart ? (
            // Empty state: no tasks yet, or the API sent no distribution.
            <div className="text-center text-muted-foreground py-4">
              No tasks to display
            </div>
          ) : (
            // ChartContainer (shadcn helper) sizes the chart, applies the theme
            // colours and passes role="img" + aria-label to assistive tech.
            <ChartContainer
              config={DISTRIBUTION_CHART_CONFIG}
              role="img"
              aria-label={chartAriaLabel}
              className="aspect-auto h-64 w-full"
            >
              <BarChart
                data={chartData}
                margin={{ top: 24, right: 8, bottom: 0, left: 0 }}
                barCategoryGap="20%"
              >
                {/* Subtle dashed horizontal guide lines only. */}
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                {/* X axis: one status label under each bar. */}
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                {/* Y axis: task counts, whole numbers only (no "1.5 tasks"). */}
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={32}
                />
                {/* Hover tooltip: the status label as the title, then
                    "Tasks <count>". The formatter replaces the default row. */}
                <ChartTooltip
                  cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }}
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      formatter={(value) => (
                        <div className="flex w-full justify-between gap-4">
                          <span className="text-muted-foreground">Tasks</span>
                          <span className="font-mono font-medium tabular-nums text-foreground">
                            {String(value)}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                {/* The bars: height comes from `count`. Each <Cell> colours one
                    bar with its status colour from DISTRIBUTION_CHART_CONFIG. */}
                <Bar
                  dataKey="count"
                  name="Tasks"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={56}
                  animationDuration={700}
                >
                  {chartData.map((item) => (
                    <Cell key={item.status} fill={`var(--color-${item.status})`} />
                  ))}
                  {/* The count above each bar, including 0. */}
                  <LabelList
                    dataKey="count"
                    position="top"
                    className="fill-foreground text-xs font-medium"
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
          {showChart && (
            // Legend: a colour dot and label per status. Built from the chart
            // config because the single <Bar> would give only one legend entry.
            <ul
              aria-label="Chart legend"
              className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
            >
              {DISTRIBUTION_ORDER.map((status) => (
                <li key={status} className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: DISTRIBUTION_CHART_CONFIG[status]?.color,
                    }}
                  />
                  {DISTRIBUTION_CHART_CONFIG[status]?.label}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
