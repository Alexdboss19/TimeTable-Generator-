"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, doc, updateDoc, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/AuthContext"; // To check current user's role

interface AppUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
}

const UserManagementPage = () => {
  const { user: currentUser, role: currentUserRole } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUserRole !== "admin") {
      setLoading(false);
      return; // Only admin can view this page
    }

    const q = query(collection(db, "users"), orderBy("name"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as AppUser[];
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users: ", error);
      showError("Failed to load users.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserRole]);

  const handleRoleChange = async (userId: string, newRole: "admin" | "user") => {
    if (currentUserRole !== "admin") {
      showError("You do not have permission to change user roles.");
      return;
    }
    if (currentUser?.uid === userId && newRole !== "admin") {
      showError("You cannot demote yourself from admin.");
      return;
    }

    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { role: newRole });
      showSuccess(`User role updated to ${newRole} successfully!`);
    } catch (error) {
      console.error("Error updating user role: ", error);
      showError("Failed to update user role.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading users...</p>
      </div>
    );
  }

  if (currentUserRole !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-red-600 dark:text-red-400">Access Denied: You do not have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">User Management</h2>
      <p className="mb-8 text-lg text-gray-700 dark:text-gray-300">
        View and manage roles for all users in the application.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Change user roles as needed.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {users.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No users found.</p>
          ) : (
            <ul className="space-y-3">
              {users.map((user) => (
                <li key={user.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-md bg-gray-50 p-3 dark:bg-gray-800">
                  <div className="flex-1 mb-2 sm:mb-0">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">{user.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`role-${user.id}`} className="sr-only">Role</Label>
                    <Select
                      value={user.role}
                      onValueChange={(newRole: "admin" | "user") => handleRoleChange(user.id, newRole)}
                      disabled={currentUser?.uid === user.id} // Prevent user from changing their own role
                    >
                      <SelectTrigger id={`role-${user.id}`} className="w-[120px]">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagementPage;