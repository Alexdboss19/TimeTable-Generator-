"use client";

import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, LessonType, BlockType, RoomType, UserType, StudentGroupType } from "@/lib/constants";

/**
 * Check if a room is available for a given block
 * @param roomId The room ID to check
 * @param blockId The block ID to check
 * @returns Promise<boolean> True if available, false if booked
 */
export const isRoomAvailable = async (roomId: string, blockId: string): Promise<boolean> => {
  try {
    const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
    const q = query(
      lessonsRef,
      where("roomId", "==", roomId),
      where("blockId", "==", blockId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.empty;
  } catch (error) {
    console.error("Error checking room availability:", error);
    showError("Failed to check room availability");
    return false;
  }
};

/**
 * Check if a teacher is available for a given block
 * @param teacherId The teacher ID to check
 * @param blockId The block ID to check
 * @returns Promise<boolean> True if available, false if booked
 */
export const isTeacherAvailable = async (teacherId: string, blockId: string): Promise<boolean> => {
  try {
    const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
    const q = query(
      lessonsRef,
      where("teacherId", "==", teacherId),
      where("blockId", "==", blockId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.empty;
  } catch (error) {
    console.error("Error checking teacher availability:", error);
    showError("Failed to check teacher availability");
    return false;
  }
};

/**
 * Check if a student group is available for a given block
 * @param studentGroupId The student group ID to check
 * @param blockId The block ID to check
 * @returns Promise<boolean> True if available, false if booked
 */
export const isStudentGroupAvailable = async (studentGroupId: string, blockId: string): Promise<boolean> => {
  try {
    const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
    const q = query(
      lessonsRef,
      where("studentGroupId", "==", studentGroupId),
      where("blockId", "==", blockId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.empty;
  } catch (error) {
    console.error("Error checking student group availability:", error);
    showError("Failed to check student group availability");
    return false;
  }
};

/**
 * Check if a lesson can be scheduled without conflicts
 * @param lesson The lesson to check
 * @returns Promise<{ canSchedule: boolean; conflicts: string[] }>
 */
export const canScheduleLesson = async (lesson: Omit<LessonType, 'id'>): Promise<{ canSchedule: boolean; conflicts: string[] }> => {
  const conflicts: string[] = [];

  // Check room availability
  const roomAvailable = await isRoomAvailable(lesson.roomId, lesson.blockId);
  if (!roomAvailable) {
    conflicts.push("Room is already booked for this time slot");
  }

  // Check teacher availability
  const teacherAvailable = await isTeacherAvailable(lesson.teacherId, lesson.blockId);
  if (!teacherAvailable) {
    conflicts.push("Teacher is already booked for this time slot");
  }

  // Check student group availability
  const studentGroupAvailable = await isStudentGroupAvailable(lesson.studentGroupId, lesson.blockId);
  if (!studentGroupAvailable) {
    conflicts.push("Student group is already booked for this time slot");
  }

  return {
    canSchedule: conflicts.length === 0,
    conflicts
  };
};

/**
 * Add a new lesson to the database with conflict checking
 * @param lesson The lesson to add
 * @returns Promise<LessonType | null> The added lesson or null if failed
 */
export const addLessonWithConflictCheck = async (lesson: Omit<LessonType, 'id'>): Promise<LessonType | null> => {
  try {
    // First check for conflicts
    const { canSchedule, conflicts } = await canScheduleLesson(lesson);

    if (!canSchedule) {
      showError(`Cannot schedule lesson: ${conflicts.join(', ')}`);
      return null;
    }

    // If no conflicts, add the lesson
    const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
    const docRef = await addDoc(lessonsRef, lesson);

    const newLesson: LessonType = {
      id: docRef.id,
      ...lesson
    };

    showSuccess("Lesson scheduled successfully!");
    return newLesson;
  } catch (error) {
    console.error("Error adding lesson:", error);
    showError("Failed to schedule lesson");
    return null;
  }
};