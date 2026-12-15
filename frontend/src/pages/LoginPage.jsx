import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import PasswordField from '../components/PasswordField';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) return 'We couldn’t reach MountainMate. Check your connection and try again.';
  return 'We couldn’t sign you in. Please try again.';
}

export default function LoginPage() {
  const { login, isLoading: sessionLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const nextErrors = { email: '', password: '' };
    const normalizedEmail = email.trim();
    const passwordBytes = new TextEncoder().encode(password).length;
    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 60) nextErrors.email = 'Enter a valid email address.';
    if (!password || passwordBytes > 72) nextErrors.password = 'Enter your password (no more than 72 UTF-8 bytes).';
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSubmitting(true);
    try {
      await login({ email: normalizedEmail, password });
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-form-panel auth-form-panel--login">
      <div className="form-eyebrow"><span /> YOUR NEXT CHAPTER</div>
      <h1>Welcome <em>back.</em></h1>
      <p className="form-intro">Sign in to pick up where the trail left off.</p>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="field-group">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" name="email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setFieldErrors((current) => ({ ...current, email: '' })); }} autoComplete="email" placeholder="you@example.com" required maxLength={60} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'login-field-error' : undefined} />
          {fieldErrors.email && <span className="field-error" id="login-field-error">{fieldErrors.email}</span>}
        </div>
        <PasswordField id="login-password" label="Password" value={password} onChange={(event) => { setPassword(event.target.value); setFieldErrors((current) => ({ ...current, password: '' })); }} autoComplete="current-password" error={fieldErrors.password} />
        <button className="button-primary auth-submit" type="submit" disabled={isSubmitting || sessionLoading}>
          {isSubmitting ? <><LoaderCircle className="button-spinner" size={18} /> Signing in…</> : <>Sign in <ArrowRight size={17} /> </>}
        </button>
      </form>
      <p className="auth-switch">New to the mountains? <Link to="/register">Create an account</Link></p>
    </div>
  );
}
