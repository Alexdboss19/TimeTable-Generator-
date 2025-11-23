"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ManageDataPage = () => {
  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Manage Data</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Add, edit, or delete teachers, classrooms, and subjects for your timetable.
      </p>

      <Tabs defaultValue="teachers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="teachers">Teachers</TabsTrigger>
          <TabsTrigger value="classrooms">Classrooms</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
        </TabsList>
        <TabsContent value="teachers">
          <Card>
            <CardHeader>
              <CardTitle>Manage Teachers</CardTitle>
              <CardDescription>Add new teachers or view existing ones.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <div className="grid flex-1 gap-2">
                  <Label htmlFor="teacherName">Teacher Name</Label>
                  <Input id="teacherName" placeholder="e.g., John Doe" />
                </div>
                <Button className="self-end">Add Teacher</Button>
              </div>
              {/* Placeholder for teachers list */}
              <div className="mt-4 rounded-md border p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">Teacher list will appear here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="classrooms">
          <Card>
            <CardHeader>
              <CardTitle>Manage Classrooms</CardTitle>
              <CardDescription>Add new classrooms or view existing ones.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <div className="grid flex-1 gap-2">
                  <Label htmlFor="classroomName">Classroom Name</Label>
                  <Input id="classroomName" placeholder="e.g., Room 101" />
                </div>
                <Button className="self-end">Add Classroom</Button>
              </div>
              {/* Placeholder for classrooms list */}
              <div className="mt-4 rounded-md border p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">Classroom list will appear here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="subjects">
          <Card>
            <CardHeader>
              <CardTitle>Manage Subjects</CardTitle>
              <CardDescription>Add new subjects or view existing ones.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <div className="grid flex-1 gap-2">
                  <Label htmlFor="subjectName">Subject Name</Label>
                  <Input id="subjectName" placeholder="e.g., Mathematics" />
                </div>
                <Button className="self-end">Add Subject</Button>
              </div>
              {/* Placeholder for subjects list */}
              <div className="mt-4 rounded-md border p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">Subject list will appear here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManageDataPage;