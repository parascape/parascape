
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders as defaultCorsHeaders } from "npm:@supabase/supabase-js@2/cors";

// ========================================
// CONFIGURATION
// ========================================

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5174",
  "https://parascape.org",
  "https://www.parascape.org",
]);

const ALLOWED_HOSTNAMES = new Set([
  "localhost",
  "parascape.org",
  "www.parascape.org",
]);

const TURNSTILE_ACTION = "contact_submit";

const RATE_LIMIT_WINDOW = 600;
const EMAIL_RATE_LIMIT = 3;
const GLOBAL_RATE_LIMIT = 30;

// ========================================
// CORS CONFIGURATION
// ========================================

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";

  return {
    ...defaultCorsHeaders,
    "Access-Control-Allow-Origin":
      ALLOWED_ORIGINS.has(origin) ? origin : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Expose-Headers": "Retry-After",
    "Vary": "Origin",
  };
}

// ========================================
// JSON RESPONSE HELPER
// ========================================

function respond(
  req: Request,
  body: object,
  status = 200,
  extraHeaders: Record<string, string> = {}
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

// ========================================
// EMAIL HASHING
// ========================================

async function hashEmail(email: string) {
  const encoded = new TextEncoder().encode(
    email.trim().toLowerCase()
  );

  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoded
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// ========================================
// CLOUDFLARE TURNSTILE VERIFICATION
// ========================================

async function verifyTurnstile(
  token: string,
  origin: string
): Promise<boolean> {

  const secretKey = Deno.env.get(
    "TURNSTILE_SECRET_KEY"
  );

  if (!secretKey) {
    throw new Error("Missing Turnstile configuration");
  }

  const verificationResponse = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        secret: secretKey,
        response: token,
      }),
    }
  );

  if (!verificationResponse.ok) {
    throw new Error(
      `Turnstile HTTP error: ${verificationResponse.status}`
    );
  }

  const verification = await verificationResponse.json();

  if (verification.success !== true) {

    console.warn(
      "Turnstile verification rejected:",
      verification["error-codes"]
    );

    return false;
  }

  if (!ALLOWED_HOSTNAMES.has(verification.hostname)) {

    console.warn("Unexpected Turnstile hostname");

    return false;
  }

  if (verification.hostname !== new URL(origin).hostname) {

    console.warn("Turnstile origin mismatch");

    return false;
  }

  if (verification.action !== TURNSTILE_ACTION) {

    console.warn("Unexpected Turnstile action");

    return false;
  }

  return true;
}

// ========================================
// MAIN EDGE FUNCTION
// ========================================

Deno.serve(async (req) => {

  const origin = req.headers.get("Origin") || "";

  // ========================================
  // CHECK REQUEST ORIGIN
  // ========================================

  if (!ALLOWED_ORIGINS.has(origin)) {

    return respond(req, {
      success: false,
      error: "Request origin is not allowed",
    }, 403);

  }

  // ========================================
  // HANDLE CORS PREFLIGHT
  // ========================================

  if (req.method === "OPTIONS") {

    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(req),
    });

  }

  // Only accept POST requests
  if (req.method !== "POST") {

    return respond(req, {
      success: false,
      error: "Method not allowed",
    }, 405);

  }

  try {

    // ========================================
    // RECEIVE FORM DATA
    // ========================================

    const body = await req.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {

      return respond(req, {
        success: false,
        error: "Invalid request",
      }, 400);

    }

    // Ensure submitted fields have valid types.
    if (
      typeof body.name !== "string" ||
      typeof body.email !== "string" ||
      typeof body.business_name !== "string" ||
      typeof body.message !== "string" ||
      (
        body.phone != null &&
        typeof body.phone !== "string"
      )
    ) {

      return respond(req, {
        success: false,
        error: "Invalid form data",
      }, 400);

    }

    const name = body.name.trim();
    const email = body.email.trim();
    const business_name = body.business_name.trim();
    const phone = body.phone?.trim() || null;
    const message = body.message.trim();

    const turnstileToken =
      typeof body.turnstile_token === "string"
        ? body.turnstile_token.trim()
        : "";

    // ========================================
    // HONEYPOT PROTECTION
    // ========================================

    if (body.honeypot) {

      return respond(req, {
        success: false,
        error: "Invalid submission",
      }, 400);

    }

    // ========================================
    // VALIDATE CUSTOMER INFORMATION
    // ========================================

    if (
      name.length < 2 ||
      !email ||
      !business_name ||
      message.length < 10
    ) {

      return respond(req, {
        success: false,
        error: "Invalid or missing fields",
      }, 400);

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

      return respond(req, {
        success: false,
        error: "Invalid email address",
      }, 400);

    }

    if (
      name.length > 100 ||
      email.length > 100 ||
      business_name.length > 100 ||
      (phone && phone.length > 20) ||
      message.length > 1000
    ) {

      return respond(req, {
        success: false,
        error: "Input exceeds allowed length",
      }, 400);

    }

    // ========================================
    // VALIDATE TURNSTILE TOKEN
    // ========================================

    if (
      !turnstileToken ||
      turnstileToken.length > 2048
    ) {

      return respond(req, {
        success: false,
        error: "Please complete the security verification.",
      }, 400);

    }

    let verified = false;

    try {

      verified = await verifyTurnstile(
        turnstileToken,
        origin
      );

    } catch (verificationError) {

      console.error(
        "Turnstile service error:",
        verificationError instanceof Error
          ? verificationError.message
          : "Unknown verification error"
      );

      return respond(req, {
        success: false,
        error:
          "Security verification is temporarily unavailable. Please try again.",
      }, 503);

    }

    if (!verified) {

      return respond(req, {
        success: false,
        error:
          "Security verification failed or expired. Please verify again.",
      }, 403);

    }

    // ========================================
    // INITIALIZE SUPABASE
    // ========================================

    const secretKeys = JSON.parse(
      Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"
    );

    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    const supabaseKey =
      secretKeys.default ||
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // ========================================
    // RATE LIMIT: INDIVIDUAL EMAIL ADDRESS
    // ========================================

    const emailHash = await hashEmail(email);

    const {
      data: emailAllowed,
      error: emailRateError,
    } = await supabase.rpc(
      "check_contact_rate_limit",
      {
        p_key: `email:${emailHash}`,
        p_limit: EMAIL_RATE_LIMIT,
        p_window_seconds: RATE_LIMIT_WINDOW,
      }
    );

    if (emailRateError) {

      console.error(
        "Email rate limit error:",
        emailRateError.code
      );

      return respond(req, {
        success: false,
        error: "Unable to process your request. Please try again later.",
      }, 503);

    }

    if (emailAllowed !== true) {

      console.warn("Email rate limit exceeded");

      return respond(req, {
        success: false,
        error:
          "Too many inquiries have been submitted using this email address. Please wait 10 minutes before trying again.",
      }, 429, {
        "Retry-After": String(RATE_LIMIT_WINDOW),
      });

    }

    // ========================================
    // RATE LIMIT: GLOBAL CONTACT FORM
    // ========================================

    const {
      data: globalAllowed,
      error: globalRateError,
    } = await supabase.rpc(
      "check_contact_rate_limit",
      {
        p_key: "global:contact",
        p_limit: GLOBAL_RATE_LIMIT,
        p_window_seconds: RATE_LIMIT_WINDOW,
      }
    );

    if (globalRateError) {

      console.error(
        "Global rate limit error:",
        globalRateError.code
      );

      return respond(req, {
        success: false,
        error: "Unable to process your request. Please try again later.",
      }, 503);

    }

    if (globalAllowed !== true) {

      console.warn("Global contact rate limit exceeded");

      return respond(req, {
        success: false,
        error:
          "We are experiencing a high volume of inquiries. Please try again in 10 minutes.",
      }, 429, {
        "Retry-After": String(RATE_LIMIT_WINDOW),
      });

    }

    // ========================================
    // STORE CUSTOMER INQUIRY
    // ========================================

    const { data: submission, error } = await supabase
      .from("contact_submissions")
      .insert({
        name,
        email,
        business_name,
        phone,
        message,
      })
      .select("id")
      .single();

    if (error || !submission) {

      console.error("Database error:", error?.code);

      return respond(req, {
        success: false,
        error: "Failed to save submission",
      }, 500);

    }

    console.info(
      "Contact submission saved:",
      submission.id
    );

    // ========================================
    // SEND CONFIRMATION EMAIL
    // ========================================

    let confirmationSent = false;

    try {

      const resendKey = Deno.env.get("RESEND_API_KEY");
      const emailFrom = Deno.env.get("EMAIL_FROM");
      const replyTo = Deno.env.get("EMAIL_REPLY_TO");

      if (!resendKey || !emailFrom || !replyTo) {

        throw new Error("Missing email configuration");

      }

      const emailResponse = await fetch(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key":
              `contact-confirmation/${submission.id}`,
          },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            from: emailFrom,
            to: [email],
            reply_to: replyTo,
            subject:
              "We've received your inquiry — Parascape",
            text: `Hi ${name},

Thank you for reaching out to Parascape.

We've successfully received your inquiry and look forward to learning more about your business.

Our team will review your request and get back to you as soon as possible.

If you have any additional questions, feel free to reply directly to this email.

Best regards,

The Parascape Team
https://parascape.org
contact@parascape.org`,
          }),
        }
      );

      if (!emailResponse.ok) {

        throw new Error(
          `Resend HTTP error: ${emailResponse.status}`
        );

      }

      confirmationSent = true;

      console.info(
        "Confirmation email accepted:",
        submission.id
      );

      // ========================================
      // UPDATE DATABASE EMAIL STATUS
      // ========================================

      const { error: updateError } = await supabase
        .from("contact_submissions")
        .update({
          confirmation_sent: true,
        })
        .eq("id", submission.id);

      if (updateError) {

        console.error(
          "Confirmation status update failed:",
          updateError.code
        );

      }

    } catch (emailError) {

      console.error(
        "Confirmation email error:",
        emailError instanceof Error
          ? emailError.message
          : "Unknown email error"
      );

    }

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    return respond(req, {
      success: true,
      confirmation_sent: confirmationSent,
      message: "Contact submission successfully stored",
    }, 201);

  } catch {

    console.error("Unexpected submission error");

    return respond(req, {
      success: false,
      error: "Unable to process submission",
    }, 500);

  }

});
