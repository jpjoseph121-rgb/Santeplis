"use client";

import { useFormState, useFormStatus } from "react-dom";
import { requestLoginOtp, verifyLoginOtp } from "@/lib/actions";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-white font-medium hover:bg-brand-600 transition disabled:opacity-60"
    >
      {pending ? "Veuillez patienter…" : label}
    </button>
  );
}

export default function LoginForm({ returnTo }: { returnTo?: string }) {
  const [state, requestAction] = useFormState(requestLoginOtp, {
    step: "credentials",
    error: null,
    email: "",
    returnTo,
  } as any);
  const [otpState, verifyAction] = useFormState(verifyLoginOtp, state as any);

  const view = otpState?.step === "otp" ? otpState : state;

  if (view.step === "otp") {
    return (
      <form action={verifyAction} className="space-y-4">
        <input type="hidden" name="email" value={view.email} />
        <input type="hidden" name="returnTo" value={returnTo || ""} />
        <div className="rounded-lg bg-brand-50 border border-brand-100 p-3 text-sm text-brand-700">
          Un code de vérification à 6 chiffres a été envoyé par courriel à votre adresse. (Mode démo — le code
          est affiché ci-dessous à la place d'un véritable envoi par courriel ou SMS.)
          <div className="mt-2 text-lg font-mono tracking-widest text-brand-700">{view.demoOtp}</div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Code de vérification</label>
          <input
            name="code"
            required
            maxLength={6}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 tracking-widest text-center text-lg"
            placeholder="000000"
          />
        </div>
        {view.error && <p className="text-sm text-red-600">{view.error}</p>}
        <SubmitButton label="Vérifier et se connecter" />
      </form>
    );
  }

  return (
    <form action={requestAction} className="space-y-4">
      <input type="hidden" name="returnTo" value={returnTo || ""} />
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Courriel</label>
        <input
          name="email"
          type="email"
          required
          defaultValue={view.email}
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
          placeholder="vous@exemple.com"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
        <input
          name="password"
          type="password"
          required
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
          placeholder="••••••••"
        />
      </div>
      {view.error && <p className="text-sm text-red-600">{view.error}</p>}
      <SubmitButton label="Continuer" />
    </form>
  );
}
