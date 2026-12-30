"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { SessionProvider } from "@/lib/sessionStore";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { ToastContainer } from "@/components/ToastContainer";
import { Preloader } from "@/components/Preloader";
import { CustomCursor } from "@/components/CustomCursor";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SessionProvider>
        <AuthProvider>
          <Preloader />
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <ToastContainer />
          <CustomCursor />
        </AuthProvider>
      </SessionProvider>
    </MotionConfig>
  );
}
