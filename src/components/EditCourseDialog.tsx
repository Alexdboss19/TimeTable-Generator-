"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { doc, updateDoc, collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { showError, showSuccess } from "@/utils/toast";

interface Course {
  id: string;
  name: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  requiredWeeklySlots: number; // New field
  priorityWeight: number; // New field
}

interface Item {
  id: string;
  name: string;
}

interface EditCourseDialogProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = Array.from({ length: 10 }, (_, i) => {
  const hour = 8 + i; // Starting from 8 AM
  return `${hour.toString().padStart(2, '0')}:00`;
});

const EditCourseDialog = ({ isOpen, onClose, course }: EditCourseDialogProps) => {
  const [editedName, setEditedName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [selectedClassroom, setSelectedClassroom] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null);
  const [selectedEndTime, setSelectedEndTime] = useState<string | null>(null);
  const [editedRequiredWeeklySlots, setEditedRequiredWeeklySlots] = useState<number>(1); // New state
  const [editedPriorityWeight, setEditedPriorityWeight] = useState<number>(5); // New state
  const [loading, setLoading] = useState(false);

  const [subjects, setSubjects] = useState<Item[]>([]);
  const [teachers, setTeachers] = useState<Item[]>([]);
  const [classrooms, setClassrooms] = useState<Item[]>([]);

  useEffect(() => {
    if (course) {
      setEditedName(course.name);
      setSelectedSubject(course.subjectId);
      setSelectedTeacher(course.teacherId);
      setSelectedClassroom(course.classroomId);
      setSelectedDay(course.dayOfWeek);
      setSelectedStartTime(course.startTime);
      setSelectedEndTime(course.endTime);
      setEditedRequiredWeeklySlots(course.requiredWeeklySlots); // Set initial value
      setEditedPriorityWeight(course.priorityWeight); // Set initial value
    }
  }, [course]);

  useEffect(() => {
    const unsubscribeSubjects = onSnapshot(query(collection(db, "subjects"), orderBy("name")), (snapshot) => {
      setSubjects(snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
    });
    const unsubscribeTeachers = onSnapshot(query(collection(db, "teachers"), orderBy("name")), (snapshot) => {
      setTeachers(snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
    });
    const unsubscribeClassrooms = onSnapshot(query(collection(db, "classrooms"), orderBy("name")), (snapshot) => {
      setClassrooms(snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
    });

    return () => {
      unsubscribeSubjects();
      unsubscribeTeachers();
      unsubscribeClassrooms();
    };
  }, []);

  const handleSave = async () => {
    if (!course) return;
    if (!editedName.trim() || !selectedSubject || !selectedTeacher || !selectedClassroom || !selectedDay || !selectedStartTime || !selectedEndTime || editedRequiredWeeklySlots < 1 || editedPriorityWeight < 1 || editedPriorityWeight > 10) {
      showError("All course fields are required and must be valid.");
      return;
    }

    setLoading(true);
    try {
      const courseRef = doc(db, "courses", course.id);
      await updateDoc(courseRef, {
        name: editedName.trim(),
        subjectId: selectedSubject,
        teacherId: selectedTeacher,
        classroomId: selectedClassroom,
        dayOfWeek: selectedDay,
        startTime: selectedStartTime,
        endTime: selectedEndTime,
        requiredWeeklySlots: editedRequiredWeeklySlots, // Update field
        priorityWeight: editedPriorityWeight, // Update field
      });
      showSuccess("Course updated successfully!");
      onClose();
    } catch (error) {
      console.error("Error updating course: ", error);
      showError("Failed to update course.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>
            Make changes to the course details here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="courseName">Course Name</Label>
            <Input
              id="courseName"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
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
                value={editedRequiredWeeklySlots}
                onChange={(e) => setEditedRequiredWeeklySlots(parseInt(e.target.value) || 1)}
                min="1"
                disabled={loading}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="priorityWeight">Priority Weight (1-10)</Label>
              <Input
                id="priorityWeight"
                type="number"
                value={editedPriorityWeight}
                onChange={(e) => setEditedPriorityWeight(parseInt(e.target.value) || 5)}
                min="1"
                max="10"
                disabled={loading}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditCourseDialog;