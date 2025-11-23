"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { showError } from "@/utils/toast";
import { useAuth } from "@/components/AuthContext";
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook

interface Course {
  id: string;
  name: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  createdAt: Date;
}

interface ItemMap {
  [id: string]: string;
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

const ViewMyTimetablePage = () => {
  const { enrolledCourses } = useAuth();
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook

  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const subjectsMap: ItemMap = {};
  staticData?.subjects.forEach((item) => (subjectsMap[item.id] = item.name));
  const teachersMap: ItemMap = {};
  staticData?.teachers.forEach((item) => (teachersMap[item.id] = item.name));
  const classroomsMap: ItemMap = {};
  staticData?.classrooms.forEach((item) => (classroomsMap[item.id] = item.name));

  useEffect(() => {
    const unsubscribeCourses = onSnapshot(query(collection(db, "courses"), orderBy("startTime")), (snapshot) => {
      const coursesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Course[];
      setAllCourses(coursesData);
      setLoadingCourses(false);
    }, (error) => {
      console.error("Error fetching courses: ", error);
      showError("Failed to load courses for timetable.");
      setLoadingCourses(false);
    });

    return () => {
      unsubscribeCourses();
    };
  }, []);

  const coursesToDisplay = allCourses.filter(course => enrolledCourses.includes(course.id));

  const getCourseAtTime = (day: string, time: string) => {
    return coursesToDisplay.find(
      (course) => course.dayOfWeek === day && course.startTime === time
    );
  };

  if (loadingStaticData || loadingCourses) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading timetable...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">My Timetable</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Here's your personalized weekly schedule based on your enrolled courses.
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
                    const course = getCourseAtTime(day, time);
                    return (
                      <td key={`${day}-${time}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {course ? (
                          <div className="bg-blue-50 dark:bg-blue-900 p-2 rounded-md border border-blue-200 dark:border-blue-700">
                            <p className="font-semibold text-blue-800 dark:text-blue-200">{course.name}</p>
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                              {subjectsMap[course.subjectId] || "N/A"}
                            </p>
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                              {teachersMap[course.teacherId] || "N/A"}
                            </p>
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                              {classroomsMap[course.classroomId] || "N/A"}
                            </p>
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