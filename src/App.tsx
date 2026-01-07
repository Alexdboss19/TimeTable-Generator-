"use client";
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
import ManageDataPage from "./pages/ManageDataPage";
import GenerateTimetablePage from "./pages/GenerateTimetablePage";
import ViewMyTimetablePage from "./pages/ViewMyTimetablePage";
import SettingsPage from "./pages/SettingsPage";
import UserManagementPage from "./pages/UserManagementPage";
import TimetableSettingsPage from "./pages/TimetableSettingsPage";
import CoursePreferencesPage from "./pages/CoursePreferencesPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import AdminDashboard from "./pages/AdminDashboard";
import TimetableGrid from "./pages/TimetableGrid";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";

const queryClient = new QueryClient();

const App = () => (
  <AuthProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute allowedRoles={["admin", "teacher", "student", "user"]}>
                  <Layout>
                    <Index />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin-dashboard"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <AdminDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/timetable-grid"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <TimetableGrid />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher-dashboard"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <Layout>
                    <TeacherDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student-dashboard"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <Layout>
                    <StudentDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage-data"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <ManageDataPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/generate-timetable"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <GenerateTimetablePage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/view-my-timetable"
              element={
                <ProtectedRoute allowedRoles={["user", "teacher", "student"]}>
                  <Layout>
                    <ViewMyTimetablePage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/course-preferences"
              element={
                <ProtectedRoute allowedRoles={["user"]}>
                  <Layout>
                    <CoursePreferencesPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={["admin", "teacher", "student", "user"]}>
                  <Layout>
                    <SettingsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage-users"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <UserManagementPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/timetable-settings"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Layout>
                    <TimetableSettingsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </AuthProvider>
);

export default App;