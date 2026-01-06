"use client";
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, addDoc, deleteDoc, doc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, LessonType, BlockType, RoomType, UserType, StudentGroupType, daysOfWeek } from "@/lib/constants";
import { addLessonWithConflictCheck } from "@/utils/timetableUtils";
import { findAvailableSlots, suggestBestSlot } from "@/utils/timetableAssistant";
import { exportTimetableToPDF } from "@/utils/pdfExport";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info, Search, Lightbulb, Download, Plus, Edit2, Trash2 } from "lucide-react";

const TimetableGrid = () => {
  const [lessons, setLessons] = useState<LessonType[]>([]);
  const [blocks, setBlocks] = useState<BlockType[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [teachers, setTeachers] = useState<UserType[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroupType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFindSlotDialogOpen, setIsFindSlotDialogOpen] = useState(false);
  const [newLesson, setNewLesson] = useState<Omit<LessonType, 'id'> & { id?: string }>({
    subject: "",
    teacherId: "",
    roomId: "",
    blockId: "",
    studentGroupId: ""
  });
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [findSlotParams, setFindSlotParams] = useState<{
    subject: string;
    teacherId: string;
    roomId: string;
    studentGroupId: string;
  }>({
    subject: "",
    teacherId: "",
    roomId: "",
    studentGroupId: ""
  });
  const [availableSlots, setAvailableSlots] = useState<{
    blockId: string;
    day: string;
    period: number;
    startTime: string;
    endTime: string;
  }[]>([]);
  const [viewMode, setViewMode] = useState<"all" | "room" | "teacher" | "group">("all");
  const [selectedFilterId, setSelectedFilterId] = useState("");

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

  const handleFindSlots = async () => {
    if (!findSlotParams.subject || !findSlotParams.teacherId || !findSlotParams.roomId || !findSlotParams.studentGroupId) {
      showError("All fields are required to find available slots");
      return;
    }

    try {
      const slots = await findAvailableSlots(findSlotParams);
      setAvailableSlots(slots);
      if (slots.length === 0) {
        showError("No available slots found for the selected criteria");
      } else {
        showSuccess(`Found ${slots.length} available slot(s) for this class`);
      }
    } catch (error) {
      console.error("Error finding slots:", error);
      showError("Failed to find available slots");
    }
  };

  const handleSuggestSlot = async () => {
    if (!findSlotParams.subject || !findSlotParams.teacherId || !findSlotParams.roomId || !findSlotParams.studentGroupId) {
      showError("All fields are required to suggest a slot");
      return;
    }

    try {
      const bestSlot = await suggestBestSlot(findSlotParams);
      if (!bestSlot) {
        showError("No available slots found for the selected criteria");
        return;
      }

      // Auto-fill the new lesson form with the suggested slot
      setNewLesson({
        subject: findSlotParams.subject,
        teacherId: findSlotParams.teacherId,
        roomId: findSlotParams.roomId,
        blockId: bestSlot.blockId,
        studentGroupId: findSlotParams.studentGroupId
      });

      setIsFindSlotDialogOpen(false);
      setIsDialogOpen(true);
      showSuccess(`Suggested slot: ${bestSlot.day} Period ${bestSlot.period} (${bestSlot.startTime}-${bestSlot.endTime})`);
    } catch (error) {
      console.error("Error suggesting slot:", error);
      showError("Failed to suggest a slot");
    }
  };

  const handleExportPDF = () => {
    const filteredLessons = lessons.filter(lesson => {
      const block = blocks.find(b => b.id === lesson.blockId);
      return block && block.day === selectedDay;
    });

    exportTimetableToPDF({
      lessons: filteredLessons,
      blocks,
      rooms,
      teachers,
      studentGroups,
      title: "School Timetable",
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

  // Filter lessons based on view mode
  const filteredLessons = dayLessons.filter(lesson => {
    if (viewMode === "all") return true;
    if (viewMode === "room" && lesson.roomId === selectedFilterId) return true;
    if (viewMode === "teacher" && lesson.teacherId === selectedFilterId) return true;
    if (viewMode === "group" && lesson.studentGroupId === selectedFilterId) return true;
    return false;
  });

  // Handle form changes
  const handleInputChange = (field: keyof Omit<LessonType, 'id'>, value: string) => {
    setNewLesson(prev => ({ ...prev, [field]: value }));
  };

  const handleFindSlotParamChange = (field: keyof typeof findSlotParams, value: string) => {
    setFindSlotParams(prev => ({ ...prev, [field]: value }));
  };

  // Handle lesson submission
  const handleAddLesson = async () => {
    if (!newLesson.subject || !newLesson.teacherId || !newLesson.roomId || !newLesson.blockId || !newLesson.studentGroupId) {
      showError("All fields are required");
      return;
    }

    try {
      const lessonToAdd = {
        subject: newLesson.subject,
        teacherId: newLesson.teacherId,
        roomId: newLesson.roomId,
        blockId: newLesson.blockId,
        studentGroupId: newLesson.studentGroupId
      };

      const addedLesson = await addLessonWithConflictCheck(lessonToAdd);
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
        setEditingLessonId(null);
      }
    } catch (error) {
      console.error("Error adding lesson:", error);
      // Error already handled by addLessonWithConflictCheck
    }
  };

  // Handle lesson edit
  const handleEditLesson = (lesson: LessonType) => {
    setNewLesson({
      subject: lesson.subject,
      teacherId: lesson.teacherId,
      roomId: lesson.roomId,
      blockId: lesson.blockId,
      studentGroupId: lesson.studentGroupId
    });
    setEditingLessonId(lesson.id);
    setIsDialogOpen(true);
  };

  // Handle lesson update
  const handleUpdateLesson = async () => {
    if (!editingLessonId || !newLesson.subject || !newLesson.teacherId || !newLesson.roomId || !newLesson.blockId || !newLesson.studentGroupId) {
      showError("All fields are required");
      return;
    }

    try {
      // First delete the existing lesson
      await deleteDoc(doc(db, DB_COLLECTIONS.LESSONS, editingLessonId));
      
      // Then add the updated lesson with conflict checking
      const lessonToAdd = {
        subject: newLesson.subject,
        teacherId: newLesson.teacherId,
        roomId: newLesson.roomId,
        blockId: newLesson.blockId,
        studentGroupId: newLesson.studentGroupId
      };

      const addedLesson = await addLessonWithConflictCheck(lessonToAdd);
      if (addedLesson) {
        // Update the lessons state
        setLessons(prev => [
          ...prev.filter(l => l.id !== editingLessonId),
          { ...addedLesson, id: addedLesson.id }
        ]);
        
        setIsDialogOpen(false);
        setNewLesson({
          subject: "",
          teacherId: "",
          roomId: "",
          blockId: "",
          studentGroupId: ""
        });
        setEditingLessonId(null);
      }
    } catch (error) {
      console.error("Error updating lesson:", error);
      showError("Failed to update lesson");
    }
  };

  // Handle lesson deletion
  const handleDeleteLesson = async (lessonId: string) => {
    try {
      await deleteDoc(doc(db, DB_COLLECTIONS.LESSONS, lessonId));
      setLessons(prev => prev.filter(lesson => lesson.id !== lessonId));
      showSuccess("Lesson deleted successfully!");
    } catch (error) {
      console.error("Error deleting lesson:", error);
      showError("Failed to delete lesson");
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

        <Select 
          value={viewMode} 
          onValueChange={(value: "all" | "room" | "teacher" | "group") => {
            setViewMode(value);
            setSelectedFilterId("");
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="View by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            <SelectItem value="room">By Room</SelectItem>
            <SelectItem value="teacher">By Teacher</SelectItem>
            <SelectItem value="group">By Class</SelectItem>
          </SelectContent>
        </Select>

        {viewMode !== "all" && (
          <Select 
            value={selectedFilterId} 
            onValueChange={setSelectedFilterId}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={`Select ${viewMode}`} />
            </SelectTrigger>
            <SelectContent>
              {viewMode === "room" && rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
              ))}
              {viewMode === "teacher" && teachers.map((teacher) => (
                <SelectItem key={teacher.uid} value={teacher.uid}>{teacher.name}</SelectItem>
              ))}
              {viewMode === "group" && studentGroups.map((group) => (
                <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{selectedDay} Timetable</CardTitle>
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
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
                    Teacher
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Room
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Group
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-900 dark:divide-gray-700">
                {dayBlocks.map((block) => {
                  const lesson = filteredLessons.find(l => l.blockId === block.id);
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
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {!lesson ? (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => {
                              setNewLesson({
                                subject: "",
                                teacherId: "",
                                roomId: "",
                                blockId: block.id,
                                studentGroupId: ""
                              });
                              setEditingLessonId(null);
                              setIsDialogOpen(true);
                            }}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        ) : (
                          <div className="flex space-x-2">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleEditLesson(lesson)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive" 
                              onClick={() => handleDeleteLesson(lesson.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap gap-4">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setNewLesson({
                subject: "",
                teacherId: "",
                roomId: "",
                blockId: "",
                studentGroupId: ""
              });
              setEditingLessonId(null);
            }}>
              <Plus className="mr-2 h-4 w-4" />
              Add New Lesson
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>{editingLessonId ? "Edit Lesson" : "Add New Lesson"}</DialogTitle>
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
            <DialogFooter>
              {editingLessonId ? (
                <Button onClick={handleUpdateLesson}>Update Lesson</Button>
              ) : (
                <Button onClick={handleAddLesson}>Add Lesson</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isFindSlotDialogOpen} onOpenChange={setIsFindSlotDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Search className="mr-2 h-4 w-4" />
              Find Available Slots
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Find Available Slots</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="find-subject" className="text-right">
                  Subject
                </Label>
                <Input
                  id="find-subject"
                  value={findSlotParams.subject}
                  onChange={(e) => handleFindSlotParamChange('subject', e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="find-teacher" className="text-right">
                  Teacher
                </Label>
                <Select
                  value={findSlotParams.teacherId}
                  onValueChange={(value) => handleFindSlotParamChange('teacherId', value)}
                >
                  <SelectTrigger id="find-teacher" className="col-span-3">
                    <SelectValue placeholder="Select teacher" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((teacher) => (
                      <SelectItem key={teacher.uid} value={teacher.uid}>
                        {teacher.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="find-room" className="text-right">
                  Room
                </Label>
                <Select
                  value={findSlotParams.roomId}
                  onValueChange={(value) => handleFindSlotParamChange('roomId', value)}
                >
                  <SelectTrigger id="find-room" className="col-span-3">
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="find-group" className="text-right">
                  Student Group
                </Label>
                <Select
                  value={findSlotParams.studentGroupId}
                  onValueChange={(value) => handleFindSlotParamChange('studentGroupId', value)}
                >
                  <SelectTrigger id="find-group" className="col-span-3">
                    <SelectValue placeholder="Select student group" />
                  </SelectTrigger>
                  <SelectContent>
                    {studentGroups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {availableSlots.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-semibold mb-2">Available Slots:</h4>
                  <ul className="space-y-2 max-h-40 overflow-y-auto">
                    {availableSlots.map((slot) => (
                      <li 
                        key={slot.blockId} 
                        className="p-2 border rounded bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                        onClick={() => {
                          setNewLesson(prev => ({
                            ...prev,
                            blockId: slot.blockId
                          }));
                          showSuccess(`Selected slot: ${slot.day} Period ${slot.period}`);
                        }}
                      >
                        <p className="font-medium">{slot.day} Period {slot.period}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {slot.startTime} - {slot.endTime}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              <Button onClick={handleFindSlots} className="w-full sm:w-auto">
                <Search className="mr-2 h-4 w-4" />
                Find Slots
              </Button>
              <Button 
                onClick={handleSuggestSlot} 
                variant="outline" 
                className="w-full sm:w-auto"
                disabled={availableSlots.length === 0}
              >
                <Lightbulb className="mr-2 h-4 w-4" />
                Suggest Best Slot
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Alert className="mt-6">
        <Info className="h-4 w-4" />
        <AlertTitle>Timetable Tips</AlertTitle>
        <AlertDescription>
          Use the "Find Available Slots" feature to quickly locate free time slots for your classes. 
          The system automatically checks for conflicts with teachers, rooms, and student groups. 
          Export your timetable to PDF for easy printing and sharing.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default TimetableGrid;