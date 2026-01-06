// src/lib/constants.ts

export const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

// Database collection names
export const DB_COLLECTIONS = {
  USERS: "users",
  ROOMS: "rooms",
  BLOCKS: "blocks",
  LESSONS: "lessons",
  STUDENT_GROUPS: "studentGroups"
};

// Block ID generation
export const generateBlockId = (day: string, period: number): string => {
  return `${day.toLowerCase().substring(0, 3)}_p${period}`;
};

// Lesson types
export type LessonType = {
  id: string;
  subject: string;
  teacherId: string;
  roomId: string;
  blockId: string;
  studentGroupId: string;
};

// Room types
export type RoomType = {
  id: string;
  name: string;
  capacity: number;
  type: "lab" | "classroom";
};

// Block types
export type BlockType = {
  id: string;
  day: string;
  period: number;
  startTime: string;
  endTime: string;
};

// User types
export type UserType = {
  uid: string;
  role: "admin" | "teacher" | "student";
  email: string;
  name?: string;
};

// Student group types
export type StudentGroupType = {
  id: string;
  name: string;
  gradeLevel: string;
  subject?: string;
};