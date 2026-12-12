import { useEffect, useRef, useState } from "react";
import { Check, Copy, LogOut } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/common/confirmationDialog";
import { UserRole } from "@/constants/enum";

const COPIED_RESET_MS = 2000;

const getInitials = (name?: string | null): string => {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
};

const formatRole = (role?: string | null): string =>
  role ? role.charAt(0).toUpperCase() + role.slice(1) : "—";

const getRoleVariant = (role?: UserRole | null) =>
  role === UserRole.ADMIN ? "default" : "secondary";

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
    {children}
  </p>
);

const SettingsSkeleton = () => (
  <div
    role="status"
    aria-label="Loading account details"
    aria-busy="true"
    className="space-y-6"
  >
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <Skeleton data-testid="skeleton" className="h-16 w-16 rounded-full" />
        <div className="space-y-2">
          <Skeleton data-testid="skeleton" className="h-6 w-40" />
          <Skeleton data-testid="skeleton" className="h-4 w-56" />
          <Skeleton data-testid="skeleton" className="h-5 w-16 rounded-full" />
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader>
        <Skeleton data-testid="skeleton" className="h-6 w-40" />
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton data-testid="skeleton" className="h-3 w-16" />
            <Skeleton data-testid="skeleton" className="h-5 w-40" />
          </div>
        ))}
      </CardContent>
    </Card>
  </div>
);

export default function Settings() {
  const { user, isLoading, logout } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    []
  );

  const email = user?.email ?? "";

  const handleCopyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      toast({ title: "Copied", description: "Email copied to clipboard" });
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    } catch {
      toast({
        variant: "destructive",
        title: "Could not copy email",
      });
    }
  };

  const handleConfirmLogout = () => {
    setConfirmOpen(false);
    logout();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account preferences
        </p>
      </div>

      <div className="grid gap-6 max-w-3xl">
        {isLoading ? (
          <SettingsSkeleton />
        ) : (
          <>
            <Card>
              <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-primary/10 text-xl font-semibold text-primary">
                    {getInitials(user?.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-xl font-semibold text-foreground">
                    {user?.name || "—"}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {email || "—"}
                  </p>
                  {user?.role && (
                    <Badge variant={getRoleVariant(user.role)}>
                      {formatRole(user.role)}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account details</CardTitle>
                <CardDescription>Your current account information</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-1">
                    <dt>
                      <FieldLabel>Name</FieldLabel>
                    </dt>
                    <dd className="text-foreground">{user?.name || "—"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt>
                      <FieldLabel>Email</FieldLabel>
                    </dt>
                    <dd className="flex min-w-0 items-center gap-2 text-foreground">
                      <span className="truncate">{email || "—"}</span>
                      {email && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          aria-label="Copy email"
                          onClick={handleCopyEmail}
                        >
                          {copied ? (
                            <Check className="h-4 w-4 text-success" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt>
                      <FieldLabel>Role</FieldLabel>
                    </dt>
                    <dd className="text-foreground">{formatRole(user?.role)}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Session</CardTitle>
            <CardDescription>Sign out of your account on this device</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
              className="w-full sm:w-auto"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Log out?"
        description="You will need to sign in again to access your account."
        confirmText="Log out"
        cancelText="Cancel"
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
