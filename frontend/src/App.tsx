import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { BrowsePage } from "./pages/BrowsePage";
import { AdvisorPage } from "./pages/AdvisorPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginPage } from "./pages/LoginPage";
import { fetchHealth } from "./lib/api";

export default function App() {
  const [mode, setMode] = useState<string>("demo_preview");

  useEffect(() => {
    fetchHealth()
      .then((h) => setMode(h.mode))
      .catch(() => setMode("demo_preview"));
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#FAF8F5] text-[#262320]">
          <Navbar mode={mode} />
          <main>
            <Routes>
              <Route path="/" element={<BrowsePage />} />
              <Route path="/advisor" element={<AdvisorPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
