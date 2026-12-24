import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { forgotPasswordRequest, resetPasswordRequest } from '../../services/authApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import '../../styles/pages/authen/authen.css';

function SocialIcons() {
  return (
    <div className="social-icons">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
        <path d="M564 325.8C564 467.3 467.1 568 324 568C186.8 568 76 457.2 76 320C76 182.8 186.8 72 324 72C390.8 72 447 96.5 490.3 136.9L422.8 201.8C334.5 116.6 170.3 180.6 170.3 320C170.3 406.5 239.4 476.6 324 476.6C422.2 476.6 459 406.2 464.8 369.7L324 369.7L324 284.4L560.1 284.4C562.4 297.1 564 309.3 564 325.8z" />
      </svg>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
        <path d="M240 363.3L240 576L356 576L356 363.3L442.5 363.3L460.5 265.5L356 265.5L356 230.9C356 179.2 376.3 159.4 428.7 159.4C445 159.8 458.1 159.8 465.7 160.6L465.7 71.9C451.4 68 416.4 64 396.2 64C289.3 64 240 114.5 240 223.4L240 265.5L174 265.5L174 363.3L240 363.3z" />
      </svg>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
        <path d="M280.5 426.5C214.5 418.5 168 371 168 309.5C168 284.5 177 257.5 192 239.5C185.5 223 186.5 188 194 173.5C214 171 241 181.5 257 196C276 190 296 187 320.5 187C345 187 365 190 383 195.5C398.5 181.5 426 171 446 173.5C453 187 454 222 447.5 239C463.5 258 472 283.5 472 309.5C472 371 425.5 417.5 358.5 426C375.5 437 387 461 387 488.5L387 540.5C387 555.5 399.5 564 414.5 558C505 523.5 576 433 576 321C576 179.5 461 64 319.5 64C178 64 64 179.5 64 321C64 432 134.5 524 229.5 558.5C243 563.5 256 554.5 256 541L256 501C249 504 240 506 232 506C199 506 179.5 488 165.5 454.5C160 441 154 433 142.5 431.5C136.5 431 134.5 428.5 134.5 425.5C134.5 419.5 144.5 415 154.5 415C169 415 181.5 424 194.5 442.5C204.5 457 215 463.5 227.5 463.5C240 463.5 248 459 259.5 447.5C268 439 274.5 431.5 280.5 426.5z" />
      </svg>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
        <path d="M512 96L127.9 96C110.3 96 96 110.5 96 128.3L96 511.7C96 529.5 110.3 544 127.9 544L512 544C529.6 544 544 529.5 544 511.7L544 128.3C544 110.5 529.6 96 512 96zM231.4 480L165 480L165 266.2L231.5 266.2L231.5 480L231.4 480zM198.2 160C219.5 160 236.7 177.2 236.7 198.5C236.7 219.8 219.5 237 198.2 237C176.9 237 159.7 219.8 159.7 198.5C159.7 177.2 176.9 160 198.2 160zM480.3 480L413.9 480L413.9 376C413.9 351.2 413.4 319.3 379.4 319.3C344.8 319.3 339.5 346.3 339.5 374.2L339.5 480L273.1 480L273.1 266.2L336.8 266.2L336.8 295.4L337.7 295.4C346.6 278.6 368.3 260.9 400.6 260.9C467.8 260.9 480.3 305.2 480.3 362.8L480.3 480z" />
      </svg>
    </div>
  );
}

export default function AuthPage() {
  useDocumentTitle('LogIn-SignUp');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const { login, signup } = useAuth();

  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'initial';
  const [panelMode, setPanelMode] = useState(initialMode);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginPending, setLoginPending] = useState(false);

  const [signupFullName, setSignupFullName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [signupError, setSignupError] = useState('');
  const [signupPending, setSignupPending] = useState(false);

  // Forgot / reset password (POST /api/auth/forgot-password, /reset-password)
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetPending, setResetPending] = useState(false);

  const openReset = () => {
    setResetOpen(true);
    setResetStep('request');
    setResetEmail(loginUsername.includes('@') ? loginUsername.trim() : '');
    setResetOtp('');
    setResetNewPassword('');
    setResetConfirm('');
    setResetError('');
    setResetSuccess('');
  };

  const closeReset = () => {
    setResetOpen(false);
    setResetError('');
    setResetSuccess('');
    setResetStep('request');
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (resetPending) return;
    setResetError('');
    setResetSuccess('');
    setResetPending(true);
    try {
      await forgotPasswordRequest(resetEmail.trim());
      setResetStep('reset');
      setResetSuccess('If that email exists, a 6-digit reset code has been sent.');
    } catch (error) {
      setResetError(error?.message || 'Could not request a password reset.');
    } finally {
      setResetPending(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    if (resetPending) return;
    setResetError('');
    if (resetNewPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirm) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetPending(true);
    try {
      await resetPasswordRequest({
        email: resetEmail.trim(),
        otp: resetOtp.trim(),
        new_password: resetNewPassword,
      });
      setResetStep('done');
      setResetSuccess('Password reset successfully. You can now log in.');
      setLoginUsername(resetEmail.trim());
      setLoginPassword('');
    } catch (error) {
      setResetError(error?.message || 'Could not reset the password. Check the code and try again.');
    } finally {
      setResetPending(false);
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    if (loginPending) return;
    setLoginError('');
    setLoginPending(true);
    const result = await login(loginUsername, loginPassword);
    setLoginPending(false);
    if (!result.ok) {
      setLoginError(result.error);
      return;
    }
    navigate(from || result.user.homeRoute || '/guest');
  };

  const handleSignupSubmit = async (event) => {
    event.preventDefault();
    if (signupPending) return;
    setSignupError('');
    if (signupPassword !== signupConfirm) {
      setSignupError('Passwords do not match.');
      return;
    }
    setSignupPending(true);
    const result = await signup({
      full_name: signupFullName.trim(),
      username: signupUsername.trim(),
      email: signupEmail.trim(),
      password: signupPassword,
    });
    setSignupPending(false);
    if (!result.ok) {
      setSignupError(result.error);
      return;
    }
    navigate(from || result.user.homeRoute || '/student');
  };

  const boxSwapClass =
    panelMode === 'signup'
      ? 'Box-swap active'
      : panelMode === 'login'
        ? 'Box-swap login-active'
        : 'Box-swap';

  const leftClass =
    panelMode === 'signup'
      ? 'left hide'
      : panelMode === 'login'
        ? 'left show'
        : 'left';

  const rightClass =
    panelMode === 'signup'
      ? 'right show'
      : panelMode === 'login'
        ? 'right hide'
        : 'right';

  const leftStyle =
    panelMode === 'signup'
      ? { transform: 'translateX(0)' }
      : panelMode === 'login'
        ? { transform: 'translateX(-400px)' }
        : undefined;

  const rightStyle =
    panelMode === 'signup'
      ? { right: '-400px' }
      : panelMode === 'login'
        ? { right: '0px' }
        : undefined;

  return (
    <div className="page-authen">
      <div className="Container">
        <div className="login">
          <form onSubmit={handleLoginSubmit}>
            <h1>Login</h1>
            <div className="input-box">
              <input
                type="text"
                placeholder="Email or Username"
                autoComplete="username"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
              />
            </div>
            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                autoComplete="current-password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            {loginError && (
              <p className="auth-error" role="alert">
                {loginError}
              </p>
            )}
            <div className="forgot-password">
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault();
                  openReset();
                }}
              >
                Forgot Password?
              </a>
            </div>
            <button className="btn" type="submit" disabled={loginPending}>
              {loginPending ? 'Signing in…' : 'Login'}
            </button>
            <p>or login with social platforms</p>
            <SocialIcons />
          </form>
        </div>

        <div className="signup">
          <form onSubmit={handleSignupSubmit}>
            <h1>Sign Up</h1>
            <div className="input-box">
              <input
                type="text"
                placeholder="Full Name"
                autoComplete="name"
                required
                value={signupFullName}
                onChange={(e) => setSignupFullName(e.target.value)}
              />
            </div>
            <div className="input-box">
              <input
                type="text"
                placeholder="Username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={50}
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
              />
            </div>
            <div className="input-box">
              <input
                type="email"
                placeholder="Email"
                autoComplete="email"
                required
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
              />
            </div>
            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                autoComplete="new-password"
                required
                minLength={6}
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
              />
            </div>
            <div className="input-box">
              <input
                type="password"
                placeholder="Confirm password"
                autoComplete="new-password"
                required
                value={signupConfirm}
                onChange={(e) => setSignupConfirm(e.target.value)}
              />
            </div>
            {signupError && (
              <p className="auth-error" role="alert">
                {signupError}
              </p>
            )}
            <button className="btn" type="submit" disabled={signupPending}>
              {signupPending ? 'Creating account…' : 'Sign Up'}
            </button>
            <p>or sign up with social platforms</p>
            <SocialIcons />
          </form>
        </div>

        <div className={boxSwapClass}></div>

        <div className={leftClass} style={leftStyle}>
          <h1> Hello, Welcome!</h1>
          <p>Don&apos;t have an account?</p>
          <div className="btn-sig">
            <button
              className="btn-signup"
              type="button"
              onClick={() => setPanelMode('signup')}
            >
              Sign Up
            </button>
          </div>
        </div>

        <div className={rightClass} style={rightStyle}>
          <h1>Welcome Back!</h1>
          <p>Already have an account?</p>
          <div className="btn-log">
            <button
              className="btn-login"
              type="button"
              onClick={() => setPanelMode('login')}
            >
              Login
            </button>
          </div>
        </div>
      </div>

      {resetOpen && (
        <div
          className="auth-reset-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeReset();
          }}
        >
          <section className="auth-reset-card">
            <button
              type="button"
              className="auth-reset-close"
              aria-label="Close password reset"
              onClick={closeReset}
            >
              ×
            </button>
            <h1 id="reset-title">
              {resetStep === 'request'
                ? 'Forgot Password'
                : resetStep === 'reset'
                  ? 'Reset Password'
                  : 'Password Reset'}
            </h1>

            {resetStep === 'request' && (
              <form onSubmit={handleForgotSubmit}>
                <p>Enter your account email to receive a 6-digit reset code.</p>
                <div className="input-box">
                  <input
                    type="email"
                    placeholder="Email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
                {resetError && (
                  <p className="auth-error" role="alert">
                    {resetError}
                  </p>
                )}
                <button className="btn" type="submit" disabled={resetPending}>
                  {resetPending ? 'Sending code…' : 'Send reset code'}
                </button>
              </form>
            )}

            {resetStep === 'reset' && (
              <form onSubmit={handleResetSubmit}>
                {resetSuccess && (
                  <p className="auth-reset-success" role="status">
                    {resetSuccess}
                  </p>
                )}
                <div className="input-box">
                  <input
                    type="email"
                    placeholder="Email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
                <div className="input-box">
                  <input
                    type="text"
                    placeholder="6-digit code"
                    inputMode="numeric"
                    maxLength={6}
                    minLength={6}
                    required
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value)}
                  />
                </div>
                <div className="input-box">
                  <input
                    type="password"
                    placeholder="New password (min 6 characters)"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                  />
                </div>
                <div className="input-box">
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={resetConfirm}
                    onChange={(e) => setResetConfirm(e.target.value)}
                  />
                </div>
                {resetError && (
                  <p className="auth-error" role="alert">
                    {resetError}
                  </p>
                )}
                <button className="btn" type="submit" disabled={resetPending}>
                  {resetPending ? 'Resetting…' : 'Reset password'}
                </button>
              </form>
            )}

            {resetStep === 'done' && (
              <div>
                <p className="auth-reset-success" role="status">
                  {resetSuccess}
                </p>
                <button className="btn" type="button" onClick={closeReset}>
                  Back to Login
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
