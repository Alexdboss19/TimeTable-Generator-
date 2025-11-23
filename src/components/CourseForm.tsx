"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { showSuccess, showError } from "@/utils/toast";
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook

interface Item {
  id: string;
  name: string;
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

const CourseForm = () => {
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook

  const [courseName, setCourseName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [selectedClassroom, setSelectedClassroom] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null);
  const [selectedEndTime, setSelectedEndTime] = useState<string | null>(null);
  const [requiredWeeklySlots, setRequiredWeeklySlots] = useState<number>(1);
  const [priorityWeight, setPriorityWeight] = useState<number>(5);
  const [loading, setLoading] = useState(false);

  const subjects = staticData?.subjects || [];
  const teachers = staticData?.teachers || [];
  const classrooms = staticData?.classrooms || [];

  const handleAddCourse = async () => {
    if (!courseName.trim() || !selectedSubject || !selectedTeacher || !selectedClassroom || !selectedDay || !selectedStartTime || !selectedEndTime || requiredWeeklySlots < 1 || priorityWeight < 1 || priorityWeight > 10) {
      showError("All course fields are required and must be valid.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "courses"), {
        name: courseName.trim(),
        subjectId: selectedSubject,
        teacherId: selectedTeacher,
        classroomId: selectedClassroom,
        dayOfWeek: selectedDay,
        startTime: selectedStartTime,
        endTime: selectedEndTime,
        requiredWeeklySlots,
        priorityWeight,
        createdAt: new Date(),
      });
      showSuccess("Course added successfully!");
      setCourseName("");
      setSelectedSubject(null);
      setSelectedTeacher(null);
      setSelectedClassroom(null);
      setSelectedDay(null);
      setSelectedStartTime(null);
      setSelectedEndTime(null);
      setRequiredWeeklySlots(1);
      setPriorityWeight(5);
    } catch (error) {
      console.error("Error adding course: ", error);
      showError("Failed to add course.");
    } finally {
      setLoading(false);
    }
  };

  if (loadingStaticData) {
    return (
      <div className="grid gap-4 p-4 text-center text-gray-500 dark:text-gray-400">
        Loading data for course form...
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="courseName">Course Name</Label>
        <Input
          id="courseName"
          placeholder="e.g., Math Grade 10A"
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="subject">Subject</Label>
          <Select onValueChange={setSelectedSubject} value={selectedSubject || ""} disabled={loading}>
            <SelectTrigger id="subject">
              <SelectValue placeholder="Select a subject" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.id}>
                  {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="teacher">Teacher</Label>
          <Select onValueChange={setSelectedTeacher} value={selectedTeacher || ""} disabled={loading}>
            <SelectTrigger id="teacher">
              <SelectValue placeholder="Select a teacher" />
            </SelectTrigger>
            <SelectContent>
              {teachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="classroom">Classroom</Label>
          <Select onValueChange={setSelectedClassroom} value={selectedClassroom || ""} disabled={loading}>
            <SelectTrigger id="classroom">
              <SelectValue placeholder="Select a classroom" />
            </SelectTrigger>
            <SelectContent>
              {classrooms.map((classroom) => (
                <SelectItem key={classroom.id} value={classroom.id}>
                  {classroom.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="day">Day of Week</Label>
          <Select onValueChange={setSelectedDay} value={selectedDay || ""} disabled={loading}>
            <SelectTrigger id="day">
              <SelectValue placeholder="Select day" />
            </SelectTrigger>
            <SelectContent>
              {daysOfWeek.map((day) => (
                <SelectItem key={day} value={day}>
                  {day}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="startTime">Start Time</Label>
          <Select onValueChange={setSelectedStartTime} value={selectedStartTime || ""} disabled={loading}>
            <SelectTrigger id="startTime">
              <SelectValue placeholder="Select start time" />
            </SelectTrigger>
            <SelectContent>
              {timeSlots.map((time) => (
                <SelectItem key={time} value={time}>
                  {time}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="endTime">End Time</Label>
          <Select onValueChange={setSelectedEndTime} value={selectedEndTime || ""} disabled={loading}>
            <SelectTrigger id="endTime">
              <SelectValue placeholder="Select end time" />
            </SelectTrigger>
            <SelectContent>
              {timeSlots.map((time) => (
                <SelectItem key={time} value={time}>
                  {time}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="requiredWeeklySlots">Required Weekly Slots</Label>
          <Input
            id="requiredWeeklySlots"
            type="number"
            value={requiredWeeklySlots}
            onChange={(e) => setRequiredWeeklySlots(parseInt(e.target.value) || 1)}
            min="1"
            disabled={loading}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="priorityWeight">Priority Weight (1-10)</Label>
          <Input
            id="priorityWeight"
            type="number"
            value={priorityWeight}
            onChange={(e) => setPriorityWeight(parseInt(e.target.value) || 5)}
            min="1"
            max="10"
            disabled={loading}
          />
        </div>
      </div>

      <Button onClick={handleAddCourse} className="w-full" disabled={loading}>
        {loading ? "Adding Course..." : "Add Course"}
      </Button>
    </div>
  );
};

export default CourseForm;