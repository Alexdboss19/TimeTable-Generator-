import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { showSuccess, showError } from "@/utils/toast";

interface AuthContextType {
  user: User | null;
  role: "admin" | "user" | null;
  enrolledCourses: string[]; // Added to store IDs of courses the user is enrolled in
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  toggleEnrollment: (courseId: string) => Promise<void>; // Added function to enroll/unenroll
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]); // State for enrolled courses
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          setRole(userData.role || "user");
          setEnrolledCourses(userData.enrolledCourses || []); // Load enrolled courses
        } else {
          await setDoc(userDocRef, {
            email: currentUser.email,
            name: currentUser.displayName,
            role: "user",
            enrolledCourses: [], // Initialize enrolled courses for new users
          });
          setRole("user");
          setEnrolledCourses([]);
        }
      } else {
        setUser(null);
        setRole(null);
        setEnrolledCourses([]); // Clear enrolled courses on logout
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
      showSuccess("Successfully logged in!");
    } catch (error: any) {
      showError(`Login failed: ${error.message}`);
      console.error("Google Sign-In Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await signOut(auth);
      showSuccess("Successfully logged out!");
    } catch (error: any) {
      showError(`Logout failed: ${error.message}`);
      console.error("Logout Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleEnrollment = async (courseId: string) => {
    if (!user) {
      showError("You must be logged in to enroll in courses.");
      return;
    }

    const userDocRef = doc(db, "users", user.uid);
    const isEnrolled = enrolledCourses.includes(courseId);

    try {
      if (isEnrolled) {
        await updateDoc(userDocRef, {
          enrolledCourses: arrayRemove(courseId),
        });
        setEnrolledCourses((prev) => prev.filter((id) => id !== courseId));
        showSuccess("Unenrolled from course.");
      } else {
        await updateDoc(userDocRef, {
          enrolledCourses: arrayUnion(courseId),
        });
        setEnrolledCourses((prev) => [...prev, courseId]);
        showSuccess("Enrolled in course!");
      }
    } catch (error) {
      console.error("Error toggling enrollment: ", error);
      showError("Failed to update enrollment.");
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, enrolledCourses, loading, signInWithGoogle, logout, toggleEnrollment }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};