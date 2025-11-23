"use client";

import React, { useEffect, useState } from "react";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Pencil } from "lucide-react";
import { deleteItemFromStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { useStaticData } from "@/hooks/use-static-data"; // Import the new hook
import EditSubjectDialog from "./EditSubjectDialog";

interface Subject {
  id: string;
  name: string;
  createdAt: Date;
}

const SubjectList = () => {
  const { staticData, loadingStaticData } = useStaticData(); // Use the new hook
  const [filteredSubjects, setFilteredSubjects] = useState<Subject[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  useEffect(() => {
    if (staticData?.subjects) {
      const lowercasedSearchTerm = searchTerm.toLowerCase();
      const filtered = staticData.subjects.filter(subject =>
        subject.name.toLowerCase().includes(lowercasedSearchTerm)
      );
      setFilteredSubjects(filtered);
    }
  }, [staticData?.subjects, searchTerm]);

  const handleDeleteSubject = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteItemFromStaticData("subjects", id);
    } catch (error) {
      // Error handled by firestoreUtils
    } finally {
      setLoadingDelete(null);
    }
  };

  const handleEditClick = (subject: Subject) => {
    setSelectedSubject(subject);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedSubject(null);
  };

  if (loadingStaticData) {
    return (
      <CardContent className="mt-4 rounded-md border p-4 text-center text-gray-500 dark:text-gray-400">
        Loading subjects...
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-4 rounded-md border p-4">
      <div className="mb-4">
        <Input
          placeholder="Search subjects by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      {filteredSubjects.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No subjects found.</p>
      ) : (
        <ul className="space-y-2">
          {filteredSubjects.map((subject) => (
            <li
              key={subject.id}
              className="flex items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800"
            >
              <span className="text-gray-800 dark:text-gray-200">{subject.name}</span>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleEditClick(subject)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDeleteSubject(subject.id)}
                  disabled={loadingDelete === subject.id}
                >
                  {loadingDelete === subject.id ? (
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
      <EditSubjectDialog
        isOpen={isEditDialogOpen}
        onClose={handleCloseEditDialog}
        subject={selectedSubject}
      />
    </CardContent>
  );
};

export default SubjectList;