"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";

const SettingsPage = () => {
  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Settings</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Adjust your application preferences here.
      </p>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Theme</CardTitle>
            <CardDescription>Change the application's visual theme.</CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeToggle />
          </CardContent>
        </Card>
        {/* Future settings cards can be added here */}
      </div>
    </div>
  );
};

export default SettingsPage;