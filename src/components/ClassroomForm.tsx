"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { showSuccess, showError } from "@/utils/toast";

const ClassroomForm = () => {
  const [classroomName, setClassroomName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddClassroom = async () => {
    if (!classroomName.trim()) {
      showError("Classroom name cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "classrooms"), {
        name: classroomName.trim(),
        createdAt: new Date(),
      });
      showSuccess("Classroom added successfully!");
      setClassroomName("");
    } catch (error) {
      console.error("Error adding classroom: ", error);
      showError("Failed to add classroom.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex space-x-2">
      <div className="grid flex-1 gap-2">
        <Label htmlFor="classroomName">Classroom Name</Label>
        <Input
          id="classroomName"
          placeholder="e.g., Room 101"
          value={classroomName}
          onChange={(e) => setClassroomName(e.target.value)}
          disabled={loading}
        />
      </div>
      <Button onClick={handleAddClassroom} className="self-end" disabled={loading}>
        {loading ? "Adding..." : "Add Classroom"}
      </Button>
    </div>
  );
};

export default ClassroomForm;