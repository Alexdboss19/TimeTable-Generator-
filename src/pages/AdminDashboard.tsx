"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, RoomType, BlockType, UserType, StudentGroupType } from "@/lib/constants";
import { importTeachersFromCSV, importRoomsFromCSV, importStudentGroupsFromCSV } from "@/utils/csvImport";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Trash2, Pencil, PlusCircle, FileUp } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info } from "lucide-react";

const AdminDashboard = () => {
  // State for rooms
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [roomName, setRoomName] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(30);
  const [roomType, setRoomType] = useState<"lab" | "classroom">("classroom");
  const [editingRoom, setEditingRoom] = useState<RoomType | null>(null);

  // State for blocks
  const [blocks, setBlocks] = useState<BlockType[]>([]);
  const [blockDay, setBlockDay] = useState("Monday");
  const [blockPeriod, setBlockPeriod] = useState(1);
  const [blockStartTime, setBlockStartTime] = useState("08:00");
  const [blockEndTime, setBlockEndTime] = useState("09:00");
  const [editingBlock, setEditingBlock] = useState<BlockType | null>(null);

  // State for teachers
  const [teachers, setTeachers] = useState<UserType[]>([]);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [editingTeacher, setEditingTeacher] = useState<UserType | null>(null);

  // State for student groups
  const [studentGroups, setStudentGroups] = useState<StudentGroupType[]>([]);
  const [groupName, setGroupName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("Grade 11");
  const [groupSubject, setGroupSubject] = useState("");
  const [editingGroup, setEditingGroup] = useState<StudentGroupType | null>(null);

  // CSV Import states
  const [isCSVImportOpen, setIsCSVImportOpen] = useState(false);
  const [csvImportType, setCsvImportType] = useState<"teachers" | "rooms" | "groups">("teachers");
  const [csvText, setCsvText] = useState("");
  const [csvExample, setCsvExample] = useState("");

  // Loading states
  const [loading, setLoading] = useState(true);

  // Fetch all data on component mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch rooms
        const roomsRef = collection(db, DB_COLLECTIONS.ROOMS);
        const roomsSnapshot = await getDocs(roomsRef);
        const roomsData = roomsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as RoomType[];
        setRooms(roomsData);

        // Fetch blocks
        const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
        const blocksSnapshot = await getDocs(blocksRef);
        const blocksData = blocksSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as BlockType[];
        setBlocks(blocksData);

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

        showSuccess("Data loaded successfully!");
      } catch (error) {
        console.error("Error fetching data:", error);
        showError("Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update CSV example when import type changes
  useEffect(() => {
    if (csvImportType === "teachers") {
      setCsvExample("name,email\nJohn Smith,john.smith@school.com\nJane Doe,jane.doe@school.com");
    } else if (csvImportType === "rooms") {
      setCsvExample("name,capacity,type\nScience Lab 1,30,lab\nMath Room 101,25,classroom");
    } else if (csvImportType === "groups") {
      setCsvExample("name,gradeLevel,subject\nGrade 11 Physics,Grade 11,Physics\nGrade 10 Math,Grade 10,Mathematics");
    }
  }, [csvImportType]);

  // Add room
  const handleAddRoom = async () => {
    if (!roomName.trim()) {
      showError("Room name cannot be empty");
      return;
    }

    try {
      const roomsRef = collection(db, DB_COLLECTIONS.ROOMS);
      await addDoc(roomsRef, {
        name: roomName.trim(),
        capacity: roomCapacity,
        type: roomType,
        createdAt: new Date()
      });

      showSuccess("Room added successfully!");
      resetRoomForm();

      // Refresh rooms list
      const roomsSnapshot = await getDocs(roomsRef);
      const roomsData = roomsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as RoomType[];
      setRooms(roomsData);
    } catch (error) {
      console.error("Error adding room:", error);
      showError("Failed to add room");
    }
  };

  // Update room
  const handleUpdateRoom = async () => {
    if (!editingRoom || !roomName.trim()) {
      showError("Room name cannot be empty");
      return;
    }

    try {
      const roomRef = doc(db, DB_COLLECTIONS.ROOMS, editingRoom.id);
      await updateDoc(roomRef, {
        name: roomName.trim(),
        capacity: roomCapacity,
        type: roomType
      });

      showSuccess("Room updated successfully!");
      resetRoomForm();

      // Refresh rooms list
      const roomsRef = collection(db, DB_COLLECTIONS.ROOMS);
      const roomsSnapshot = await getDocs(roomsRef);
      const roomsData = roomsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as RoomType[];
      setRooms(roomsData);
    } catch (error) {
      console.error("Error updating room:", error);
      showError("Failed to update room");
    }
  };

  // Delete room
  const handleDeleteRoom = async (roomId: string) => {
    try {
      await deleteDoc(doc(db, DB_COLLECTIONS.ROOMS, roomId));
      showSuccess("Room deleted successfully!");

      // Refresh rooms list
      const roomsRef = collection(db, DB_COLLECTIONS.ROOMS);
      const roomsSnapshot = await getDocs(roomsRef);
      const roomsData = roomsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as RoomType[];
      setRooms(roomsData);
    } catch (error) {
      console.error("Error deleting room:", error);
      showError("Failed to delete room");
    }
  };

  // Add block
  const handleAddBlock = async () => {
    try {
      const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
      await addDoc(blocksRef, {
        day: blockDay,
        period: blockPeriod,
        startTime: blockStartTime,
        endTime: blockEndTime,
        createdAt: new Date()
      });

      showSuccess("Time block added successfully!");
      resetBlockForm();

      // Refresh blocks list
      const blocksSnapshot = await getDocs(blocksRef);
      const blocksData = blocksSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlockType[];
      setBlocks(blocksData);
    } catch (error) {
      console.error("Error adding block:", error);
      showError("Failed to add time block");
    }
  };

  // Update block
  const handleUpdateBlock = async () => {
    if (!editingBlock) return;

    try {
      const blockRef = doc(db, DB_COLLECTIONS.BLOCKS, editingBlock.id);
      await updateDoc(blockRef, {
        day: blockDay,
        period: blockPeriod,
        startTime: blockStartTime,
        endTime: blockEndTime
      });

      showSuccess("Time block updated successfully!");
      resetBlockForm();

      // Refresh blocks list
      const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
      const blocksSnapshot = await getDocs(blocksRef);
      const blocksData = blocksSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlockType[];
      setBlocks(blocksData);
    } catch (error) {
      console.error("Error updating block:", error);
      showError("Failed to update time block");
    }
  };

  // Delete block
  const handleDeleteBlock = async (blockId: string) => {
    try {
      await deleteDoc(doc(db, DB_COLLECTIONS.BLOCKS, blockId));
      showSuccess("Time block deleted successfully!");

      // Refresh blocks list
      const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
      const blocksSnapshot = await getDocs(blocksRef);
      const blocksData = blocksSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlockType[];
      setBlocks(blocksData);
    } catch (error) {
      console.error("Error deleting block:", error);
      showError("Failed to delete time block");
    }
  };

  // Add teacher
  const handleAddTeacher = async () => {
    if (!teacherName.trim() || !teacherEmail.trim()) {
      showError("Name and email are required");
      return;
    }

    try {
      const usersRef = collection(db, DB_COLLECTIONS.USERS);
      await addDoc(usersRef, {
        name: teacherName.trim(),
        email: teacherEmail.trim(),
        role: "teacher",
        createdAt: new Date()
      });

      showSuccess("Teacher added successfully!");
      resetTeacherForm();

      // Refresh teachers list
      const teachersQuery = query(usersRef, where("role", "==", "teacher"));
      const teachersSnapshot = await getDocs(teachersQuery);
      const teachersData = teachersSnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as UserType[];
      setTeachers(teachersData);
    } catch (error) {
      console.error("Error adding teacher:", error);
      showError("Failed to add teacher");
    }
  };

  // Update teacher
  const handleUpdateTeacher = async () => {
    if (!editingTeacher || !teacherName.trim() || !teacherEmail.trim()) {
      showError("Name and email are required");
      return;
    }

    try {
      const teacherRef = doc(db, DB_COLLECTIONS.USERS, editingTeacher.uid);
      await updateDoc(teacherRef, {
        name: teacherName.trim(),
        email: teacherEmail.trim()
      });

      showSuccess("Teacher updated successfully!");
      resetTeacherForm();

      // Refresh teachers list
      const usersRef = collection(db, DB_COLLECTIONS.USERS);
      const teachersQuery = query(usersRef, where("role", "==", "teacher"));
      const teachersSnapshot = await getDocs(teachersQuery);
      const teachersData = teachersSnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as UserType[];
      setTeachers(teachersData);
    } catch (error) {
      console.error("Error updating teacher:", error);
      showError("Failed to update teacher");
    }
  };

  // Delete teacher
  const handleDeleteTeacher = async (teacherId: string) => {
    try {
      await deleteDoc(doc(db, DB_COLLECTIONS.USERS, teacherId));
      showSuccess("Teacher deleted successfully!");

      // Refresh teachers list
      const usersRef = collection(db, DB_COLLECTIONS.USERS);
      const teachersQuery = query(usersRef, where("role", "==", "teacher"));
      const teachersSnapshot = await getDocs(teachersQuery);
      const teachersData = teachersSnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as UserType[];
      setTeachers(teachersData);
    } catch (error) {
      console.error("Error deleting teacher:", error);
      showError("Failed to delete teacher");
    }
  };

  // Add student group
  const handleAddStudentGroup = async () => {
    if (!groupName.trim() || !gradeLevel.trim()) {
      showError("Group name and grade level are required");
      return;
    }

    try {
      const groupsRef = collection(db, DB_COLLECTIONS.STUDENT_GROUPS);
      await addDoc(groupsRef, {
        name: groupName.trim(),
        gradeLevel: gradeLevel,
        subject: groupSubject.trim() || null,
        createdAt: new Date()
      });

      showSuccess("Student group added successfully!");
      resetGroupForm();

      // Refresh student groups list
      const groupsSnapshot = await getDocs(groupsRef);
      const groupsData = groupsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StudentGroupType[];
      setStudentGroups(groupsData);
    } catch (error) {
      console.error("Error adding student group:", error);
      showError("Failed to add student group");
    }
  };

  // Update student group
  const handleUpdateStudentGroup = async () => {
    if (!editingGroup || !groupName.trim() || !gradeLevel.trim()) {
      showError("Group name and grade level are required");
      return;
    }

    try {
      const groupRef = doc(db, DB_COLLECTIONS.STUDENT_GROUPS, editingGroup.id);
      await updateDoc(groupRef, {
        name: groupName.trim(),
        gradeLevel: gradeLevel,
        subject: groupSubject.trim() || null
      });

      showSuccess("Student group updated successfully!");
      resetGroupForm();

      // Refresh student groups list
      const groupsRef = collection(db, DB_COLLECTIONS.STUDENT_GROUPS);
      const groupsSnapshot = await getDocs(groupsRef);
      const groupsData = groupsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StudentGroupType[];
      setStudentGroups(groupsData);
    } catch (error) {
      console.error("Error updating student group:", error);
      showError("Failed to update student group");
    }
  };

  // Delete student group
  const handleDeleteStudentGroup = async (groupId: string) => {
    try {
      await deleteDoc(doc(db, DB_COLLECTIONS.STUDENT_GROUPS, groupId));
      showSuccess("Student group deleted successfully!");

      // Refresh student groups list
      const groupsRef = collection(db, DB_COLLECTIONS.STUDENT_GROUPS);
      const groupsSnapshot = await getDocs(groupsRef);
      const groupsData = groupsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StudentGroupType[];
      setStudentGroups(groupsData);
    } catch (error) {
      console.error("Error deleting student group:", error);
      showError("Failed to delete student group");
    }
  };

  // CSV Import handler
  const handleCSVImport = async () => {
    if (!csvText.trim()) {
      showError("Please paste CSV data");
      return;
    }

    try {
      let successCount = 0;

      if (csvImportType === "teachers") {
        successCount = await importTeachersFromCSV(csvText);
      } else if (csvImportType === "rooms") {
        successCount = await importRoomsFromCSV(csvText);
      } else if (csvImportType === "groups") {
        successCount = await importStudentGroupsFromCSV(csvText);
      }

      if (successCount > 0) {
        // Refresh data after import
        const fetchData = async () => {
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
        };

        fetchData();
      }
    } catch (error) {
      console.error("Error during CSV import:", error);
      showError("Failed to import data from CSV");
    }
  };

  // Helper functions to reset forms
  const resetRoomForm = () => {
    setRoomName("");
    setRoomCapacity(30);
    setRoomType("classroom");
    setEditingRoom(null);
  };

  const resetBlockForm = () => {
    setBlockDay("Monday");
    setBlockPeriod(1);
    setBlockStartTime("08:00");
    setBlockEndTime("09:00");
    setEditingBlock(null);
  };

  const resetTeacherForm = () => {
    setTeacherName("");
    setTeacherEmail("");
    setEditingTeacher(null);
  };

  const resetGroupForm = () => {
    setGroupName("");
    setGradeLevel("Grade 11");
    setGroupSubject("");
    setEditingGroup(null);
  };

  // Helper functions to start editing
  const startEditingRoom = (room: RoomType) => {
    setEditingRoom(room);
    setRoomName(room.name);
    setRoomCapacity(room.capacity);
    setRoomType(room.type);
  };

  const startEditingBlock = (block: BlockType) => {
    setEditingBlock(block);
    setBlockDay(block.day);
    setBlockPeriod(block.period);
    setBlockStartTime(block.startTime);
    setBlockEndTime(block.endTime);
  };

  const startEditingTeacher = (teacher: UserType) => {
    setEditingTeacher(teacher);
    setTeacherName(teacher.name || "");
    setTeacherEmail(teacher.email || "");
  };

  const startEditingGroup = (group: StudentGroupType) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGradeLevel(group.gradeLevel);
    setGroupSubject(group.subject || "");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Admin Dashboard</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Manage rooms, time blocks, teachers, and student groups.
      </p>

      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertTitle>Important Note</AlertTitle>
        <AlertDescription>
          Use the CSV Import feature to quickly add multiple teachers, rooms, or student groups at once.
          This is much faster than adding them one by one!
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="rooms" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="rooms">Rooms</TabsTrigger>
          <TabsTrigger value="blocks">Time Blocks</TabsTrigger>
          <TabsTrigger value="teachers">Teachers</TabsTrigger>
          <TabsTrigger value="groups">Student Groups</TabsTrigger>
        </TabsList>

        {/* Rooms Tab */}
        <TabsContent value="rooms">
          <Card>
            <CardHeader>
              <CardTitle>Manage Rooms</CardTitle>
              <CardDescription>Add, edit, or delete rooms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="roomName">Room Name</Label>
                  <Input
                    id="roomName"
                    placeholder="e.g., Science Lab 1"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="roomCapacity">Capacity</Label>
                  <Input
                    id="roomCapacity"
                    type="number"
                    value={roomCapacity}
                    onChange={(e) => setRoomCapacity(parseInt(e.target.value) || 0)}
                    min="1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="roomType">Type</Label>
                  <Select value={roomType} onValueChange={(value: "lab" | "classroom") => setRoomType(value)}>
                    <SelectTrigger id="roomType">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="classroom">Classroom</SelectItem>
                      <SelectItem value="lab">Lab</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-2">
                {editingRoom ? (
                  <>
                    <Button onClick={handleUpdateRoom}>
                      <Pencil className="mr-2 h-4 w-4" /> Update Room
                    </Button>
                    <Button variant="outline" onClick={resetRoomForm}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleAddRoom}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Room
                  </Button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Existing Rooms</h3>
                {rooms.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No rooms added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {rooms.map((room) => (
                      <li key={room.id} className="flex items-center justify-between p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-200">{room.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Capacity: {room.capacity}, Type: {room.type}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditingRoom(room)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteRoom(room.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Blocks Tab */}
        <TabsContent value="blocks">
          <Card>
            <CardHeader>
              <CardTitle>Manage Time Blocks</CardTitle>
              <CardDescription>Define the school's time schedule.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="blockDay">Day</Label>
                  <Select value={blockDay} onValueChange={setBlockDay}>
                    <SelectTrigger id="blockDay">
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Monday">Monday</SelectItem>
                      <SelectItem value="Tuesday">Tuesday</SelectItem>
                      <SelectItem value="Wednesday">Wednesday</SelectItem>
                      <SelectItem value="Thursday">Thursday</SelectItem>
                      <SelectItem value="Friday">Friday</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="blockPeriod">Period</Label>
                  <Input
                    id="blockPeriod"
                    type="number"
                    value={blockPeriod}
                    onChange={(e) => setBlockPeriod(parseInt(e.target.value) || 1)}
                    min="1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="blockStartTime">Start Time</Label>
                  <Input
                    id="blockStartTime"
                    type="time"
                    value={blockStartTime}
                    onChange={(e) => setBlockStartTime(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="blockEndTime">End Time</Label>
                  <Input
                    id="blockEndTime"
                    type="time"
                    value={blockEndTime}
                    onChange={(e) => setBlockEndTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                {editingBlock ? (
                  <>
                    <Button onClick={handleUpdateBlock}>
                      <Pencil className="mr-2 h-4 w-4" /> Update Block
                    </Button>
                    <Button variant="outline" onClick={resetBlockForm}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleAddBlock}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Time Block
                  </Button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Existing Time Blocks</h3>
                {blocks.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No time blocks added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {blocks.map((block) => (
                      <li key={block.id} className="flex items-center justify-between p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-200">
                            {block.day} Period {block.period}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {block.startTime} - {block.endTime}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditingBlock(block)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteBlock(block.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Teachers Tab */}
        <TabsContent value="teachers">
          <Card>
            <CardHeader>
              <CardTitle>Manage Teachers</CardTitle>
              <CardDescription>Add, edit, or delete teachers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="teacherName">Name</Label>
                  <Input
                    id="teacherName"
                    placeholder="e.g., John Smith"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="teacherEmail">Email</Label>
                  <Input
                    id="teacherEmail"
                    type="email"
                    placeholder="e.g., john.smith@school.com"
                    value={teacherEmail}
                    onChange={(e) => setTeacherEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                {editingTeacher ? (
                  <>
                    <Button onClick={handleUpdateTeacher}>
                      <Pencil className="mr-2 h-4 w-4" /> Update Teacher
                    </Button>
                    <Button variant="outline" onClick={resetTeacherForm}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleAddTeacher}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Teacher
                  </Button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Existing Teachers</h3>
                {teachers.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No teachers added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {teachers.map((teacher) => (
                      <li key={teacher.uid} className="flex items-center justify-between p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-200">{teacher.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{teacher.email}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditingTeacher(teacher)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteTeacher(teacher.uid)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Student Groups Tab */}
        <TabsContent value="groups">
          <Card>
            <CardHeader>
              <CardTitle>Manage Student Groups</CardTitle>
              <CardDescription>Add, edit, or delete student groups.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="groupName">Group Name</Label>
                  <Input
                    id="groupName"
                    placeholder="e.g., Grade 11 Physics"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="gradeLevel">Grade Level</Label>
                  <Select value={gradeLevel} onValueChange={setGradeLevel}>
                    <SelectTrigger id="gradeLevel">
                      <SelectValue placeholder="Select grade level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Grade 9">Grade 9</SelectItem>
                      <SelectItem value="Grade 10">Grade 10</SelectItem>
                      <SelectItem value="Grade 11">Grade 11</SelectItem>
                      <SelectItem value="Grade 12">Grade 12</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="groupSubject">Subject (Optional)</Label>
                  <Input
                    id="groupSubject"
                    placeholder="e.g., Physics"
                    value={groupSubject}
                    onChange={(e) => setGroupSubject(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                {editingGroup ? (
                  <>
                    <Button onClick={handleUpdateStudentGroup}>
                      <Pencil className="mr-2 h-4 w-4" /> Update Group
                    </Button>
                    <Button variant="outline" onClick={resetGroupForm}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleAddStudentGroup}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Student Group
                  </Button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Existing Student Groups</h3>
                {studentGroups.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No student groups added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {studentGroups.map((group) => (
                      <li key={group.id} className="flex items-center justify-between p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-200">{group.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {group.gradeLevel} {group.subject ? ` - ${group.subject}` : ''}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditingGroup(group)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteStudentGroup(group.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isCSVImportOpen} onOpenChange={setIsCSVImportOpen}>
        <DialogTrigger asChild>
          <Button className="mt-6">
            <FileUp className="mr-2 h-4 w-4" /> Import from CSV
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>CSV Import</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="importType">Import Type</Label>
              <Select
                value={csvImportType}
                onValueChange={(value: "teachers" | "rooms" | "groups") => setCsvImportType(value)}
              >
                <SelectTrigger id="importType">
                  <SelectValue placeholder="Select import type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="teachers">Teachers</SelectItem>
                  <SelectItem value="rooms">Rooms</SelectItem>
                  <SelectItem value="groups">Student Groups</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>CSV Format Example</Label>
              <div className="p-3 border rounded bg-gray-50 dark:bg-gray-800 text-sm font-mono">
                <pre>{csvExample}</pre>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="csvData">Paste CSV Data</Label>
              <Textarea
                id="csvData"
                placeholder="Paste your CSV data here..."
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={10}
                className="font-mono"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCSVImport}>
              <Upload className="mr-2 h-4 w-4" /> Import Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;