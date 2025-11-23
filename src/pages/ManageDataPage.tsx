"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TeacherForm from "@/components/TeacherForm";
import TeacherList from "@/components/TeacherList";
import ClassroomForm from "@/components/ClassroomForm";
import ClassroomList from "@/components/ClassroomList";
import SubjectForm from "@/components/SubjectForm"; // Import SubjectForm
import SubjectList from "@/components/SubjectList"; // Import SubjectList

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
              <TeacherForm />
              <TeacherList />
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
              <ClassroomForm />
              <ClassroomList />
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
              <SubjectForm /> {/* Use the SubjectForm component */}
              <SubjectList /> {/* Use the SubjectList component */}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManageDataPage;