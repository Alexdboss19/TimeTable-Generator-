// src/App.tsx
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import { AuthProvider } from "./components/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute allowedRoles={["admin", "user"]}>
                  <Layout>
                    <Index />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage-data"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    {/* Placeholder for Manage Data Page */}
                    <div className="p-4">
                      <h2 className="text-3xl font-bold">Manage Data</h2>
                      <p className="text-gray-600">This page will allow admins to add/edit/delete teachers, classrooms, and subjects.</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/generate-timetable"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    {/* Placeholder for Generate Timetable Page */}
                    <div className="p-4">
                      <h2 className="text-3xl font-bold">Generate Timetable</h2>
                      <p className="text-gray-600">This page will house the algorithmic timetable generation.</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/view-my-timetable"
              element={
                <ProtectedRoute allowedRoles={["user"]}>
                  <Layout>
                    {/* Placeholder for View My Timetable Page */}
                    <div className="p-4">
                      <h2 className="text-3xl font-bold">My Timetable</h2>
                      <p className="text-gray-600">This page will show the user's personalized timetable.</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={["admin", "user"]}>
                  <Layout>
                    {/* Placeholder for Settings Page */}
                    <div className="p-4">
                      <h2 className="text-3xl font-bold">Settings</h2>
                      <p className="text-gray-600">User and application settings will go here.</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;