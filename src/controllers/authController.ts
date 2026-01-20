import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { userRepo } from "../Repositories/userRepo";


// ✅ LOGIN — POST /auth/login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required" });

    const user = await userRepo.findOne({ where: { email }, relations: ["role"] });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    if (user.status == "Pending") return res.status(405).json({message: "User is not Active Please Contact Your Admin"})

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role.name },
      process.env.JWT_SECRET || "default_secret",
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Error during login", error });
  }
};

// ✅ LOGOUT — POST /auth/logout
export const logout = async (_req: Request, res: Response) => {
  return res.status(200).json({
    message: "Logout successful",
  });
};

// ✅ CHANGE PASSWORD — PUT /auth/change-password
export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id; // user ID from JWT middleware
    const { oldPassword, newPassword, confirmPassword } = req.body;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized: No user ID found in token" });
    }
    if (!oldPassword || !newPassword || !confirmPassword)
      return res.status(400).json({ message: "All fields are required" });

    if (newPassword !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match" });

    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isOldMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isOldMatch)
      return res.status(401).json({ message: "Incorrect old password" });

    user.password = await bcrypt.hash(newPassword, 10);
    await userRepo.save(user);

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({ message: "Error changing password", error });
  }
};

// ✅ RESET PASSWORD TO DEFAULT (Admin Action)
export const resetPasswordToDefault = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params; // /auth/reset-default/:userId
    const DEFAULT_PASSWORD = process.env.DEFAULT_PASSWORD || "Password@123";

    // Find user
    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Hash default password
    user.password = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    await userRepo.save(user);

    return res.status(200).json({
      message: "Password reset to default successfully",
      defaultPassword: DEFAULT_PASSWORD, // ⚠️ Only return for internal use (admin UI)
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      message: "Error resetting password to default",
      error: (error as Error).message || error,
    });
  }
};

