"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Added this import
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { PlusCircle, MinusCircle } from "lucide-react";

interface TimetableConfig {
  numberOfDailySlots: number;
  slotDurationMinutes: number;
  nonTeachingSlots: {
    day: string;
    startTime: string;
    endTime: string;
    label: string;
  }[];
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

const TimetableSettingsPage = () => {
  const [numberOfDailySlots, setNumberOfDailySlots] = useState(8);
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(45);
  const [nonTeachingSlots, setNonTeachingSlots] = useState<TimetableConfig["nonTeachingSlots"]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      try {
        const configRef = doc(db, "config", "timetable");
        const configSnap = await getDoc(configRef);
        if (configSnap.exists()) {
          const data = configSnap.data() as TimetableConfig;
          setNumberOfDailySlots(data.numberOfDailySlots);
          setSlotDurationMinutes(data.slotDurationMinutes);
          setNonTeachingSlots(data.nonTeachingSlots || []);
        } else {
          // Set default values if no config exists
          setNumberOfDailySlots(8);
          setSlotDurationMinutes(45);
          setNonTeachingSlots([]);
        }
        showSuccess("Timetable settings loaded.");
      } catch (error) {
        console.error("Error fetching timetable config: ", error);
        showError("Failed to load timetable settings.");
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const configRef = doc(db, "config", "timetable");
      await setDoc(configRef, {
        numberOfDailySlots,
        slotDurationMinutes,
        nonTeachingSlots,
      });
      showSuccess("Timetable settings saved successfully!");
    } catch (error) {
      console.error("Error saving timetable config: ", error);
      showError("Failed to save timetable settings.");
    } finally {
      setSaving(false);
    }
  };

  const addNonTeachingSlot = () => {
    setNonTeachingSlots([...nonTeachingSlots, { day: daysOfWeek[0], startTime: timeSlots[0], endTime: timeSlots[1], label: "" }]);
  };

  const removeNonTeachingSlot = (index: number) => {
    setNonTeachingSlots(nonTeachingSlots.filter((_, i) => i !== index));
  };

  const updateNonTeachingSlot = (index: number, field: keyof TimetableConfig["nonTeachingSlots"][0], value: string | number) => {
    const updatedSlots = [...nonTeachingSlots];
    // Ensure value is string for day, startTime, endTime, label
    if (typeof value === 'number') {
      updatedSlots[index][field] = String(value) as any; // Type assertion for simplicity, assuming number inputs are converted to string
    } else {
      updatedSlots[index][field] = value as any;
    }
    setNonTeachingSlots(updatedSlots);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading timetable settings...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Timetable Settings</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Configure the global structure and constraints for timetable generation.
      </p>

      <Card className="w-full max-w-2xl mx-auto mb-8">
        <CardHeader>
          <CardTitle>Weekly Structure</CardTitle>
          <CardDescription>Define the basic time structure of your school week.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="dailySlots">Number of Daily Slots</Label>
              <Input
                id="dailySlots"
                type="number"
                value={numberOfDailySlots}
                onChange={(e) => setNumberOfDailySlots(parseInt(e.target.value) || 0)}
                min="1"
                disabled={saving}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="slotDuration">Slot Duration (minutes)</Label>
              <Input
                id="slotDuration"
                type="number"
                value={slotDurationMinutes}
                onChange={(e) => setSlotDurationMinutes(parseInt(e.target.value) || 0)}
                min="1"
                disabled={saving}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="w-full max-w-2xl mx-auto mb-8">
        <CardHeader>
          <CardTitle>Fixed Non-Teaching Slots</CardTitle>
          <CardDescription>Define periods that cannot be used for teaching (e.g., lunch breaks).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {nonTeachingSlots.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No non-teaching slots defined yet.</p>
          ) : (
            <div className="space-y-4">
              {nonTeachingSlots.map((slot, index) => (
                <div key={index} className="flex flex-col sm:flex-row items-center gap-2 p-3 border rounded-md bg-gray-50 dark:bg-gray-800">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 flex-grow w-full">
                    <div className="grid gap-1">
                      <Label htmlFor={`day-${index}`} className="sr-only">Day</Label>
                      <Select
                        value={slot.day}
                        onValueChange={(value) => updateNonTeachingSlot(index, "day", value)}
                        disabled={saving}
                      >
                        <SelectTrigger id={`day-${index}`}>
                          <SelectValue placeholder="Select Day" />
                        </SelectTrigger>
                        <SelectContent>
                          {daysOfWeek.map((day) => (
                            <SelectItem key={day} value={day}>{day}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`start-${index}`} className="sr-only">Start Time</Label>
                      <Select
                        value={slot.startTime}
                        onValueChange={(value) => updateNonTeachingSlot(index, "startTime", value)}
                        disabled={saving}
                      >
                        <SelectTrigger id={`start-${index}`}>
                          <SelectValue placeholder="Start Time" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`end-${index}`} className="sr-only">End Time</Label>
                      <Select
                        value={slot.endTime}
                        onValueChange={(value) => updateNonTeachingSlot(index, "endTime", value)}
                        disabled={saving}
                      >
                        <SelectTrigger id={`end-${index}`}>
                          <SelectValue placeholder="End Time" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`label-${index}`} className="sr-only">Label</Label>
                      <Input
                        id={`label-${index}`}
                        placeholder="e.g., Lunch Break"
                        value={slot.label}
                        onChange={(e) => updateNonTeachingSlot(index, "label", e.target.value)}
                        disabled={saving}
                      />
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => removeNonTeachingSlot(index)}
                    disabled={saving}
                    className="mt-2 sm:mt-0"
                  >
                    <MinusCircle className="h-4 w-4" />
                    <span className="sr-only">Remove slot</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
          <Button variant="outline" onClick={addNonTeachingSlot} disabled={saving}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Non-Teaching Slot
          </Button>
        </CardContent>
      </Card>

      <div className="w-full max-w-2xl mx-auto text-right">
        <Button onClick={handleSaveConfig} disabled={saving}>
          {saving ? "Saving..." : "Save All Settings"}
        </Button>
      </div>
    </div>
  );
};

export default TimetableSettingsPage;