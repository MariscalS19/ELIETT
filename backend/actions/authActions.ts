"use server";
import { db, users } from "@/backend/db";
import { eq } from "drizzle-orm";
import { adminLoginSchema } from "@/backend/validations";
import { cookies } from "next/headers";
import { signJWT, verifyAdminPassword } from "@/backend/utils";

export async function logAdminAction(prevState: any, formData: FormData) {
  const rawPassword = formData.get("password")?.toString();

  const parsed = adminLoginSchema.safeParse({
    password: typeof rawPassword === "string" ? rawPassword : "",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { password } = parsed.data;

  try {
    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.username, "eliett"))
      .limit(1);

    if (!user) {
      return { success: false, message: "Invalid credentials" };
    }

    const isPasswordValid = await verifyAdminPassword(
      user.passwordHash,
      password,
    );

    if (!isPasswordValid) {
      return { success: false, message: "Invalid credentials" };
    }

    const token = await signJWT({ id: user.id, user: user.username });
    const cookieStore = await cookies();
    cookieStore.set("admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 604800, // 1 week in seconds
      path: "/",
    });

    return { success: true, message: "Action logged successfully" };
  } catch (error: any) {
    if (error.message === "NEXT_REDIRECT") {
      throw error; // Re-throw the redirect error to be handled by Next.js
    }
    console.error("Error during admin action logging:", error);
    return {
      success: false,
      message: "An error occurred while logging the action",
    };
  }
}
