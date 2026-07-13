import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./contexts/AuthContext";
import { BookingProvider } from "./contexts/BookingContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AppModeProvider } from "./contexts/AppModeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import Navbar from "./components/layout/Navbar";
import FloatingControls from "./components/layout/FloatingControls";
import CustomCursor from "./components/layout/CustomCursor";
import Footer from "./components/layout/Footer";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Booking from "./pages/Booking";
import Profile from "./pages/Profile";
import About from "./pages/About";
import Drive from "./pages/Drive";
import Business from "./pages/Business";
import AdminDashboard from "./pages/AdminDashboard";
import ProviderDashboard from "./pages/ProviderDashboard";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <AppModeProvider>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <CustomCursor />
        <BrowserRouter>
          <AuthProvider>
            <BookingProvider>
              <div className="flex flex-col min-h-screen relative">
                <Navbar />
                <FloatingControls />
                <main className="flex-1">
                  <Routes>
                    <Route 
                      path="/" 
                      element={
                        <ProtectedRoute requiredRole="passenger">
                          <Home />
                        </ProtectedRoute>
                      } 
                    />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute requiredRole="passenger">
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requiredRole="admin">
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/provider"
                      element={
                        <ProtectedRoute requiredRole="provider">
                          <ProviderDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/booking" element={<Booking />} />
                    <Route path="/about" element={<ProtectedRoute><About /></ProtectedRoute>} />
                    <Route path="/drive" element={<ProtectedRoute><Drive /></ProtectedRoute>} />
                    <Route path="/business" element={<ProtectedRoute><Business /></ProtectedRoute>} />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </main>
                <Footer />
              </div>
            </BookingProvider>
          </AuthProvider>
        </BrowserRouter>
        </TooltipProvider>
        </AppModeProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
