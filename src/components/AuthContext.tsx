// src/components/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { auth, db } from "@/lib/firebase";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updatePassword as firebaseUpdatePassword,
  GoogleAuthProvider,
  signInWithPopup,
  User,
  signInWithCredential,
  EmailAuthProvider
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import { showError, showSuccess } from "@/utils/toast";
import { DB_COLLECTIONS } from "@/lib/constants";

// Define types
interface AuthContextType {
  user: User | null;
  role: "admin" | "teacher" | "student" | "user" | null;
  loading: boolean;
  needsPasswordReset: boolean;
  enrolledCourses: string[];
  coursePreferences: { [courseId: string]: { day: string; time: string }[] };
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  updateCoursePreferences: (courseId: string, preferences: { day: string; time: string }[]) => Promise<void>;
  toggleEnrollment: (courseId: string) => Promise<void>;
  isOnline: boolean;
}

// Create context
const AuthContext = createContext<AuthContextType | null>(null);

// Validate admin password for school emails
const validateAdminPassword = (email: string, password: string): boolean => {
  if (email.endsWith("@school.com")) {
    return password === "Admin";
  }
  return true;
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// AuthProvider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "teacher" | "student" | "user" | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsPasswordReset, setNeedsPasswordReset] = useState(false);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [coursePreferences, setCoursePreferences] = useState<{ [courseId: string]: { day: string; time: string }[] }>({});
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Update online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Handle auth state changes
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        try {
          // Fetch user role and data from Firestore
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setRole(userData.role || "user");
            setEnrolledCourses(userData.enrolledCourses || []);
            setCoursePreferences(userData.coursePreferences || {});
          } else {
            // Create user document if it doesn't exist
            const defaultRole = currentUser.email?.endsWith("@school.com") ? "admin" : "user";
            await setDoc(userDocRef, {
              uid: currentUser.uid,
              email: currentUser.email,
              role: defaultRole,
              enrolledCourses: [],
              coursePreferences: {},
              createdAt: new Date()
            });
            setRole(defaultRole);
            setEnrolledCourses([]);
            setCoursePreferences({});
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          showError("Failed to load user data");
        }
      } else {
        setRole(null);
        setEnrolledCourses([]);
        setCoursePreferences({});
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Sign in with email and password
  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) {
      console.error("Auth not initialized - Firebase config missing");
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    console.log("Attempting sign-in with:", { email, password: password ? "***" : "empty" });

    if (!validateAdminPassword(email, password)) {
      console.log("Admin password validation failed for:", email);
      showError("Invalid admin password. For school accounts, password must be 'Admin'.");
      throw new Error("Invalid admin password");
    }

    setLoading(true);
    try {
      console.log("Calling Firebase signInWithEmailAndPassword");
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log("Sign-in successful:", result.user?.email);
      showSuccess("Successfully logged in with email!");
    } catch (error: any) {
      console.error("Detailed sign-in error:", {
        code: error.code,
        message: error.message,
        email: email,
        timestamp: new Date().toISOString()
      });
      
      // Handle specific credential errors
      if (error.code === "auth/invalid-credential") {
        showError("Invalid email or password. Please check your credentials and try again.");
      } else if (error.code === "auth/invalid-email") {
        showError("Invalid email address format.");
      } else if (error.code === "auth/user-not-found") {
        showError("No account found with this email address.");
      } else if (error.code === "auth/wrong-password") {
        showError("Incorrect password. Please try again.");
      } else {
        handleAuthError(error, "Email Sign-In");
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Sign up with email and password
  const signUpWithEmail = async (email: string, password: string) => {
    if (!auth) {
      console.error("Auth not initialized - Firebase config missing");
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Create user document in Firestore
      const userDocRef = doc(db, "users", result.user.uid);
      const userRole = email.endsWith("@school.com") ? "admin" : "user";
      
      await setDoc(userDocRef, {
        uid: result.user.uid,
        email: result.user.email,
        role: userRole,
        enrolledCourses: [],
        coursePreferences: {},
        createdAt: new Date()
      });
      
      showSuccess("Account created successfully!");
    } catch (error: any) {
      console.error("Sign-up error:", error);
      
      // Handle specific credential errors
      if (error.code === "auth/invalid-credential") {
        showError("Invalid email or password for sign up.");
      } else if (error.code === "auth/email-already-in-use") {
        showError("An account already exists with this email address.");
      } else if (error.code === "auth/invalid-email") {
        showError("Invalid email address format.");
      } else if (error.code === "auth/weak-password") {
        showError("Password should be at least 6 characters.");
      } else {
        handleAuthError(error, "Email Sign-Up");
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Sign in with Google
  const signInWithGoogle = async () => {
    if (!auth || !db) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Create user document if it doesn't exist
      const userDocRef = doc(db, "users", result.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        const userRole = result.user.email?.endsWith("@school.com") ? "admin" : "user";
        await setDoc(userDocRef, {
          uid: result.user.uid,
          email: result.user.email,
          role: userRole,
          enrolledCourses: [],
          coursePreferences: {},
          createdAt: new Date()
        });
      }
      
      showSuccess("Successfully signed in with Google!");
    } catch (error: any) {
      console.error("Google sign-in error:", error);
      
      // Handle specific credential errors
      if (error.code === "auth/invalid-credential") {
        showError("Invalid Google credentials. Please try again.");
      } else if (error.code === "auth/popup-closed-by-user") {
        showError("Google sign-in was cancelled.");
      } else {
        handleAuthError(error, "Google Sign-In");
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = async () => {
    if (!auth) {
      showError("Authentication is not properly configured.");
      return;
    }

    try {
      await signOut(auth);
      showSuccess("You have been logged out successfully!");
    } catch (error: any) {
      console.error("Logout error:", error);
      showError("Failed to logout");
      throw error;
    }
  };

  // Change password
  const changePassword = async (newPassword: string) => {
    if (!auth || !user) {
      showError("You must be logged in to change your password.");
      throw new Error("User not authenticated");
    }

    // Prevent admin users from changing password
    if (user.email?.endsWith("@school.com")) {
      showError("Admin password is fixed and cannot be changed.");
      throw new Error("Admin password cannot be changed");
    }

    if (newPassword.length < 6) {
      showError("Password must be at least 6 characters long");
      throw new Error("Password too short");
    }

    try {
      await firebaseUpdatePassword(user, newPassword);
      showSuccess("Password changed successfully!");
    } catch (error: any) {
      console.error("Password change error:", error);
      
      // Handle specific credential errors
      if (error.code === "auth/weak-password") {
        showError("Password is too weak. Please choose a stronger password.");
      } else if (error.code === "auth/requires-recent-login") {
        showError("For security, please log out and log back in before changing your password.");
      } else {
        handleAuthError(error, "Password Change");
      }
      throw error;
    }
  };

  // Update course preferences
  const updateCoursePreferences = async (courseId: string, preferences: { day: string; time: string }[]) => {
    if (!user) {
      showError("You must be logged in to update preferences.");
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      const updatedPreferences = {
        ...coursePreferences,
        [courseId]: preferences
      };
      
      await updateDoc(userDocRef, {
        coursePreferences: updatedPreferences
      });
      
      setCoursePreferences(updatedPreferences);
      showSuccess("Preferences updated successfully!");
    } catch (error) {
      console.error("Error updating preferences:", error);
      showError("Failed to update preferences");
      throw error;
    }
  };

  // Toggle course enrollment
  const toggleEnrollment = async (courseId: string) => {
    if (!user) {
      showError("You must be logged in to enroll in courses.");
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      let updatedEnrolledCourses = [...enrolledCourses];
      
      if (updatedEnrolledCourses.includes(courseId)) {
        updatedEnrolledCourses = updatedEnrolledCourses.filter(id => id !== courseId);
      } else {
        updatedEnrolledCourses.push(courseId);
      }
      
      await updateDoc(userDocRef, {
        enrolledCourses: updatedEnrolledCourses
      });
      
      setEnrolledCourses(updatedEnrolledCourses);
      
      if (updatedEnrolledCourses.includes(courseId)) {
        showSuccess("Successfully enrolled in course!");
      } else {
        showSuccess("Successfully unenrolled from course!");
      }
    } catch (error) {
      console.error("Error toggling enrollment:", error);
      showError("Failed to update enrollment");
      throw error;
    }
  };

  // Handle auth errors
  const handleAuthError = (error: any, operation: string) => {
    console.error(`${operation} error:`, error);
    
    switch (error.code) {
      case "auth/invalid-email":
        showError("Invalid email address.");
        break;
      case "auth/user-disabled":
        showError("This account has been disabled.");
        break;
      case "auth/user-not-found":
        showError("No account found with this email.");
        break;
      case "auth/wrong-password":
        showError("Incorrect password.");
        break;
      case "auth/email-already-in-use":
        showError("An account already exists with this email.");
        break;
      case "auth/weak-password":
        showError("Password should be at least 6 characters.");
        break;
      case "auth/popup-closed-by-user":
        // User closed the popup, don't show error
        break;
      case "auth/invalid-credential":
        showError("Invalid credentials. Please check your email and password.");
        break;
      default:
        if (!navigator.onLine) {
          showError("You are offline. Please check your connection and try again.");
        } else {
          showError(`Failed to ${operation.toLowerCase()}. Please try again.`);
        }
    }
  };

  const value = {
    user,
    role,
    loading,
    needsPasswordReset,
    enrolledCourses,
    coursePreferences,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    logout,
    changePassword,
    updateCoursePreferences,
    toggleEnrollment,
    isOnline
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};