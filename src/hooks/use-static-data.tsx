// src/hooks/use-static-data.tsx
import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { StaticData, ensureStaticDataExists } from "@/utils/firestoreUtils";
import { showError } from "@/utils/toast";
import { TimetableConfig } from "@/utils/timetableGenerator";

const STATIC_DATA_DOC_REF = doc(db, "appConfig", "staticData");

export const useStaticData = () => {
  const [staticData, setStaticData] = useState<StaticData | null>(null);
  const [loadingStaticData, setLoadingStaticData] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Update online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      showError("You are currently offline. Some features may be unavailable.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const setupStaticData = async () => {
      try {
        await ensureStaticDataExists();
        
        const unsubscribe = onSnapshot(
          STATIC_DATA_DOC_REF,
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data() as StaticData;
              
              // Ensure default values for nested objects if they are missing
              setStaticData({
                teachers: data.teachers || [],
                classrooms: data.classrooms || [],
                subjects: data.subjects || [],
                timetableConfig: data.timetableConfig || {
                  numberOfDailySlots: 8,
                  slotDurationMinutes: 45,
                  nonTeachingSlots: []
                } as TimetableConfig,
              });
            } else {
              // This case should ideally not happen after ensureStaticDataExists
              setStaticData({
                teachers: [],
                classrooms: [],
                subjects: [],
                timetableConfig: {
                  numberOfDailySlots: 8,
                  slotDurationMinutes: 45,
                  nonTeachingSlots: []
                } as TimetableConfig,
              });
            }
            setLoadingStaticData(false);
          },
          (error) => {
            console.error("Error fetching static data:", error);
            if (error.code === 'unavailable') {
              showError("Unable to load application data. Please check your connection and try again.");
            } else {
              showError("Failed to load application data.");
            }
            setLoadingStaticData(false);
          }
        );
        
        return () => unsubscribe();
      } catch (error: any) {
        console.error("Error setting up static data:", error);
        if (error.code === 'unavailable') {
          showError("Unable to initialize application data. Please check your connection and try again.");
        } else {
          showError("Failed to initialize application data.");
        }
        setLoadingStaticData(false);
      }
    };

    setupStaticData();
  }, []);

  return { staticData, loadingStaticData, isOnline };
};