import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  TaskStatus,
  TaskPriority,
  TASK_STATUS_LABELS,
} from "@/constants/enum";

import { trimText } from "@/utils/textUtils";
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

// Whole-number share of the total, safe against 0 / missing values.
const toPercent = (count: number, total: number): number => {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const percent = Math.round((count / total) * 100);
  return Math.min(100, Math.max(0, percent));
};

const PageHeader = () => (
  <div>
    <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
    <p className="text-muted-foreground mt-1">
      Overview of your tasks and team
    </p>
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
            <Skeleton data-testid="skeleton" className="h-5 w-5 rounded-full" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton data-testid="skeleton" className="h-8 w-16" />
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
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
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
        <PageHeader />
        <DashboardSkeleton />
      </div>
    );

  if (error)
    return <div className="text-center py-20 text-destructive dark:text-red-400">{error}</div>;

  const totalTasks = Number(cardStatistics?.totalTasks ?? 0) || 0;
  const hasTasks = totalTasks > 0;
  const taskDistribution = taskAnalytics?.taskDistribution;
  const latestTasks = taskAnalytics?.latestTasks ?? [];

  const statCards = [
    {
      title: "Total Tasks",
      value: cardStatistics.totalTasks,
      icon: CheckSquare,
      description: `${cardStatistics.totalCompletedTasks} completed`,
      color: "text-primary",
    },
    {
      title: "In Progress",
      value: cardStatistics.totalInProgressTasks,
      icon: Clock,
      description: "Active tasks",
      color: "text-warning",
    },
    {
      title: "Total Users",
      value: cardStatistics.totalUsers,
      icon: Users,
      description: `${cardStatistics.totalActiveUsers} active`,
      color: "text-accent",
    },
    {
      title: "Completion Rate",
      value: `${cardStatistics.taskCompletionPercentage}%`,
      icon: TrendingUp,
      description: hasTasks ? "Overall progress" : "No tasks yet",
      color: hasTasks ? "text-success" : "text-muted-foreground",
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
      <PageHeader />

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon
                aria-hidden="true"
                data-testid={`stat-icon-${stat.title}`}
                className={`h-5 w-5 ${stat.color}`}
              />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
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
          <CardHeader>
            <CardTitle>Recent Tasks</CardTitle>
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
                  onClick={() => navigate("/tasks?create=1")}
                >
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create task
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {latestTasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-start justify-between border-b pb-4 last:border-0"
                  >
                    <div className="space-y-1">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="font-medium text-foreground cursor-default">
                              {trimText(task.title, 20)}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{task.title}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-medium ${getPriorityColor(
                            task.priority
                          )}`}
                        >
                          {task.priority.toUpperCase()}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">
                          {task.assignedTo?.name || "Unassigned"}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(
                        task.status
                      )}`}
                    >
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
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
    </div>
  );
}
