"use client";
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, LessonType, BlockType, RoomType, UserType, StudentGroupType, daysOfWeek } from "@/lib/constants";
import { exportTimetableToPDF } from "@/utils/pdfExport";
import { Download } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [lessons, setLessons] = useState<LessonType[]>([]);
  const [blocks, setBlocks] = useState<BlockType[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroupType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState("Monday");

  // Fetch teacher's lessons and related data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        // Fetch the teacher's user document to get their UID
        const teachersRef = collection(db, DB_COLLECTIONS.USERS);
        const teachersQuery = query(teachersRef, where("email", "==", user.email));
        const teachersSnapshot = await getDocs(teachersQuery);
        
        if (teachersSnapshot.empty) {
          showError("Teacher record not found");
          setLoading(false);
          return;
        }
        
        const teacherDoc = teachersSnapshot.docs[0];
        const teacherId = teacherDoc.id;

        // Fetch lessons for this teacher
        const lessonsRef = collection(db, DB_COLLECTIONS.LESSONS);
        const lessonsQuery = query(lessonsRef, where("teacherId", "==", teacherId));
        const lessonsSnapshot = await getDocs(lessonsQuery);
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

        // Fetch student groups
        const groupsRef = collection(db, DB_COLLECTIONS.STUDENT_GROUPS);
        const groupsSnapshot = await getDocs(groupsRef);
        const groupsData = groupsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as StudentGroupType[];
        setStudentGroups(groupsData);

        showSuccess("Your timetable loaded successfully!");
      } catch (error) {
        console.error("Error fetching timetable data:", error);
        showError("Failed to load your timetable");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleExportPDF = () => {
    const filteredLessons = lessons.filter(lesson => {
      const block = blocks.find(b => b.id === lesson.blockId);
      return block && block.day === selectedDay;
    });

    exportTimetableToPDF({
      lessons: filteredLessons,
      blocks,
      rooms,
      teachers: [], // Not needed for teacher view
      studentGroups,
      title: `${user?.displayName || "Teacher"}'s Timetable`,
      selectedDay
    });
  };

  // Filter blocks for selected day
  const dayBlocks = blocks.filter(block => block.day === selectedDay);

  // Get lessons for selected day
  const dayLessons = lessons.filter(lesson => {
    const block = blocks.find(b => b.id === lesson.blockId);
    return block && block.day === selectedDay;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading your timetable...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">My Timetable</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        View your personal teaching schedule.
      </p>

      <div className="mb-6 flex flex-wrap gap-4">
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
        <Button variant="outline" size="sm" onClick={handleExportPDF}>
          <Download className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{selectedDay} Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Period
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Subject
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Room
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Group
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-900 dark:divide-gray-700">
                {dayBlocks.map((block) => {
                  const lesson = dayLessons.find(l => l.blockId === block.id);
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
    </div>
  );
};

export default TeacherDashboard;