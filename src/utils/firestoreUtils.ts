import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { TimetableConfig } from "./timetableGenerator";

interface Item {
  id: string;
  name: string;
  createdAt: Date;
}

export interface StaticData {
  teachers: Item[];
  classrooms: Item[];
  subjects: Item[];
  timetableConfig: TimetableConfig;
}

const STATIC_DATA_DOC_REF = doc(db, "appConfig", "staticData");

// Function to ensure the staticData document exists with default values
export const ensureStaticDataExists = async () => {
  const docSnap = await getDoc(STATIC_DATA_DOC_REF);
  if (!docSnap.exists()) {
    await setDoc(STATIC_DATA_DOC_REF, {
      teachers: [],
      classrooms: [],
      subjects: [],
      timetableConfig: {
        numberOfDailySlots: 8,
        slotDurationMinutes: 45,
        nonTeachingSlots: [],
      },
    });
  }
};

// Generic function to add an item to an array within staticData
export const addItemToStaticData = async (collectionName: keyof Omit<StaticData, 'timetableConfig'>, item: Omit<Item, 'id' | 'createdAt'>) => {
  try {
    const docSnap = await getDoc(STATIC_DATA_DOC_REF);
    const currentData = docSnap.exists() ? (docSnap.data() as StaticData) : { teachers: [], classrooms: [], subjects: [], timetableConfig: {} as TimetableConfig };

    const newItem = { ...item, id: Math.random().toString(36).substring(2, 15), createdAt: new Date() }; // Simple ID generation
    const updatedArray = [...(currentData[collectionName] as Item[]), newItem];

    await updateDoc(STATIC_DATA_DOC_REF, {
      [collectionName]: updatedArray,
    });
    showSuccess(`${collectionName.slice(0, -1)} added successfully!`);
    return newItem;
  } catch (error) {
    console.error(`Error adding ${collectionName.slice(0, -1)}:`, error);
    showError(`Failed to add ${collectionName.slice(0, -1)}.`);
    throw error;
  }
};

// Generic function to update an item in an array within staticData
export const updateItemInStaticData = async (collectionName: keyof Omit<StaticData, 'timetableConfig'>, updatedItem: Item) => {
  try {
    const docSnap = await getDoc(STATIC_DATA_DOC_REF);
    const currentData = docSnap.exists() ? (docSnap.data() as StaticData) : { teachers: [], classrooms: [], subjects: [], timetableConfig: {} as TimetableConfig };

    const updatedArray = (currentData[collectionName] as Item[]).map(item =>
      item.id === updatedItem.id ? updatedItem : item
    );

    await updateDoc(STATIC_DATA_DOC_REF, {
      [collectionName]: updatedArray,
    });
    showSuccess(`${collectionName.slice(0, -1)} updated successfully!`);
  } catch (error) {
    console.error(`Error updating ${collectionName.slice(0, -1)}:`, error);
    showError(`Failed to update ${collectionName.slice(0, -1)}.`);
    throw error;
  }
};

// Generic function to delete an item from an array within staticData
export const deleteItemFromStaticData = async (collectionName: keyof Omit<StaticData, 'timetableConfig'>, itemId: string) => {
  try {
    const docSnap = await getDoc(STATIC_DATA_DOC_REF);
    const currentData = docSnap.exists() ? (docSnap.data() as StaticData) : { teachers: [], classrooms: [], subjects: [], timetableConfig: {} as TimetableConfig };

    const updatedArray = (currentData[collectionName] as Item[]).filter(item => item.id !== itemId);

    await updateDoc(STATIC_DATA_DOC_REF, {
      [collectionName]: updatedArray,
    });
    showSuccess(`${collectionName.slice(0, -1)} deleted successfully!`);
  } catch (error) {
    console.error(`Error deleting ${collectionName.slice(0, -1)}:`, error);
    showError(`Failed to delete ${collectionName.slice(0, -1)}.`);
    throw error;
  }
};

// Function to update timetable config
export const updateTimetableConfig = async (config: TimetableConfig) => {
  try {
    await updateDoc(STATIC_DATA_DOC_REF, {
      timetableConfig: config,
    });
    showSuccess("Timetable settings saved successfully!");
  } catch (error) {
    console.error("Error saving timetable config:", error);
    showError("Failed to save timetable settings.");
    throw error;
  }
};