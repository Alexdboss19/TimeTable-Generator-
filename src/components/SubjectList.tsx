"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, Pencil } from "lucide-react"; // Import Pencil icon
import { showError, showSuccess } from "@/utils/toast";
import EditSubjectDialog from "./EditSubjectDialog"; // Import the new dialog component

interface Subject {
  id: string;
  name: string;
  createdAt: Date;
}

const SubjectList = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  useEffect(() => {
    const q = query(collection(db, "subjects"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const subjectsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Subject[];
      setSubjects(subjectsData);
    }, (error) => {
      console.error("Error fetching subjects: ", error);
      showError("Failed to load subjects.");
    });

    return () => unsubscribe();
  }, []);

  const handleDeleteSubject = async (id: string) => {
    setLoadingDelete(id);
    try {
      await deleteDoc(doc(db, "subjects", id));
      showSuccess("Subject deleted successfully!");
    } catch (error) {
      console.error("Error deleting subject: ", error);
      showError("Failed to delete subject.");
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

  return (
    <CardContent className="mt-4 rounded-md border p-4">
      {subjects.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No subjects added yet.</p>
      ) : (
        <ul className="space-y-2">
          {subjects.map((subject) => (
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