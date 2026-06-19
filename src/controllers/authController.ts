import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { userRepo } from "../Repositories/userRepo";

// Helper to generate tokens
const generateTokens = (user: any) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role.name },
    process.env.JWT_SECRET || "default_secret",
    { expiresIn: "8h" } // Extended for full-shift coverage
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.REFRESH_TOKEN_SECRET || "refresh_secret",
    { expiresIn: "7d" } // Long-lived refresh token
  );

  return { accessToken, refreshToken };
};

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

    if (user.status == "Pending") return res.status(405).json({ message: "User is not Active Please Contact Your Admin" })

    const { accessToken, refreshToken } = generateTokens(user);

    // Save refresh token to user
    user.refreshToken = refreshToken;
    await userRepo.save(user);

    return res.status(200).json({
      message: "Login successful",
      token: accessToken,
      refreshToken,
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
export const logout = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (userId) {
      const user = await userRepo.findOne({ where: { id: userId } });
      if (user) {
        user.refreshToken = undefined;
        await userRepo.save(user);
      }
    }
  } catch (err) {
    console.error("Logout cleanup error:", err);
  }

  return res.status(200).json({
    message: "Logout successful",
  });
};

// ✅ REFRESH TOKEN — POST /auth/refresh
export const refresh = async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(401).json({ message: "Refresh token is required" });

    // Verify token validity
    const decoded: any = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET || "refresh_secret");

    // Fetch user and check if token matches DB
    const user = await userRepo.findOne({ where: { id: decoded.id }, relations: ["role"] });
    if (!user || user.refreshToken !== token) {
      return res.status(403).json({ message: "Invalid or expired refresh token" });
    }

    // Generate new tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Update DB
    user.refreshToken = refreshToken;
    await userRepo.save(user);

    return res.status(200).json({
      token: accessToken,
      refreshToken
    });
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired refresh token" });
  }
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
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      message: "Error resetting password to default",
      error: (error as Error).message || error,
    });
  }
};

// ✅ FORGOT PASSWORD — POST /auth/forgot-password
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await userRepo.findOne({ where: { email } });
    if (!user) {
      // Return 200 to prevent email enumeration attacks
      return res.status(200).json({ message: "If that email exists, a reset link was sent." });
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    // Valid for 1 hour
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await userRepo.save(user);

    // In a real application, send this token via email (e.g. NodeMailer / SendGrid)
    // For this implementation plan, we simulate the email and return the token in dev mode
    const frontendUrl = process.env.FRONTEND_URL || `http://${process.env.HOSTNAME || 'localhost'}:${process.env.FRONTEND_PORT || 1}`;
    console.log(`Password reset link: ${frontendUrl}/reset-password?token=${resetToken}`);

    return res.status(200).json({
      message: "If that email exists, a reset link was sent."
    });

  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ message: "Error processing request" });
  }
};

// ✅ RESET PASSWORD — POST /auth/reset-password
export const resetPassword = async (req: Request, res: Response) => { 
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "Invalid request payload" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find user with valid token
    const user = await userRepo.createQueryBuilder("user")
      .where("user.resetPasswordToken = :token", { token: hashedToken })
      .andWhere("user.resetPasswordExpires > :now", { now: new Date() })
      .getOne();

    if (!user) {
      return res.status(400).json({ message: "Token is invalid or has expired" });
    }

    // Hash new password and securely clear tokens
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await userRepo.save(user);

    return res.status(200).json({ message: "Password has been successfully reset" });

  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ message: "Error resetting password" });
  }
};
