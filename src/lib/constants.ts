// src/lib/constants.ts

export const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});