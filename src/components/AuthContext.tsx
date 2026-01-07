import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updatePassword, sendPasswordResetEmail, GoogleAuthProvider, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { showSuccess, showError } from "@/utils/toast";

interface PreferredSlot {
  day: string;
  time: string;
}

interface AuthContextType {
  user: User | null;
  role: "admin" | "teacher" | "student" | "user" | null;
  enrolledCourses: string[];
  coursePreferences: { [courseId: string]: PreferredSlot[] };
  loading: boolean;
  needsPasswordReset: boolean;
  isOnline: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  toggleEnrollment: (courseId: string) => Promise<void>;
  updateCoursePreferences: (courseId: string, preferences: PreferredSlot[]) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"admin" | "teacher" | "student" | "user" | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [coursePreferences, setCoursePreferences] = useState<{ [courseId: string]: PreferredSlot[] }>({});
  const [loading, setLoading] = useState(true);
  const [needsPasswordReset, setNeedsPasswordReset] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Update online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      showError("You are currently offline. Some features may be unavailable.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Retry function for Firestore operations
  const retryFirestoreOperation = async <T,>(operation: () => Promise<T>, retries = 3): Promise<T> => {
    for (let i = 0; i < retries; i++) {
      try {
        return await operation();
      } catch (error: any) {
        if (error.code === 'unavailable' && i < retries - 1) {
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
          continue;
        }
        throw error;
      }
    }
    throw new Error("Max retries reached");
  };

  useEffect(() => {
    // Check if Firebase is properly configured
    if (!auth || !db) {
      console.error("Firebase is not properly configured. Please check your .env file.");
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        try {
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDoc = await retryFirestoreOperation(() => getDoc(userDocRef));
          
          if (userDoc.exists()) {
            // Existing user - load their data
            const userData = userDoc.data();
            setRole(userData.role || "user");
            setEnrolledCourses(userData.enrolledCourses || []);
            setCoursePreferences(userData.coursePreferences || {});
            
            // Check if user needs to reset password
            if (userData.needsPasswordReset) {
              setNeedsPasswordReset(true);
            }
          } else {
            // New user - determine role based on email domain
            const email = currentUser.email || "";
            let userRole: "admin" | "teacher" | "student" | "user" = "user";
            
            if (email.endsWith("@school.com")) {
              userRole = "admin";
            } else if (email.includes("teacher")) {
              userRole = "teacher";
            } else if (email.includes("student")) {
              userRole = "student";
            }
            
            // Create new user document with appropriate role
            await retryFirestoreOperation(() => setDoc(userDocRef, {
              email: currentUser.email,
              name: currentUser.displayName || currentUser.email,
              role: userRole,
              enrolledCourses: [],
              coursePreferences: {},
              needsPasswordReset: false,
              isDefaultPassword: email.endsWith("@school.com") // Mark if using default password
            }));
            
            setRole(userRole);
            setEnrolledCourses([]);
            setCoursePreferences({});
          }
        } catch (error: any) {
          console.error("Error fetching user data:", error);
          if (error.code === 'unavailable') {
            showError("Unable to load user data. Please check your connection and try again.");
          } else {
            showError("An error occurred while loading your data.");
          }
        }
      } else {
        // User logged out
        setUser(null);
        setRole(null);
        setEnrolledCourses([]);
        setCoursePreferences({});
        setNeedsPasswordReset(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    // Check if Firebase is properly configured
    if (!auth || !googleProvider) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    try {
      setLoading(true);
      // Ensure we're using the correct provider
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      showSuccess("Successfully logged in with Google!");
    } catch (error: any) {
      console.error("Google Sign-In Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/popup-blocked') {
        showError("Popup blocked. Please allow popups for this site and try again.");
      } else if (error.code === 'auth/cancelled-popup-request') {
        // User cancelled the popup, no need to show error
        return;
      } else if (error.code === 'auth/operation-not-allowed') {
        showError("Google Sign-In is not enabled. Please contact the administrator.");
      } else if (error.code === 'auth/network-request-failed') {
        showError("Network error. Please check your connection and try again.");
      } else {
        showError(`Login failed: ${error.message || "Unknown error"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string) => {
    // Check if Firebase is properly configured
    if (!auth || !db) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    setLoading(true);
    try {
      // For @school.com emails, we only allow "Admin" as password
      if (email.endsWith("@school.com") && password !== "Admin") {
        showError("For school administrators, the password must be 'Admin'.");
        throw new Error("Invalid admin password");
      }

      // Create user with email and password
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Determine role based on email domain
      let userRole: "admin" | "teacher" | "student" | "user" = "user";
      if (email.endsWith("@school.com")) {
        userRole = "admin";
      } else if (email.includes("teacher")) {
        userRole = "teacher";
      } else if (email.includes("student")) {
        userRole = "student";
      }
      
      // Create user document in Firestore
      const userDocRef = doc(db, "users", userCredential.user.uid);
      await retryFirestoreOperation(() => setDoc(userDocRef, {
        email: userCredential.user.email,
        name: userCredential.user.displayName || userCredential.user.email,
        role: userRole,
        enrolledCourses: [],
        coursePreferences: {},
        needsPasswordReset: false,
        isDefaultPassword: email.endsWith("@school.com") // Mark if using default password
      }));
      
      setRole(userRole);
      
      if (userRole === "admin") {
        showSuccess("Faculty account created successfully! You have admin privileges.");
      } else if (userRole === "teacher") {
        showSuccess("Teacher account created successfully!");
      } else if (userRole === "student") {
        showSuccess("Student account created successfully!");
      } else {
        showSuccess("Account created successfully! You are now logged in.");
      }
    } catch (error: any) {
      console.error("Email Sign-Up Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/email-already-in-use') {
        showError("An account with this email already exists.");
      } else if (error.code === 'auth/operation-not-allowed') {
        showError("Email/password sign up is not enabled.");
      } else if (error.code === 'auth/weak-password') {
        showError("Password should be at least 6 characters.");
      } else if (error.code === 'auth/network-request-failed') {
        showError("Network error. Please check your connection and try again.");
      } else if (error.message !== "Invalid admin password") {
        showError(`Sign up failed: ${error.message || "Unknown error"}`);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    // Check if Firebase is properly configured
    if (!auth) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    setLoading(true);
    try {
      // For @school.com emails, we only allow "Admin" as password
      if (email.endsWith("@school.com") && password !== "Admin") {
        showError("For school administrators, the password must be 'Admin'.");
        throw new Error("Invalid admin password");
      }

      await signInWithEmailAndPassword(auth, email, password);
      showSuccess("Successfully logged in with email!");
    } catch (error: any) {
      console.error("Email Sign-In Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/user-not-found') {
        showError("No user found with this email.");
      } else if (error.code === 'auth/wrong-password') {
        showError("Incorrect password.");
      } else if (error.code === 'auth/invalid-email') {
        showError("Invalid email address.");
      } else if (error.code === 'auth/operation-not-allowed') {
        showError("Email/password sign in is not enabled.");
      } else if (error.code === 'auth/network-request-failed') {
        showError("Network error. Please check your connection and try again.");
      } else if (error.message !== "Invalid admin password") {
        showError(`Login failed: ${error.message || "Unknown error"}`);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    // Check if Firebase is properly configured
    if (!auth) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    try {
      setLoading(true);
      await signOut(auth);
      showSuccess("Successfully logged out!");
    } catch (error: any) {
      console.error("Logout Error:", error);
      showError(`Logout failed: ${error.message || "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (newPassword: string) => {
    if (!user) {
      showError("No user is currently logged in.");
      return;
    }

    // Check if Firebase is properly configured
    if (!auth) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    // Prevent admin users from changing their password
    if (user.email?.endsWith("@school.com")) {
      showError("Admin password is fixed and cannot be changed.");
      return;
    }

    try {
      await updatePassword(user, newPassword);
      
      // Update Firestore to mark that password reset is complete
      const userDocRef = doc(db, "users", user.uid);
      await retryFirestoreOperation(() => updateDoc(userDocRef, {
        needsPasswordReset: false,
        isDefaultPassword: false
      }));
      
      setNeedsPasswordReset(false);
      showSuccess("Password updated successfully!");
    } catch (error: any) {
      console.error("Password Update Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/weak-password') {
        showError("Password should be at least 6 characters.");
      } else if (error.code === 'auth/requires-recent-login') {
        showError("For security, please log out and log back in before changing your password.");
      } else if (error.code === 'auth/network-request-failed') {
        showError("Network error. Please check your connection and try again.");
      } else {
        showError(`Failed to update password: ${error.message || "Unknown error"}`);
      }
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    // Check if Firebase is properly configured
    if (!auth) {
      showError("Authentication is not properly configured. Please check your .env file.");
      return;
    }

    // Prevent admin users from resetting their password
    if (email.endsWith("@school.com")) {
      showError("Admin password is fixed and cannot be reset.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      showSuccess("Password reset email sent! Check your inbox.");
    } catch (error: any) {
      console.error("Password Reset Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/user-not-found') {
        showError("No user found with this email.");
      } else if (error.code === 'auth/invalid-email') {
        showError("Invalid email address.");
      } else if (error.code === 'auth/network-request-failed') {
        showError("Network error. Please check your connection and try again.");
      } else {
        showError(`Failed to send password reset email: ${error.message || "Unknown error"}`);
      }
      throw error;
    }
  };

  const toggleEnrollment = async (courseId: string) => {
    if (!user) {
      showError("You must be logged in to enroll in courses.");
      return;
    }

    // Check if Firebase is properly configured
    if (!db) {
      showError("Database is not properly configured. Please check your .env file.");
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      
      // Check if already enrolled
      const isEnrolled = enrolledCourses.includes(courseId);
      
      if (isEnrolled) {
        // Unenroll from course
        await retryFirestoreOperation(() => updateDoc(userDocRef, {
          enrolledCourses: arrayRemove(courseId)
        }));
        
        // Update local state
        setEnrolledCourses(prev => prev.filter(id => id !== courseId));
        showSuccess("Successfully unenrolled from course!");
      } else {
        // Enroll in course
        await retryFirestoreOperation(() => updateDoc(userDocRef, {
          enrolledCourses: arrayUnion(courseId)
        }));
        
        // Update local state
        setEnrolledCourses(prev => [...prev, courseId]);
        showSuccess("Successfully enrolled in course!");
      }
    } catch (error: any) {
      console.error("Enrollment Error:", error);
      if (error.code === 'unavailable') {
        showError("Unable to update enrollment. Please check your connection and try again.");
      } else {
        showError("Failed to update enrollment. Please try again.");
      }
    }
  };

  const updateCoursePreferences = async (courseId: string, preferences: PreferredSlot[]) => {
    if (!user) {
      showError("You must be logged in to update course preferences.");
      return;
    }

    // Check if Firebase is properly configured
    if (!db) {
      showError("Database is not properly configured. Please check your .env file.");
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      
      // Update preferences in Firestore
      await retryFirestoreOperation(() => updateDoc(userDocRef, {
        [`coursePreferences.${courseId}`]: preferences
      }));
      
      // Update local state
      setCoursePreferences(prev => ({
        ...prev,
        [courseId]: preferences
      }));
      
      showSuccess("Course preferences updated successfully!");
    } catch (error: any) {
      console.error("Preferences Update Error:", error);
      if (error.code === 'unavailable') {
        showError("Unable to update preferences. Please check your connection and try again.");
      } else {
        showError("Failed to update preferences. Please try again.");
      }
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      role,
      enrolledCourses,
      coursePreferences,
      loading,
      needsPasswordReset,
      isOnline,
      signInWithGoogle,
      logout,
      signUpWithEmail,
      signInWithEmail,
      toggleEnrollment,
      updateCoursePreferences,
      changePassword,
      resetPassword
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