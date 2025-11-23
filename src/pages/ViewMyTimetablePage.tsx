"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore"; // Import limit
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { showError } from "@/utils/toast";
import { useAuth } from "@/components/AuthContext";
import { useStaticData } from "@/hooks/use-static-data";
import {
  GeneratedTimetableResult,
  TimetableCell,
  ScheduledCourse, // Import ScheduledCourse
} from "@/utils/timetableGenerator";
import { daysOfWeek, timeSlots } from "@/lib/constants"; // Import from constants

const ViewMyTimetablePage = () => {
  const { enrolledCourses, loading: authLoading } = useAuth();
  const { staticData, loadingStaticData } = useStaticData();

  const [latestTimetable, setLatestTimetable] = useState<GeneratedTimetableResult | null>(null);
  const [loadingTimetable, setLoadingTimetable] = useState(true);

  useEffect(() => {
    const fetchLatestTimetable = () => {
      setLoadingTimetable(true);
      const q = query(collection(db, "generatedTimetables"), orderBy("generatedAt", "desc"), limit(1));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const data = snapshot.docs[0].data() as GeneratedTimetableResult;
          setLatestTimetable(data);
        } else {
          setLatestTimetable(null);
        }
        setLoadingTimetable(false);
      }, (error) => {
        console.error("Error fetching latest timetable: ", error);
        showError("Failed to load the latest timetable.");
        setLoadingTimetable(false);
      });
      return () => unsubscribe();
    };

    fetchLatestTimetable();
  }, []);

  if (authLoading || loadingStaticData || loadingTimetable) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading your timetable...</p>
      </div>
    );
  }

  if (!latestTimetable || !latestTimetable.grid) {
    return (
      <div className="p-4 text-center">
        <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">My Timetable</h2>
        <p className="text-lg text-gray-700 dark:text-gray-300">
          No timetable has been generated or saved yet. Please ask an administrator to generate one.
        </p>
      </div>
    );
  }

  // Filter the timetable grid to only show courses the user is enrolled in
  const userTimetableGrid: { [day: string]: { [timeSlot: string]: TimetableCell } } = {};
  daysOfWeek.forEach(day => {
    userTimetableGrid[day] = {};
    timeSlots.forEach(time => {
      const cell = latestTimetable.grid[day]?.[time];
      if (cell && cell.course && enrolledCourses.includes(cell.course.id)) {
        userTimetableGrid[day][time] = cell;
      } else {
        userTimetableGrid[day][time] = { course: null, conflicts: [] };
      }
    });
  });

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">My Timetable</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Here's your personalized weekly schedule from the latest generated timetable.
      </p>

      <Card className="overflow-x-auto">
        <CardContent className="p-0">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Time</th>
                {daysOfWeek.map((day) => (
                  <th key={day} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-900 dark:divide-gray-700">
              {timeSlots.map((time) => (
                <tr key={time}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                    {time}
                  </td>
                  {daysOfWeek.map((day) => {
                    const cell: TimetableCell = userTimetableGrid[day]?.[time];
                    const course = cell?.course;
                    const conflicts = cell?.conflicts || [];

                    return (
                      <td key={`${day}-${time}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {course ? (
                          <div className={`p-2 rounded-md border ${conflicts.length > 0 ? 'bg-red-100 dark:bg-red-900 border-red-300 dark:border-700' : 'bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-700'}`}>
                            <p className={`font-semibold ${conflicts.length > 0 ? 'text-red-800 dark:text-red-200' : 'text-blue-800 dark:text-blue-200'}`}>{course.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {course.subjectName}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {course.teacherName}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {course.classroomName}
                            </p>
                            {conflicts.length > 0 && (
                              <div className="mt-1 text-xs text-red-700 dark:text-red-300">
                                <span className="font-medium">Conflicts:</span>
                                <ul className="list-disc list-inside ml-2">
                                  {conflicts.map((c, i) => <li key={i}>{c}</li>)}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-600">-</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};

export default ViewMyTimetablePage;