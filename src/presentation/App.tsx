import { lazy, Suspense, useEffect } from "react"
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom"
import { AuthProvider } from "./auth/AuthProvider.tsx"
import { CartProvider } from "./cart/CartProvider.tsx"
import { CatalogProvider } from "./catalog/CatalogProvider.tsx"
import { StoreShell } from "./components/StoreShell.tsx"
import { AccountPage } from "./pages/AccountPage.tsx"
import { BrandPage } from "./pages/BrandPage.tsx"
import { CategoryPage } from "./pages/CategoryPage.tsx"
import { HomePage } from "./pages/HomePage.tsx"
import { LoginPage } from "./pages/LoginPage.tsx"
import { ProductPage } from "./pages/ProductPage.tsx"
import { RegisterPage } from "./pages/RegisterPage.tsx"
import { SearchPage } from "./pages/SearchPage.tsx"

const AdminLayout = lazy(() => import("./admin/AdminLayout.tsx").then((m) => ({ default: m.AdminLayout })))
const AdminHomePage = lazy(() => import("./admin/AdminHomePage.tsx").then((m) => ({ default: m.AdminHomePage })))
const AdminProductsPage = lazy(() => import("./admin/AdminProductsPage.tsx").then((m) => ({ default: m.AdminProductsPage })))
const AdminProductFormPage = lazy(() => import("./admin/AdminProductFormPage.tsx").then((m) => ({ default: m.AdminProductFormPage })))
const AdminCategoriesPage = lazy(() => import("./admin/AdminCategoriesPage.tsx").then((m) => ({ default: m.AdminCategoriesPage })))
const AdminBrandsPage = lazy(() => import("./admin/AdminBrandsPage.tsx").then((m) => ({ default: m.AdminBrandsPage })))
const AdminInventoryPage = lazy(() => import("./admin/AdminInventoryPage.tsx").then((m) => ({ default: m.AdminInventoryPage })))
const AdminOffersPage = lazy(() => import("./admin/AdminOffersPage.tsx").then((m) => ({ default: m.AdminOffersPage })))
const AdminOrdersPage = lazy(() => import("./admin/AdminOrdersPage.tsx").then((m) => ({ default: m.AdminOrdersPage })))
const AdminUsersPage = lazy(() => import("./admin/AdminUsersPage.tsx").then((m) => ({ default: m.AdminUsersPage })))
const AdminVideosPage = lazy(() => import("./admin/AdminVideosPage.tsx").then((m) => ({ default: m.AdminVideosPage })))
const AdminShowcasePage = lazy(() => import("./admin/AdminShowcasePage.tsx").then((m) => ({ default: m.AdminShowcasePage })))
const AdminStorePage = lazy(() => import("./admin/AdminStorePage.tsx").then((m) => ({ default: m.AdminStorePage })))

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <Suspense fallback={<div className="admin-boot">Cargando…</div>}>
              <Routes>
                <Route path="entrar" element={<LoginPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="registro" element={<RegisterPage />} />
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminHomePage />} />
                  <Route path="productos" element={<AdminProductsPage />} />
                  <Route path="productos/nuevo" element={<AdminProductFormPage />} />
                  <Route path="productos/:productId" element={<AdminProductFormPage />} />
                  <Route path="categorias" element={<AdminCategoriesPage />} />
                  <Route path="marcas" element={<AdminBrandsPage />} />
                  <Route path="inventario" element={<AdminInventoryPage />} />
                  <Route path="ofertas" element={<AdminOffersPage />} />
                  <Route path="pedidos" element={<AdminOrdersPage />} />
                  <Route path="usuarios" element={<AdminUsersPage />} />
                  <Route path="videos" element={<AdminVideosPage />} />
                  <Route path="portada" element={<AdminShowcasePage />} />
                  <Route path="tienda" element={<AdminStorePage />} />
                </Route>

                <Route element={<StoreShell />}>
                  <Route index element={<HomePage />} />
                  <Route path="c/:slug" element={<CategoryPage />} />
                  <Route path="m/:slug" element={<BrandPage />} />
                  <Route path="p/:productId" element={<ProductPage />} />
                  <Route path="buscar" element={<SearchPage />} />
                  <Route path="cuenta" element={<AccountPage />} />
                  <Route
                    path="*"
                    element={
                      <div className="page empty-state">
                        <h1>Página no encontrada</h1>
                        <p>Vuelve al inicio para ver el catálogo de Báez Studio.</p>
                      </div>
                    }
                  />
                </Route>
              </Routes>
            </Suspense>
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

