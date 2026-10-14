import { useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreateUser, SignUserIn } from './api/auth.js';
import './styles/Onboarding.css';

type OnboardingProps = {
  mode: 'signup' | 'login';
};

const authErrorMessages: Record<string, string> = {
  'auth/email-already-in-use': 'An account already exists for this email. Try logging in instead.',
  'auth/invalid-credential': 'That email and password combination could not be found.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/weak-password': 'Choose a stronger password with at least 6 characters.',
  'auth/network-request-failed': 'Unable to connect. Check your internet connection and try again.',
};

function Onboarding({ mode }: OnboardingProps) {
  const navigate = useNavigate();
  const isSignUp = mode === 'signup';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');

    if (isSignUp && password !== confirmPassword) {
      setErrorMessage('Your passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        await CreateUser(email.trim(), password);
      } else {
        await SignUserIn(email.trim(), password);
      }
      navigate('/chat', { replace: true });
    } catch(e: any) {
      setErrorMessage(authErrorMessages[e]);
    } 
    finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <title>{isSignUp ? 'Create your account' : 'Log in'} | Newton Physics.AI</title>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css"
        integrity="sha512-QeR2VH+lsBE5LSAe1Q5EnTBbe7XTBubt8dG93Y7gidSgdMCr8nVqKcfKAMyN96SV8KDbZVTDXChatu5G2KQGzg=="
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
      />

      <main className="onboarding-page">
        <header className="onboarding-header">
          <Link className="onboarding-brand" to="/signup" aria-label="Newton Physics.AI home">
            <span className="onboarding-brand-mark" aria-hidden="true">
              <i className="fa-solid fa-atom" />
            </span>
            <span>Newton Physics</span>
          </Link>
          <p className="header-prompt">
            {isSignUp ? 'Already have an account?' : 'New to Newton?'}
            {' '}
            <Link to={isSignUp ? '/login' : '/signup'}>
              {isSignUp ? 'Log in' : 'Create account'}
            </Link>
          </p>
        </header>

        <div className="onboarding-content">
          <section className="onboarding-intro" aria-labelledby="intro-title">
            <div className="intro-eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              YOUR PERSONAL PHYSICS ASSISTANT
            </div>
            <h1 id="intro-title">
              Make sense of
              <br />
              <span>the universe.</span>
            </h1>
            <p className="intro-copy">
              Build your intuition, explore big ideas, and get unstuck with a
              physics assistant that meets you where you are.
            </p>
            <div className="intro-points">
              <div className="intro-point">
                <span className="point-icon" aria-hidden="true">
                  <i className="fa-solid fa-wand-magic-sparkles" />
                </span>
                <span>Clear, step-by-step explanations</span>
              </div>
              <div className="intro-point">
                <span className="point-icon" aria-hidden="true">
                  <i className="fa-solid fa-infinity" />
                </span>
                <span>From first principles to the fascinating stuff</span>
              </div>
            </div>
            <div className="orbit-illustration" aria-hidden="true">
              <span className="orbit orbit-one" />
              <span className="orbit orbit-two" />
              <span className="orbit orbit-three" />
              <span className="orbit-core">
                <i className="fa-solid fa-atom" />
              </span>
              <span className="orbit-particle particle-one" />
              <span className="orbit-particle particle-two" />
            </div>
          </section>

          <section className="auth-card" aria-labelledby="auth-title">
            <div className="auth-card-heading">
              <p className="auth-eyebrow">{isSignUp ? 'GET STARTED' : 'WELCOME BACK'}</p>
              <h2 id="auth-title">{isSignUp ? 'Create your account' : 'Log in to Newton'}</h2>
              <p className="auth-subtitle">
                {isSignUp
                  ? 'Your next physics breakthrough starts here.'
                  : 'Pick up where your curiosity left off.'}
              </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-label" htmlFor="email">
                Email address
              </label>
              <div className="auth-input-wrap">
                <i className="fa-regular fa-envelope" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className="password-label-row">
                <label className="auth-label" htmlFor="password">
                  Password
                </label>
                {!isSignUp && <span className="password-hint">Your account password</span>}
              </div>
              <div className="auth-input-wrap">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>

              {isSignUp && (
                <>
                  <label className="auth-label" htmlFor="confirm-password">
                    Confirm password
                  </label>
                  <div className="auth-input-wrap">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    <input
                      id="confirm-password"
                      name="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter your password again"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              {errorMessage && (
                <p className="auth-error" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  {errorMessage}
                </p>
              )}

              <button className="auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Please wait...'
                  : isSignUp
                    ? 'Create account'
                    : 'Log in'}
                {!isSubmitting && <i className="fa-solid fa-arrow-right" aria-hidden="true" />}
              </button>
            </form>

            <p className="auth-terms">
              By continuing, you agree to use Newton Physics to explore and learn.
            </p>
            <div className="auth-switch">
              {isSignUp ? 'Already have an account?' : 'Don’t have an account?'}
              {' '}
              <Link to={isSignUp ? '/login' : '/signup'}>
                {isSignUp ? 'Log in' : 'Sign up'}
              </Link>
            </div>
          </section>
        </div>

        <footer className="onboarding-footer">
          <span>Newton Physics</span>
          <span className="footer-dot" aria-hidden="true">·</span>
          <span>Curiosity has no limits.</span>
        </footer>
      </main>
    </>
  );
}

export default Onboarding;