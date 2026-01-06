"use client";

import { db } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, LessonType, BlockType, RoomType, UserType, StudentGroupType } from "@/lib/constants";

interface AvailableSlot {
  blockId: string;
  day: string;
  period: number;
  startTime: string;
  endTime: string;
}

interface FindSlotParams {
  subject: string;
  teacherId: string;
  roomId: string;
  studentGroupId: string;
}

export const findAvailableSlots = async (params: FindSlotParams): Promise<AvailableSlot[]> => {
  try {
    // Fetch all necessary data
    const [blocksSnapshot, lessonsSnapshot] = await Promise.all([
      getDocs(collection(db, DB_COLLECTIONS.BLOCKS)),
      getDocs(collection(db, DB_COLLECTIONS.LESSONS))
    ]);

    const blocks = blocksSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as BlockType[];

    const lessons = lessonsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as LessonType[];

    const availableSlots: AvailableSlot[] = [];

    // Check each block for availability
    for (const block of blocks) {
      // Check if teacher is available
      const teacherConflict = lessons.some(lesson =>
        lesson.teacherId === params.teacherId &&
        lesson.blockId === block.id
      );

      // Check if room is available
      const roomConflict = lessons.some(lesson =>
        lesson.roomId === params.roomId &&
        lesson.blockId === block.id
      );

      // Check if student group is available
      const groupConflict = lessons.some(lesson =>
        lesson.studentGroupId === params.studentGroupId &&
        lesson.blockId === block.id
      );

      // If no conflicts, this slot is available
      if (!teacherConflict && !roomConflict && !groupConflict) {
        availableSlots.push({
          blockId: block.id,
          day: block.day,
          period: block.period,
          startTime: block.startTime,
          endTime: block.endTime
        });
      }
    }

    return availableSlots;
  } catch (error) {
    console.error("Error finding available slots:", error);
    showError("Failed to find available slots");
    return [];
  }
};

export const suggestBestSlot = async (params: FindSlotParams): Promise<AvailableSlot | null> => {
  const availableSlots = await findAvailableSlots(params);

  if (availableSlots.length === 0) {
    return null;
  }

  // Simple heuristic: prefer earlier slots and earlier days
  const sortedSlots = [...availableSlots].sort((a, b) => {
    // Sort by day (Monday first)
    const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const dayComparison = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);

    if (dayComparison !== 0) {
      return dayComparison;
    }

    // If same day, sort by period (earlier first)
    return a.period - b.period;
  });

  return sortedSlots[0];
};