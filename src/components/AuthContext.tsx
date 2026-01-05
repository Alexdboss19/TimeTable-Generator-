import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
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
  coursePreferences: { [courseId: string]: PreferredSlot[] };
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  toggleEnrollment: (courseId: string) => Promise<void>;
  updateCoursePreferences: (courseId: string, preferences: PreferredSlot[]) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [coursePreferences, setCoursePreferences] = useState<{ [courseId: string]: PreferredSlot[] }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          // Existing user - load their data
          const userData = userDoc.data();
          setRole(userData.role || "user");
          setEnrolledCourses(userData.enrolledCourses || []);
          setCoursePreferences(userData.coursePreferences || {});
        } else {
          // New user - determine role based on email domain
          const email = currentUser.email || "";
          const isAdmin = email.endsWith("@school.com");
          const userRole = isAdmin ? "admin" : "user";
          
          // Create new user document with appropriate role
          await setDoc(userDocRef, {
            email: currentUser.email,
            name: currentUser.displayName || currentUser.email,
            role: userRole,
            enrolledCourses: [],
            coursePreferences: {},
          });
          
          setRole(userRole);
          setEnrolledCourses([]);
          setCoursePreferences({});
          
          // Show appropriate welcome message
          if (isAdmin) {
            showSuccess("Welcome! You've been granted admin privileges.");
          }
        }
      } else {
        // User logged out
        setUser(null);
        setRole(null);
        setEnrolledCourses([]);
        setCoursePreferences({});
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
      throw error;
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
      throw error;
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
    
    // This function would need to be updated to work with Firestore
    // For now, we'll keep the basic structure
    showError("Enrollment functionality needs to be implemented with Firestore.");
  };

  const updateCoursePreferences = async (courseId: string, preferences: PreferredSlot[]) => {
    if (!user) {
      showError("You must be logged in to update course preferences.");
      return;
    }
    
    // This function would need to be updated to work with Firestore
    // For now, we'll keep the basic structure
    showError("Course preferences functionality needs to be implemented with Firestore.");
  };

  return (
    <AuthContext.Provider value={{
      user,
      role,
      enrolledCourses,
      coursePreferences,
      loading,
      signInWithGoogle,
      logout,
      signUpWithEmail,
      signInWithEmail,
      toggleEnrollment,
      updateCoursePreferences
    }}>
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