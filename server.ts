import express from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import crypto from "crypto";
import { getAdminAuth, getAdminFirestore } from "./src/utils/firebase/admin.ts";

dotenv.config();

const SERVER_START_TIME = new Date().toISOString();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Trust proxy for Cloud Run/Nginx
app.set("trust proxy", 1);

/**
 * Resolves the canonical base URL for the application.
 * Priority:
 * 1. APP_BASE_URL env var
 * 2. x-forwarded-proto + x-forwarded-host headers
 * 3. req.protocol + req.get('host')
 * 4. localhost fallback
 */
function getBaseUrl(req?: express.Request): string {
  // 1. Explicitly configured base URL
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/$/, "");
  }

  if (req) {
    // 2. Trust forwarded headers (Express 'trust proxy' must be enabled)
    const proto = req.get("x-forwarded-proto") || req.protocol;
    const host = req.get("x-forwarded-host") || req.get("host");
    
    if (host) {
      return `${proto}://${host}`;
    }
  }

  // 3. Last resort fallback
  return "http://localhost:3000";
}

function isDeployed(req: express.Request): boolean {
  const baseUrl = getBaseUrl(req);
  return !baseUrl.includes("localhost") && !baseUrl.includes("127.0.0.1");
}

// In-memory user store (for demo purposes, but structured for production logic)
interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "user";
  password?: string; // Hashed password
  profile_photo?: string;
  auth_provider: "google" | "email";
  provider_user_id: string;
  phone_number?: string;
  preferred_language: string;
  country: string;
  created_at: string;
  last_login_at: string;
  marketing_opt_in: boolean;
  account_status: "active" | "suspended" | "pending";
}

const getUsersCollection = () => getAdminFirestore().collection("users");

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const userDoc = await getUsersCollection().doc(id).get();
    if (userDoc.exists) {
      done(null, userDoc.data());
    } else {
      done(null, null);
    }
  } catch (error) {
    done(error);
  }
});

async function startServer() {
  // Force reload of environment variables
  dotenv.config();

  const currentClientId = process.env.GOOGLE_CLIENT_ID;
  const currentClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  console.log(`[AUTH] Initializing Bayt Salem Server...`);
  console.log(`[AUTH] Loaded Client ID: ${currentClientId ? currentClientId.substring(0, 10) + '...' : 'MISSING'}`);
  
  if (currentClientId && currentClientSecret) {
    // Re-initialize strategy to clear any cached config
    passport.use(
      new GoogleStrategy(
        {
          clientID: currentClientId,
          clientSecret: currentClientSecret,
          callbackURL: "/api/auth/google/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) return done(new Error("No email found from Google"));

            const usersCollection = getUsersCollection();
            const userQuery = await usersCollection.where("email", "==", email).limit(1).get();
            let user: any = null;

            if (userQuery.empty) {
              const userId = crypto.randomUUID();
              user = {
                id: userId,
                full_name: profile.displayName,
                email: email,
                role: email === "omar.h.fawzy@gmail.com" ? "admin" : "user",
                profile_photo: profile.photos?.[0]?.value,
                auth_provider: "google",
                provider_user_id: profile.id,
                preferred_language: "ar",
                country: "UAE",
                created_at: new Date().toISOString(),
                last_login_at: new Date().toISOString(),
                marketing_opt_in: false,
                account_status: "active",
              };
              await usersCollection.doc(userId).set(user);
            } else {
              const userDoc = userQuery.docs[0];
              user = userDoc.data();
              user.last_login_at = new Date().toISOString();
              
              // Link account if not already linked
              if (user.auth_provider !== "google") {
                user.auth_provider = "google";
                user.provider_user_id = profile.id;
              }
              await usersCollection.doc(user.id).update({
                last_login_at: user.last_login_at,
                auth_provider: user.auth_provider,
                provider_user_id: user.provider_user_id
              });
            }

            return done(null, user);
          } catch (error) {
            return done(error);
          }
        }
      )
    );
  }

  app.use(express.json());
  app.use(cookieParser());
  app.use(cors({ origin: process.env.APP_BASE_URL, credentials: true }));

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      uptime: process.uptime(),
      serverTime: new Date().toISOString(),
      nodeEnv: process.env.NODE_ENV
    });
  });

  console.time("[SERVER] Vite Initialization");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  console.timeEnd("[SERVER] Vite Initialization");

  app.use(
    session({
      secret: process.env.SESSION_SECRET!,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  // Auth Config Check for Developers
  if (process.env.NODE_ENV !== "production") {
    app.get("/api/auth/config", (req, res) => {
      const baseUrl = getBaseUrl(req);
      const redirectUri = `${baseUrl}/api/auth/google/callback`;
      const deployed = isDeployed(req);
      const currentClientId = process.env.GOOGLE_CLIENT_ID || 'MISSING';
      
      // Construct a sample auth URL (this is what passport would generate)
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent("openid email profile")}&client_id=${currentClientId}`;

      res.json({
        googleClientIdLoaded: !!process.env.GOOGLE_CLIENT_ID,
        googleClientSecretLoaded: !!process.env.GOOGLE_CLIENT_SECRET,
        currentGoogleClientId: currentClientId,
        appBaseUrl: baseUrl,
        computedRedirectUri: redirectUri,
        isDeployed: deployed,
        origin: req.get('origin') || baseUrl,
        authUrl,
        envLoadedAt: SERVER_START_TIME,
        nodeEnv: process.env.NODE_ENV
      });
    });
  }

  // Auth Routes
  app.get("/api/auth/google", (req, res, next) => {
    const currentClientId = process.env.GOOGLE_CLIENT_ID;
    if (!currentClientId) {
      return res.status(501).json({ error: "Google Auth not configured: GOOGLE_CLIENT_ID is missing." });
    }

    const baseUrl = getBaseUrl(req);
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const deployed = isDeployed(req);

    // Block Google login if localhost is detected in a deployed environment
    if (deployed && redirectUri.includes("localhost")) {
      return res.status(400).json({ 
        error: "Security Error: Localhost detected in deployed environment. Please configure APP_BASE_URL correctly." 
      });
    }

    // Force the use of the current environment's client ID
    passport.authenticate("google", { 
      scope: ["openid", "email", "profile"],
      callbackURL: redirectUri,
      clientID: currentClientId // Ensure we use the latest env var
    } as any)(req, res, next);
  });

  app.get(
    "/api/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/login?error=auth_failed" }),
    (req, res) => {
      res.redirect("/");
    }
  );

  app.get("/api/auth/me", (req, res) => {
    if (req.isAuthenticated()) {
      res.json({ user: req.user });
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ error: "Logout failed" });
      res.json({ success: true });
    });
  });

  // Rate limiting for auth routes
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // limit each IP to 10 requests per windowMs
    message: { error: "Too many requests from this IP, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Zod schemas for validation
  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
  });

  const signupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    full_name: z.string().min(1),
  });

  // Email/Password Login
  app.post("/api/auth/login", authLimiter, async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const usersCollection = getUsersCollection();
      const userQuery = await usersCollection.where("email", "==", email).limit(1).get();
      
      if (!userQuery.empty) {
        const userDoc = userQuery.docs[0];
        const user = userDoc.data() as UserProfile;

        if (user.password) {
          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch) {
            return res.status(401).json({ error: "Invalid credentials" });
          }

          req.login(user, (err) => {
            if (err) return res.status(500).json({ error: "Login failed" });
            return res.json({ user });
          });
        } else {
          res.status(401).json({ error: "Invalid credentials" });
        }
      } else {
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/signup", authLimiter, async (req, res) => {
    try {
      const { email, password, full_name } = signupSchema.parse(req.body);
      
      const usersCollection = getUsersCollection();
      const userQuery = await usersCollection.where("email", "==", email).limit(1).get();
      
      if (!userQuery.empty) {
        return res.status(400).json({ error: "Email already in use" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const userId = crypto.randomUUID();

      const user: UserProfile = {
        id: userId,
        full_name,
        email,
        role: email === "omar.h.fawzy@gmail.com" ? "admin" : "user",
        password: hashedPassword,
        auth_provider: "email",
        provider_user_id: "",
        preferred_language: "ar",
        country: "UAE",
        created_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
        marketing_opt_in: false,
        account_status: "active",
      };
      
      await usersCollection.doc(userId).set(user);

      req.login(user, (err) => {
        if (err) return res.status(500).json({ error: "Signup failed" });
        res.json({ user });
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Initialize demo user if it doesn't exist
  try {
    const usersCollection = getUsersCollection();
    const demoUserDoc = await usersCollection.doc("demo-user-id").get();
    if (!demoUserDoc.exists) {
      const demoUser: UserProfile = {
        id: "demo-user-id",
        full_name: "Demo User",
        email: "demo@baytsalem.ae",
        role: "user",
        password: await bcrypt.hash("password123", 10),
        auth_provider: "email",
        provider_user_id: "",
        preferred_language: "ar",
        country: "UAE",
        created_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
        marketing_opt_in: false,
        account_status: "active",
      };
      await usersCollection.doc("demo-user-id").set(demoUser);
      console.log("[AUTH] Demo user initialized");
    }
  } catch (error) {
    console.error("[AUTH] Failed to initialize demo user:", error);
  }

  // Vite middleware
  app.use(vite.middlewares);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] 🚀 FORCE START SUCCESSFUL!`);
    console.log(`[SERVER] Bayt Salem Server running on http://localhost:${PORT}`);
    console.log(`[SERVER] Environment: ${process.env.NODE_ENV}`);
    console.log(`[SERVER] Uptime: ${process.uptime()}s`);
  });
}

startServer();
