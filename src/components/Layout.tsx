// src/components/Layout.tsx
import React, { ReactNode } from "react";
import Sidebar from "./Sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, WifiOff } from "lucide-react";
import { useAuth } from "./AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const isMobile = useIsMobile();
  const { isOnline } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      {!isOnline && (
        <Alert variant="destructive" className="rounded-none border-0 border-b">
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="flex items-center">
            You are currently offline. Some features may be unavailable.
          </AlertDescription>
        </Alert>
      )}
      
      {isMobile ? (
        <>
          <header className="flex h-14 items-center gap-4 border-b bg-background px-4 dark:bg-background">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0 md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col p-0">
                <Sidebar className="border-none" />
              </SheetContent>
            </Sheet>
            <h1 className="text-xl font-bold text-foreground">Timetable Generator</h1>
          </header>
          <main className="flex-1 p-4">{children}</main>
        </>
      ) : (
        <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
          <Sidebar />
          <main className="flex flex-col p-4">{children}</main>
        </div>
      )}
    </div>
  );
};

export default Layout;