import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import CustomersPage from './pages/customers/CustomersPage';
import CustomerDetailPage from './pages/customers/CustomerDetailPage';
import DebtListPage from './pages/customers/DebtListPage';
import ProductsPage from './pages/products/ProductsPage';
import LabelPrintPage from './pages/products/LabelPrintPage';
import OrdersPage from './pages/orders/OrdersPage';
import CreateOrderPage from './pages/orders/CreateOrderPage';
import OrderDetailPage from './pages/orders/OrderDetailPage';
import InventoryPage from './pages/inventory/InventoryPage';
import StockImportPage from './pages/inventory/StockImportPage';
import StockImportHistoryPage from './pages/inventory/StockImportHistoryPage';
import StockImportDetailPage from './pages/inventory/StockImportDetailPage';
import StockMovementsPage from './pages/inventory/StockMovementsPage';
import ReorderAlertPage from './pages/inventory/ReorderAlertPage';
import ExpiryPage from './pages/inventory/ExpiryPage';
import POSPage from './pages/pos/POSPage';
import SuppliersPage from './pages/suppliers/SuppliersPage';
import SupplierDetailPage from './pages/suppliers/SupplierDetailPage';
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import ProfitReportPage from './pages/reports/ProfitReportPage';
import ChannelReportPage from './pages/reports/ChannelReportPage';
import ShiftReportPage from './pages/reports/ShiftReportPage';
import ImportPage from './pages/import/ImportPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import SettingsPage from './pages/settings/SettingsPage';
import AlertConfigPage from './pages/settings/AlertConfigPage';
import ProfitCalculatorPage from './pages/settings/ProfitCalculatorPage';
import NotificationSettingsPage from './pages/settings/NotificationSettingsPage';
import GuidePage from './pages/guide/GuidePage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  // const { isAuthenticated } = useAuthStore();
  // if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { initializeSession } = useAuthStore();

  useEffect(() => {
    initializeSession();
  }, [initializeSession]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<PrivateRoute><AppLayout /></PrivateRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/pos" element={<POSPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/create" element={<CreateOrderPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/debts" element={<DebtListPage />} />
          <Route path="/debts" element={<DebtListPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/labels" element={<LabelPrintPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/inventory/imports/new" element={<StockImportPage />} />
          <Route path="/inventory/imports" element={<StockImportHistoryPage />} />
          <Route path="/inventory/imports/:id" element={<StockImportDetailPage />} />
          <Route path="/inventory/movements" element={<StockMovementsPage />} />
          <Route path="/inventory/reorder" element={<ReorderAlertPage />} />
          <Route path="/inventory/expiry" element={<ExpiryPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/suppliers/:id" element={<SupplierDetailPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/reports/profit" element={<ProfitReportPage />} />
          <Route path="/reports/channels" element={<ChannelReportPage />} />
          <Route path="/reports/shifts" element={<ShiftReportPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/alerts" element={<AlertConfigPage />} />
          <Route path="/settings/profit-calculator" element={<ProfitCalculatorPage />} />
          <Route path="/settings/notifications" element={<NotificationSettingsPage />} />
          <Route path="/guide" element={<GuidePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/products" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
