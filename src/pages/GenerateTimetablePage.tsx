"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";

// Define interfaces for data types
interface Item {
  id: string;
  name: string;
}

interface Course {
  id: string;
  name: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

const GenerateTimetablePage = () => {
  const [teachers, setTeachers] = useState<Item[]>([]);
  const [classrooms, setClassrooms] = useState<Item[]>([]);
  const [subjects, setSubjects] = useState<Item[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      try {
        const [teachersSnap, classroomsSnap, subjectsSnap, coursesSnap] = await Promise.all([
          getDocs(collection(db, "teachers")),
          getDocs(collection(db, "classrooms")),
          getDocs(collection(db, "subjects")),
          getDocs(collection(db, "courses")),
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
            dayOfWeek: doc.data().dayOfWeek,
            startTime: doc.data().startTime,
            endTime: doc.data().endTime,
          }))
        );
        showSuccess("All data loaded successfully for timetable generation.");
      } catch (error) {
        console.error("Error fetching data for timetable generation: ", error);
        showError("Failed to load all necessary data.");
      } finally {
        setLoadingData(false);
      }
    };

    fetchData();
  }, []);

  const handleGenerateTimetable = async () => {
    setGenerating(true);
    showSuccess("Timetable generation initiated (placeholder).");
    // In future steps, the actual timetable generation algorithm will go here.
    // This will involve processing teachers, classrooms, subjects, and courses
    // to create a valid schedule.
    console.log("Generating timetable with the following data:");
    console.log("Teachers:", teachers);
    console.log("Classrooms:", classrooms);
    console.log("Subjects:", subjects);
    console.log("Courses:", courses);

    // Simulate generation time
    await new Promise(resolve => setTimeout(resolve, 2000));

    showSuccess("Timetable generation (placeholder) completed!");
    setGenerating(false);
  };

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
        <CardContent className="flex justify-center">
          <Button onClick={handleGenerateTimetable} className="w-full max-w-xs" disabled={loadingData || generating}>
            {generating ? "Generating..." : "Generate Timetable"}
          </Button>
        </CardContent>
      </Card>

      <Card className="w-full max-w-2xl mx-auto">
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
                  {courses.map((c) => <li key={c.id}>{c.name} (Day: {c.dayOfWeek}, Time: {c.startTime}-{c.endTime})</li>)}
                </ul>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Placeholder for displaying the generated timetable */}
      <div className="mt-8 p-4 border rounded-md bg-gray-50 dark:bg-gray-800 min-h-[200px] flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p>Generated timetable will appear here.</p>
      </div>
    </div>
  );
};

export default GenerateTimetablePage;