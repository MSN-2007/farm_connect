import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import RootLayout from './layouts/root-layout';
import GlobalErrorBoundary from './components/error-boundary';

// ⚡ Lazy Load Pages for Performance (Code Splitting)
const HomePage = lazy(() => import('./pages/home'));
const LoginPage = lazy(() => import('./pages/login'));
const MarketPricesPage = lazy(() => import('./pages/market-prices'));
const WeatherPage = lazy(() => import('./pages/weather'));
const CommunityPage = lazy(() => import('./pages/community'));
const BuySellPage = lazy(() => import('./pages/buy-sell'));
const RentalsPage = lazy(() => import('./pages/rentals'));
const CalculatorPage = lazy(() => import('./pages/calculator'));
const AILensPage = lazy(() => import('./pages/ai-lens'));
const AnalyticsPage = lazy(() => import('./pages/analytics'));
const CoursesPage = lazy(() => import('./pages/courses'));
const EventsPage = lazy(() => import('./pages/events'));
const ExpensesPage = lazy(() => import('./pages/expenses'));
const FarmPlanPage = lazy(() => import('./pages/farm-plan'));
const ShopsPage = lazy(() => import('./pages/shops'));
const VetPage = lazy(() => import('./pages/vet'));
const AIAssistantPage = lazy(() => import('./pages/ai-assistant'));
const OfflineDataPacks = lazy(() => import('./pages/offline-data-packs'));
const MessagesPage = lazy(() => import('./pages/messages'));
const OrdersPage = lazy(() => import('./pages/orders'));
const ProfilePage = lazy(() => import('./pages/profile'));
const WishlistPage = lazy(() => import('./pages/wishlist'));
const TestPage = lazy(() => import('./pages/test'));

// Loading Fallback Component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
  </div>
);

// Route-level Error Boundary for React Router
const RouteErrorFallback = () => {
  const error = useRouteError();
  const message = error?.message || error?.statusText || 'An unexpected error occurred while loading this page.';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 text-center">
      <div className="bg-white rounded-[32px] p-10 shadow-xl border border-red-100 max-w-lg w-full">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="h-8 w-8 text-red-600" />
        </div>
        <h1 className="text-2xl font-black text-gray-900 mb-3">Unable to load page</h1>
        <p className="text-sm text-gray-600 font-medium mb-8 break-words">{message}</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => window.location.reload()}
            className="flex-1 px-6 py-3 bg-nature-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-nature-800 transition-all"
          >
            <RefreshCw className="h-4 w-4" /> Reload Page
          </button>
          <button
            onClick={() => { window.location.href = '/'; }}
            className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-gray-200 transition-all"
          >
            <Home className="h-4 w-4" /> Go Home
          </button>
        </div>
      </div>
    </div>
  );
};

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Suspense fallback={<PageLoader />}><LoginPage /></Suspense>,
    errorElement: <RouteErrorFallback />
  },
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { index: true, element: <Suspense fallback={<PageLoader />}><HomePage /></Suspense> },
      { path: 'market-prices', element: <Suspense fallback={<PageLoader />}><MarketPricesPage /></Suspense> },
      { path: 'community', element: <Suspense fallback={<PageLoader />}><CommunityPage /></Suspense> },
      { path: 'buy-sell', element: <Suspense fallback={<PageLoader />}><BuySellPage /></Suspense> },
      { path: 'rentals', element: <Suspense fallback={<PageLoader />}><RentalsPage /></Suspense> },
      { path: 'farm-plan', element: <Suspense fallback={<PageLoader />}><FarmPlanPage /></Suspense> },
      { path: 'calculator', element: <Suspense fallback={<PageLoader />}><CalculatorPage /></Suspense> },
      { path: 'expenses', element: <Suspense fallback={<PageLoader />}><ExpensesPage /></Suspense> },
      { path: 'analytics', element: <Suspense fallback={<PageLoader />}><AnalyticsPage /></Suspense> },
      { path: 'weather', element: <Suspense fallback={<PageLoader />}><WeatherPage /></Suspense> },
      { path: 'ai-lens', element: <Suspense fallback={<PageLoader />}><AILensPage /></Suspense> },
      { path: 'courses', element: <Suspense fallback={<PageLoader />}><CoursesPage /></Suspense> },
      { path: 'events', element: <Suspense fallback={<PageLoader />}><EventsPage /></Suspense> },
      { path: 'shops', element: <Suspense fallback={<PageLoader />}><ShopsPage /></Suspense> },
      { path: 'vet', element: <Suspense fallback={<PageLoader />}><VetPage /></Suspense> },
      { path: 'ai-assistant', element: <Suspense fallback={<PageLoader />}><AIAssistantPage /></Suspense> },
      { path: 'offline-data', element: <Suspense fallback={<PageLoader />}><OfflineDataPacks /></Suspense> },
      { path: 'messages', element: <Suspense fallback={<PageLoader />}><MessagesPage /></Suspense> },
      { path: 'orders', element: <Suspense fallback={<PageLoader />}><OrdersPage /></Suspense> },
      { path: 'wishlist', element: <Suspense fallback={<PageLoader />}><WishlistPage /></Suspense> },
      { path: 'profile', element: <Suspense fallback={<PageLoader />}><ProfilePage /></Suspense> },
      { path: 'profile/:userId', element: <Suspense fallback={<PageLoader />}><ProfilePage /></Suspense> },
      ...(import.meta.env.DEV ? [{ path: 'test', element: <Suspense fallback={<PageLoader />}><TestPage /></Suspense> }] : []),
    ],
  },
]);


function App() {
  return (
    <GlobalErrorBoundary>
      <RouterProvider router={router} />
    </GlobalErrorBoundary>
  );
}

export default App;
