import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validations";
import { createUser, getUserByEmail } from "@/lib/auth";
import { createSession, setSessionCookie } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate the request body
    const validatedData = registerSchema.parse(body);
    
    // Check if user already exists
    const existingUser = await getUserByEmail(validatedData.email);
    
    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 409 }
      );
    }
    
    // Create the user
    const user = await createUser(
      validatedData.email,
      validatedData.password,
      validatedData.name
    );
    
    // Return user data without password
    const { password: _, ...userWithoutPassword } = user;
    
    // Create a session for the user
    const sessionToken = await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
    });

    // Set session cookie
    const response = NextResponse.json({
      message: "Registration successful",
      user: userWithoutPassword,
    }, { status: 201 });

    // Use the proper session cookie system
    setSessionCookie(response, sessionToken);

    return response;
    
  } catch (error) {
    console.error("Registration error:", error);
    
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
