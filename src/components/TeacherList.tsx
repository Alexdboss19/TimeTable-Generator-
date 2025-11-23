"use client";

import React, { useEffect, useState } from "react";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Pencil } from "lucide-react";
import { deleteItemFromStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook
import EditTeacherDialog from "./EditTeacherDialog";

interface Teacher {
  id: string;
  name: string;
  createdAt: Date;
}

const TeacherList = () => {
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook
  const [filteredTeachers, setFilteredTeachers] = useState<Teacher[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  useEffect(() => {
    if (staticData?.teachers) {
      const lowercasedSearchTerm = searchTerm.toLowerCase();
      const filtered = staticData.teachers.filter(teacher =>
        teacher.name.toLowerCase().includes(lowercasedSearchTerm)
      );
      setFilteredTeachers(filtered);
    }
  }, [staticData?.teachers, searchTerm]);

  const handleDeleteTeacher = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteItemFromStaticData("teachers", id);
    } catch (error) {
      // Error handled by firestoreUtils
    } finally {
      setLoadingDelete(null);
    }
  };

  const handleEditClick = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedTeacher(null);
  };

  if (loadingStaticData) {
    return (
      <CardContent className="mt-4 rounded-md border p-4 text-center text-gray-500 dark:text-gray-400">
        Loading teachers...
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-4 rounded-md border p-4">
      <div className="mb-4">
        <Input
          placeholder="Search teachers by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      {filteredTeachers.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No teachers found.</p>
      ) : (
        <ul className="space-y-2">
          {filteredTeachers.map((teacher) => (
            <li
              key={teacher.id}
              className="flex items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800"
            >
              <span className="text-gray-800 dark:text-gray-200">{teacher.name}</span>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleEditClick(teacher)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDeleteTeacher(teacher.id)}
                  disabled={loadingDelete === teacher.id}
                >
                  {loadingDelete === teacher.id ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <EditTeacherDialog
        isOpen={isEditDialogOpen}
        onClose={handleCloseEditDialog}
        teacher={selectedTeacher}
      />
    </CardContent>
  );
};

export default TeacherList;