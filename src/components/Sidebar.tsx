// src/components/Sidebar.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Home, Users, Book, CalendarDays, Settings, LogOut, UserCog, Clock, ListChecks, Grid3X3, User, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthContext";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface SidebarProps {
  className?: string;
}

const Sidebar = ({ className }: SidebarProps) => {
  const { logout, role } = useAuth();

  const navItems = [
    {
      name: "Dashboard",
      icon: Home,
      path: "/",
      roles: ["admin", "teacher", "student", "user"],
    },
    {
      name: "Admin Dashboard",
      icon: UserCog,
      path: "/admin-dashboard",
      roles: ["admin"],
    },
    {
      name: "Timetable Grid",
      icon: Grid3X3,
      path: "/timetable-grid",
      roles: ["admin"],
    },
    {
      name: "My Timetable",
      icon: CalendarDays,
      path: "/teacher-dashboard",
      roles: ["teacher"],
    },
    {
      name: "My Class Schedule",
      icon: GraduationCap,
      path: "/student-dashboard",
      roles: ["student"],
    },
    {
      name: "Manage Data",
      icon: Users,
      path: "/manage-data",
      roles: ["admin"],
    },
    {
      name: "Generate Timetable",
      icon: CalendarDays,
      path: "/generate-timetable",
      roles: ["admin"],
    },
    {
      name: "View My Timetable",
      icon: Book,
      path: "/view-my-timetable",
      roles: ["user", "teacher", "student"],
    },
    {
      name: "Course Preferences",
      icon: ListChecks,
      path: "/course-preferences",
      roles: ["user"],
    },
    {
      name: "User Management",
      icon: UserCog,
      path: "/manage-users",
      roles: ["admin"],
    },
    {
      name: "Timetable Settings",
      icon: Clock,
      path: "/timetable-settings",
      roles: ["admin"],
    },
    {
      name: "Settings",
      icon: Settings,
      path: "/settings",
      roles: ["admin", "teacher", "student", "user"],
    },
  ];

  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between border-r bg-sidebar p-4 dark:bg-sidebar-background",
        className
      )}
    >
      <div className="space-y-4">
        <h2 className="mb-6 text-2xl font-bold text-sidebar-primary dark:text-sidebar-primary-foreground">
          Timetable Gen
        </h2>
        <nav className="grid gap-2">
          {navItems
            .filter((item) => item.roles.includes(role || "user"))
            .map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:text-sidebar-foreground dark:hover:bg-sidebar-accent dark:hover:text-sidebar-accent-foreground"
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
        </nav>
      </div>
      <div className="mt-auto">
        <Separator className="my-4 bg-sidebar-border dark:bg-sidebar-border" />
        <Button
          onClick={logout}
          className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:text-sidebar-foreground dark:hover:bg-sidebar-accent dark:hover:text-sidebar-accent-foreground"
          variant="ghost"
        >
          <LogOut className="mr-3 h-5 w-5" />
          Logout
        </Button>
      </div>
    </div>
  );
};

export default Sidebar;