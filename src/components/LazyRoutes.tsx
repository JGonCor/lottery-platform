import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import LoadingSpinner from './UI/LoadingSpinner';
import ErrorBoundary from './ErrorBoundary/ErrorBoundary';
import { trackPageView } from '../utils/analytics';

// Import Home and HowToPlay directly to avoid chunk loading issues with Balance and CSS modules
import Home from './Pages/Home';
import HowToPlay from './Pages/HowToPlay';

// Lazy load FAQ and Winners (they don't have complex dependencies)
const FAQ = lazy(() => 
  import('./Pages/FAQ').catch(err => {
    console.error('Failed to load FAQ component:', err);
    return { default: () => <div>Error loading the FAQ page. Please update.</div> };
  })
);

const Winners = lazy(() => 
  import('./Pages/Winners').catch(err => {
    console.error('Failed to load Winners component:', err);
    return { default: () => <div>Error loading the Winners page. Please update.</div> };
  })
);


// Simple inline components for dashboard and tickets
const Dashboard = () => (
  <div style={{padding: '2rem', textAlign: 'center'}}>
    <h1>📊 Dashboard</h1>
    <p>User dashboard - In development</p>
  </div>
);

const TicketHistory = () => (
  <div style={{padding: '2rem', textAlign: 'center'}}>
    <h1>🎫 Ticket History</h1>
    <p>Ticket history - In development</p>
  </div>
);

// Styled loading container
const LoadingContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  padding: 2rem;
`;

const LoadingText = styled.p`
  margin-top: 1rem;
  color: ${({ theme }) => theme?.colors?.text || '#000000'};
  font-size: 1.1rem;
`;

// Loading component
const RouteLoadingFallback: React.FC<{ routeName?: string }> = ({ routeName }) => (
  <LoadingContainer>
    <LoadingSpinner size="large" />
    <LoadingText>
      Loading {routeName || 'page'}...
    </LoadingText>
  </LoadingContainer>
);

// Wrapper component to add individual ErrorBoundary and Suspense for each route
const RouteWrapper: React.FC<{ 
  component: React.LazyExoticComponent<React.ComponentType<any>>,
  fallbackName: string 
}> = ({ component: Component, fallbackName }) => (
  <ErrorBoundary>
    <Suspense fallback={<RouteLoadingFallback routeName={fallbackName} />}>
      <Component />
    </Suspense>
  </ErrorBoundary>
);

// Main lazy routes component
const LazyRoutes: React.FC = () => {
  const location = useLocation();

  // Track page views
  useEffect(() => {
    const pageName = location.pathname === '/' ? 'Home' : 
                    location.pathname.replace('/', '').replace('-', ' ');
    trackPageView(pageName);
  }, [location]);

  return (
    <Routes>
      <Route
        path="/"
        element={
          <ErrorBoundary>
            <Home />
          </ErrorBoundary>
        }
      />
      
      <Route
        path="/how-to-play"
        element={
          <ErrorBoundary>
            <HowToPlay />
          </ErrorBoundary>
        }
      />
      
      <Route
        path="/faq"
        element={<RouteWrapper component={FAQ} fallbackName="FAQ" />}
      />
      
      <Route
        path="/winners"
        element={<RouteWrapper component={Winners} fallbackName="Winners" />}
      />
      
      <Route
        path="/dashboard"
        element={
          <ErrorBoundary>
            <Suspense fallback={<RouteLoadingFallback routeName="Dashboard" />}>
              <Dashboard />
            </Suspense>
          </ErrorBoundary>
        }
      />
      
      <Route
        path="/tickets"
        element={
          <ErrorBoundary>
            <Suspense fallback={<RouteLoadingFallback routeName="Ticket History" />}>
              <TicketHistory />
            </Suspense>
          </ErrorBoundary>
        }
      />
      
      {/* 404 Route - Redirect to Home */}
      <Route
        path="*"
        element={
          <ErrorBoundary>
            <Home />
          </ErrorBoundary>
        }
      />
    </Routes>
  );
};

export default LazyRoutes;