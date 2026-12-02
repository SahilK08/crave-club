import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import MenuPage from "@/pages/Menu";
import OrderStatusPage from "@/pages/OrderStatus";
import MyOrdersPage from "@/pages/MyOrders";
import OwnerPage from "@/pages/Owner";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<MenuPage />} />
        <Route path="/order/:id" element={<OrderStatusPage />} />
        <Route path="/orders" element={<MyOrdersPage />} />
        <Route path="/owner" element={<OwnerPage />} />
        <Route path="*" element={<MenuPage />} />
      </Routes>
      <Toaster richColors position="top-center" />
    </>
  );
}
