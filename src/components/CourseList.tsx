"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input"; // Import Input component
import { Trash2, Pencil, Plus, Minus } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "./AuthContext";
import EditCourseDialog from "./EditCourseDialog";

interface Course {
  id: string;
  name: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  requiredWeeklySlots: number; // New field
  priorityWeight: number; // New field
  createdAt: Date;
}

interface ItemMap {
  [id: string]: string;
}

const CourseList = () => {
  const { role, enrolledCourses, toggleEnrollment } = useAuth();
  const [allCourses, setAllCourses] = useState<Course[]>([]); // Store all courses
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]); // Store filtered courses
  const [searchTerm, setSearchTerm] = useState(""); // State for search input
  const [subjectsMap, setSubjectsMap] = useState<ItemMap>({});
  const [teachersMap, setTeachersMap] = useState<ItemMap>({});
  const [classroomsMap, setClassroomsMap] = useState<ItemMap>({});
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [loadingEnroll, setLoadingEnroll] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    const unsubscribeCourses = onSnapshot(query(collection(db, "courses"), orderBy("createdAt", "desc")), (snapshot) => {
      const coursesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Course[];
      setAllCourses(coursesData);
    }, (error) => {
      console.error("Error fetching courses: ", error);
      showError("Failed to load courses.");
    });

    const unsubscribeSubjects = onSnapshot(collection(db, "subjects"), (snapshot) => {
      const map: ItemMap = {};
      snapshot.docs.forEach((doc) => (map[doc.id] = doc.data().name));
      setSubjectsMap(map);
    });

    const unsubscribeTeachers = onSnapshot(collection(db, "teachers"), (snapshot) => {
      const map: ItemMap = {};
      snapshot.docs.forEach((doc) => (map[doc.id] = doc.data().name));
      setTeachersMap(map);
    });

    const unsubscribeClassrooms = onSnapshot(collection(db, "classrooms"), (snapshot) => {
      const map: ItemMap = {};
      snapshot.docs.forEach((doc) => (map[doc.id] = doc.data().name));
      setClassroomsMap(map);
    });

    return () => {
      unsubscribeCourses();
      unsubscribeSubjects();
      unsubscribeTeachers();
      unsubscribeClassrooms();
    };
  }, []);

  // Effect to filter courses whenever allCourses or searchTerm changes
  useEffect(() => {
    const lowercasedSearchTerm = searchTerm.toLowerCase();
    const filtered = allCourses.filter(course =>
      course.name.toLowerCase().includes(lowercasedSearchTerm) ||
      (subjectsMap[course.subjectId]?.toLowerCase().includes(lowercasedSearchTerm)) ||
      (teachersMap[course.teacherId]?.toLowerCase().includes(lowercasedSearchTerm)) ||
      (classroomsMap[course.classroomId]?.toLowerCase().includes(lowercasedSearchTerm))
    );
    setFilteredCourses(filtered);
  }, [allCourses, searchTerm, subjectsMap, teachersMap, classroomsMap]);

  const handleDeleteCourse = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteDoc(doc(db, "courses", id));
      showSuccess("Course deleted successfully!");
    } catch (error) {
      console.error("Error deleting course: ", error);
      showError("Failed to delete course.");
    } finally {
      setLoadingDelete(null);
    }
  };

  const handleEditClick = (course: Course) => {
    setSelectedCourse(course);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedCourse(null);
  };

  const handleToggleEnrollment = async (courseId: string) => {
    setLoadingEnroll(courseId);
    await toggleEnrollment(courseId);
    setLoadingEnroll(null);
  };

  return (
    <CardContent className="mt-4 rounded-md border p-4">
      <div className="mb-4">
        <Input
          placeholder="Search courses by name, subject, teacher, or classroom..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      {filteredCourses.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No courses found.</p>
      ) : (
        <ul className="space-y-2">
          {filteredCourses.map((course) => {
            const isEnrolled = enrolledCourses.includes(course.id);
            return (
              <li
                key={course.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800"
              >
                <div className="flex-1 text-gray-800 dark:text-gray-200 mb-2 sm:mb-0">
                  <p className="font-semibold">{course.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {subjectsMap[course.subjectId] || "Unknown Subject"} by {teachersMap[course.teacherId] || "Unknown Teacher"} in {classroomsMap[course.classroomId] || "Unknown Classroom"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    {course.dayOfWeek}, {course.startTime} - {course.endTime}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    Slots: {course.requiredWeeklySlots}, Priority: {course.priorityWeight}
                  </p>
                </div>
                <div className="flex space-x-2">
                  {role === "user" && (
                    <Button
                      variant={isEnrolled ? "secondary" : "default"}
                      size="icon"
                      onClick={() => handleToggleEnrollment(course.id)}
                      disabled={loadingEnroll === course.id}
                    >
                      {loadingEnroll === course.id ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      ) : isEnrolled ? (
                        <Minus className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  {role === "admin" && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEditClick(course)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => handleDeleteCourse(course.id)}
                        disabled={loadingDelete === course.id}
                      >
                        {loadingDelete === course.id ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <EditCourseDialog
        isOpen={isEditDialogOpen}
        onClose={handleCloseEditDialog}
        course={selectedCourse}
      />
    </CardContent>
  );
};

export default CourseList;