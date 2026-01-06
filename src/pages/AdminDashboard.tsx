"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS, RoomType, BlockType, UserType, StudentGroupType } from "@/lib/constants";

const AdminDashboard = () => {
  // State for rooms
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [roomName, setRoomName] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(30);
  const [roomType, setRoomType] = useState<"lab" | "classroom">("classroom");

  // State for blocks
  const [blocks, setBlocks] = useState<BlockType[]>([]);
  const [blockDay, setBlockDay] = useState("Monday");
  const [blockPeriod, setBlockPeriod] = useState(1);
  const [blockStartTime, setBlockStartTime] = useState("08:00");
  const [blockEndTime, setBlockEndTime] = useState("09:00");

  // State for teachers
  const [teachers, setTeachers] = useState<UserType[]>([]);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");

  // State for student groups
  const [studentGroups, setStudentGroups] = useState<StudentGroupType[]>([]);
  const [groupName, setGroupName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("Grade 11");
  const [groupSubject, setGroupSubject] = useState("");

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
        type: roomType
      });

      showSuccess("Room added successfully!");
      setRoomName("");
      setRoomCapacity(30);
      setRoomType("classroom");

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

  // Add block
  const handleAddBlock = async () => {
    try {
      const blocksRef = collection(db, DB_COLLECTIONS.BLOCKS);
      await addDoc(blocksRef, {
        day: blockDay,
        period: blockPeriod,
        startTime: blockStartTime,
        endTime: blockEndTime
      });

      showSuccess("Time block added successfully!");
      setBlockDay("Monday");
      setBlockPeriod(1);
      setBlockStartTime("08:00");
      setBlockEndTime("09:00");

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
        role: "teacher"
      });

      showSuccess("Teacher added successfully!");
      setTeacherName("");
      setTeacherEmail("");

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
        subject: groupSubject.trim() || null
      });

      showSuccess("Student group added successfully!");
      setGroupName("");
      setGradeLevel("Grade 11");
      setGroupSubject("");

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
              <CardDescription>Add and view available rooms.</CardDescription>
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
              <Button onClick={handleAddRoom} className="w-full max-w-xs">
                Add Room
              </Button>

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
              <Button onClick={handleAddBlock} className="w-full max-w-xs">
                Add Time Block
              </Button>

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
              <CardDescription>Add and view teachers.</CardDescription>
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
              <Button onClick={handleAddTeacher} className="w-full max-w-xs">
                Add Teacher
              </Button>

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
              <CardDescription>Add and view student groups.</CardDescription>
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
              <Button onClick={handleAddStudentGroup} className="w-full max-w-xs">
                Add Student Group
              </Button>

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
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;