import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const NotFound = () => {
  const { user, isLoading } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 px-4 py-12 text-center">
      <p className="text-6xl font-bold tracking-tight text-primary sm:text-8xl">404</p>
      <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">Page not found</h1>
      <p className="max-w-md text-base text-muted-foreground">
        The page you're looking for doesn't exist or has been moved.
      </p>
      {!isLoading && (
        <Button asChild className="mt-2">
          <Link to={user ? "/dashboard" : "/"}>{user ? "Go to dashboard" : "Go to home"}</Link>
        </Button>
      )}
    </main>
  );
};

export default NotFound;
