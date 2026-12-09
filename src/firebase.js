import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
const env = import.meta.env;
export const app = initializeApp({ apiKey: env.VITE_FB_API_KEY, authDomain: env.VITE_FB_AUTH_DOMAIN, projectId: env.VITE_FB_PROJECT_ID, appId: env.VITE_FB_APP_ID });
if (env.DEV)
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
if (env.VITE_RECAPTCHA_KEY)
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(env.VITE_RECAPTCHA_KEY), isTokenAutoRefreshEnabled: true });
export const auth = getAuth(app);
export const db = getFirestore(app);
