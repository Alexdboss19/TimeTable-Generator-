"use client";

import React, { useEffect, useState } from "react";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Pencil } from "lucide-react";
import { deleteItemFromStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook
import EditClassroomDialog from "./EditClassroomDialog";

interface Classroom {
  id: string;
  name: string;
  createdAt: Date;
}

const ClassroomList = () => {
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook
  const [filteredClassrooms, setFilteredClassrooms] = useState<Classroom[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedClassroom, setSelectedClassroom] = useState<Classroom | null>(null);

  useEffect(() => {
    if (staticData?.classrooms) {
      const lowercasedSearchTerm = searchTerm.toLowerCase();
      const filtered = staticData.classrooms.filter(classroom =>
        classroom.name.toLowerCase().includes(lowercasedSearchTerm)
      );
      setFilteredClassrooms(filtered);
    }
  }, [staticData?.classrooms, searchTerm]);

  const handleDeleteClassroom = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteItemFromStaticData("classrooms", id);
    } catch (error) {
      // Error handled by firestoreUtils
    } finally {
      setLoadingDelete(null);
    }
  };

  const handleEditClick = (classroom: Classroom) => {
    setSelectedClassroom(classroom);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedClassroom(null);
  };

  if (loadingStaticData) {
    return (
      <CardContent className="mt-4 rounded-md border p-4 text-center text-gray-500 dark:text-gray-400">
        Loading classrooms...
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-4 rounded-md border p-4">
      <div className="mb-4">
        <Input
          placeholder="Search classrooms by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      {filteredClassrooms.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No classrooms found.</p>
      ) : (
        <ul className="space-y-2">
          {filteredClassrooms.map((classroom) => (
            <li
              key={classroom.id}
              className="flex items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800"
            >
              <span className="text-gray-800 dark:text-gray-200">{classroom.name}</span>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleEditClick(classroom)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDeleteClassroom(classroom.id)}
                  disabled={loadingDelete === classroom.id}
                >
                  {loadingDelete === classroom.id ? (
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
      <EditClassroomDialog
        isOpen={isEditDialogOpen}
        onClose={handleCloseEditDialog}
        classroom={selectedClassroom}
      />
    </CardContent>
  );
};

export default ClassroomList;