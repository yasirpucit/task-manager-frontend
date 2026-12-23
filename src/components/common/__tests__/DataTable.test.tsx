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
  limit = 10,
  setPagination = vi.fn(),
}: {
  data?: Row[];
  loading?: boolean;
  currentPage?: number;
  totalPages?: number;
  limit?: number;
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
        skip: (currentPage - 1) * limit,
        limit,
        setPagination,
      }}
    />
  );
  return { setPagination };
}

type Updater = (prev: { skip: number; limit: number }) => {
  skip: number;
  limit: number;
};

const prevButton = () => screen.queryByRole("button", { name: "<" });
const nextButton = () => screen.queryByRole("button", { name: ">" });
const pageSizeSelect = () =>
  screen.queryByRole("combobox", { name: "Rows per page" });

describe("DataTable rows per page", () => {
  it("shows a labelled selector on the left with 10 selected by default", () => {
    renderTable();

    const trigger = pageSizeSelect();
    expect(trigger).toBeInTheDocument();
    expect(screen.getByText("Rows per page")).toBeVisible();
    expect(trigger).toHaveTextContent("10");

    // Selector group is the first child of the bar; page controls come after.
    const bar = prevButton()?.parentElement?.parentElement;
    expect(bar).toHaveClass("justify-between");
    expect(bar?.firstElementChild).toContainElement(trigger);
  });

  it("offers exactly 10, 20 and 50", async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(pageSizeSelect() as HTMLElement);

    const options = await screen.findAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["10", "20", "50"]);
  });

  it("reflects the current limit", () => {
    renderTable({ limit: 20 });

    expect(pageSizeSelect()).toHaveTextContent("20");
  });

  it.each([20, 50])(
    "selecting %i sets the limit and returns to page 1",
    async (size) => {
      const user = userEvent.setup();
      const { setPagination } = renderTable({ currentPage: 3 });

      await user.click(pageSizeSelect() as HTMLElement);
      await user.click(
        await screen.findByRole("option", { name: String(size) })
      );

      expect(setPagination).toHaveBeenCalledTimes(1);
      const updater = setPagination.mock.calls[0][0] as Updater;
      expect(updater({ skip: 20, limit: 10 })).toEqual({
        skip: 0,
        limit: size,
      });
    }
  );

  it("can be operated with the keyboard", async () => {
    const user = userEvent.setup();
    const { setPagination } = renderTable({ currentPage: 2 });

    (pageSizeSelect() as HTMLElement).focus();
    await user.keyboard("{Enter}");
    await screen.findAllByRole("option");
    await user.keyboard("{ArrowDown}{Enter}");

    expect(setPagination).toHaveBeenCalledTimes(1);
    const updater = setPagination.mock.calls[0][0] as Updater;
    expect(updater({ skip: 10, limit: 10 })).toEqual({ skip: 0, limit: 20 });
  });

  it("renders one page button per page from totalPages", () => {
    renderTable({ totalPages: 3 });

    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "4" })
    ).not.toBeInTheDocument();
  });

  it("disables previous and next when everything fits on one page", () => {
    renderTable({ totalPages: 1, limit: 50 });

    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
  });

  it("hides the selector while loading", () => {
    renderTable({ loading: true });

    expect(pageSizeSelect()).not.toBeInTheDocument();
  });
});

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
    expect(updater({ skip: 0, limit: 10 })).toEqual({ skip: 10, limit: 10 });
  });

  it("sets skip for the clicked page number", async () => {
    const user = userEvent.setup();
    const { setPagination } = renderTable({ currentPage: 1, totalPages: 3 });

    await user.click(screen.getByRole("button", { name: "3" }));

    const updater = setPagination.mock.calls[0][0] as (prev: {
      skip: number;
      limit: number;
    }) => { skip: number; limit: number };
    expect(updater({ skip: 0, limit: 10 })).toEqual({ skip: 20, limit: 10 });
  });

  it("hides the controls while loading", () => {
    renderTable({ loading: true });

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
    expect(nextButton()).not.toBeInTheDocument();
  });

  it("shows the total on the left of the footer when total is passed", () => {
    render(
      <DataTable<Row>
        columns={columns}
        data={rows}
        loading={false}
        pagination={{
          currentPage: 1,
          totalPages: 2,
          skip: 0,
          limit: 10,
          total: 12,
          totalLabel: "Total Tasks",
          setPagination: vi.fn(),
        }}
      />
    );

    const total = screen.getByText("Total Tasks: 12");
    const bar = prevButton()?.parentElement?.parentElement;
    expect(bar?.firstElementChild).toContainElement(total);
    expect(bar?.firstElementChild).toContainElement(pageSizeSelect());
  });

  it("does not show a total when total is not passed", () => {
    renderTable();

    expect(screen.queryByText(/Total/)).not.toBeInTheDocument();
  });

  it("hides the controls when there is no data", () => {
    renderTable({ data: [] });

    expect(screen.getByText("No records found")).toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
    expect(nextButton()).not.toBeInTheDocument();
  });
});
