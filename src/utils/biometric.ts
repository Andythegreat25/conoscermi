/**
 * Sblocco con impronta o volto, tramite il telefono stesso (WebAuthn, già nel browser).
 *
 * Limite onesto: è una comodità per entrare senza digitare il PIN, non una protezione in più
 * dei dati. Il browser conferma che l'utente si è verificato sul telefono, ma l'app non ha un
 * server dove controllare la risposta. Il PIN resta sempre disponibile e resta richiesto per
 * esportare e cancellare.
 */

const CRED_KEY = 'biometric_credential';

const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const randomBytes = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n));

/** Il telefono ha un sistema di sblocco che il browser può usare? */
export async function isBiometricSupported(): Promise<boolean> {
  try {
    if (!window.isSecureContext || !window.PublicKeyCredential) return false;
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function isBiometricEnabled(): boolean {
  return !!localStorage.getItem(CRED_KEY);
}

export function disableBiometric(): void {
  localStorage.removeItem(CRED_KEY);
}

/**
 * Chiede al telefono di creare la credenziale (compare la richiesta di impronta o volto).
 * Va chiamata dentro un tocco. Restituisce l'identificativo, da salvare con `saveBiometric`
 * solo dopo che l'utente ha confermato il PIN.
 */
export async function createBiometricCredential(): Promise<string> {
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32) as BufferSource,
      rp: { name: 'Conoscermi' },
      user: { id: randomBytes(16) as BufferSource, name: 'diario', displayName: 'Il mio diario' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'discouraged',
      },
      timeout: 60_000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('NO_CREDENTIAL');
  return toBase64(new Uint8Array(credential.rawId));
}

export function saveBiometric(id: string): void {
  localStorage.setItem(CRED_KEY, id);
}

/** Chiede al telefono di verificare impronta o volto. false se annullato o non riuscito. */
export async function unlockWithBiometric(): Promise<boolean> {
  const id = localStorage.getItem(CRED_KEY);
  if (!id) return false;
  try {
    const result = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32) as BufferSource,
        allowCredentials: [{ type: 'public-key', id: fromBase64(id) as BufferSource }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return !!result;
  } catch {
    return false;
  }
}
