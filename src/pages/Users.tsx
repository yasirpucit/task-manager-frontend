import { useCallback, useEffect, useState } from "react";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { getErrorMessage } from "@/utils/errorUtils";

import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "../components/common/confirmationDialog";
import { DataTable } from "@/components/common/dataTable";
import { UserFormModal } from "@/components/common/userFormModal";

import { useToast } from "@/hooks/use-toast";

import { UserRole, UserStatus } from "@/constants/enum";
import { isValidEmail, isValidPassword } from "@/utils/validation";

import { userApi } from "@/api/userApi";

import { Pagination } from "@/types/shared";
import { User, UserForm } from "@/types/user";

const emptyState: UserForm = {
  name: "",
  email: "",
  password: "",
  role: "user" as User["role"],
  status: "active" as User["status"],
};

export default function Users() {
  const { toast } = useToast();

  const [formData, setFormData] = useState<UserForm>(emptyState);

  const [users, setUsers] = useState<User[]>([]);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState<boolean>(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState<boolean>(false);

  const [confirmDialogOpen, setConfirmDialogOpen] = useState<boolean>(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [loadingType, setLoadingType] = useState<
    "add" | "edit" | "delete" | null
  >(null);

  const [usersLoading, setUsersLoading] = useState<boolean>(false);
  const [pagination, setPagination] = useState<Pagination>({
    skip: 0,
    total: 0,
    totalPages: 0,
    page: 1,
    limit: 10,
  });

  // --- Fetch all users ---
  const fetchUsers = useCallback(
    async (skip: number = 0, limit: number = 10) => {
      setUsersLoading(true);
      try {
        const res = await userApi.getAllPaginated(skip, limit);
        const { users = [], pagination } = res.data;
        // Keep the requested page size if the API omits it.
        setPagination({ ...pagination, limit: pagination?.limit ?? limit });
        setUsers(users);
      } catch (err) {
        console.error(err);
        toast({
          title: "Failed to fetch users",
          description: getErrorMessage(err, "Please try again"),
          variant: "destructive",
        });
      } finally {
        setUsersLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    fetchUsers(pagination.skip, pagination.limit);
  }, [fetchUsers, pagination.skip, pagination.limit]);

  // --- Create user ---
  const handleCreateUser = async () => {
    if (!formData.name || !formData.email) {
      toast({ title: "Name and email are required", variant: "destructive" });
      return;
    }

    if (!isValidEmail(formData.email))
      return toast({
        title: "Invalid Email",
        description: "Invalid email format.",
        variant: "destructive",
      });

    if (!isValidPassword(formData.password))
      return toast({
        title: "Invalid Password",
        description:
          "Password must have min length 8, include at least one uppercase letter, one lowercase letter, and one special character.",
        variant: "destructive",
      });
    setLoadingType("add");
    try {
      await userApi.create(formData);
      toast({ title: "User created" });
      setIsAddDialogOpen(false);
      setFormData({
        name: "",
        email: "",
        role: UserRole.USER,
        password: "",
        status: UserStatus.ACTIVE,
      });
      await fetchUsers(0, pagination.limit);
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to create user",
        description: getErrorMessage(err, "Please try again"),
        variant: "destructive",
      });
    } finally {
      setLoadingType(null);
    }
  };

  // --- Edit user ---
  const openEditDialog = (user: User) => {
    setSelectedUserId(user._id);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      password: "",
      status: user.status,
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!selectedUserId) return;

    setLoadingType("edit");
    try {
      await userApi.update(selectedUserId, {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        status: formData.status,
      });
      toast({ title: "User updated" });
      setIsEditDialogOpen(false);
      setSelectedUserId(null);
      await fetchUsers(pagination.skip, pagination.limit);
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to update user",
        description: getErrorMessage(err, "Please try again"),
        variant: "destructive",
      });
    } finally {
      setLoadingType(null);
    }
  };

  const confirmDeleteUser = (userId: string) => {
    setSelectedUserId(userId);
    setConfirmDialogOpen(true);
  };

  // --- Delete user ---
  const handleDeleteUser = async () => {
    if (!selectedUserId) return;
    setLoadingType("delete");
    try {
      await userApi.delete(selectedUserId);
      toast({ title: "User deleted" });
      await fetchUsers(0, pagination.limit);
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to delete user",
        description: getErrorMessage(err, "Please try again"),
        variant: "destructive",
      });
    } finally {
      setLoadingType(null);
      setConfirmDialogOpen(false);
      setSelectedUserId(null);
    }
  };

  // --- Copy email ---
  const handleCopyEmail = async (email: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(email);
      toast({ title: "Email copied" });
    } catch {
      toast({ title: "Could not copy email", variant: "destructive" });
    }
  };

  const currentPage = Math.floor(pagination.skip / pagination.limit) + 1;
  const totalPages = pagination.totalPages;
  // Overall count from the API (pagination.total), not the rows on this page.
  // Hidden while loading, after a failed load and on the empty state.
  const showTotal =
    !usersLoading && users.length > 0 && typeof pagination.total === "number";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          {/* The badge sits beside the h1 (not inside it) so the heading's
              accessible name stays "Users". Same pill as the Tasks page. */}
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-foreground">Users</h1>
            {showTotal && (
              <span className="inline-flex items-center whitespace-nowrap rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                {`Total: ${pagination.total}`}
              </span>
            )}
          </div>
          <p className="text-muted-foreground mt-1">
            Manage Your Users
          </p>
        </div>

        {/* Add User Dialog */}
        <UserFormModal
          mode="create"
          triggerText="Add User"
          triggerDisabled={usersLoading}
          open={isAddDialogOpen}
          onOpenChange={(value) => {
            if (value) setFormData(emptyState);
            setIsAddDialogOpen(value);
          }}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreateUser}
          loading={loadingType === "add"}
        />
      </div>

      {/* Users Table */}
      <div className="rounded-lg border bg-card">
        <DataTable
          loading={usersLoading}
          data={users}
          emptyMessage="No users available"
          pagination={{
            currentPage,
            totalPages,
            skip: pagination.skip,
            limit: pagination.limit,
            setPagination,
          }}
          columns={[
            { label: "Name", render: (u) => u.name },
            {
              label: "Email",
              render: (u) => (
                <div className="flex items-center gap-1">
                  <span>{u.email}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Copy email for ${u.email}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCopyEmail(u.email);
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              ),
            },
            {
              label: "Role",
              render: (u) => (
                <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                  {u.role}
                </Badge>
              ),
            },
            {
              label: "Status",
              render: (u) => (
                <Badge
                  variant={u.status === "active" ? "default" : "secondary"}
                >
                  {u.status}
                </Badge>
              ),
            },
            {
              label: "Actions",
              className: "text-right",
              render: (u) => (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(u)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => confirmDeleteUser(u._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Edit Dialog */}
      <UserFormModal
        mode="edit"
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleUpdateUser}
        loading={loadingType === "edit"}
      />

      <ConfirmDialog
        open={confirmDialogOpen}
        title="Delete User"
        description="Are you sure you want to delete this user? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteUser}
        onCancel={() => setConfirmDialogOpen(false)}
        loading={loadingType === "delete"}
      />
    </div>
  );
}
