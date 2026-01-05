import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updatePassword, sendPasswordResetEmail, GoogleAuthProvider } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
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
  needsPasswordReset: boolean;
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
  const [role, setRole] = useState<"admin" | "user" | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [coursePreferences, setCoursePreferences] = useState<{ [courseId: string]: PreferredSlot[] }>({});
  const [loading, setLoading] = useState(true);
  const [needsPasswordReset, setNeedsPasswordReset] = useState(false);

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
          
          // Check if user needs to reset password
          if (userData.needsPasswordReset) {
            setNeedsPasswordReset(true);
          }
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
            needsPasswordReset: false
          });
          
          setRole(userRole);
          setEnrolledCourses([]);
          setCoursePreferences({});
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
      } else {
        showError(`Login failed: ${error.message || "Unknown error"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string) => {
    setLoading(true);
    try {
      // Create user with email and password
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Determine role based on email domain
      const isAdmin = email.endsWith("@school.com");
      const userRole = isAdmin ? "admin" : "user";
      
      // Create user document in Firestore
      const userDocRef = doc(db, "users", userCredential.user.uid);
      await setDoc(userDocRef, {
        email: userCredential.user.email,
        name: userCredential.user.displayName || userCredential.user.email,
        role: userRole,
        enrolledCourses: [],
        coursePreferences: {},
        needsPasswordReset: false
      });
      
      if (isAdmin) {
        showSuccess("Faculty account created successfully! You have admin privileges.");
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
      } else {
        showError(`Sign up failed: ${error.message || "Unknown error"}`);
      }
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
      } else {
        showError(`Login failed: ${error.message || "Unknown error"}`);
      }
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
    
    try {
      await updatePassword(user, newPassword);
      
      // Update Firestore to mark that password reset is complete
      const userDocRef = doc(db, "users", user.uid);
      await updateDoc(userDocRef, {
        needsPasswordReset: false
      });
      
      setNeedsPasswordReset(false);
      showSuccess("Password updated successfully!");
    } catch (error: any) {
      console.error("Password Update Error:", error);
      // Handle specific error codes
      if (error.code === 'auth/weak-password') {
        showError("Password should be at least 6 characters.");
      } else if (error.code === 'auth/requires-recent-login') {
        showError("For security, please log out and log back in before changing your password.");
      } else {
        showError(`Failed to update password: ${error.message || "Unknown error"}`);
      }
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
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
      needsPasswordReset,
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