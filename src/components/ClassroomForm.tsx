"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addItemToStaticData } from "@/utils/firestoreUtils"; // Import from new utils
import { showError } from "@/utils/toast";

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
      await addItemToStaticData("classrooms", { name: classroomName.trim() });
      setClassroomName("");
    } catch (error) {
      // Error handled by firestoreUtils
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