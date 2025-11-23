"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addItemToStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { showError } from "@/utils/toast";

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
      await addItemToStaticData("teachers", { name: teacherName.trim() });
      setTeacherName("");
    } catch (error) {
      // Error handled by firestoreUtils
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