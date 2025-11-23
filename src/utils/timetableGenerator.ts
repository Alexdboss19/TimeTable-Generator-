import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

// Define interfaces for data types
interface Item {
  id: string;
  name: string;
}

export interface Course {
  id: string;
  name: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface ScheduledCourse extends Course {
  subjectName: string;
  teacherName: string;
  classroomName: string;
}

export interface TimetableCell {
  course: ScheduledCourse | null;
  conflicts: string[]; // e.g., "Teacher busy", "Classroom busy"
}

export type TimetableGrid = {
  [day: string]: {
    [timeSlot: string]: TimetableCell;
  };
};

export interface GeneratedTimetableResult {
  grid: TimetableGrid;
  conflictsFound: boolean;
  conflictDetails: string[];
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

// Helper to get all 1-hour slots a course occupies
const getOccupiedSlots = (startTime: string, endTime: string, allTimeSlots: string[]): string[] => {
  const startIdx = allTimeSlots.indexOf(startTime);
  const endIdx = allTimeSlots.indexOf(endTime);

  if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) return [];

  const occupied: string[] = [];
  for (let i = startIdx; i < endIdx; i++) {
    occupied.push(allTimeSlots[i]);
  }
  return occupied;
};

export const generateTimetable = async (): Promise<GeneratedTimetableResult> => {
  const [teachersSnap, classroomsSnap, subjectsSnap, coursesSnap] = await Promise.all([
    getDocs(collection(db, "teachers")),
    getDocs(collection(db, "classrooms")),
    getDocs(collection(db, "subjects")),
    getDocs(collection(db, "courses")),
  ]);

  const teachersMap: { [id: string]: string } = {};
  teachersSnap.docs.forEach((doc) => (teachersMap[doc.id] = doc.data().name));

  const classroomsMap: { [id: string]: string } = {};
  classroomsSnap.docs.forEach((doc) => (classroomsMap[doc.id] = doc.data().name));

  const subjectsMap: { [id: string]: string } = {};
  subjectsSnap.docs.forEach((doc) => (subjectsMap[doc.id] = doc.data().name));

  const courses: Course[] = coursesSnap.docs.map((doc) => ({
    id: doc.id,
    name: doc.data().name,
    subjectId: doc.data().subjectId,
    teacherId: doc.data().teacherId,
    classroomId: doc.data().classroomId,
    dayOfWeek: doc.data().dayOfWeek,
    startTime: doc.data().startTime,
    endTime: doc.data().endTime,
  }));

  const timetableGrid: TimetableGrid = {};
  daysOfWeek.forEach(day => {
    timetableGrid[day] = {};
    timeSlots.forEach(time => {
      timetableGrid[day][time] = { course: null, conflicts: [] };
    });
  });

  let conflictsFound = false;
  const conflictDetails: string[] = [];

  // Track occupied resources to detect conflicts
  const teacherAvailability: { [teacherId: string]: { [day: string]: { [timeSlot: string]: string } } } = {};
  const classroomAvailability: { [classroomId: string]: { [day: string]: { [timeSlot: string]: string } } } = {};

  courses.forEach(course => {
    const { id, name, teacherId, classroomId, dayOfWeek, startTime, endTime } = course;

    // --- New validation for course duration ---
    const startIdx = timeSlots.indexOf(startTime);
    const endIdx = timeSlots.indexOf(endTime);

    if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) {
      conflictsFound = true;
      conflictDetails.push(
        `Course "${name}" has an invalid time range (${startTime} - ${endTime}). End time must be after start time and both must be valid slots.`
      );
      return; // Skip this course as it has invalid timing
    }
    // --- End new validation ---

    if (!daysOfWeek.includes(dayOfWeek)) {
      conflictDetails.push(`Course "${name}" has an invalid day of week: ${dayOfWeek}.`);
      conflictsFound = true;
      return;
    }

    const occupiedSlots = getOccupiedSlots(startTime, endTime, timeSlots);

    occupiedSlots.forEach(slot => {
      // Check teacher conflicts
      if (!teacherAvailability[teacherId]) {
        teacherAvailability[teacherId] = {};
      }
      if (!teacherAvailability[teacherId][dayOfWeek]) {
        teacherAvailability[teacherId][dayOfWeek] = {};
      }
      if (teacherAvailability[teacherId][dayOfWeek][slot]) {
        conflictsFound = true;
        conflictDetails.push(
          `Teacher "${teachersMap[teacherId]}" is double-booked on ${dayOfWeek} at ${slot} for courses "${teacherAvailability[teacherId][dayOfWeek][slot]}" and "${name}".`
        );
        timetableGrid[dayOfWeek][slot].conflicts.push(`Teacher "${teachersMap[teacherId]}" is busy.`);
      } else {
        teacherAvailability[teacherId][dayOfWeek][slot] = name;
      }

      // Check classroom conflicts
      if (!classroomAvailability[classroomId]) {
        classroomAvailability[classroomId] = {};
      }
      if (!classroomAvailability[classroomId][dayOfWeek]) {
        classroomAvailability[classroomId][dayOfWeek] = {};
      }
      if (classroomAvailability[classroomId][dayOfWeek][slot]) {
        conflictsFound = true;
        conflictDetails.push(
          `Classroom "${classroomsMap[classroomId]}" is double-booked on ${dayOfWeek} at ${slot} for courses "${classroomAvailability[classroomId][dayOfWeek][slot]}" and "${name}".`
        );
        timetableGrid[dayOfWeek][slot].conflicts.push(`Classroom "${classroomsMap[classroomId]}" is busy.`);
      } else {
        classroomAvailability[classroomId][dayOfWeek][slot] = name;
      }

      // Assign course to the grid if no course is already there
      // If multiple courses are assigned to the same slot (e.g., due to conflicts),
      // we'll just show the first one and list conflicts.
      if (!timetableGrid[dayOfWeek][slot].course) {
        timetableGrid[dayOfWeek][slot].course = {
          ...course,
          subjectName: subjectsMap[course.subjectId] || "N/A",
          teacherName: teachersMap[course.teacherId] || "N/A",
          classroomName: classroomsMap[course.classroomId] || "N/A",
        };
      } else {
        // This means a course was already placed here, and another one is trying to occupy it.
        // This is a conflict, but it's already handled by teacher/classroom checks.
        // We can add a generic "slot occupied" conflict if needed, but resource-specific is better.
      }
    });
  });

  return {
    grid: timetableGrid,
    conflictsFound,
    conflictDetails,
  };
};

export { daysOfWeek, timeSlots };