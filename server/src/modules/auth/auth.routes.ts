import { type Request, Router } from "express";
import * as oidc from "openid-client";
import { db } from "../../db.js";
import { env } from "../../env.js";
import { requireAuth } from "../../middleware/auth.js";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    oauth?: { state: string; nonce: string; verifier: string };
  }
}

const redirectUri = `${env.API_URL}/api/auth/google/callback`;

let cached: Promise<oidc.Configuration> | undefined;
const google = () =>
  (cached ??= oidc
    .discovery(new URL("https://accounts.google.com"), env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET)
    .catch((error) => {
      cached = undefined;
      throw error;
    }));

// Save before redirecting, so the next request is sure to find the session
const save = (req: Request) =>
  new Promise<void>((done, fail) => req.session.save((e) => (e ? fail(e) : done())));

const audit = (action: string, userId?: string, detail?: string) =>
  db.auditLog.create({ data: { action, userId, detail } });

export const authRouter = Router();

authRouter.get("/google", async (req, res) => {
  const config = await google();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const verifier = oidc.randomPKCECodeVerifier();
  req.session.oauth = { state, nonce, verifier };

  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri,
    scope: "openid email",
    state,
    nonce,
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  await save(req);
  res.redirect(url.href);
});

authRouter.get("/google/callback", async (req, res) => {
  const saved = req.session.oauth;
  delete req.session.oauth;

  let claims: oidc.IDToken | undefined;
  try {
    if (!saved) throw new Error("no sign-in in progress");
    const current = new URL(req.originalUrl, env.API_URL);
    const tokens = await oidc.authorizationCodeGrant(await google(), current, {
      expectedState: saved.state,
      expectedNonce: saved.nonce,
      pkceCodeVerifier: saved.verifier,
      idTokenExpected: true,
    });
    claims = tokens.claims();
  } catch (error) {
    console.error("Google sign-in failed:", (error as Error).message, (error as { error?: string }).error ?? "");
    res.status(400).json({ error: "Sign-in failed. Start again." });
    return;
  }

  const email = typeof claims?.email === "string" ? claims.email.toLowerCase() : "";
  if (!claims || !email || claims.email_verified !== true) {
    res.status(403).json({ error: "This account cannot sign in" });
    return;
  }

  // Known Google ID first; otherwise an invited email that has never signed in
  let user =
    (await db.user.findUnique({ where: { googleId: claims.sub } })) ??
    (await db.user.findFirst({ where: { email, googleId: null } }));

  if (!user || !user.isActive) {
    await audit("login_refused", user?.id, email);
    res.status(403).json({ error: "This account cannot sign in" });
    return;
  }
  if (!user.googleId) {
    user = await db.user.update({ where: { id: user.id }, data: { googleId: claims.sub } });
  }

  // New session ID after sign-in prevents session fixation
  await new Promise<void>((done, fail) => req.session.regenerate((e) => (e ? fail(e) : done())));
  req.session.userId = user.id;
  await audit("login", user.id);
  await save(req);
  res.redirect(env.APP_URL);
});

authRouter.get("/me", requireAuth, (_req, res) => {
  const { id, email, role } = res.locals.user;
  res.json({ id, email, role });
});

authRouter.post("/logout", requireAuth, async (req, res) => {
  await audit("logout", res.locals.user.id);
  await new Promise<void>((done, fail) => req.session.destroy((e) => (e ? fail(e) : done())));
  res.clearCookie("hms.sid");
  res.status(204).end();
});
