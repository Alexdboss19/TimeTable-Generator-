import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { showSuccess, showError } from "@/utils/toast";

interface PreferredSlot {
  day: string;
  time: string;
}

interface AuthContextType {
  user: User | null;
  role: "admin" | "user" | null;
  enrolledCourses: string[];
  coursePreferences: { [courseId: string]: PreferredSlot[] }; // Added to store preferred time slots for courses
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>; // New
  signInWithEmail: (email: string, password: string) => Promise<void>; // New
  toggleEnrollment: (courseId: string) => Promise<void>;
  updateCoursePreferences: (courseId: string, preferences: PreferredSlot[]) => Promise<void>; // New function
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [coursePreferences, setCoursePreferences] = useState<{ [courseId: string]: PreferredSlot[] }>({}); // State for course preferences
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
          setEnrolledCourses(userData.enrolledCourses || []);
          setCoursePreferences(userData.coursePreferences || {}); // Load course preferences
        } else {
          await setDoc(userDocRef, {
            email: currentUser.email,
            name: currentUser.displayName || currentUser.email, // Use email if display name is null
            role: "user",
            enrolledCourses: [],
            coursePreferences: {}, // Initialize course preferences for new users
          });
          setRole("user");
          setEnrolledCourses([]);
          setCoursePreferences({});
        }
      } else {
        setUser(null);
        setRole(null);
        setEnrolledCourses([]);
        setCoursePreferences({}); // Clear preferences on logout
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
      showSuccess("Successfully logged in with Google!");
    } catch (error: any) {
      showError(`Login failed: ${error.message}`);
      console.error("Google Sign-In Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string) => {
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      // User document will be created in onAuthStateChanged listener
      showSuccess("Account created successfully! You are now logged in.");
    } catch (error: any) {
      showError(`Sign up failed: ${error.message}`);
      console.error("Email Sign-Up Error:", error);
      throw error; // Re-throw to allow form to handle specific errors
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showSuccess("Successfully logged in with email!");
    } catch (error: any) {
      showError(`Login failed: ${error.message}`);
      console.error("Email Sign-In Error:", error);
      throw error; // Re-throw to allow form to handle specific errors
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
          [`coursePreferences.${courseId}`]: null, // Remove preferences for unenrolled course
        });
        setEnrolledCourses((prev) => prev.filter((id) => id !== courseId));
        setCoursePreferences((prev) => {
          const newPrefs = { ...prev };
          delete newPrefs[courseId];
          return newPrefs;
        });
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

  const updateCoursePreferences = async (courseId: string, preferences: PreferredSlot[]) => {
    if (!user) {
      showError("You must be logged in to update course preferences.");
      return;
    }

    const userDocRef = doc(db, "users", user.uid);
    try {
      await updateDoc(userDocRef, {
        [`coursePreferences.${courseId}`]: preferences,
      });
      setCoursePreferences((prev) => ({
        ...prev,
        [courseId]: preferences,
      }));
      showSuccess("Course preferences updated successfully!");
    } catch (error) {
      console.error("Error updating course preferences: ", error);
      showError("Failed to update course preferences.");
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, enrolledCourses, coursePreferences, loading, signInWithGoogle, logout, signUpWithEmail, signInWithEmail, toggleEnrollment, updateCoursePreferences }}>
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