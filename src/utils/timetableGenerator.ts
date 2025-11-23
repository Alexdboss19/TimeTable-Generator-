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
  requiredWeeklySlots: number; // New field
  priorityWeight: number; // New field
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

export interface PreferredSlot {
  day: string;
  time: string;
}

// This maps userId -> courseId -> array of preferred slots for that course
export interface UserCoursePreferences {
  [userId: string]: {
    [courseId: string]: PreferredSlot[];
  };
}

export interface GeneratedTimetableResult {
  grid: TimetableGrid;
  conflictsFound: boolean;
  conflictDetails: string[];
  preferenceViolations: string[]; // New field to report preference mismatches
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

export const generateTimetable = async (
  teachersData: Item[],
  classroomsData: Item[],
  subjectsData: Item[],
  coursesData: Course[],
  allUsersCoursePreferences: UserCoursePreferences // New argument
): Promise<GeneratedTimetableResult> => {

  const teachersMap: { [id: string]: string } = {};
  teachersData.forEach((item) => (teachersMap[item.id] = item.name));

  const classroomsMap: { [id: string]: string } = {};
  classroomsData.forEach((item) => (classroomsMap[item.id] = item.name));

  const subjectsMap: { [id: string]: string } = {};
  subjectsData.forEach((item) => (subjectsMap[item.id] = item.name));

  const courses: Course[] = coursesData;

  const timetableGrid: TimetableGrid = {};
  daysOfWeek.forEach(day => {
    timetableGrid[day] = {};
    timeSlots.forEach(time => {
      timetableGrid[day][time] = { course: null, conflicts: [] };
    });
  });

  let conflictsFound = false;
  const conflictDetails: string[] = [];
  const preferenceViolations: string[] = []; // Initialize new array for preference violations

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

      // --- New: Check for preference violations ---
      Object.entries(allUsersCoursePreferences).forEach(([userId, userPrefs]) => {
        const courseSpecificPrefs = userPrefs[course.id];
        if (courseSpecificPrefs && courseSpecificPrefs.length > 0) {
          const isPreferredSlot = courseSpecificPrefs.some(
            (pref) => pref.day === dayOfWeek && pref.time === slot
          );

          if (!isPreferredSlot) {
            // We need to get the user's name/email for a more informative message.
            // For now, we'll use the userId.
            preferenceViolations.push(
              `Course "${name}" is scheduled on ${dayOfWeek} at ${slot}, which is not a preferred slot for user ${userId}.`
            );
          }
        }
      });
      // --- End preference violation check ---
    });
  });

  return {
    grid: timetableGrid,
    conflictsFound,
    conflictDetails,
    preferenceViolations, // Return new array
  };
};

export { daysOfWeek, timeSlots };