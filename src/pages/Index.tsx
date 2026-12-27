import { lazy, Suspense } from "react";
import Hero from "@/components/home/Hero";

const Showcase = lazy(() => import("@/components/home/Showcase"));

const Index = () => (
  <>
    <Hero />
    <Suspense fallback={<div className="min-h-screen bg-muted/40" />}><Showcase /></Suspense>
  </>
);

export default Index;
