import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "@/components/common/dataTable";

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: "1", name: "Alpha" },
  { id: "2", name: "Beta" },
];

const columns = [{ label: "Name", render: (row: Row) => row.name }];

function renderTable({
  data = rows,
  loading = false,
  currentPage = 1,
  totalPages = 3,
  setPagination = vi.fn(),
}: {
  data?: Row[];
  loading?: boolean;
  currentPage?: number;
  totalPages?: number;
  setPagination?: ReturnType<typeof vi.fn>;
} = {}) {
  render(
    <DataTable<Row>
      columns={columns}
      data={data}
      loading={loading}
      pagination={{
        currentPage,
        totalPages,
        skip: (currentPage - 1) * 5,
        limit: 5,
        setPagination,
      }}
    />
  );
  return { setPagination };
}

const prevButton = () => screen.queryByRole("button", { name: "<" });
const nextButton = () => screen.queryByRole("button", { name: ">" });

describe("DataTable pagination", () => {
  it.each([
    ["first", 1],
    ["middle", 3],
    ["last", 5],
  ])("right-aligns the controls on the %s page", (_label, currentPage) => {
    renderTable({ currentPage, totalPages: 5 });

    const container = prevButton()?.parentElement;
    expect(container).toHaveClass("justify-end");
    expect(container).not.toHaveClass("justify-center");
    expect(nextButton()?.parentElement).toBe(container);
  });

  it("disables previous on the first page and next on the last page", () => {
    renderTable({ currentPage: 1, totalPages: 1 });

    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
  });

  it("calls setPagination with the next skip when next is clicked", async () => {
    const user = userEvent.setup();
    const { setPagination } = renderTable({ currentPage: 1, totalPages: 3 });

    await user.click(nextButton() as HTMLElement);

    expect(setPagination).toHaveBeenCalledTimes(1);
    const updater = setPagination.mock.calls[0][0] as (prev: {
      skip: number;
      limit: number;
    }) => { skip: number; limit: number };
    expect(updater({ skip: 0, limit: 5 })).toEqual({ skip: 5, limit: 5 });
  });

  it("sets skip for the clicked page number", async () => {
    const user = userEvent.setup();
    const { setPagination } = renderTable({ currentPage: 1, totalPages: 3 });

    await user.click(screen.getByRole("button", { name: "3" }));

    const updater = setPagination.mock.calls[0][0] as (prev: {
      skip: number;
      limit: number;
    }) => { skip: number; limit: number };
    expect(updater({ skip: 0, limit: 5 })).toEqual({ skip: 10, limit: 5 });
  });

  it("hides the controls while loading", () => {
    renderTable({ loading: true });

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
    expect(nextButton()).not.toBeInTheDocument();
  });

  it("hides the controls when there is no data", () => {
    renderTable({ data: [] });

    expect(screen.getByText("No records found")).toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
    expect(nextButton()).not.toBeInTheDocument();
  });
});
