import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useEffect, useState, useRef } from 'react';
import { Loader2, AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const formSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(100, 'Name is too long'),
  email: z.string().trim().email('Please enter a valid email address').max(100, 'Email is too long'),
  business: z
    .string()
    .trim()
    .min(1, 'Please enter your business name')
    .max(100, 'Business name is too long'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long'),
  about: z
    .string()
    .trim()
    .min(10, 'Please provide more details about your request')
    .max(1000, 'Message is too long'),
  honeypot: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

// Keep typed text readable even when the surrounding form uses a dark theme.
const fieldClassName = "!bg-white !text-black !caret-black placeholder:!text-gray-500 autofill:!text-black autofill:![-webkit-text-fill-color:black]";

// Cloudflare's public site key is safe to use in the browser.
const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    theme: 'light' | 'dark' | 'auto';
    size: 'flexible';
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
    'timeout-callback': () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

function getTurnstile() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

// Share one script load across component mounts and route changes.
let turnstileLoad: Promise<TurnstileApi> | undefined;
function loadTurnstile(): Promise<TurnstileApi> {
  if (turnstileLoad) return turnstileLoad;
  const existing = getTurnstile();
  if (existing) return Promise.resolve(existing);

  turnstileLoad = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error('Security verification could not load.'));
    };
    const timer = window.setTimeout(fail, 15000);
    script.onload = () => {
      const api = getTurnstile();
      if (!api) { fail(); return; }
      window.clearTimeout(timer);
      resolve(api);
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error) => {
    turnstileLoad = undefined;
    throw error;
  });
  return turnstileLoad;
}

interface ContactFormProps {
  type?: string;
}

export function ContactForm({ type }: ContactFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const submitLock = useRef(false);
  const widgetContainer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [widgetAttempt, setWidgetAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let api: TurnstileApi | undefined;
    let id: string | undefined;
    tokenRef.current = null;
    setVerified(false);
    setVerificationError(null);

    if (!turnstileSiteKey) {
      setVerificationError('Security verification is not configured. Please contact us by email.');
      return;
    }

    loadTurnstile().then((loaded) => {
      if (!active || !widgetContainer.current) return;
      api = loaded;
      id = loaded.render(widgetContainer.current, {
        sitekey: turnstileSiteKey,
        action: 'contact_submit',
        theme: 'dark',
        size: 'flexible',
        callback: (token) => {
          if (!active) return;
          tokenRef.current = token;
          setVerified(true);
          setVerificationError(null);
        },
        'expired-callback': () => {
          if (!active) return;
          tokenRef.current = null;
          setVerified(false);
          setVerificationError('Verification expired. Please verify again.');
        },
        'error-callback': () => {
          if (!active) return;
          tokenRef.current = null;
          setVerified(false);
          setVerificationError('Security verification failed. Please try again.');
        },
        'timeout-callback': () => {
          if (!active) return;
          tokenRef.current = null;
          setVerified(false);
          setVerificationError('Security verification timed out. Please try again.');
        },
      });
      widgetId.current = id;
    }).catch(() => {
      if (active) setVerificationError('Security verification could not load. Please try again.');
    });

    return () => {
      active = false;
      if (api && id !== undefined) api.remove(id);
      widgetId.current = null;
      tokenRef.current = null;
    };
  }, [widgetAttempt]);

  function resetVerification() {
    tokenRef.current = null;
    setVerified(false);
    const api = getTurnstile();
    if (api && widgetId.current !== null) {
      try { api.reset(widgetId.current); }
      catch { setWidgetAttempt((attempt) => attempt + 1); }
    } else {
      setWidgetAttempt((attempt) => attempt + 1);
    }
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      business: '',
      phone: '',
      about: '',
      honeypot: '',
    },
    mode: 'onBlur',
  });

  const isAuditRequest = type === 'audit';

  const { setValue } = form;

  useEffect(() => {
    if (isAuditRequest) {
      setValue(
        'about',
        'I would like to request a free digital presence audit for my business.'
      );
    }
  }, [isAuditRequest, setValue]);

  async function onSubmit(values: FormValues) {
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitted(false);
    setConfirmationSent(false);

    try {
      if (values.honeypot) {
        throw new Error('Unable to submit this form.');
      }

      const turnstileToken = tokenRef.current;
      if (!turnstileToken) {
        throw new Error('Please complete the security verification before submitting.');
      }
      // A verification token is single-use. Refresh after every submission attempt.
      tokenRef.current = null;
      setVerified(false);

      const { data, error } = await supabase.functions.invoke<{ success: boolean; confirmation_sent?: boolean }>('submit-contact', {
        method: 'POST',
        body: {
          name: values.name.trim(),
          email: values.email.trim(),
          business_name: values.business.trim(),
          phone: values.phone?.trim() || null,
          message: values.about.trim(),
          honeypot: values.honeypot || '',
          turnstile_token: turnstileToken,
        },
      });

      if (error) {
        const context = 'context' in error ? error.context : undefined;
        if (context instanceof Response) {
          if (context.status === 429) {
            throw new Error('Too many inquiries. Please wait a few minutes before trying again.');
          }
          if (context.status === 400 || context.status === 401 || context.status === 403) {
            throw new Error('Your submission could not be verified. Please check your details and verify again.');
          }
          throw new Error('We could not confirm your submission. Please contact us by email if the problem persists.');
        }
        throw new Error('We could not confirm your submission. Please contact us by email if the problem persists.');
      }
      if (data?.success !== true) {
        throw new Error('The backend did not confirm that the inquiry was saved.');
      }

      setConfirmationSent(data.confirmation_sent === true);
      setSubmitted(true);
      form.reset();
      if (isAuditRequest) {
        form.setValue('about', 'I would like to request a free digital presence audit for my business.');
      }
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'Unable to submit your inquiry.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
      submitLock.current = false;
      resetVerification();
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl animate-fade-up space-y-8 rounded-lg border border-gray-700/50 bg-gray-800/70 p-6 text-white shadow-lg">
      <div className="space-y-2 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-parascape-green">
          {isAuditRequest ? 'Request Your Free Audit' : 'Get in Touch'}
        </h2>
        <p className="text-gray-300">
          {isAuditRequest
            ? "We'll analyze your digital presence and provide actionable insights."
            : "Ready to transform your business? Let's start a conversation."}
        </p>
        <p className="text-sm text-gray-400">* Required fields</p>
      </div>

      {submitted && (
        <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-6">
          <div className="mb-3 flex items-center gap-3">
            <CheckCircle2 aria-hidden="true" className="h-7 w-7 shrink-0 text-emerald-400" />
            <h3 className="text-xl font-semibold text-emerald-300">
              Thank you for reaching out!
            </h3>
          </div>
          <p className="leading-relaxed text-emerald-100">
            Your inquiry has been successfully submitted. Our team will be in touch with you shortly.
          </p>
          {confirmationSent ? (
            <div className="mt-4 flex items-center gap-3 border-t border-emerald-500/20 pt-4">
              <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-400" />
              <p className="text-sm text-emerald-200">
                A confirmation email has been sent to your email address.
              </p>
            </div>
          ) : (
            <p className="mt-4 border-t border-emerald-500/20 pt-4 text-sm text-emerald-200">
              Your inquiry is saved, but we could not confirm that an email was sent. No need to submit again.
            </p>
          )}
        </div>
      )}

      {submitError && (
        <div role="alert" className="flex items-start space-x-3 rounded-md border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
          <div className="flex-1">
            <p className="text-sm text-red-700">{submitError}</p>
            <p className="mt-1 text-xs text-red-500">
              If the problem persists, email contact@parascape.org.
            </p>
          </div>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="John Doe"
                    {...field}
                    aria-required="true"
                    autoComplete="name"
                    className={`${fieldClassName} ${form.formState.errors.name ? 'border-red-500' : ''}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email *</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="john@example.com"
                    {...field}
                    aria-required="true"
                    autoComplete="email"
                    className={`${fieldClassName} ${form.formState.errors.email ? 'border-red-500' : ''}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="business"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Name *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Your Business LLC"
                    {...field}
                    aria-required="true"
                    autoComplete="organization"
                    className={`${fieldClassName} ${form.formState.errors.business ? 'border-red-500' : ''}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone (Optional)</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    placeholder="(555) 555-5555"
                    {...field}
                    autoComplete="tel"
                    className={`${fieldClassName} ${form.formState.errors.phone ? 'border-red-500' : ''}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="about"
            render={({ field }) => (
              <FormItem>
                <FormLabel>How can we help? *</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Tell us about your project or business needs..."
                    {...field}
                    aria-required="true"
                    rows={5}
                    className={`${fieldClassName} ${form.formState.errors.about ? 'border-red-500' : ''}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Honeypot field - hidden from users */}
          <div className="hidden">
            <FormField
              control={form.control}
              name="honeypot"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} tabIndex={-1} autoComplete="off" />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          {/* Cloudflare Turnstile: no password or account required. */}
          <div className="space-y-2">
            <div ref={widgetContainer} className="w-full" />
            {verificationError ? (
              <div role="status" className="space-y-2 text-sm text-gray-300">
                <p>{verificationError}</p>
                <Button type="button" variant="outline" disabled={isSubmitting}
                  onClick={() => setWidgetAttempt((attempt) => attempt + 1)}
                  className="!bg-white !text-black">
                  Retry verification
                </Button>
              </div>
            ) : !verified && !isSubmitting ? (
              <p role="status" className="text-sm text-gray-300">Completing security verification…</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting || !verified}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              'Send Message'
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
