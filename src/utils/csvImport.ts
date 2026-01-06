"use client";

import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS } from "@/lib/constants";

interface CSVData {
  [key: string]: string;
}

export const parseCSV = (csvText: string): CSVData[] => {
  const lines = csvText.split('\n');
  if (lines.length <= 1) return [];

  const headers = lines[0].split(',').map(header => header.trim());
  const data: CSVData[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = lines[i].split(',');
    const entry: CSVData = {};

    for (let j = 0; j < headers.length; j++) {
      if (values[j]) {
        entry[headers[j]] = values[j].trim();
      }
    }

    data.push(entry);
  }

  return data;
};

export const importTeachersFromCSV = async (csvText: string): Promise<number> => {
  try {
    const data = parseCSV(csvText);
    if (data.length === 0) {
      showError("No valid data found in CSV");
      return 0;
    }

    let successCount = 0;

    for (const entry of data) {
      if (!entry.name || !entry.email) {
        console.warn("Skipping invalid teacher entry:", entry);
        continue;
      }

      try {
        await addDoc(collection(db, DB_COLLECTIONS.USERS), {
          name: entry.name,
          email: entry.email,
          role: "teacher",
          createdAt: new Date()
        });
        successCount++;
      } catch (error) {
        console.error("Error adding teacher:", entry, error);
      }
    }

    showSuccess(`Successfully imported ${successCount} of ${data.length} teachers`);
    return successCount;
  } catch (error) {
    console.error("Error importing teachers from CSV:", error);
    showError("Failed to import teachers from CSV");
    return 0;
  }
};

export const importRoomsFromCSV = async (csvText: string): Promise<number> => {
  try {
    const data = parseCSV(csvText);
    if (data.length === 0) {
      showError("No valid data found in CSV");
      return 0;
    }

    let successCount = 0;

    for (const entry of data) {
      if (!entry.name) {
        console.warn("Skipping invalid room entry:", entry);
        continue;
      }

      try {
        await addDoc(collection(db, DB_COLLECTIONS.ROOMS), {
          name: entry.name,
          capacity: entry.capacity ? parseInt(entry.capacity) : 30,
          type: entry.type || "classroom",
          createdAt: new Date()
        });
        successCount++;
      } catch (error) {
        console.error("Error adding room:", entry, error);
      }
    }

    showSuccess(`Successfully imported ${successCount} of ${data.length} rooms`);
    return successCount;
  } catch (error) {
    console.error("Error importing rooms from CSV:", error);
    showError("Failed to import rooms from CSV");
    return 0;
  }
};

export const importStudentGroupsFromCSV = async (csvText: string): Promise<number> => {
  try {
    const data = parseCSV(csvText);
    if (data.length === 0) {
      showError("No valid data found in CSV");
      return 0;
    }

    let successCount = 0;

    for (const entry of data) {
      if (!entry.name || !entry.gradeLevel) {
        console.warn("Skipping invalid student group entry:", entry);
        continue;
      }

      try {
        await addDoc(collection(db, DB_COLLECTIONS.STUDENT_GROUPS), {
          name: entry.name,
          gradeLevel: entry.gradeLevel,
          subject: entry.subject || null,
          createdAt: new Date()
        });
        successCount++;
      } catch (error) {
        console.error("Error adding student group:", entry, error);
      }
    }

    showSuccess(`Successfully imported ${successCount} of ${data.length} student groups`);
    return successCount;
  } catch (error) {
    console.error("Error importing student groups from CSV:", error);
    showError("Failed to import student groups from CSV");
    return 0;
  }
};