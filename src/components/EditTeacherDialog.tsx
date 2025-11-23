"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { showError, showSuccess } from "@/utils/toast";

interface Teacher {
  id: string;
  name: string;
}

interface EditTeacherDialogProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: Teacher | null;
}

const EditTeacherDialog = ({ isOpen, onClose, teacher }: EditTeacherDialogProps) => {
  const [editedName, setEditedName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (teacher) {
      setEditedName(teacher.name);
    }
  }, [teacher]);

  const handleSave = async () => {
    if (!teacher) return;
    if (!editedName.trim()) {
      showError("Teacher name cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      const teacherRef = doc(db, "teachers", teacher.id);
      await updateDoc(teacherRef, {
        name: editedName.trim(),
      });
      showSuccess("Teacher updated successfully!");
      onClose();
    } catch (error) {
      console.error("Error updating teacher: ", error);
      showError("Failed to update teacher.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Teacher</DialogTitle>
          <DialogDescription>
            Make changes to the teacher's name here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input
              id="name"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
              className="col-span-3"
              disabled={loading}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditTeacherDialog;