"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";
import { showSuccess, showError } from "@/utils/toast";

const TeacherForm = () => {
  const [teacherName, setTeacherName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddTeacher = async () => {
    if (!teacherName.trim()) {
      showError("Teacher name cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "teachers"), {
        name: teacherName.trim(),
        createdAt: new Date(),
      });
      showSuccess("Teacher added successfully!");
      setTeacherName("");
    } catch (error) {
      console.error("Error adding teacher: ", error);
      showError("Failed to add teacher.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex space-x-2">
      <div className="grid flex-1 gap-2">
        <Label htmlFor="teacherName">Teacher Name</Label>
        <Input
          id="teacherName"
          placeholder="e.g., John Doe"
          value={teacherName}
          onChange={(e) => setTeacherName(e.target.value)}
          disabled={loading}
        />
      </div>
      <Button onClick={handleAddTeacher} className="self-end" disabled={loading}>
        {loading ? "Adding..." : "Add Teacher"}
      </Button>
    </div>
  );
};

export default TeacherForm;