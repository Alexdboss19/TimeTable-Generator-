"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, LessonType, BlockType, RoomType, UserType, StudentGroupType, daysOfWeek } from "@/lib/constants";
import { addLessonWithConflictCheck } from "@/utils/timetableUtils";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableItem } from "@/components/SortableItem";

const TimetableGrid = () => {
  const [lessons, setLessons] = useState<LessonType[]>([]);
  const [blocks, setBlocks] = useState<BlockType[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [teachers, setTeachers] = useState<UserType[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroupType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newLesson, setNewLesson] = useState<Omit<LessonType, 'id'>>({
    subject: "",
    teacherId: "",
    roomId: "",
    blockId: "",
    studentGroupId: ""
  });

  // DnD Kit setup
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch all data on component mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch lessons
        const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
        const lessonsSnapshot = await getDocs(lessonsRef);
        const lessonsData = lessonsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as LessonType[];
        setLessons(lessonsData);

        // Fetch blocks
        const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
        const blocksSnapshot = await getDocs(blocksRef);
        const blocksData = blocksSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as BlockType[];
        setBlocks(blocksData);

        // Fetch rooms
        const roomsRef = collection(db, DB_COLLECTIONS.ROOMS);
        const roomsSnapshot = await getDocs(roomsRef);
        const roomsData = roomsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as RoomType[];
        setRooms(roomsData);

        // Fetch teachers
        const teachersRef = collection(db, DB_COLLECTIONS.USERS);
        const teachersQuery = query(teachersRef, where("role", "==", "teacher"));
        const teachersSnapshot = await getDocs(teachersQuery);
        const teachersData = teachersSnapshot.docs.map(doc => ({
          uid: doc.id,
          ...doc.data()
        })) as UserType[];
        setTeachers(teachersData);

        // Fetch student groups
        const groupsRef = collection(db, DB_COLLECTIONS.STUDENT_GROUPS);
        const groupsSnapshot = await getDocs(groupsRef);
        const groupsData = groupsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as StudentGroupType[];
        setStudentGroups(groupsData);

        showSuccess("Timetable data loaded successfully!");
      } catch (error) {
        console.error("Error fetching timetable data:", error);
        showError("Failed to load timetable data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter blocks for selected day
  const dayBlocks = blocks.filter(block => block.day === selectedDay);

  // Get lessons for selected day
  const dayLessons = lessons.filter(lesson => {
    const block = blocks.find(b => b.id === lesson.blockId);
    return block && block.day === selectedDay;
  });

  // Handle form changes
  const handleInputChange = (field: keyof Omit<LessonType, 'id'>, value: string) => {
    setNewLesson(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle lesson submission
  const handleAddLesson = async () => {
    if (!newLesson.subject || !newLesson.teacherId || !newLesson.roomId || !newLesson.blockId || !newLesson.studentGroupId) {
      showError("All fields are required");
      return;
    }

    try {
      const addedLesson = await addLessonWithConflictCheck(newLesson);
      if (addedLesson) {
        setLessons(prev => [...prev, addedLesson]);
        setIsDialogOpen(false);
        setNewLesson({
          subject: "",
          teacherId: "",
          roomId: "",
          blockId: "",
          studentGroupId: ""
        });
      }
    } catch (error) {
      console.error("Error adding lesson:", error);
      // Error already handled by addLessonWithConflictCheck
    }
  };

  // Handle drag and drop
  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setLessons((prev) => {
        const oldIndex = prev.findIndex(lesson => lesson.id === active.id);
        const newIndex = prev.findIndex(lesson => lesson.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading timetable...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Timetable Grid</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        View and manage the school timetable.
      </p>

      <div className="mb-6">
        <Select value={selectedDay} onValueChange={setSelectedDay}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select day" />
          </SelectTrigger>
          <SelectContent>
            {daysOfWeek.map((day) => (
              <SelectItem key={day} value={day}>{day}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{selectedDay} Timetable</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Period</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Subject</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Teacher</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Room</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Group</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-900 dark:divide-gray-700">
                {dayBlocks.map((block) => {
                  const lesson = dayLessons.find(l => l.blockId === block.id);
                  const teacher = teachers.find(t => t.uid === lesson?.teacherId);
                  const room = rooms.find(r => r.id === lesson?.roomId);
                  const group = studentGroups.find(g => g.id === lesson?.studentGroupId);

                  return (
                    <tr key={block.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {block.period}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {block.startTime} - {block.endTime}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {lesson ? lesson.subject : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {teacher ? teacher.name : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {room ? room.name : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {group ? group.name : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>Add New Lesson</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Add New Lesson</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="subject" className="text-right">
                  Subject
                </Label>
                <Input
                  id="subject"
                  value={newLesson.subject}
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="teacher" className="text-right">
                  Teacher
                </Label>
                <Select
                  value={newLesson.teacherId}
                  onValueChange={(value) => handleInputChange('teacherId', value)}
                >
                  <SelectTrigger id="teacher" className="col-span-3">
                    <SelectValue placeholder="Select teacher" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((teacher) => (
                      <SelectItem key={teacher.uid} value={teacher.uid}>
                        {teacher.name} ({teacher.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="room" className="text-right">
                  Room
                </Label>
                <Select
                  value={newLesson.roomId}
                  onValueChange={(value) => handleInputChange('roomId', value)}
                >
                  <SelectTrigger id="room" className="col-span-3">
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name} ({room.type}, Capacity: {room.capacity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="block" className="text-right">
                  Time Block
                </Label>
                <Select
                  value={newLesson.blockId}
                  onValueChange={(value) => handleInputChange('blockId', value)}
                >
                  <SelectTrigger id="block" className="col-span-3">
                    <SelectValue placeholder="Select time block" />
                  </SelectTrigger>
                  <SelectContent>
                    {dayBlocks.map((block) => (
                      <SelectItem key={block.id} value={block.id}>
                        {block.day} Period {block.period} ({block.startTime} - {block.endTime})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="group" className="text-right">
                  Student Group
                </Label>
                <Select
                  value={newLesson.studentGroupId}
                  onValueChange={(value) => handleInputChange('studentGroupId', value)}
                >
                  <SelectTrigger id="group" className="col-span-3">
                    <SelectValue placeholder="Select student group" />
                  </SelectTrigger>
                  <SelectContent>
                    {studentGroups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.name} ({group.gradeLevel})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleAddLesson}>Add Lesson</Button>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default TimetableGrid;