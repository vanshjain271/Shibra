import { Suspense, lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import Layout from './components/layout/Layout';

// Lazy-load every route so initial admin bundle stays tiny and loads fast
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Invoices = lazy(() => import('./pages/Invoices'));
const Customers = lazy(() => import('./pages/Customers'));
const CustomerDetails = lazy(() => import('./pages/CustomerDetails'));
const Products = lazy(() => import('./pages/Products'));
const ProductForm = lazy(() => import('./pages/ProductForm'));
const Categories = lazy(() => import('./pages/Categories'));
const Brands = lazy(() => import('./pages/Brands'));
const Blogs = lazy(() => import('./pages/Blogs'));
const LotsList = lazy(() => import('./pages/LotsList'));
const LotForm = lazy(() => import('./pages/LotForm'));
const Orders = lazy(() => import('./pages/Orders'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'));
const AbandonedCarts = lazy(() => import('./pages/AbandonedCarts'));
const Coupons = lazy(() => import('./pages/Coupons'));
const Banners = lazy(() => import('./pages/Banners'));
const Reports = lazy(() => import('./pages/Reports'));
const StoreSettings = lazy(() => import('./pages/StoreSettings'));
const Blog = lazy(() => import('./pages/Blog'));
const BulkOrders = lazy(() => import('./pages/BulkOrders'));
const Reviews = lazy(() => import('./pages/Reviews'));
const Login = lazy(() => import('./pages/Login'));
const Wishlists = lazy(() => import('./pages/Wishlists'));
const Inquiries = lazy(() => import('./pages/Inquiries'));
const Profile = lazy(() => import('./pages/Profile'));

const PageLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
    <CircularProgress size={32} />
  </Box>
);

const withSuspense = (node: JSX.Element) => (
  <Suspense fallback={<PageLoader />}>{node}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/login',
    element: withSuspense(<Login />),
  },
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: withSuspense(<Dashboard />) },

      // Invoices
      { path: 'invoices', element: withSuspense(<Invoices />) },

      // Orders
      { path: 'orders/online', element: withSuspense(<Orders />) },
      { path: 'orders/purchase', element: withSuspense(<PurchaseOrders />) },
      { path: 'orders/abandoned', element: withSuspense(<AbandonedCarts />) },

      // Catalog
      { path: 'catalog/products', element: withSuspense(<Products />) },
      { path: 'catalog/products/new', element: withSuspense(<ProductForm />) },
      { path: 'catalog/products/:id', element: withSuspense(<ProductForm />) },
      { path: 'catalog/products/edit/:id', element: withSuspense(<ProductForm />) },
      { path: 'catalog/lots', element: withSuspense(<LotsList />) },
      { path: 'catalog/lots/new', element: withSuspense(<LotForm />) },
      { path: 'catalog/lots/:id', element: withSuspense(<LotForm />) },
      { path: 'catalog/lots/edit/:id', element: withSuspense(<LotForm />) },
      { path: 'catalog/categories', element: withSuspense(<Categories />) },
      { path: 'catalog/blogs', element: withSuspense(<Blogs />) },
      { path: 'catalog/brands', element: withSuspense(<Brands />) },
      { path: 'catalog/reviews', element: withSuspense(<Reviews />) },

      // Customers
      { path: 'customers', element: withSuspense(<Customers />) },
      { path: 'customers/:id', element: withSuspense(<CustomerDetails />) },
      { path: 'customers/wishlists', element: withSuspense(<Wishlists />) },

      // Promotions
      { path: 'promotions/coupons', element: withSuspense(<Coupons />) },
      { path: 'promotions/banners', element: withSuspense(<Banners />) },

      // Reports
      { path: 'reports', element: withSuspense(<Reports />) },

      // Store Settings
      { path: 'store/settings', element: withSuspense(<StoreSettings />) },
      { path: 'store/blog', element: withSuspense(<Blog />) },
      { path: 'bulk-orders', element: withSuspense(<BulkOrders />) },
      { path: 'inquiries', element: withSuspense(<Inquiries />) },
      { path: 'profile', element: withSuspense(<Profile />) },
    ],
  },
]);
