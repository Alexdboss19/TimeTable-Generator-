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
  dayOfWeek: string; // This will now be a suggestion/initial placement, not a fixed slot
  startTime: string; // This will now be a suggestion/initial placement, not a fixed slot
  endTime: string; // This will now be a suggestion/initial placement, not a fixed slot
  requiredWeeklySlots: number;
  priorityWeight: number;
}

export interface ScheduledCourse extends Course {
  subjectName: string;
  teacherName: string;
  classroomName: string;
  scheduledDay: string; // Actual scheduled day
  scheduledTime: string; // Actual scheduled time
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

export interface TimetableConfig {
  numberOfDailySlots: number;
  slotDurationMinutes: number;
  nonTeachingSlots: {
    day: string;
    startTime: string;
    endTime: string;
    label: string;
  }[];
}

export interface GeneratedTimetableResult {
  grid: TimetableGrid;
  conflictsFound: boolean;
  conflictDetails: string[];
  preferenceViolations: string[];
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
  allUsersCoursePreferences: UserCoursePreferences,
  timetableConfig: TimetableConfig // New argument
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
  const preferenceViolations: string[] = [];

  // Track occupied resources to detect conflicts
  const teacherAvailability: { [teacherId: string]: { [day: string]: { [timeSlot: string]: string } } } = {};
  const classroomAvailability: { [classroomId: string]: { [day: string]: { [timeSlot: string]: string } } } = {};

  // Initialize non-teaching slots
  timetableConfig.nonTeachingSlots.forEach(nts => {
    const occupiedNTSlots = getOccupiedSlots(nts.startTime, nts.endTime, timeSlots);
    occupiedNTSlots.forEach(slot => {
      if (timetableGrid[nts.day] && timetableGrid[nts.day][slot]) {
        timetableGrid[nts.day][slot].conflicts.push(`Non-teaching slot: ${nts.label}`);
      }
    });
  });

  // Sort courses by priority (descending)
  const sortedCourses = [...courses].sort((a, b) => b.priorityWeight - a.priorityWeight);

  sortedCourses.forEach(course => {
    const { id, name, subjectId, teacherId, classroomId, requiredWeeklySlots } = course;
    let slotsScheduled = 0;

    // Try to schedule the course for its required weekly slots
    for (let i = 0; i < requiredWeeklySlots; i++) {
      let slotFound = false;

      // Iterate through days and time slots to find an available slot
      for (const day of daysOfWeek) {
        for (const time of timeSlots) {
          // Check if this slot is a non-teaching slot
          if (timetableGrid[day][time].conflicts.some(c => c.startsWith("Non-teaching slot"))) {
            continue;
          }

          // Check if teacher is available
          const isTeacherBusy = teacherAvailability[teacherId]?.[day]?.[time];
          if (isTeacherBusy) {
            continue;
          }

          // Check if classroom is available
          const isClassroomBusy = classroomAvailability[classroomId]?.[day]?.[time];
          if (isClassroomBusy) {
            continue;
          }

          // If all checks pass, schedule the course for this slot
          if (!timetableGrid[day][time].course) {
            const scheduledCourse: ScheduledCourse = {
              ...course,
              subjectName: subjectsMap[subjectId] || "N/A",
              teacherName: teachersMap[teacherId] || "N/A",
              classroomName: classroomsMap[classroomId] || "N/A",
              scheduledDay: day,
              scheduledTime: time,
            };

            timetableGrid[day][time].course = scheduledCourse;

            // Mark teacher and classroom as busy for this slot
            if (!teacherAvailability[teacherId]) teacherAvailability[teacherId] = {};
            if (!teacherAvailability[teacherId][day]) teacherAvailability[teacherId][day] = {};
            teacherAvailability[teacherId][day][time] = name;

            if (!classroomAvailability[classroomId]) classroomAvailability[classroomId] = {};
            if (!classroomAvailability[classroomId][day]) classroomAvailability[classroomId][day] = {};
            classroomAvailability[classroomId][day][time] = name;

            slotsScheduled++;
            slotFound = true;
            break; // Move to the next required slot for this course
          }
        }
        if (slotFound) break;
      }
    }

    if (slotsScheduled < requiredWeeklySlots) {
      conflictsFound = true;
      conflictDetails.push(
        `Course "${name}" could only be scheduled for ${slotsScheduled} out of ${requiredWeeklySlots} required slots.`
      );
    }
  });

  // After initial greedy placement, iterate through the grid to detect conflicts and preference violations
  daysOfWeek.forEach(day => {
    timeSlots.forEach(time => {
      const cell = timetableGrid[day][time];
      if (cell.course) {
        const course = cell.course;

        // Re-check for conflicts (mainly for double-booking if the greedy algorithm somehow allowed it, or for non-teaching slots)
        // Teacher conflict
        const teacherCoursesInSlot = Object.values(teacherAvailability[course.teacherId]?.[day] || {}).filter(cName => cName === course.name);
        if (teacherCoursesInSlot.length > 1) { // More than one instance of this course for this teacher in this slot
          cell.conflicts.push(`Teacher "${course.teacherName}" is double-booked.`);
          conflictsFound = true;
        }

        // Classroom conflict
        const classroomCoursesInSlot = Object.values(classroomAvailability[course.classroomId]?.[day] || {}).filter(cName => cName === course.name);
        if (classroomCoursesInSlot.length > 1) { // More than one instance of this course for this classroom in this slot
          cell.conflicts.push(`Classroom "${course.classroomName}" is double-booked.`);
          conflictsFound = true;
        }

        // Check for preference violations for the *scheduled* slot
        Object.entries(allUsersCoursePreferences).forEach(([userId, userPrefs]) => {
          const courseSpecificPrefs = userPrefs[course.id];
          if (courseSpecificPrefs && courseSpecificPrefs.length > 0) {
            const isPreferredSlot = courseSpecificPrefs.some(
              (pref) => pref.day === day && pref.time === time
            );

            if (!isPreferredSlot) {
              preferenceViolations.push(
                `Course "${course.name}" is scheduled on ${day} at ${time}, which is not a preferred slot for user ${userId}.`
              );
            }
          }
        });
      }
    });
  });

  return {
    grid: timetableGrid,
    conflictsFound,
    conflictDetails,
    preferenceViolations,
  };
};

export { daysOfWeek, timeSlots };