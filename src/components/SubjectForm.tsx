"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { showSuccess, showError } from "@/utils/toast";

const SubjectForm = () => {
  const [subjectName, setSubjectName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddSubject = async () => {
    if (!subjectName.trim()) {
      showError("Subject name cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "subjects"), {
        name: subjectName.trim(),
        createdAt: new Date(),
      });
      showSuccess("Subject added successfully!");
      setSubjectName("");
    } catch (error) {
      console.error("Error adding subject: ", error);
      showError("Failed to add subject.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex space-x-2">
      <div className="grid flex-1 gap-2">
        <Label htmlFor="subjectName">Subject Name</Label>
        <Input
          id="subjectName"
          placeholder="e.g., Mathematics"
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          disabled={loading}
        />
      </div>
      <Button onClick={handleAddSubject} className="self-end" disabled={loading}>
        {loading ? "Adding..." : "Add Subject"}
      </Button>
    </div>
  );
};

export default SubjectForm;