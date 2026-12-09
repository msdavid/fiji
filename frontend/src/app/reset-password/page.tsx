'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { auth } from '@/lib/firebaseConfig';

function ResetPasswordFormComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [oobCode, setOobCode] = useState<string | null>(null);
  const [codeStatus, setCodeStatus] = useState<'loading' | 'valid' | 'invalid'>('loading');
  const [codeStatusMessage, setCodeStatusMessage] = useState<string | null>('Validating reset link...');
  const [email, setEmail] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  });

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validatePassword = (pwd: string) => {
    setPasswordValidation({
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(pwd),
    });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    validatePassword(newPassword);
  };

  useEffect(() => {
    const mode = searchParams.get('mode');
    const code = searchParams.get('oobCode');

    if (mode !== 'resetPassword' || !code) {
      setCodeStatus('invalid');
      setCodeStatusMessage('Invalid or missing reset link. Please request a new password reset email.');
      return;
    }

    setOobCode(code);
    verifyPasswordResetCode(auth, code)
      .then((verifiedEmail) => {
        setEmail(verifiedEmail);
        setCodeStatus('valid');
        setCodeStatusMessage(null);
      })
      .catch((err: any) => {
        console.error('Verify reset code error:', err);
        setCodeStatus('invalid');
        setCodeStatusMessage('This reset link is invalid or has expired. Please request a new password reset email.');
      });
  }, [searchParams]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!oobCode || codeStatus !== 'valid') {
      setError('The reset link is not valid. Cannot proceed.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!password) {
      setError('Please enter a new password.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setError('Password must contain at least one uppercase letter.');
      return;
    }
    if (!/[a-z]/.test(password)) {
      setError('Password must contain at least one lowercase letter.');
      return;
    }
    if (!/\d/.test(password)) {
      setError('Password must contain at least one number.');
      return;
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      setError('Password must contain at least one special character (!@#$%^&*(),.?":{}|<>).');
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setSuccessMessage('Password reset successful! You can now log in with your new password.');
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } catch (err: any) {
      console.error('Confirm password reset error:', err);
      if (err.code === 'auth/expired-action-code') {
        setError('This reset link has expired. Please request a new password reset email.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Please choose a stronger password.');
      } else {
        setError('Failed to reset password. Please try again or request a new reset link.');
      }
    } finally {
      setLoading(false);
    }
  };

  const showForm = codeStatus === 'valid';
  const showStatusContainer = codeStatus === 'loading' || codeStatus === 'invalid';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          Reset Your Password
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        {showStatusContainer && (
          <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10 text-center">
            <p className={`text-lg mb-4 ${codeStatus === 'invalid' ? 'text-red-500 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
              {codeStatus === 'loading' && <span className="material-icons animate-spin mr-2">sync</span>}
              {codeStatusMessage}
            </p>
            {codeStatus === 'invalid' && (
              <button
                onClick={() => router.push('/login')}
                className="mt-6 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Go to Login
              </button>
            )}
          </div>
        )}

        {showForm && (
          <form className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10 space-y-6" onSubmit={handleSubmit}>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {email ? `Set a new password for ${email}.` : 'Set a new password for your account.'}
            </p>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">New Password <span className="text-red-500">*</span></label>
              <input id="password" name="password" type="password" autoComplete="new-password" required value={password} onChange={handlePasswordChange}
                className="mt-1 appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-700 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Enter a strong password" />
              <div className="mt-1 text-xs">
                <p className="font-medium mb-1 text-gray-700 dark:text-gray-300">Password must contain:</p>
                <ul className="space-y-1 ml-2">
                  <li className={`flex items-center space-x-2 ${passwordValidation.length ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="material-icons text-sm">{passwordValidation.length ? 'check_circle' : 'radio_button_unchecked'}</span>
                    <span>At least 8 characters</span>
                  </li>
                  <li className={`flex items-center space-x-2 ${passwordValidation.uppercase ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="material-icons text-sm">{passwordValidation.uppercase ? 'check_circle' : 'radio_button_unchecked'}</span>
                    <span>One uppercase letter (A-Z)</span>
                  </li>
                  <li className={`flex items-center space-x-2 ${passwordValidation.lowercase ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="material-icons text-sm">{passwordValidation.lowercase ? 'check_circle' : 'radio_button_unchecked'}</span>
                    <span>One lowercase letter (a-z)</span>
                  </li>
                  <li className={`flex items-center space-x-2 ${passwordValidation.number ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="material-icons text-sm">{passwordValidation.number ? 'check_circle' : 'radio_button_unchecked'}</span>
                    <span>One number (0-9)</span>
                  </li>
                  <li className={`flex items-center space-x-2 ${passwordValidation.special ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="material-icons text-sm">{passwordValidation.special ? 'check_circle' : 'radio_button_unchecked'}</span>
                    <span>One special character (!@#$%^&*(),.?":{}|&lt;&gt;)</span>
                  </li>
                </ul>
              </div>
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm New Password <span className="text-red-500">*</span></label>
              <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-700 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Confirm New Password" />
            </div>

            {error && (
              <div className="text-red-500 dark:text-red-400 text-sm text-center p-2 bg-red-50 dark:bg-red-900/30 rounded-md">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="text-green-600 dark:text-green-400 text-sm text-center p-2 bg-green-50 dark:bg-green-900/30 rounded-md">
                {successMessage}
              </div>
            )}

            <div>
              <button type="submit" disabled={loading || !!successMessage}
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {loading ? 'Resetting...' : (successMessage ? 'Redirecting...' : 'Reset Password')}
              </button>
            </div>
          </form>
        )}
        {codeStatus !== 'loading' && (
          <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            Or{' '}
            <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300">
              return to login
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><span className="material-icons text-4xl text-indigo-500 animate-spin">sync</span><p className="ml-2">Loading...</p></div>}>
      <ResetPasswordFormComponent />
    </Suspense>
  );
}
