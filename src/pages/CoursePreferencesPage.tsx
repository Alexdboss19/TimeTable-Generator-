"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/AuthContext";
import { Course } from "@/utils/timetableGenerator"; // Re-using Course interface
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook
import { daysOfWeek, timeSlots } from "@/lib/constants"; // Import from constants
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import { AlertCircle } from "lucide-react"; // Import AlertCircle icon

interface PreferredSlot {
  day: string;
  time: string;
}

const CoursePreferencesPage = () => {
  const { user, role, enrolledCourses, coursePreferences, updateCoursePreferences, loading: authLoading } = useAuth();
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook

  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  useEffect(() => {
    if (role !== "user") {
      setLoadingCourses(false);
      return;
    }

    const unsubscribeCourses = onSnapshot(query(collection(db, "courses"), orderBy("name")), (snapshot) => {
      const coursesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Course[];
      setAllCourses(coursesData);
      setLoadingCourses(false);
    }, (error) => {
      console.error("Error fetching courses: ", error);
      showError("Failed to load courses.");
      setLoadingCourses(false);
    });

    return () => unsubscribeCourses();
  }, [role]);

  useEffect(() => {
    validatePreferences();
  }, [coursePreferences, enrolledCourses, allCourses]);

  const validatePreferences = () => {
    const errors: string[] = [];
    const enrolledCourseDetails = allCourses.filter(course => enrolledCourses.includes(course.id));
    const selectedSlotsMap: { [day: string]: { [time: string]: string[] } } = {}; // To detect self-conflicts

    enrolledCourseDetails.forEach(course => {
      const currentPrefs = coursePreferences[course.id] || [];
      
      // 1. Check required number of slots
      if (currentPrefs.length !== course.requiredWeeklySlots) {
        errors.push(
          `Course "${course.name}": You must select exactly ${course.requiredWeeklySlots} preferred slots. Currently selected: ${currentPrefs.length}.`
        );
      }

      // 2. Check for self-conflicts
      currentPrefs.forEach(slot => {
        if (!selectedSlotsMap[slot.day]) {
          selectedSlotsMap[slot.day] = {};
        }
        if (!selectedSlotsMap[slot.day][slot.time]) {
          selectedSlotsMap[slot.day][slot.time] = [];
        }
        selectedSlotsMap[slot.day][slot.time].push(course.name);
      });
    });

    // After populating selectedSlotsMap, check for conflicts
    Object.values(selectedSlotsMap).forEach(daySlots => {
      Object.values(daySlots).forEach(coursesInSlot => {
        if (coursesInSlot.length > 1) {
          errors.push(
            `Conflict: You have selected "${coursesInSlot.join(" and ")}" for the same time slot.`
          );
        }
      });
    });

    setValidationErrors(errors);
  };

  const handleSlotToggle = (courseId: string, day: string, time: string) => {
    const currentPrefs = coursePreferences[courseId] || [];
    const slot: PreferredSlot = { day, time };
    const isSelected = currentPrefs.some(
      (p) => p.day === slot.day && p.time === slot.time
    );

    let newPrefs: PreferredSlot[];
    if (isSelected) {
      newPrefs = currentPrefs.filter(
        (p) => !(p.day === slot.day && p.time === slot.time)
      );
    } else {
      newPrefs = [...currentPrefs, slot];
    }
    
    updateCoursePreferences(courseId, newPrefs);
  };

  const getEnrolledCourseDetails = () => {
    return allCourses.filter(course => enrolledCourses.includes(course.id));
  };

  if (authLoading || loadingCourses || loadingStaticData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading course preferences...</p>
      </div>
    );
  }

  if (role !== "user") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-red-600 dark:text-red-400">Access Denied: Only students can manage course preferences.</p>
      </div>
    );
  }

  const enrolledCourseDetails = getEnrolledCourseDetails();

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">My Course Preferences</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Select your preferred time slots for each of your enrolled courses.
      </p>

      {validationErrors.length > 0 && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Please resolve the following issues:</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside">
              {validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {enrolledCourseDetails.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-gray-500 dark:text-gray-400">
            You are not enrolled in any courses yet. Please enroll in courses from the "Manage Data" section (if admin) or wait for an admin to assign you.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {enrolledCourseDetails.map((course) => (
            <Card key={course.id}>
              <CardHeader>
                <CardTitle>{course.name}</CardTitle>
                <CardDescription>
                  Required Weekly Slots: {course.requiredWeeklySlots} | Priority: {course.priorityWeight}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                  Select the time slots you are available or prefer for this course.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {daysOfWeek.map((day) => (
                    <div key={day} className="border rounded-md p-3 bg-gray-50 dark:bg-gray-800">
                      <h4 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">{day}</h4>
                      <div className="grid gap-2">
                        {timeSlots.map((time) => {
                          const isSelected = (coursePreferences[course.id] || []).some(
                            (p) => p.day === day && p.time === time
                          );
                          return (
                            <div key={`${day}-${time}`} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${course.id}-${day}-${time}`}
                                checked={isSelected}
                                onCheckedChange={() => handleSlotToggle(course.id, day, time)}
                              />
                              <Label htmlFor={`${course.id}-${day}-${time}`} className="text-sm font-normal">
                                {time}
                              </Label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default CoursePreferencesPage;