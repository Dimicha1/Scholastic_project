import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { getToken } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import AuthPage from "@/pages/auth";
import DashboardPage from "@/pages/dashboard";
import ProfilePage from "@/pages/profile";
import EventsPage from "@/pages/events";
import ClassesPage from "@/pages/classes";
import ClassFeedPage from "@/pages/class-feed";
import AdminPage from "@/pages/admin";

/**
 * Wrapper that redirects to /auth if the user is not logged in.
 */
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  if (!getToken()) {
    return <Redirect to="/auth" />;
  }
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/">{() => <ProtectedRoute component={HomePage} />}</Route>
      <Route path="/dashboard">{() => <ProtectedRoute component={DashboardPage} />}</Route>
      <Route path="/profile">{() => <ProtectedRoute component={ProfilePage} />}</Route>
      <Route path="/events">{() => <ProtectedRoute component={EventsPage} />}</Route>
      <Route path="/classes">{() => <ProtectedRoute component={ClassesPage} />}</Route>
      <Route path="/classes/:className">{() => <ProtectedRoute component={ClassFeedPage} />}</Route>
      <Route path="/admin">{() => <ProtectedRoute component={AdminPage} />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
