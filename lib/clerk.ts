import { createClerkClient } from "@clerk/backend";
import { auth } from "@clerk/nextjs/server";

// Initialize Clerk backend API
export const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY!,
});

// Define the type for session claims with role
interface SessionClaimsWithRole {
  metadata?: {
    role?: "ADMIN" | "VENDOR";
  };
}

// Get current user ID from Clerk session
export function getCurrentUserId() {
  const { userId } = auth();
  return userId;
}

// Get current user role from Clerk session metadata
export async function getCurrentUserRole() {
  const { sessionClaims } = auth();
  
  // Type assertion to tell TypeScript about the role property
  const claims = sessionClaims as SessionClaimsWithRole;
  return claims?.metadata?.role;
}

// Check if user is an admin
export async function isAdmin() {
  const role = await getCurrentUserRole();
  return role === "ADMIN";
}

// Check if user is a vendor
export async function isVendor() {
  const role = await getCurrentUserRole();
  return role === "VENDOR";
}