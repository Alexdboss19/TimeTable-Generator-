"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import TeacherForm from "@/components/TeacherForm";
import TeacherList from "@/components/TeacherList";
import ClassroomForm from "@/components/ClassroomForm";
import ClassroomList from "@/components/ClassroomList";
import SubjectForm from "@/components/SubjectForm";
import SubjectList from "@/components/SubjectList";
import CourseForm from "@/components/CourseForm"; // Import CourseForm
import CourseList from "@/components/CourseList"; // Import CourseList

const ManageDataPage = () => {
  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Manage Data</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        Add, edit, or delete teachers, classrooms, subjects, and courses for your timetable.
      </p>

      <Tabs defaultValue="teachers" className="w-full">
        <TabsList className="grid w-full grid-cols-4"> {/* Changed to grid-cols-4 for the new tab */}
          <TabsTrigger value="teachers">Teachers</TabsTrigger>
          <TabsTrigger value="classrooms">Classrooms</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="courses">Courses</TabsTrigger> {/* New tab for Courses */}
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
              <SubjectForm />
              <SubjectList />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="courses"> {/* New TabsContent for Courses */}
          <Card>
            <CardHeader>
              <CardTitle>Manage Courses</CardTitle>
              <CardDescription>Define new courses by combining subjects, teachers, and classrooms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <CourseForm />
              <CourseList />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManageDataPage;