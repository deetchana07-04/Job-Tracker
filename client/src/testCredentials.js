const testCredentials = import.meta.env.DEV
  ? {
    jobSeeker: {
      email: import.meta.env.VITE_TEST_JOB_SEEKER_EMAIL || '',
      password: import.meta.env.VITE_TEST_JOB_SEEKER_PASSWORD || '',
    },
    admin: {
      email: import.meta.env.VITE_TEST_ADMIN_EMAIL || '',
      password: import.meta.env.VITE_TEST_ADMIN_PASSWORD || '',
    },
  }
  : null;

export const testAutofillEnabled = Boolean(testCredentials);

export function getTestCredentials(role) {
  const credentials = testCredentials && testCredentials[role];
  if (!credentials || !credentials.email || !credentials.password) return null;
  return credentials;
}
