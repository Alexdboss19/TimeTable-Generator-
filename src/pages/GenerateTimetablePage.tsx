"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, onSnapshot, query, orderBy, doc, getDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/AuthContext";
import {
  generateTimetable,
  daysOfWeek,
  timeSlots,
  GeneratedTimetableResult,
  TimetableCell,
  Course,
  UserCoursePreferences,
  TimetableConfig, // Import new interface
} from "@/utils/timetableGenerator";

// Define interfaces for data types (already defined in timetableGenerator.ts, but keeping for clarity if needed elsewhere)
interface Item {
  id: string;
  name: string;
}

interface SavedTimetable extends GeneratedTimetableResult {
  id: string;
  generatedAt: Date;
  generatedBy: {
    uid: string;
    displayName: string | null;
    email: string | null;
  };
}

const GenerateTimetablePage = () => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Item[]>([]);
  const [classrooms, setClassrooms] = useState<Item[]>([]);
  const [subjects, setSubjects] = useState<Item[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [allUsersPreferences, setAllUsersPreferences] = useState<UserCoursePreferences>({});
  const [timetableConfig, setTimetableConfig] = useState<TimetableConfig | null>(null); // New state for timetable config
  const [loadingData, setLoadingData] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatedTimetable, setGeneratedTimetable] = useState<GeneratedTimetableResult | null>(null);
  const [savedTimetables, setSavedTimetables] = useState<SavedTimetable[]>([]);
  const [selectedSavedTimetable, setSelectedSavedTimetable] = useState<SavedTimetable | null>(null);
  const [savingTimetable, setSavingTimetable] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      try {
        const [teachersSnap, classroomsSnap, subjectsSnap, coursesSnap, usersSnap, configSnap] = await Promise.all([
          getDocs(collection(db, "teachers")),
          getDocs(collection(db, "classrooms")),
          getDocs(collection(db, "subjects")),
          getDocs(collection(db, "courses")),
          getDocs(collection(db, "users")),
          getDoc(doc(db, "config", "timetable")), // Fetch timetable config
        ]);

        setTeachers(teachersSnap.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
        setClassrooms(classroomsSnap.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
        setSubjects(subjectsSnap.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
        setCourses(
          coursesSnap.docs.map((doc) => ({
            id: doc.id,
            name: doc.data().name,
            subjectId: doc.data().subjectId,
            teacherId: doc.data().teacherId,
            classroomId: doc.data().classroomId,
            dayOfWeek: doc.data().dayOfWeek, // These are now initial suggestions
            startTime: doc.data().startTime, // These are now initial suggestions
            endTime: doc.data().endTime, // These are now initial suggestions
            requiredWeeklySlots: doc.data().requiredWeeklySlots || 1,
            priorityWeight: doc.data().priorityWeight || 5,
          }))
        );

        const preferences: UserCoursePreferences = {};
        usersSnap.docs.forEach(userDoc => {
          const userData = userDoc.data();
          if (userData.coursePreferences) {
            preferences[userDoc.id] = userData.coursePreferences;
          }
        });
        setAllUsersPreferences(preferences);

        if (configSnap.exists()) {
          setTimetableConfig(configSnap.data() as TimetableConfig);
        } else {
          // Set a default config if none exists
          setTimetableConfig({
            numberOfDailySlots: 8,
            slotDurationMinutes: 45,
            nonTeachingSlots: [],
          });
        }

        showSuccess("All data loaded successfully for timetable generation.");
      } catch (error) {
        console.error("Error fetching data for timetable generation: ", error);
        showError("Failed to load all necessary data.");
      } finally {
        setLoadingData(false);
      }
    };

    fetchData();

    // Subscribe to saved timetables
    const unsubscribeSavedTimetables = onSnapshot(query(collection(db, "generatedTimetables"), orderBy("generatedAt", "desc")), (snapshot) => {
      const timetablesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        generatedAt: doc.data().generatedAt.toDate(),
      })) as SavedTimetable[];
      setSavedTimetables(timetablesData);
    }, (error) => {
      console.error("Error fetching saved timetables: ", error);
      showError("Failed to load saved timetables.");
    });

    return () => {
      unsubscribeSavedTimetables();
    };
  }, []);

  const handleGenerateTimetable = async () => {
    if (!timetableConfig) {
      showError("Timetable configuration not loaded. Cannot generate timetable.");
      return;
    }

    setGenerating(true);
    setGeneratedTimetable(null);
    setSelectedSavedTimetable(null);
    try {
      showSuccess("Timetable generation initiated.");
      const result = await generateTimetable(teachers, classrooms, subjects, courses, allUsersPreferences, timetableConfig);
      setGeneratedTimetable(result);

      if (result.conflictsFound || result.preferenceViolations.length > 0) {
        showError("Timetable generated with issues. Please review conflicts and preference violations below.");
      } else {
        showSuccess("Timetable generated successfully with no conflicts or preference violations!");
      }
    } catch (error) {
      console.error("Error generating timetable: ", error);
      showError("Failed to generate timetable.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveTimetable = async () => {
    if (!generatedTimetable || !user) {
      showError("No timetable to save or user not logged in.");
      return;
    }

    setSavingTimetable(true);
    try {
      await addDoc(collection(db, "generatedTimetables"), {
        ...generatedTimetable,
        generatedAt: new Date(),
        generatedBy: {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
        },
      });
      showSuccess("Timetable saved successfully!");
      setGeneratedTimetable(null);
    } catch (error) {
      console.error("Error saving timetable: ", error);
      showError("Failed to save timetable.");
    } finally {
      setSavingTimetable(false);
    }
  };

  const displayTimetable = selectedSavedTimetable || generatedTimetable;

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Generate Timetable</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Click the button below to generate a new school timetable based on the data you've entered.
      </p>

      <Card className="w-full max-w-2xl mx-auto mb-8">
        <CardHeader className="text-center">
          <CardTitle>Timetable Generation</CardTitle>
          <CardDescription>Initiate the process to create a new timetable.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <Button onClick={handleGenerateTimetable} className="w-full max-w-xs" disabled={loadingData || generating || !timetableConfig}>
            {generating ? "Generating..." : "Generate Timetable"}
          </Button>
          {generatedTimetable && (
            <Button onClick={handleSaveTimetable} className="w-full max-w-xs" disabled={savingTimetable}>
              {savingTimetable ? "Saving..." : "Save Timetable"}
            </Button>
          )}
        </CardContent>
      </Card>

      {displayTimetable && (
        <div className="mt-8">
          <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {selectedSavedTimetable ? `Viewing Saved Timetable from ${selectedSavedTimetable.generatedAt.toLocaleDateString()} ${selectedSavedTimetable.generatedAt.toLocaleTimeString()}` : "Generated Timetable"}
          </h3>

          {(displayTimetable.conflictsFound || displayTimetable.preferenceViolations.length > 0) && (
            <Card className="mb-6 border-red-500 dark:border-red-700 bg-red-50 dark:bg-red-950">
              <CardHeader>
                <CardTitle className="text-red-700 dark:text-red-300">Issues Detected!</CardTitle>
                <CardDescription className="text-red-600 dark:text-red-400">
                  The following issues were found in the generated timetable:
                </CardDescription>
              </CardHeader>
              <CardContent>
                {displayTimetable.conflictsFound && (
                  <div className="mb-4">
                    <h4 className="font-semibold text-red-700 dark:text-red-300">Conflicts:</h4>
                    <ul className="list-disc list-inside text-red-800 dark:text-red-200">
                      {displayTimetable.conflictDetails.map((conflict, index) => (
                        <li key={`conflict-${index}`}>{conflict}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {displayTimetable.preferenceViolations.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-orange-700 dark:text-orange-300">Preference Violations:</h4>
                    <ul className="list-disc list-inside text-orange-800 dark:text-orange-200">
                      {displayTimetable.preferenceViolations.map((violation, index) => (
                        <li key={`violation-${index}`}>{violation}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="mb-4 flex items-center space-x-4 text-sm text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Legend:</span>
            <div className="flex items-center">
              <span className="h-4 w-4 rounded-sm bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 mr-2"></span>
              <span>Course Scheduled</span>
            </div>
            <div className="flex items-center">
              <span className="h-4 w-4 rounded-sm bg-red-100 dark:bg-red-900 border border-red-300 dark:border-700 mr-2"></span>
              <span>Conflict</span>
            </div>
            <div className="flex items-center">
              <span className="h-4 w-4 rounded-sm bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 mr-2"></span>
              <span>Empty Slot</span>
            </div>
          </div>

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
                        const cell: TimetableCell = displayTimetable.grid[day]?.[time];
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
                                <p className="text-xs text-gray-600 dark:text-gray-400">
                                  Slots: {course.requiredWeeklySlots}, Priority: {course.priorityWeight}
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
                              <div className="p-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600">
                                -
                              </div>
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
      )}

      <Card className="w-full max-w-2xl mx-auto mt-8">
        <CardHeader>
          <CardTitle>Past Generated Timetables</CardTitle>
          <CardDescription>Select a previously generated timetable to view its details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {savedTimetables.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-gray-400">No timetables saved yet.</p>
          ) : (
            <ul className="space-y-2">
              {savedTimetables.map((st) => (
                <li
                  key={st.id}
                  className="flex items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => {
                    setSelectedSavedTimetable(st);
                    setGeneratedTimetable(null);
                  }}
                >
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">
                      Generated on {st.generatedAt.toLocaleDateString()} at {st.generatedAt.toLocaleTimeString()}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      By: {st.generatedBy.displayName || st.generatedBy.email}
                    </p>
                  </div>
                  {st.conflictsFound || st.preferenceViolations.length > 0 ? (
                    <span className="text-sm text-red-600 dark:text-red-400 font-medium">Issues: Yes</span>
                  ) : (
                    <span className="text-sm text-green-600 dark:text-green-400 font-medium">Issues: No</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="w-full max-w-2xl mx-auto mt-8">
        <CardHeader>
          <CardTitle>Data for Generation</CardTitle>
          <CardDescription>Review the data that will be used to generate the timetable.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {loadingData ? (
            <p className="text-center text-gray-500 dark:text-gray-400">Loading data...</p>
          ) : (
            <>
              <div>
                <h3 className="font-semibold text-lg mb-2">Teachers ({teachers.length})</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                  {teachers.map((t) => <li key={t.id}>{t.name}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Classrooms ({classrooms.length})</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                  {classrooms.map((c) => <li key={c.id}>{c.name}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Subjects ({subjects.length})</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                  {subjects.map((s) => <li key={s.id}>{s.name}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Courses ({courses.length})</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                  {courses.map((c) => <li key={c.id}>{c.name} (Slots: {c.requiredWeeklySlots}, Priority: {c.priorityWeight})</li>)}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">User Preferences (for {Object.keys(allUsersPreferences).length} users)</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                  {Object.entries(allUsersPreferences).map(([userId, prefs]) => (
                    <li key={userId}>User {userId} has preferences for {Object.keys(prefs).length} courses.</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">Timetable Configuration</h3>
                {timetableConfig ? (
                  <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300">
                    <li>Daily Slots: {timetableConfig.numberOfDailySlots}</li>
                    <li>Slot Duration: {timetableConfig.slotDurationMinutes} minutes</li>
                    <li>Non-Teaching Slots: {timetableConfig.nonTeachingSlots.length}</li>
                    {timetableConfig.nonTeachingSlots.map((nts, index) => (
                      <li key={index} className="ml-4">- {nts.label} ({nts.day}, {nts.startTime}-{nts.endTime})</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No timetable configuration loaded.</p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default GenerateTimetablePage;