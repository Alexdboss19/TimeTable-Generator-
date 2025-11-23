// src/pages/Index.tsx
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useAuth } from "@/components/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Index = () => {
  const { user, role } = useAuth();

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
      <div className="w-full max-w-4xl text-center">
        <h1 className="mb-6 text-4xl font-bold text-gray-900 dark:text-gray-100">
          Welcome to the Timetable Generator, {user?.displayName || "User"}!
        </h1>
        <p className="mb-8 text-xl text-gray-700 dark:text-gray-300">
          Your role: <span className="font-semibold capitalize">{role}</span>
        </p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {role === "admin" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Manage Data</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-400">Add, edit, or delete teachers, classrooms, and subjects.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Generate Timetable</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-400">Run the algorithm to create a new school timetable.</p>
                </CardContent>
              </Card>
            </>
          )}
          {role === "user" && (
            <Card>
              <CardHeader>
                <CardTitle>View My Timetable</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">See your personalized weekly schedule.</p>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-400">Adjust application preferences.</p>
            </CardContent>
          </Card>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;