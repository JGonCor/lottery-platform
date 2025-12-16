import React, { useEffect } from 'react';
import { ThemeProvider, createGlobalStyle } from 'styled-components';
import { Web3ReactProvider } from '@web3-react/core';
import { BrowserRouter as Router } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { createTheme } from './theme/theme';
import { config } from './config/environment';
import { connectors } from './utils/web3';
import { errorMonitoring, addBreadcrumb } from './utils/errorMonitoring';
import { initializeSecurity } from './utils/securityEnhancements';
import { trackPageView } from './utils/analytics';
import Header from './components/Header/Header';
import ScrollToTop from './components/ScrollToTop';
import Footer from './components/Footer/Footer';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import { useAppStore } from './store';
import { LotteryProvider } from './hooks';
import ToastProvider from './components/UI/Toast/Toast';

// Import lazy routes component
import LazyRoutes from './components/LazyRoutes';
import DevHelper from './components/DevHelper';

import styled from 'styled-components';

// Global styles
const GlobalStyle = createGlobalStyle<{ theme: any }>`
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
      'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
      sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    background-color: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    line-height: 1.6;
    transition: ${({ theme }) => theme.transition};
  }

  code {
    font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New',
      monospace;
  }

  a {
    color: ${({ theme }) => theme.colors.primary};
    text-decoration: none;
    transition: ${({ theme }) => theme.transition};

    &:hover {
      text-decoration: underline;
    }
  }

  button {
    font-family: inherit;
  }

  input, textarea, select {
    font-family: inherit;
  }

  /* Scrollbar styling */
  ::-webkit-scrollbar {
    width: 8px;
  }

  ::-webkit-scrollbar-track {
    background: ${({ theme }) => theme.colors.background};
  }

  ::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.primary};
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: ${({ theme }) => theme.colors.primary}dd;
  }
`;

const AppContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
`;

const MainContent = styled.main`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.md};
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
  
  @media (min-width: 768px) {
    padding: ${({ theme }) => theme.spacing.lg};
  }
  
  @media (min-width: 1024px) {
    padding: ${({ theme }) => theme.spacing.xl};
  }
`;

function App() {
  // Use theme from store instead of local state
  const themeMode = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  
  const theme = createTheme(themeMode);
  
  // Enhanced initialization with security and analytics
  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', themeMode);
      if ('scrollRestoration' in window.history) {
        try {
          (window.history as any).scrollRestoration = 'manual';
        } catch {}
      }
      
      // Establecer título dinámico
      document.title = config.app.name;
      
      // Initialize security enhancements
      initializeSecurity();
      
      // Initialize error monitoring
      addBreadcrumb('App initialized', 'app_lifecycle', 'info', {
        theme: themeMode,
        network: config.network,
        environment: config.environment
      });
      
      // Track initial page view
      trackPageView('app_initialization');
      
    } catch (error) {
      console.error('App initialization error:', error);
      errorMonitoring.captureError(error as Error, {
        context: { component: 'App', action: 'initialization' },
        severity: 'high'
      });
      // Fallback title if config fails
      document.title = 'Nexus Lottery';
    }
  }, [themeMode]);

  return (
    <Web3ReactProvider connectors={connectors}>
      <ThemeProvider theme={theme}>
        <LotteryProvider>
          <ErrorBoundary>
            <GlobalStyle theme={theme} />
            <Router>
              <ScrollToTop />
              <AppContainer>
                <Header toggleTheme={toggleTheme} currentTheme={themeMode} />
                
                <MainContent>
                  <LazyRoutes />
                </MainContent>
                
                <Footer />
              </AppContainer>
            </Router>
            <ToastProvider />
            <DevHelper />
          </ErrorBoundary>
        </LotteryProvider>
        <Analytics />
        <SpeedInsights />
      </ThemeProvider>
    </Web3ReactProvider>
  );
}

export default App;