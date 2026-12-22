import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckSquare, Eye, EyeOff } from "lucide-react";
import { getErrorMessage } from "@/utils/errorUtils";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/common/ThemeToggle";

import { isValidEmail, isValidPassword } from "@/utils/validation";
import { INACTIVITY_LOGOUT_REASON } from "@/constants/inactivity";

export default function Login() {
  const { toast } = useToast();
  const { login, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Read the reason once, then drop it from history so a refresh or
  // back/forward navigation does not show the message again.
  const [loggedOutForInactivity] = useState<boolean>(
    (location.state as { reason?: string } | null)?.reason ===
      INACTIVITY_LOGOUT_REASON,
  );
  useEffect(() => {
    if (loggedOutForInactivity) {
      navigate(location.pathname, { replace: true, state: null });
    }
    // Run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!isValidEmail(email) || !isValidPassword(password)) {
        toast({
          title: "Invalid input",
          description: "Please enter a valid email and password.",
          variant: "destructive",
        });
        return;
      }
      await login(email, password);
      toast({
        title: "Welcome back!",
        description: "You have successfully signed in.",
      });
    } catch (error) {
      toast({
        title: "Login failed",
        description: getErrorMessage(error, "Invalid credentials."),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      {/* Brand panel: only shown from lg (1024px) up. */}
      <div className="relative hidden overflow-hidden lg:flex">
        {/* Decorative background photo filling the whole panel. */}
        <img
          src="/login_page.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Dark overlay so the white text at the bottom stays readable. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent"
        />
        <div className="relative mt-auto p-10 text-white">
          <div className="mb-3 inline-flex items-center gap-2">
            <CheckSquare className="h-8 w-8" aria-hidden="true" />
            <span className="text-2xl font-bold">TaskManager</span>
          </div>
          <p className="text-lg text-white/90">
            Organize your team's work in one place
          </p>
        </div>
      </div>

      {/* Form column */}
      <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-foreground">Welcome back</h1>
            <p className="mt-2 text-muted-foreground">
              Sign in to your account to continue
            </p>
          </div>

          {loggedOutForInactivity && (
            <p
              role="status"
              className="mb-4 rounded-md border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-foreground"
            >
              You were logged out due to inactivity.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="relative space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-9 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">
              Don't have an account?{" "}
            </span>
            <Link
              to="/signup"
              className="font-medium text-primary hover:underline"
            >
              Sign up
            </Link>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Demo: Use any email/password combination after signing up
          </p>
        </div>

        {/* Last in the DOM so the form fields come first in Tab order. */}
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
