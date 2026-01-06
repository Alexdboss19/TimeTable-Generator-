// src/pages/Index.tsx
import React, { useEffect, useState } from "react";
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useAuth } from "@/components/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { GeneratedTimetableResult, ScheduledCourse } from "@/utils/timetableGenerator";
import { daysOfWeek, timeSlots } from "@/lib/constants";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { WifiOff, Calendar, Users, BookOpen, User, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  const { user, role, enrolledCourses, loading: authLoading, isOnline } = useAuth();
  const [todayClasses, setTodayClasses] = useState<ScheduledCourse[]>([]);
  const [loadingTimetable, setLoadingTimetable] = useState(true);

  useEffect(() => {
    if (role !== "user" || authLoading) {
      setLoadingTimetable(false);
      return;
    }

    const fetchLatestTimetable = () => {
      setLoadingTimetable(true);
      const q = query(collection(db, "generatedTimetables"), orderBy("generatedAt", "desc"), limit(1));
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          if (!snapshot.empty) {
            const latestTimetable = snapshot.docs[0].data() as GeneratedTimetableResult;
            processTimetableForToday(latestTimetable);
          } else {
            setTodayClasses([]);
            if (isOnline) {
              showError("No timetable has been generated yet. Please ask an administrator to generate one.");
            }
          }
          setLoadingTimetable(false);
        },
        (error) => {
          console.error("Error fetching latest timetable: ", error);
          if (error.code === 'unavailable') {
            showError("Unable to load timetable. Please check your connection and try again.");
          } else if (isOnline) {
            showError("Failed to load the latest timetable.");
          }
          setLoadingTimetable(false);
        }
      );

      return () => unsubscribe();
    };

    fetchLatestTimetable();
  }, [role, enrolledCourses, authLoading, isOnline]);

  const processTimetableForToday = (latestTimetable: GeneratedTimetableResult) => {
    const today = new Date();
    const currentDayIndex = today.getDay(); // 0 for Sunday, 1 for Monday, etc.
    const currentDayName = daysOfWeek[currentDayIndex - 1]; // Adjust for 0-indexed array and Sunday start

    if (!currentDayName || !latestTimetable.grid[currentDayName]) {
      setTodayClasses([]);
      return;
    }

    const classesForToday: ScheduledCourse[] = [];
    const currentTime = today.getHours() * 60 + today.getMinutes(); // Current time in minutes

    Object.entries(latestTimetable.grid[currentDayName]).forEach(([timeSlot, cell]) => {
      if (cell.course && enrolledCourses.includes(cell.course.id)) {
        classesForToday.push(cell.course);
      }
    });

    // Sort classes by scheduled time
    classesForToday.sort((a, b) => {
      const [aHour, aMinute] = a.scheduledTime.split(':').map(Number);
      const [bHour, bMinute] = b.scheduledTime.split(':').map(Number);
      return (aHour * 60 + aMinute) - (bHour * 60 + bMinute);
    });

    setTodayClasses(classesForToday);

    // Find and show next upcoming class as a toast
    const nextClass = classesForToday.find(course => {
      const [classHour, classMinute] = course.scheduledTime.split(':').map(Number);
      const classTimeInMinutes = classHour * 60 + classMinute;
      return classTimeInMinutes > currentTime;
    });

    if (nextClass) {
      toast.info(`Your next class: ${nextClass.name} with ${nextClass.teacherName} at ${nextClass.scheduledTime} in ${nextClass.classroomName}`);
    } else if (classesForToday.length > 0) {
      toast.info("You have no more classes scheduled for today.");
    } else {
      toast.info("No classes scheduled for you today.");
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading user data...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
      <div className="w-full max-w-4xl text-center">
        <h1 className="mb-6 text-4xl font-bold text-gray-900 dark:text-gray-100">
          Welcome to the Timetable Generator, {user?.displayName || "User"}!
        </h1>
        <p className="mb-8 text-xl text-gray-700 dark:text-gray-300">
          Your role: <span className="font-semibold capitalize">{role}</span>
        </p>

        {!isOnline && (
          <Alert variant="destructive" className="mb-6">
            <WifiOff className="h-4 w-4" />
            <AlertTitle>Offline Mode</AlertTitle>
            <AlertDescription>
              You are currently offline. Some features may be unavailable until you reconnect.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {role === "admin" && (
            <>
              <Link to="/admin-dashboard" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Admin Dashboard
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Manage all system resources and users.</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/timetable-grid" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Timetable Grid
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">View and manage the complete timetable.</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/manage-data" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>Manage Data</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Add, edit, or delete teachers, classrooms, and subjects.</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/generate-timetable" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>Generate Timetable</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Run the algorithm to create a new school timetable.</p>
                  </CardContent>
                </Card>
              </Link>
            </>
          )}

          {role === "teacher" && (
            <>
              <Link to="/teacher-dashboard" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      My Timetable
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">View your personal teaching schedule.</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/settings" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>Settings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Adjust your account preferences.</p>
                  </CardContent>
                </Card>
              </Link>
            </>
          )}

          {role === "student" && (
            <>
              <Link to="/student-dashboard" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5" />
                      My Class Schedule
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">View your class timetable for the week.</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/settings" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>Settings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Adjust your account preferences.</p>
                  </CardContent>
                </Card>
              </Link>
            </>
          )}

          {role === "user" && (
            <>
              <Link to="/view-my-timetable" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>View My Timetable</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">See your personalized weekly schedule.</p>
                  </CardContent>
                </Card>
              </Link>
              <Card>
                <CardHeader>
                  <CardTitle>My Classes Today</CardTitle>
                  <CardDescription>Your schedule for {daysOfWeek[new Date().getDay() - 1] || "today"}</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingTimetable ? (
                    <p className="text-gray-500 dark:text-gray-400">Loading today's classes...</p>
                  ) : todayClasses.length > 0 ? (
                    <ul className="space-y-2 text-left">
                      {todayClasses.map((course) => (
                        <li key={course.id} className="text-gray-700 dark:text-gray-300">
                          <span className="font-semibold">{course.scheduledTime}</span>: {course.name} ({course.teacherName} in {course.classroomName})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500 dark:text-gray-400">No classes scheduled for you today.</p>
                  )}
                </CardContent>
              </Card>
              <Link to="/settings" className="block">
                <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <CardHeader>
                    <CardTitle>Settings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-400">Adjust application preferences.</p>
                  </CardContent>
                </Card>
              </Link>
            </>
          )}

          <Link to="/settings" className="block">
            <Card className="h-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Settings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">Adjust application preferences.</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;