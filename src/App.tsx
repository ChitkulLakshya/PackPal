import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useTrips } from "@/lib/tripStore";
import Index from "./pages/Index";

const About = lazy(() => import("./pages/About"));
const Account = lazy(() => import("./pages/Account"));
const CarryOn = lazy(() => import("./pages/CarryOn"));
const Insights = lazy(() => import("./pages/Insights"));
const Login = lazy(() => import("./pages/Login"));
const MyTrips = lazy(() => import("./pages/MyTrips"));
const NewTrip = lazy(() => import("./pages/NewTrip"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Shared = lazy(() => import("./pages/Shared"));
const Signup = lazy(() => import("./pages/Signup"));
const Templates = lazy(() => import("./pages/Templates"));
const TripPage = lazy(() => import("./pages/TripPage"));
const TripPlanner = lazy(() => import("./pages/TripPlanner"));

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

/** Addresses from the first version of the app. */
const ToPlanner = () => <Navigate to={{ pathname: "/trip-planner", search: useLocation().search }} replace />;
const ToLatestTrip = () => {
  const [latest] = [...useTrips()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return <Navigate to={latest ? `/trips/${latest.id}` : "/new-trip"} replace />;
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={150}>
        <MotionConfig reducedMotion="user">
          <Toaster position="bottom-center" />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Index />} />
                <Route path="/new-trip" element={<NewTrip />} />
                <Route path="/trip-planner" element={<TripPlanner />} />
                <Route path="/my-trips" element={<MyTrips />} />
                <Route path="/trips/:id" element={<TripPage />} />
                <Route path="/templates" element={<Templates />} />
                <Route path="/carry-on" element={<CarryOn />} />
                <Route path="/insights" element={<Insights />} />
                <Route path="/shared" element={<Shared />} />
                <Route path="/account" element={<Account />} />
                <Route path="/about" element={<About />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/route-planner" element={<ToPlanner />} />
                <Route path="/destination" element={<ToPlanner />} />
                <Route path="/checklist" element={<ToLatestTrip />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </MotionConfig>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
