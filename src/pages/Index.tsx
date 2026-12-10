import { Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import { Hero } from '@/components/Hero';
import { Loading } from '@/components/ui/loading';
import { ErrorBoundary } from '@/components/features/error';

const Index = () => {
  return (
    <ErrorBoundary>
      <Helmet>
        <title>Parascape - Boot Up Your Local Business | Digital Solutions for Humboldt County</title>
        <meta
          name="description"
          content="Turn on Parascape and watch your local business get a complete digital reboot. We're the essential startup catalyst that transforms Humboldt County businesses into digital powerhouses."
        />
      </Helmet>

      <Suspense fallback={<Loading variant="skeleton" size="lg" fullscreen />}>
        <Hero />
      </Suspense>
    </ErrorBoundary>
  );
};

export default Index;
