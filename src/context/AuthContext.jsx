import React, { createContext, useState, useEffect, useContext } from 'react';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Register new user with email verification
  const register = async (email, password, userData) => {
    try {
      console.log('Starting registration...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log('User created:', user.uid);

      // Save user data to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: email,
        name: userData.name,
        role: userData.role,
        studentId: userData.studentId || null,
        teacherId: userData.teacherId || null,
        isAdmin: false,
        emailVerified: false,
        createdAt: new Date().toISOString()
      });
      console.log('User data saved to Firestore');

      // Send email verification with custom settings
      try {
        const actionCodeSettings = {
          url: window.location.origin + '/login',
          handleCodeInApp: false
        };
        
        await sendEmailVerification(user, actionCodeSettings);
        console.log('✅ Verification email sent successfully to:', email);
        console.log('📧 Email details:', {
          recipient: email,
          userId: user.uid,
          emailVerified: user.emailVerified
        });
      } catch (emailError) {
        console.error('❌ Error sending verification email:', emailError);
        console.error('Error code:', emailError.code);
        console.error('Error message:', emailError.message);
        console.error('Full error:', emailError);
        
        // Return error to show to user
        return { 
          success: true, 
          user, 
          emailSent: false,
          emailError: emailError.message 
        };
      }

      // Sign out the user until they verify their email
      await signOut(auth);

      return { success: true, user, emailSent: true };
    } catch (error) {
      console.error('Registration error:', error);
      let errorMessage = 'Failed to register. Please try again.';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please login instead.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Use at least 6 characters.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      }
      
      return { success: false, error: errorMessage };
    }
  };

  // Login user (check email verification)
  const login = async (email, password) => {
    try {
      console.log('Attempting login...');
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Check if email is verified
      if (!user.emailVerified) {
        console.log('Email not verified');
        await signOut(auth); // Sign out unverified user
        return { 
          success: false, 
          error: 'Please verify your email before logging in. Check your inbox for the verification link.',
          emailNotVerified: true
        };
      }
      
      // FIXED: Use updateDoc instead of setDoc to only update specific fields
      await updateDoc(doc(db, 'users', user.uid), {
        emailVerified: true,
        lastLogin: new Date().toISOString()
      });
      
      console.log('Login successful:', user.uid);
      return { success: true, user: user };
    } catch (error) {
      console.error('Login error:', error);
      let errorMessage = 'Failed to login. Please check your credentials.';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid email or password.';
      }
      
      return { success: false, error: errorMessage };
    }
  };

  // Resend verification email
  const resendVerificationEmail = async (email, password) => {
    try {
      // First, sign in the user temporarily
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      if (user.emailVerified) {
        await signOut(auth);
        return { success: false, error: 'Email is already verified. Please try logging in.' };
      }
      
      // Send verification email
      const actionCodeSettings = {
        url: window.location.origin + '/login',
        handleCodeInApp: false
      };
      
      await sendEmailVerification(user, actionCodeSettings);
      
      // Sign out after sending
      await signOut(auth);
      
      return { success: true, message: 'Verification email sent! Please check your inbox and spam folder.' };
    } catch (error) {
      console.error('Error resending verification email:', error);
      return { success: false, error: 'Failed to send verification email. Please check your email and password.' };
    }
  };

  // Logout user
  const logout = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setUserRole(null);
      console.log('Logout successful');
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, error: error.message };
    }
  };

  // Get user role from Firestore
  const getUserRole = async (uid) => {
    try {
      console.log('Fetching user role for:', uid);
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        console.log('User role found:', userData);
        
        // Validate that essential fields exist
        if (!userData.role) {
          console.error('User document missing role field!');
          return null;
        }
        
        return userData;
      }
      console.log('No user data found in Firestore');
      return null;
    } catch (error) {
      console.error('Error fetching user role:', error);
      return null;
    }
  };

  // Listen to auth state changes
  useEffect(() => {
    console.log('Setting up auth listener...');
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('Auth state changed:', user?.uid || 'No user');
      
      if (user && user.emailVerified) {
        const userData = await getUserRole(user.uid);
        setCurrentUser(user);
        setUserRole(userData);
        console.log('User data loaded:', userData);
      } else {
        setCurrentUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = {
    currentUser,
    userRole,
    register,
    login,
    logout,
    resendVerificationEmail,
    loading
  };

  console.log('AuthContext state:', { 
    currentUser: currentUser?.uid, 
    userRole: userRole, 
    loading 
  });

  return (
    <AuthContext.Provider value={value}>
      {!loading ? children : (
        <div className="app">
          <div className="container">
            <h2>Loading...</h2>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};