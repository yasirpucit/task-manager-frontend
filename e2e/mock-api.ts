import type { Page, Route } from "@playwright/test";

import currentUser from "./fixtures/current-user.json" with { type: "json" };
import tasks from "./fixtures/tasks.json" with { type: "json" };
import users from "./fixtures/users.json" with { type: "json" };

const ACCESS_TOKEN = "e2e-access-token";

const countStatus = (status: string) =>
  tasks.filter((task) => task.status === status).length;

// Mirrors the server-side pagination shape in src/types/shared.ts.
const paginate = <T>(items: T[], url: URL) => {
  const skip = Number(url.searchParams.get("skip") ?? 0);
  const limit = Number(url.searchParams.get("limit") ?? 5);
  return {
    items: items.slice(skip, skip + limit),
    pagination: {
      skip,
      limit,
      total: items.length,
      totalPages: Math.ceil(items.length / limit),
      page: Math.floor(skip / limit) + 1,
    },
  };
};

// Returns the `data` part of the response, or undefined for an unknown endpoint.
const respond = (method: string, path: string, url: URL): unknown => {
  const endpoint = `${method} ${path.replace(/[0-9a-f]{24}$/, ":id")}`;

  switch (endpoint) {
    case "POST /auth/login":
    case "POST /auth/signup":
      return { accessToken: ACCESS_TOKEN, user: currentUser };
    case "POST /auth/logout":
      return null;
    case "GET /auth/profile":
      return currentUser;
    case "GET /dashboard/card-stats":
      return {
        totalTasks: tasks.length,
        totalCompletedTasks: countStatus("completed"),
        totalInProgressTasks: countStatus("in-progress"),
        totalUsers: users.length,
        totalActiveUsers: users.filter((user) => user.status === "active").length,
        taskCompletionPercentage: Math.round(
          (countStatus("completed") / tasks.length) * 100,
        ),
      };
    case "GET /dashboard/analytics":
      return {
        latestTasks: tasks.slice(0, 5),
        taskDistribution: Object.fromEntries(
          ["pending", "in-progress", "completed", "cancelled"].map((status) => [
            status,
            countStatus(status),
          ]),
        ),
      };
    case "GET /tasks": {
      const { items, pagination } = paginate(tasks, url);
      return { tasks: items, pagination };
    }
    case "GET /users":
      return users;
    case "GET /users/paginated": {
      const { items, pagination } = paginate(users, url);
      return { users: items, pagination };
    }
    case "POST /tasks":
    case "GET /tasks/:id":
    case "PATCH /tasks/:id":
    case "DELETE /tasks/:id":
      return tasks[0];
    case "POST /users":
    case "GET /users/:id":
    case "PATCH /users/:id":
    case "DELETE /users/:id":
      return users[0];
    default:
      return undefined;
  }
};

/**
 * Answers every backend call with fake data. Returns a list that fills with any
 * call that has no mock, so the test can fail on it.
 */
export const mockApi = async (page: Page): Promise<string[]> => {
  const unmocked: string[] = [];

  await page.route(/\/api\/v1\//, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/api\/v1/, "");
    const data = respond(request.method(), path, url);
    const found = data !== undefined;
    if (!found) unmocked.push(`${request.method()} ${path}`);

    await route.fulfill({
      status: found ? 200 : 404,
      headers: { "access-control-allow-origin": "*" },
      json: {
        success: found,
        message: found ? "OK" : "Not mocked",
        data: data ?? null,
      },
    });
  });

  return unmocked;
};

// The app treats a token in localStorage as a session (see AuthContext).
export const signIn = (page: Page) =>
  page.addInitScript(
    (token) => localStorage.setItem("accessToken", token),
    ACCESS_TOKEN,
  );
