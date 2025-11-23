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
import { updateItemInStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { showError } from "@/utils/toast";

interface Subject {
  id: string;
  name: string;
  createdAt: Date; // Added createdAt to match Item interface
}

interface EditSubjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subject: Subject | null;
}

const EditSubjectDialog = ({ isOpen, onClose, subject }: EditSubjectDialogProps) => {
  const [editedName, setEditedName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (subject) {
      setEditedName(subject.name);
    }
  }, [subject]);

  const handleSave = async () => {
    if (!subject) return;
    if (!editedName.trim()) {
      showError("Subject name cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      await updateItemInStaticData("subjects", { ...subject, name: editedName.trim() });
      onClose();
    } catch (error) {
      // Error handled by firestoreUtils
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Subject</DialogTitle>
          <DialogDescription>
            Make changes to the subject's name here. Click save when you're done.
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

export default EditSubjectDialog;