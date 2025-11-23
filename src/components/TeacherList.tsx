"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input"; // Import Input component
import { Trash2, Pencil } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import EditTeacherDialog from "./EditTeacherDialog";

interface Teacher {
  id: string;
  name: string;
  createdAt: Date;
}

const TeacherList = () => {
  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]); // Store all teachers
  const [filteredTeachers, setFilteredTeachers] = useState<Teacher[]>([]); // Store filtered teachers
  const [searchTerm, setSearchTerm] = useState(""); // State for search input
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  useEffect(() => {
    const q = query(collection(db, "teachers"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const teachersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Teacher[];
      setAllTeachers(teachersData);
    }, (error) => {
      console.error("Error fetching teachers: ", error);
      showError("Failed to load teachers.");
    });

    return () => unsubscribe();
  }, []);

  // Effect to filter teachers whenever allTeachers or searchTerm changes
  useEffect(() => {
    const lowercasedSearchTerm = searchTerm.toLowerCase();
    const filtered = allTeachers.filter(teacher =>
      teacher.name.toLowerCase().includes(lowercasedSearchTerm)
    );
    setFilteredTeachers(filtered);
  }, [allTeachers, searchTerm]);

  const handleDeleteTeacher = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteDoc(doc(db, "teachers", id));
      showSuccess("Teacher deleted successfully!");
    } catch (error) {
      console.error("Error deleting teacher: ", error);
      showError("Failed to delete teacher.");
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